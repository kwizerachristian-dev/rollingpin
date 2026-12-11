import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, ShoppingBag, Store } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { placeOrder } from "@/lib/account.functions";
import { formatRwf } from "@/lib/catalog";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — The Rolling Pin Bakery" },
      { name: "description", content: "Complete your bakery order for Kigali delivery or counter pickup." },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuthUser();
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();
  const submitOrder = useServerFn(placeOrder);
  const submitGuestOrder = useServerFn(submitContactEnquiry);

  const userMeta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const [customerName, setCustomerName] = useState(
    typeof userMeta["display_name"] === "string" ? userMeta["display_name"] : "",
  );
  const [phone, setPhone] = useState(typeof userMeta["phone"] === "string" ? userMeta["phone"] : "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("delivery");
  const [address, setAddress] = useState(typeof userMeta["address"] === "string" ? userMeta["address"] : "");
  const [district, setDistrict] = useState(
    typeof userMeta["neighborhood"] === "string" ? userMeta["neighborhood"] : "Gasabo / Kimihurura",
  );
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [instructions, setInstructions] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(
    doc.business.paymentMethods[0] ?? "MTN Mobile Money",
  );
  const [submitting, setSubmitting] = useState(false);

  const appliedPromo = useMemo(() => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return null;
    return doc.promotions.find((p) => p.active && p.code.toUpperCase() === code) ?? null;
  }, [promoCode, doc.promotions]);

  const discountRwf = appliedPromo
    ? Math.round((cart.total * appliedPromo.discountPercent) / 100)
    : 0;
  const deliveryFee = fulfillment === "delivery" ? (doc.business.deliveryFeeRwf ?? 2500) : 0;
  const grandTotal = Math.max(0, cart.total - discountRwf) + deliveryFee;

  async function handleCheckout(event: React.FormEvent) {
    event.preventDefault();
    if (cart.lines.length === 0) return;

    const notePayload = [
      `Customer: ${customerName} (${phone}, ${email})`,
      `Fulfillment: ${fulfillment === "delivery" ? `Delivery (${district} - ${address})` : "Bakery Counter Pickup"}`,
      `Date: ${preferredDate}`,
      `Payment: ${paymentMethod}`,
      appliedPromo ? `Promo: ${appliedPromo.code} (-${appliedPromo.discountPercent}%)` : "",
      instructions ? `Instructions: ${instructions}` : "",
      `Items: ${cart.lines
        .map((l) => `${l.quantity}x ${l.name}${l.sizeLabel ? ` [${l.sizeLabel}]` : ""}${l.flavour ? ` (${l.flavour})` : ""}`)
        .join("; ")}`,
    ]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 990);

    setSubmitting(true);
    try {
      const backedLines = cart.lines.filter((l) => l.isSupabaseBacked);

      if (user && backedLines.length > 0) {
        const res = await submitOrder({
          data: {
            items: backedLines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
            note: notePayload,
          },
        });
        const finalTotal = Math.max(0, res.total_rwf - discountRwf) + deliveryFee;
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(
            "rolling-pin-last-order",
            JSON.stringify({
              orderId: res.order_id,
              totalRwf: finalTotal,
              subtotalRwf: res.total_rwf,
              deliveryFeeRwf: deliveryFee,
              fulfillment,
              address: fulfillment === "delivery" ? `${district}, ${address}` : doc.business.address,
              preferredDate,
              paymentMethod,
              customerName,
              phone,
              email,
              items: cart.lines.map((l) => ({
                name: l.name,
                quantity: l.quantity,
                priceRwf: l.priceRwf,
                sizeLabel: l.sizeLabel,
                flavour: l.flavour,
              })),
            }),
          );
        }
        cart.clear();
        await queryClient.invalidateQueries({ queryKey: ["account"] });
        await navigate({ to: "/order-confirmation", search: { ref: res.order_id } });
        return;
      }

      // Guest or non-UUID basket fallback persists directly to Supabase `contact_enquiries`
      const guestRef = `TRP-${Date.now().toString().slice(-6)}`;
      await submitGuestOrder({
        data: {
          name: customerName.trim() || "Bakery Customer",
          email: email.trim(),
          phone: phone.trim(),
          subject: `Bakery Order ${guestRef} (${fulfillment})`,
          message: `${notePayload}\nTotal Estimated: ${formatRwf(grandTotal)}`,
          company: "",
        },
      });

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          "rolling-pin-last-order",
          JSON.stringify({
            orderId: guestRef,
            totalRwf: grandTotal,
            subtotalRwf: cart.total,
            deliveryFeeRwf: deliveryFee,
            fulfillment,
            address: fulfillment === "delivery" ? `${district}, ${address}` : doc.business.address,
            preferredDate,
            paymentMethod,
            customerName,
            phone,
            email,
            items: cart.lines.map((l) => ({
              name: l.name,
              quantity: l.quantity,
              priceRwf: l.priceRwf,
              sizeLabel: l.sizeLabel,
              flavour: l.flavour,
            })),
          }),
        );
      }

      cart.clear();
      toast.success("Your bakery order request has been saved.");
      await navigate({ to: "/order-confirmation", search: { ref: guestRef } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place order. Please review your details.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-ivory text-[#281A17]">
      <section className="border-b border-border bg-cream/75 pt-28 pb-10 md:pt-36">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs
            items={[
              { label: t("nav.cart"), to: "/cart" },
              { label: t("checkout.title") },
            ]}
          />
          <h1 className="font-display text-4xl text-[#281A17] sm:text-6xl">{t("checkout.title")}</h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 md:px-10">
        {cart.lines.length === 0 ? (
          <div className="rounded-lg border border-border bg-white py-16 text-center">
            <ShoppingBag className="mx-auto size-10 text-burgundy/40" />
            <p className="mt-4 font-display text-3xl">{t("cart.empty")}</p>
            <Link
              to="/menu"
              className="mt-6 inline-block rounded bg-burgundy px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white"
            >
              {t("cart.browseCta")}
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void handleCheckout(e)} className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-8 rounded-lg border border-border bg-white p-6 md:p-8">
              <div>
                <h2 className="font-display text-2xl text-[#281A17]">{t("checkout.customerInfo")}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Full Name *</span>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Phone (MoMo / WhatsApp) *</span>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+250 7..."
                      className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Email *</span>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-border pt-6">
                <h2 className="font-display text-2xl text-[#281A17]">{t("checkout.deliveryInfo")}</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillment("delivery")}
                    className={cn(
                      "flex items-center gap-2 rounded border p-3.5 text-left text-xs font-semibold transition",
                      fulfillment === "delivery"
                        ? "border-burgundy bg-burgundy text-white"
                        : "border-border bg-ivory",
                    )}
                  >
                    <MapPin className="size-4 shrink-0" /> {t("checkout.deliveryOption")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment("pickup")}
                    className={cn(
                      "flex items-center gap-2 rounded border p-3.5 text-left text-xs font-semibold transition",
                      fulfillment === "pickup"
                        ? "border-burgundy bg-burgundy text-white"
                        : "border-border bg-ivory",
                    )}
                  >
                    <Store className="size-4 shrink-0" /> {t("checkout.pickupOption")}
                  </button>
                </div>

                {fulfillment === "delivery" && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">District / Area *</span>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                      >
                        <option>Gasabo / Kimihurura</option>
                        <option>Gasabo / Kacyiru</option>
                        <option>Gasabo / Nyarutarama &amp; Kibagabaga</option>
                        <option>Nyarugenge / Kigali CBD &amp; Kiyovu</option>
                        <option>Kicukiro</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Delivery Date *</span>
                      <input
                        required
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Street Address &amp; Landmark *</span>
                      <input
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street number, gate / apartment info"
                        className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                      />
                    </label>
                  </div>
                )}

                {fulfillment === "pickup" && (
                  <div className="mt-4 rounded border border-gold/40 bg-cream/60 p-4 text-xs text-[#281A17]">
                    <strong>Bakery Pickup Location:</strong> {doc.business.address}, {doc.business.city}
                  </div>
                )}

                <label className="mt-4 block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Delivery / Preparation Notes</span>
                  <textarea
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Gate code, timing preference, plaque text…"
                    className="mt-1.5 w-full rounded border border-border bg-ivory p-3 text-sm outline-none focus:border-burgundy"
                  />
                </label>
              </div>

              <div className="border-t border-border pt-6">
                <h2 className="font-display text-2xl text-[#281A17]">{t("checkout.payment")}</h2>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {doc.business.paymentMethods.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={cn(
                        "rounded border px-4 py-3 text-left text-xs font-medium transition",
                        paymentMethod === method
                          ? "border-burgundy bg-burgundy text-white"
                          : "border-border bg-ivory hover:border-burgundy",
                      )}
                    >
                      {method}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-[#74645B]">
                  Orders are saved directly to our bakery system; Mobile Money and card confirmations are verified directly upon submission (no instant charge here).
                </p>
              </div>
            </div>

            {/* Order Summary */}
            <aside className="h-fit rounded-lg border border-border bg-white p-6 md:p-8">
              <h2 className="font-display text-3xl text-[#281A17]">{t("checkout.summary")}</h2>
              <ul className="mt-5 divide-y divide-border text-sm">
                {cart.lines.map((line) => (
                  <li key={line.lineKey} className="flex justify-between gap-4 py-3">
                    <div>
                      <p className="font-medium text-[#281A17]">
                        {line.quantity}× {line.name}
                      </p>
                      {(line.sizeLabel || line.flavour) && (
                        <p className="text-xs text-[#74645B]">
                          {[line.sizeLabel, line.flavour].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                    <span className="tabular-nums font-medium">{formatRwf(line.priceRwf * line.quantity)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 border-t border-border pt-4">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Promo Code (optional)</span>
                  <input
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="e.g. CHEFERIC10"
                    className="mt-1.5 w-full rounded border border-border bg-ivory px-3 py-2 text-xs uppercase outline-none focus:border-burgundy"
                  />
                </label>
                {appliedPromo && (
                  <p className="mt-1.5 text-xs font-medium text-burgundy">
                    Code {appliedPromo.code} applied (-{appliedPromo.discountPercent}%)
                  </p>
                )}
              </div>

              <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#74645B]">{t("cart.subtotal")}</dt>
                  <dd className="tabular-nums font-medium">{formatRwf(cart.total)}</dd>
                </div>
                {discountRwf > 0 && (
                  <div className="flex justify-between text-burgundy">
                    <dt>Discount ({appliedPromo?.code})</dt>
                    <dd className="tabular-nums font-medium">-{formatRwf(discountRwf)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#74645B]">{t("cart.deliveryFee")}</dt>
                  <dd className="tabular-nums">{deliveryFee > 0 ? formatRwf(deliveryFee) : t("cart.freePickup")}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 font-display text-2xl text-burgundy">
                  <dt>{t("cart.total")}</dt>
                  <dd className="tabular-nums">{formatRwf(grandTotal)}</dd>
                </div>
              </dl>

              {!user && !authLoading && (
                <p className="mt-4 rounded bg-cream p-3 text-xs text-burgundy">
                  Ordering as guest — your bakery request saves immediately, or{" "}
                  <Link to="/auth" search={{ redirect: "/checkout" }} className="font-semibold underline">
                    sign in
                  </Link>{" "}
                  to track in your account.
                </p>
              )}

              <Button
                type="submit"
                disabled={submitting || authLoading}
                className="mt-6 h-auto w-full bg-burgundy py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-burgundy-dark"
              >
                {submitting ? "Placing Order…" : `${t("checkout.placeOrder")} · ${formatRwf(grandTotal)}`}
              </Button>
            </aside>
          </form>
        )}
      </section>
    </div>
  );
}

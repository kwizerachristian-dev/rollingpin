import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Crosshair, ExternalLink, MapPin, Minus, Plus, ShoppingBag, Store, Trash2 } from "lucide-react";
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
import { submitStorefrontOrder } from "@/lib/commerce.functions";
import { buildWhatsAppOrderUrl, PICKUP_ADDRESS, PICKUP_LANDMARK } from "@/lib/contact";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — The Rolling Pin Bakery" },
      { name: "description", content: "Complete your bakery order for Kigali delivery or Gikondo pickup." },
    ],
  }),
  component: CheckoutPage,
});

const PAYMENT_INSTRUCTIONS: Record<string, string> = {
  "MoMo Pay": "After submitting, follow the WhatsApp confirmation & pay using MTN MoMo Pay instructions provided.",
  "MTN Mobile Money": "Our bakery team will verify your MTN Mobile Money payment after you confirm via WhatsApp.",
  "Airtel Money": "Our bakery team will share the Airtel Money verification prompt after submitting.",
  "Bank Transfer": "Bank transfer details will be shared immediately on WhatsApp & order confirmation.",
  "Pay on Pickup": "Settle in person at 785 KK 785 St, At École Les Poussins, Gikondo when collecting your fresh bakes.",
};

function CheckoutPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuthUser();
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();
  const submitRpcOrder = useServerFn(submitStorefrontOrder);
  const submitLegacyOrder = useServerFn(placeOrder);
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
    typeof userMeta["neighborhood"] === "string" ? userMeta["neighborhood"] : "Kicukiro / Gikondo",
  );
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [instructions, setInstructions] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(
    doc.business.paymentMethods[0] ?? "MoMo Pay",
  );
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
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

  function shareCurrentGpsLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast.error("Location sharing is unavailable on this browser. Please enter your street address manually.");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setGpsCoords({ lat, lng });
        if (!address.trim()) {
          setAddress(`Pinned GPS Location (${lat}, ${lng})`);
        }
        setLocatingGps(false);
        toast.success("Current GPS location attached to your delivery details.");
      },
      (err) => {
        setLocatingGps(false);
        toast.error(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied — please type your street or landmark manually."
            : "Could not detect GPS coordinates right now. Enter your address below.",
        );
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function handleCheckout(event: React.FormEvent) {
    event.preventDefault();
    if (cart.lines.length === 0) return;

    if (!customerName.trim() || !phone.trim()) {
      toast.error("Please enter your full name and phone number.");
      return;
    }
    if (fulfillment === "delivery" && !address.trim() && !gpsCoords) {
      toast.error("Please provide a delivery address or share your current GPS location.");
      return;
    }

    const fullAddress =
      fulfillment === "delivery"
        ? `${district}${address.trim() ? ` — ${address.trim()}` : ""}`
        : `${doc.business.address || PICKUP_ADDRESS} (${doc.business.pickupLandmark || PICKUP_LANDMARK})`;

    const gpsLine = gpsCoords
      ? `https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`
      : "";

    const notePayload = [
      `Customer: ${customerName.trim()} (${phone.trim()}${email.trim() ? `, ${email.trim()}` : ""})`,
      `Fulfillment: ${fulfillment === "delivery" ? `Delivery (${fullAddress})` : `Store Pickup (${fullAddress})`}`,
      gpsLine ? `GPS Pin: ${gpsLine}` : "",
      `Date: ${preferredDate}`,
      `Payment: ${paymentMethod} (Pending verification)`,
      appliedPromo ? `Promo: ${appliedPromo.code} (-${appliedPromo.discountPercent}%)` : "",
      instructions.trim() ? `Instructions: ${instructions.trim()}` : "",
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
      let finalOrderRef = `TRP-${Date.now().toString().slice(-6)}`;
      let finalTotal = grandTotal;
      let finalSubtotal = cart.total;

      if (backedLines.length > 0) {
        try {
          const rpcResult = await submitRpcOrder({
            data: {
              items: backedLines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
              customerName: customerName.trim(),
              customerPhone: phone.trim(),
              customerEmail: email.trim(),
              fulfillmentType: fulfillment,
              deliveryAddress: fullAddress,
              gpsLat: gpsCoords?.lat ?? null,
              gpsLng: gpsCoords?.lng ?? null,
              paymentMethod,
              promoCode: appliedPromo?.code ?? "",
              note: notePayload,
              channel: "online",
              deliveryFeeRwf: deliveryFee,
            },
          });
          finalOrderRef = rpcResult.order_reference || rpcResult.order_id.slice(0, 8).toUpperCase();
          // Add any non-UUID items if cart mixes DB + custom items
          const nonDbSubtotal = cart.lines
            .filter((l) => !l.isSupabaseBacked)
            .reduce((s, l) => s + l.priceRwf * l.quantity, 0);
          finalSubtotal = rpcResult.subtotal_rwf + nonDbSubtotal;
          finalTotal = rpcResult.total_rwf + nonDbSubtotal;
        } catch {
          // Graceful fallback if 0003 SQL migration has not yet been executed
          if (user) {
            const legacy = await submitLegacyOrder({
              data: {
                items: backedLines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
                note: notePayload,
              },
            });
            finalOrderRef = legacy.order_id.slice(0, 8).toUpperCase();
          } else {
            await submitGuestOrder({
              data: {
                name: customerName.trim(),
                email: email.trim() || "order@therollingpin.rw",
                phone: phone.trim(),
                subject: `Bakery Order ${finalOrderRef} (${fulfillment})`,
                message: `${notePayload}\nTotal Estimated: ${formatRwf(grandTotal)}`,
                company: "",
              },
            });
          }
        }
      } else {
        await submitGuestOrder({
          data: {
            name: customerName.trim(),
            email: email.trim() || "order@therollingpin.rw",
            phone: phone.trim(),
            subject: `Bakery Order ${finalOrderRef} (${fulfillment})`,
            message: `${notePayload}\nTotal Estimated: ${formatRwf(grandTotal)}`,
            company: "",
          },
        });
      }

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          "rolling-pin-last-order",
          JSON.stringify({
            orderId: finalOrderRef,
            totalRwf: finalTotal,
            subtotalRwf: finalSubtotal,
            deliveryFeeRwf: deliveryFee,
            fulfillment,
            address: fullAddress,
            gpsLat: gpsCoords?.lat ?? null,
            gpsLng: gpsCoords?.lng ?? null,
            preferredDate,
            paymentMethod,
            customerName: customerName.trim(),
            phone: phone.trim(),
            email: email.trim(),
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

      const itemsSummary = cart.lines
        .map((l) => `- ${l.quantity}x ${l.name} (${formatRwf(l.priceRwf * l.quantity)})`)
        .join("\n");
      const whatsappOrderMsg = [
        `Hello ${doc.business.brandName}!`,
        `Order Reference: ${finalOrderRef}`,
        `Name: ${customerName.trim()}`,
        `Phone: ${phone.trim()}`,
        `Fulfillment: ${fulfillment === "delivery" ? "Delivery" : "Store Pickup"}`,
        `Location: ${fullAddress}`,
        gpsLine ? `GPS Map: ${gpsLine}` : "",
        `Payment Method: ${paymentMethod}`,
        `Items:\n${itemsSummary}`,
        instructions.trim() ? `Notes: ${instructions.trim()}` : "",
        `Total: ${formatRwf(finalTotal)}`,
      ]
        .filter(Boolean)
        .join("\n");

      const waUrl = buildWhatsAppOrderUrl(whatsappOrderMsg, doc.business.whatsappPhone);
      cart.clear();
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success(`Order ${finalOrderRef} saved! Continuing to WhatsApp.`);
      if (typeof window !== "undefined") {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }
      await navigate({ to: "/order-confirmation", search: { ref: finalOrderRef } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit order. Please review your details.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-ivory text-[#281A17] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      <section className="border-b border-border bg-cream/75 pt-28 pb-10 dark:border-[#2E2723] dark:bg-[#1E1916] md:pt-36">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs
            items={[
              { label: t("nav.cart"), to: "/cart" },
              { label: t("checkout.title") },
            ]}
          />
          <h1 className="font-display text-4xl text-[#281A17] dark:text-[#FAF8F5] sm:text-6xl">{t("checkout.title")}</h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 md:px-10">
        {cart.lines.length === 0 ? (
          <div className="rounded-lg border border-border bg-white py-16 text-center dark:border-[#2E2723] dark:bg-[#1E1916]">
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
          <form onSubmit={(e) => void handleCheckout(e)} className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-10">
            <div className="space-y-8 rounded-lg border border-border bg-white p-6 dark:border-[#2E2723] dark:bg-[#1E1916] md:p-8">
              <div>
                <h2 className="font-display text-2xl text-[#281A17] dark:text-[#FAF8F5]">{t("checkout.customerInfo")}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">Full Name *</span>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">Phone Number *</span>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+250 7..."
                      className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">Email (optional)</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-border pt-6 dark:border-[#2E2723]">
                <h2 className="font-display text-2xl text-[#281A17] dark:text-[#FAF8F5]">{t("checkout.deliveryInfo")}</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillment("delivery")}
                    className={cn(
                      "flex items-center gap-2 rounded border p-3.5 text-left text-xs font-semibold transition",
                      fulfillment === "delivery"
                        ? "border-burgundy bg-burgundy text-white"
                        : "border-border bg-ivory dark:border-[#2E2723] dark:bg-[#14110F]",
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
                        : "border-border bg-ivory dark:border-[#2E2723] dark:bg-[#14110F]",
                    )}
                  >
                    <Store className="size-4 shrink-0" /> {t("checkout.pickupOption")}
                  </button>
                </div>

                {fulfillment === "delivery" && (
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">District / Area *</span>
                        <select
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                        >
                          <option>Kicukiro / Gikondo</option>
                          <option>Gasabo / Kimihurura</option>
                          <option>Gasabo / Kacyiru</option>
                          <option>Gasabo / Nyarutarama &amp; Kibagabaga</option>
                          <option>Nyarugenge / Kigali CBD &amp; Kiyovu</option>
                          <option>Remera / Kanombe</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">Preferred Date *</span>
                        <input
                          required
                          type="date"
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">Delivery Address / Street &amp; Landmark *</span>
                      <input
                        required={!gpsCoords}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street number, gate / apartment / landmark"
                        className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#D97706]/30 bg-[#FFF7ED] p-3.5 dark:bg-[#261B15]">
                      <button
                        type="button"
                        disabled={locatingGps}
                        onClick={shareCurrentGpsLocation}
                        className="inline-flex items-center gap-2 rounded-full bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C2D12]"
                      >
                        <Crosshair className="size-3.5" />
                        {locatingGps ? "Detecting GPS…" : t("checkout.shareLocation")}
                      </button>
                      {gpsCoords ? (
                        <div className="flex items-center gap-2 text-xs font-medium text-[#1C1917] dark:text-[#FAF8F5]">
                          <span>
                            GPS Attached ({gpsCoords.lat}, {gpsCoords.lng})
                          </span>
                          <a
                            href={`https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#9A3412] underline dark:text-[#FDBA74]"
                          >
                            View Pin <ExternalLink className="size-3" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-xs text-[#78716C] dark:text-[#C5BCB3]">
                          Optional: attach your live GPS pin for faster Kigali courier arrival.
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {fulfillment === "pickup" && (
                  <div className="mt-4 rounded border border-gold/40 bg-cream/60 p-4 text-xs text-[#281A17] dark:bg-[#261B15] dark:text-[#FAF8F5]">
                    <strong>{t("brand.pickupTitle")}:</strong> {doc.business.address || PICKUP_ADDRESS},{" "}
                    {doc.business.city} — {doc.business.pickupLandmark || PICKUP_LANDMARK}
                  </div>
                )}

                <label className="mt-4 block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">
                    Optional Instructions / Special Requests
                  </span>
                  <textarea
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Gate code, timing preference, or cake inscription…"
                    className="mt-1.5 w-full rounded border border-border bg-ivory p-3 text-sm outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                  />
                </label>
              </div>

              <div className="border-t border-border pt-6 dark:border-[#2E2723]">
                <h2 className="font-display text-2xl text-[#281A17] dark:text-[#FAF8F5]">{t("checkout.payment")}</h2>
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
                          : "border-border bg-ivory hover:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]",
                      )}
                    >
                      {method}
                    </button>
                  ))}
                </div>
                <p className="mt-3 rounded-lg border border-border bg-[#FAF8F5] p-3 text-xs text-[#74645B] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#C5BCB3]">
                  {PAYMENT_INSTRUCTIONS[paymentMethod] ||
                    "Your order is stored with status Pending Payment until confirmed by our bakery team via WhatsApp (+250783354419)."}
                </p>
              </div>
            </div>

            {/* Editable Quantity Order Summary */}
            <aside className="h-fit rounded-lg border border-border bg-white p-6 dark:border-[#2E2723] dark:bg-[#1E1916] md:p-8">
              <h2 className="font-display text-3xl text-[#281A17] dark:text-[#FAF8F5]">{t("checkout.summary")}</h2>
              <ul className="mt-5 divide-y divide-border text-sm dark:divide-[#2E2723]">
                {cart.lines.map((line) => (
                  <li key={line.lineKey} className="space-y-2 py-3">
                    <div className="flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#281A17] dark:text-[#FAF8F5]">{line.name}</p>
                        {(line.sizeLabel || line.flavour) && (
                          <p className="text-xs text-[#74645B] dark:text-[#A89F95]">
                            {[line.sizeLabel, line.flavour].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      <span className="tabular-nums font-medium">{formatRwf(line.priceRwf * line.quantity)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="inline-flex items-center gap-2 rounded-full border border-border px-2 py-0.5 dark:border-[#2E2723]">
                        <button
                          type="button"
                          aria-label={`Decrease ${line.name}`}
                          onClick={() => cart.setQuantity(line.lineKey, line.quantity - 1)}
                          className="p-1 hover:text-burgundy"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="font-mono font-bold tabular-nums">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase ${line.name}`}
                          onClick={() => cart.setQuantity(line.lineKey, line.quantity + 1)}
                          className="p-1 hover:text-burgundy"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => cart.setQuantity(line.lineKey, 0)}
                        className="inline-flex items-center gap-1 text-[0.68rem] text-[#74645B] hover:text-destructive"
                      >
                        <Trash2 className="size-3" /> Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-5 border-t border-border pt-4 dark:border-[#2E2723]">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B] dark:text-[#A89F95]">Promo Code (optional)</span>
                  <input
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="e.g. CHEFERIC10"
                    className="mt-1.5 w-full rounded border border-border bg-ivory px-3 py-2 text-xs uppercase outline-none focus:border-burgundy dark:border-[#2E2723] dark:bg-[#14110F]"
                  />
                </label>
                {appliedPromo && (
                  <p className="mt-1.5 text-xs font-medium text-burgundy">
                    Code {appliedPromo.code} applied (-{appliedPromo.discountPercent}%)
                  </p>
                )}
              </div>

              <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm dark:border-[#2E2723]">
                <div className="flex justify-between">
                  <dt className="text-[#74645B] dark:text-[#A89F95]">{t("cart.subtotal")}</dt>
                  <dd className="tabular-nums font-medium">{formatRwf(cart.total)}</dd>
                </div>
                {discountRwf > 0 && (
                  <div className="flex justify-between text-burgundy">
                    <dt>Discount ({appliedPromo?.code})</dt>
                    <dd className="tabular-nums font-medium">-{formatRwf(discountRwf)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#74645B] dark:text-[#A89F95]">{t("cart.deliveryFee")}</dt>
                  <dd className="tabular-nums">{deliveryFee > 0 ? formatRwf(deliveryFee) : t("cart.freePickup")}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 font-display text-2xl text-burgundy dark:border-[#2E2723] dark:text-[#FDBA74]">
                  <dt>{t("cart.total")}</dt>
                  <dd className="tabular-nums">{formatRwf(grandTotal)}</dd>
                </div>
              </dl>

              {!user && !authLoading && (
                <p className="mt-4 rounded bg-cream p-3 text-xs text-burgundy dark:bg-[#261B15] dark:text-[#FDBA74]">
                  Ordering as guest — your order saves immediately, or{" "}
                  <Link to="/auth" search={{ redirect: "/checkout" }} className="font-semibold underline">
                    sign in
                  </Link>{" "}
                  to track in your account.
                </p>
              )}

              <Button
                type="submit"
                disabled={submitting || authLoading}
                className="mt-6 h-auto w-full bg-[#9A3412] py-4 text-sm font-bold uppercase tracking-[0.22em] text-white hover:bg-[#7C2D12]"
              >
                {submitting ? "Processing Order…" : `${t("checkout.pay")} · ${formatRwf(grandTotal)}`}
              </Button>
            </aside>
          </form>
        )}
      </section>
    </div>
  );
}

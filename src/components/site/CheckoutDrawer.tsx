import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, MessageCircle, Minus, Plus, Sparkles, Trash2, Truck, Store, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { placeOrder } from "@/lib/account.functions";
import { formatRwf } from "@/lib/catalog";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl } from "@/lib/contact";
import { cn } from "@/lib/utils";

interface OrderReceipt {
  reference: string;
  totalRwf: number;
  fulfillment: "delivery" | "pickup";
  paymentMethod: string;
  whatsappUrl: string;
  summaryText: string;
}

export function CheckoutDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const cart = useCart();
  const { user, isLoading: authLoading } = useAuthUser();
  const { doc } = useSiteConfig(false);
  const navigate = useNavigate();
  const placeOrderFn = useServerFn(placeOrder);
  const submitEnquiryFn = useServerFn(submitContactEnquiry);

  const userMeta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">(
    userMeta["preferredFulfillment"] === "pickup" ? "pickup" : "delivery",
  );
  const [customerName, setCustomerName] = useState(
    typeof userMeta["display_name"] === "string" ? userMeta["display_name"] : "",
  );
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(typeof userMeta["phone"] === "string" ? userMeta["phone"] : "");
  const [address, setAddress] = useState(typeof userMeta["address"] === "string" ? userMeta["address"] : "");
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [preferredTime, setPreferredTime] = useState("10:00 – 12:00");
  const [paymentMethod, setPaymentMethod] = useState(doc.business.paymentMethods[0] ?? "MTN Mobile Money");
  const [promoCode, setPromoCode] = useState("");
  const [note, setNote] = useState("");
  const [ordering, setOrdering] = useState(false);
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  useEffect(() => {
    if (user?.email && !customerEmail) setCustomerEmail(user.email);
    if (typeof userMeta["display_name"] === "string" && !customerName) {
      setCustomerName(userMeta["display_name"]);
    }
    if (typeof userMeta["phone"] === "string" && !phone) setPhone(userMeta["phone"]);
    if (typeof userMeta["address"] === "string" && !address) setAddress(userMeta["address"]);
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const appliedPromo = useMemo(() => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return null;
    return doc.promotions.find((p) => p.active && p.code.toUpperCase() === code) ?? null;
  }, [promoCode, doc.promotions]);

  const discountRwf = appliedPromo
    ? Math.round((cart.total * appliedPromo.discountPercent) / 100)
    : 0;
  const finalTotalRwf = Math.max(0, cart.total - discountRwf);

  if (!open) return null;

  async function submitOrder(event: React.FormEvent) {
    event.preventDefault();
    if (cart.lines.length === 0) return;

    const effectiveName = customerName.trim() || user?.email?.split("@")[0] || "Bakery Guest";
    const effectiveEmail = customerEmail.trim() || user?.email || "";

    if (!effectiveEmail) {
      toast.error("Please enter an email address for your order confirmation.");
      return;
    }
    if (fulfillment === "delivery" && !address.trim()) {
      toast.error("Please provide a delivery address.");
      return;
    }

    const orderTypes = Array.from(
      new Set(cart.lines.map((l) => (l.orderType === "custom_cake" ? "Custom Cake" : "Bakery"))),
    ).join(" + ");

    const itemSummary = cart.lines
      .map((l) => {
        const mods = [l.sizeLabel, l.flavour, l.toppingLabel, l.customNote].filter(Boolean).join(", ");
        return `${l.quantity}x ${l.name}${mods ? ` (${mods})` : ""} [${formatRwf(l.priceRwf * l.quantity)}]`;
      })
      .join(" | ");

    const structuredNote = [
      `Type: ${orderTypes}`,
      `Fulfillment: ${fulfillment.toUpperCase()} (${preferredDate} ${preferredTime})`,
      fulfillment === "delivery" ? `Address: ${address.trim()}` : "Pickup: Bakery Counter",
      phone.trim() ? `Phone: ${phone.trim()}` : "",
      `Payment: ${paymentMethod}`,
      appliedPromo ? `Promo: ${appliedPromo.code} (-${appliedPromo.discountPercent}%)` : "",
      note.trim() ? `Note: ${note.trim()}` : "",
      `Items: ${itemSummary}`,
    ]
      .filter(Boolean)
      .join(" · ");

    setOrdering(true);
    try {
      const supabaseLines = cart.lines.filter((l) => l.isSupabaseBacked);
      const extendedLines = cart.lines.filter((l) => !l.isSupabaseBacked);
      let reference = `TRP-${Date.now().toString().slice(-6)}`;

      if (supabaseLines.length > 0 && user) {
        const res = await placeOrderFn({
          data: {
            items: supabaseLines.map((line) => ({
              product_id: line.productId,
              quantity: line.quantity,
            })),
            note: structuredNote.slice(0, 990),
          },
        });
        reference = res.order_id.slice(0, 8).toUpperCase();
      }

      // Persist extended / takeaway / guest orders or supplementary variations cleanly via enquiries
      if (extendedLines.length > 0 || !user) {
        await submitEnquiryFn({
          data: {
            name: effectiveName.slice(0, 80),
            email: effectiveEmail.slice(0, 254),
            phone: phone.trim().slice(0, 40),
            subject: `${orderTypes} Order #${reference}`.slice(0, 120),
            message: structuredNote.slice(0, 2990),
            company: "",
          },
        });
      }

      const whatsappMsg = `Hello ${doc.business.brandName}! New ${orderTypes} Order #${reference}\nName: ${effectiveName}\n${structuredNote}\nTotal: ${formatRwf(finalTotalRwf)}`;
      setReceipt({
        reference,
        totalRwf: finalTotalRwf,
        fulfillment,
        paymentMethod,
        whatsappUrl: buildWhatsAppOrderUrl(whatsappMsg),
        summaryText: whatsappMsg,
      });

      cart.clear();
      setNote("");
      toast.success(`Order #${reference} confirmed and sent to the kitchen.`);
    } catch {
      toast.error("Your order could not be placed. Please review your details and try again.");
    } finally {
      setOrdering(false);
    }
  }

  return (
    <div className="no-print fixed inset-0 z-[80]">
      <button
        type="button"
        aria-label="Close basket"
        className="absolute inset-0 bg-cocoa/60 backdrop-blur-sm"
        onClick={() => {
          setReceipt(null);
          onClose();
        }}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your Rolling Pin basket"
        className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col bg-background shadow-2xl animate-in slide-in-from-right duration-300"
      >
        <div className="flex items-center justify-between border-b hairline p-6">
          <div>
            <p className="eyebrow text-brass">{receipt ? "Order confirmed" : "Your order"}</p>
            <h2 className="mt-1 text-3xl md:text-4xl">
              {receipt ? `Reference #${receipt.reference}` : "Bakery & Dining Basket"}
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            aria-label="Close basket"
            onClick={() => {
              setReceipt(null);
              onClose();
            }}
          >
            <X className="size-6" />
          </button>
        </div>

        {receipt ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="border border-brass/50 bg-paper p-6">
              <CheckCircle2 className="size-8 text-brass" />
              <h3 className="mt-3 text-3xl">Thank you for your order.</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Your order has been logged for {receipt.fulfillment === "delivery" ? "delivery" : "counter pickup"} with payment method <strong>{receipt.paymentMethod}</strong>.
              </p>
              <p className="mt-4 font-display text-3xl text-foreground">
                Total: {formatRwf(receipt.totalRwf)}
              </p>
            </div>

            <div className="space-y-3">
              <a
                href={receipt.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="eyebrow flex w-full items-center justify-center gap-2 bg-[#25D366] px-6 py-4 text-white transition hover:opacity-90"
              >
                <MessageCircle className="size-4" /> Confirm & Track on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(receipt.summaryText);
                  toast.success("APOMA / ChatCash order summary copied.");
                }}
                className="eyebrow flex w-full items-center justify-center gap-2 border border-brand px-6 py-3.5 text-brand transition hover:bg-brand hover:text-white"
              >
                <Sparkles className="size-4" /> Copy for APOMA / ChatCash (@{doc.business.apomaHandle})
              </button>
              {user && (
                <Button
                  type="button"
                  onClick={() => {
                    setReceipt(null);
                    onClose();
                    void navigate({ to: "/account" });
                  }}
                  className="eyebrow h-auto w-full bg-primary py-4 text-primary-foreground"
                >
                  View Order Tracking in Account
                </Button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void submitOrder(e)} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {cart.lines.length === 0 ? (
                <p className="py-20 text-center font-display text-3xl italic text-muted-foreground">
                  Your basket is empty.
                </p>
              ) : (
                <>
                  <ul className="space-y-5">
                    {cart.lines.map((line) => (
                      <li key={line.lineKey} className="border-b hairline pb-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="eyebrow text-[0.6rem] text-brass">
                              {line.orderType === "custom_cake" ? "Custom Cake" : "Bakery Shop"}
                            </span>
                            <h3 className="text-2xl">{line.name}</h3>
                            {(line.sizeLabel || line.flavour || line.toppingLabel) && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {[line.sizeLabel, line.flavour, line.toppingLabel].filter(Boolean).join(" · ")}
                              </p>
                            )}
                            {line.customNote && (
                              <p className="mt-1 text-xs italic text-muted-foreground">Note: {line.customNote}</p>
                            )}
                            <p className="eyebrow mt-1 text-brass">{formatRwf(line.priceRwf)}</p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${line.name}`}
                            onClick={() => cart.setQuantity(line.lineKey, 0)}
                          >
                            <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
                          </button>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                          <button
                            type="button"
                            aria-label={`Decrease ${line.name} quantity`}
                            className="border p-2"
                            onClick={() => cart.setQuantity(line.lineKey, line.quantity - 1)}
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <span className="font-display text-2xl">{line.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${line.name} quantity`}
                            className="border p-2"
                            onClick={() => cart.setQuantity(line.lineKey, line.quantity + 1)}
                          >
                            <Plus className="size-3.5" />
                          </button>
                          <span className="ml-auto font-display text-xl">
                            {formatRwf(line.priceRwf * line.quantity)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Fulfillment */}
                  <div className="space-y-3 border-t hairline pt-5">
                    <p className="eyebrow text-brass">Fulfillment</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFulfillment("delivery")}
                        className={cn(
                          "flex items-center justify-center gap-2 border py-3 text-xs uppercase tracking-wider transition",
                          fulfillment === "delivery"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "hover:border-brass",
                        )}
                      >
                        <Truck className="size-4" /> Delivery
                      </button>
                      <button
                        type="button"
                        onClick={() => setFulfillment("pickup")}
                        className={cn(
                          "flex items-center justify-center gap-2 border py-3 text-xs uppercase tracking-wider transition",
                          fulfillment === "pickup"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "hover:border-brass",
                        )}
                      >
                        <Store className="size-4" /> Bakery Pickup
                      </button>
                    </div>
                  </div>

                  {/* Customer & Schedule */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Full name</span>
                      <input
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm outline-none focus:border-brass"
                      />
                    </label>
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Phone / WhatsApp</span>
                      <input
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+250 7..."
                        className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm outline-none focus:border-brass"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="eyebrow text-muted-foreground">Email for confirmation</span>
                      <input
                        required
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm outline-none focus:border-brass"
                      />
                    </label>
                    {fulfillment === "delivery" && (
                      <label className="block sm:col-span-2">
                        <span className="eyebrow text-muted-foreground">Delivery address (Kigali)</span>
                        <input
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Street, neighborhood, landmark"
                          className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm outline-none focus:border-brass"
                        />
                      </label>
                    )}
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Preferred date</span>
                      <input
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm outline-none focus:border-brass"
                      />
                    </label>
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Time window</span>
                      <select
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm outline-none focus:border-brass"
                      >
                        <option>08:00 – 10:00</option>
                        <option>10:00 – 12:00</option>
                        <option>12:00 – 15:00</option>
                        <option>15:00 – 18:00</option>
                        <option>18:00 – 20:30</option>
                      </select>
                    </label>
                  </div>

                  {/* Payment & Promo */}
                  <div className="space-y-3">
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Payment & Commerce Channel</span>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm outline-none focus:border-brass"
                      >
                        {doc.business.paymentMethods.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Promo code (e.g. MORNING10)</span>
                      <input
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="Optional promo code"
                        className="mt-1.5 w-full border hairline bg-card px-3 py-2 text-sm uppercase outline-none focus:border-brass"
                      />
                      {appliedPromo && (
                        <span className="mt-1 block text-xs text-brass">
                          Applied {appliedPromo.code}: -{appliedPromo.discountPercent}% ({formatRwf(discountRwf)})
                        </span>
                      )}
                    </label>
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Kitchen / delivery instructions</span>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={400}
                        rows={2}
                        placeholder="Cake inscription, gate code, or dietary notes…"
                        className="mt-1.5 w-full resize-none border hairline bg-card p-3 text-sm outline-none focus:border-brass"
                      />
                    </label>
                  </div>
                </>
              )}
            </div>

            <div className="border-t hairline p-6">
              <div className="flex items-center justify-between">
                <span className="eyebrow">Total</span>
                <span className="font-display text-3xl">{formatRwf(finalTotalRwf)}</span>
              </div>
              {!user && cart.lines.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Ordering as guest (logged to bakery team).{" "}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      void navigate({ to: "/auth", search: { redirect: "/shop" } });
                    }}
                    className="underline decoration-brass"
                  >
                    Sign in
                  </button>{" "}
                  to save to your order history.
                </p>
              )}
              <div className="mt-4 flex flex-col gap-2">
                <Button
                  type="submit"
                  disabled={cart.lines.length === 0 || ordering || authLoading}
                  className="eyebrow h-auto w-full bg-burgundy py-4 text-white transition hover:bg-burgundy-dark"
                >
                  {ordering ? "Confirming order…" : "Confirm & Place Order"}
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      void navigate({ to: "/cart" });
                    }}
                    className="rounded border border-border py-2.5 text-xs font-medium text-foreground hover:border-burgundy"
                  >
                    Full Cart Page
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      void navigate({ to: "/checkout" });
                    }}
                    className="rounded border border-burgundy py-2.5 text-xs font-medium text-burgundy hover:bg-burgundy hover:text-white"
                  >
                    Full Checkout
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

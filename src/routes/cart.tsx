import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { Monogram } from "@/components/site/RecipeCard";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { formatRwf } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Shopping Cart — The Rolling Pin Bakery" },
      { name: "description", content: "Review your selected cakes, breads, pastries, and savoury snacks." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();
  const deliveryFee = doc.business.deliveryFeeRwf ?? 2500;

  return (
    <div className="bg-ivory text-[#281A17]">
      <section className="border-b border-border bg-cream/75 pt-28 pb-10 md:pt-36">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs items={[{ label: t("nav.cart") }]} />
          <h1 className="font-display text-4xl text-[#281A17] sm:text-6xl">{t("cart.title")}</h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 md:px-10">
        {cart.lines.length === 0 ? (
          <div className="rounded-lg border border-border bg-white py-20 text-center">
            <ShoppingBag className="mx-auto size-10 text-burgundy/40" />
            <h2 className="mt-4 font-display text-3xl text-[#281A17]">{t("cart.empty")}</h2>
            <p className="mt-2 text-sm text-[#74645B]">{t("menu.subtitle")}</p>
            <Link
              to="/menu"
              className="mt-6 inline-flex items-center gap-2 rounded bg-burgundy px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white"
            >
              {t("cart.browseCta")} <ArrowRight className="size-4 text-gold-warm" />
            </Link>
          </div>
        ) : (
          <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-10">
            <div className="space-y-4">
              {cart.lines.map((line) => {
                const img = resolveSiteImage(line.imageKey);
                const details = [
                  line.sizeLabel,
                  line.flavour,
                  line.toppingLabel,
                  line.tierLabel,
                  line.eventDate ? `Date: ${line.eventDate}` : undefined,
                  line.customNote ? `"${line.customNote}"` : undefined,
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <article
                    key={line.lineKey}
                    className="flex flex-col gap-4 rounded-md border border-border bg-white p-5 sm:flex-row sm:items-center"
                  >
                    <div className="size-24 shrink-0 overflow-hidden rounded bg-cream">
                      {img ? (
                        <img src={img.src} alt={line.name} className="h-full w-full object-cover" />
                      ) : (
                        <Monogram text={line.name} />
                      )}
                    </div>

                    <div className="flex-1">
                      <Link
                        to="/shop/$slug"
                        params={{ slug: line.slug }}
                        className="font-display text-2xl text-[#281A17] hover:text-burgundy"
                      >
                        {line.name}
                      </Link>
                      {details && <p className="mt-1 text-xs text-[#74645B]">{details}</p>}
                      <p className="mt-2 text-sm font-medium tabular-nums text-burgundy">
                        {formatRwf(line.priceRwf)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-center rounded border border-border bg-ivory">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => cart.setQuantity(line.lineKey, line.quantity - 1)}
                          className="p-2.5"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold tabular-nums">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => cart.setQuantity(line.lineKey, line.quantity + 1)}
                          className="p-2.5"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>

                      <p className="min-w-24 text-right font-display text-xl tabular-nums text-[#281A17]">
                        {formatRwf(line.priceRwf * line.quantity)}
                      </p>

                      <button
                        type="button"
                        aria-label={t("cart.remove")}
                        onClick={() => cart.setQuantity(line.lineKey, 0)}
                        className="p-2 text-[#74645B] hover:text-burgundy"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="h-fit rounded-lg border border-border bg-white p-6 md:p-8">
              <h2 className="font-display text-3xl text-[#281A17]">{t("checkout.summary")}</h2>
              <dl className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#74645B]">{t("cart.subtotal")}</dt>
                  <dd className="font-semibold tabular-nums">{formatRwf(cart.total)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#74645B]">{t("cart.deliveryFee")} (Kigali)</dt>
                  <dd className="tabular-nums text-[#74645B]">
                    {formatRwf(deliveryFee)} / {t("cart.freePickup")}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-border pt-4 font-display text-2xl text-burgundy">
                  <dt>{t("cart.total")}</dt>
                  <dd className="tabular-nums">{formatRwf(cart.total)}</dd>
                </div>
              </dl>

              <Link
                to="/checkout"
                className="mt-7 flex w-full items-center justify-center gap-2 rounded bg-burgundy px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-burgundy-dark"
              >
                {t("cart.checkoutCta")} <ArrowRight className="size-4 text-gold-warm" />
              </Link>
              <Link
                to="/menu"
                className="mt-3 block text-center text-xs font-medium text-burgundy hover:underline"
              >
                ← Continue Browsing Menu
              </Link>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}

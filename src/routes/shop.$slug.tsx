import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, Plus, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { BakeryProductCard } from "@/components/site/BakeryProductCard";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { Monogram } from "@/components/site/RecipeCard";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { enrichProducts, formatRwf } from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const productsQueryOptions = queryOptions({
  queryKey: ["shop-products"],
  queryFn: () => listShopProducts(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/shop/$slug")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — The Rolling Pin Bakery` },
      { name: "description", content: "Explore product options, sizes, and flavours at The Rolling Pin Bakery." },
    ],
  }),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { slug } = Route.useParams();
  const { data: rawProducts } = useSuspenseQuery(productsQueryOptions);
  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);
  const product = products.find((p) => p.slug === slug);

  if (!product) {
    throw notFound();
  }

  const [sizeIdx, setSizeIdx] = useState(0);
  const [flavour, setFlavour] = useState(product.flavours[0] ?? "");
  const [toppingIdx, setToppingIdx] = useState(0);
  const [tierLabel, setTierLabel] = useState(product.tiers?.[0] ?? "");
  const [eventDate, setEventDate] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [customNote, setCustomNote] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  const cart = useCart();
  const { t } = useI18n();
  const photo = resolveSiteImage(product.image_key, product.imageUrl);
  const chosenSize = product.sizes[sizeIdx] ?? product.sizes[0];
  const chosenTopping = product.toppings[toppingIdx] ?? product.toppings[0];
  const unitPrice = product.hasConfiguredPrice
    ? Math.max(0, product.price_rwf + (chosenSize?.priceDeltaRwf ?? 0) + (chosenTopping?.priceDeltaRwf ?? 0))
    : 0;

  const related = products
    .filter((p) => p.slug !== product.slug && p.collectionSlug === product.collectionSlug)
    .slice(0, 4);

  function addToBasket() {
    if (!product || !product.hasConfiguredPrice) return;
    cart.add(product, {
      quantity,
      orderType: product.customizable ? "custom_cake" : "bakery",
      isSupabaseBacked: product.isSupabaseBacked,
      unitPriceRwf: unitPrice,
      sizeLabel: chosenSize?.label,
      flavour,
      toppingLabel: chosenTopping?.label,
      tierLabel: tierLabel || undefined,
      eventDate: eventDate || undefined,
      customNote: customNote.trim() || undefined,
    });
    toast.success(`${product.name} — ${t("product.addedToast")}`);
    setCartOpen(true);
  }

  return (
    <div className="bg-ivory text-[#281A17]">
      <section className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:px-10 md:pt-36">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BakeryBreadcrumbs
            items={[
              { label: product.collectionTitle, to: `/collections/${product.collectionSlug}` },
              { label: product.name },
            ]}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => setCartOpen(true)}
            className="gap-2 border-burgundy bg-white text-xs font-semibold uppercase tracking-wider text-burgundy"
          >
            <ShoppingBag className="size-4" /> {t("nav.cart")} · {cart.count}
          </Button>
        </div>

        <div className="mt-4 grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="overflow-hidden rounded-lg border border-border bg-white p-2 shadow-sm">
            <div className="aspect-[4/3] overflow-hidden rounded bg-cream">
              {photo ? (
                <img src={photo.src} alt={photo.caption || product.name} className="h-full w-full object-cover" />
              ) : (
                <Monogram text={product.name} number="01" />
              )}
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-3">
              <span className="eyebrow text-[#8c6313]">{product.subcategoryName}</span>
              <span className="rounded bg-burgundy/10 px-2.5 py-0.5 text-xs font-medium text-burgundy">
                {product.available ? t("menu.inStock") : t("menu.outOfStock")}
              </span>
            </div>

            <h1 className="mt-3 font-display text-4xl leading-tight text-[#281A17] sm:text-5xl">
              {product.name}
            </h1>

            <p className="mt-3 font-display text-3xl font-semibold tabular-nums text-burgundy">
              {product.hasConfiguredPrice ? formatRwf(unitPrice) : t("menu.priceOnRequest")}
            </p>

            <p className="mt-4 text-base leading-relaxed text-[#74645B]">{product.description}</p>

            {product.ingredientsInfo && (
              <div className="mt-5 rounded border border-border bg-cream/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-burgundy">
                  {t("product.ingredientsInfo")}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#74645B]">{product.ingredientsInfo}</p>
              </div>
            )}

            {/* Sizes */}
            <div className="mt-6 space-y-2.5 border-t border-border pt-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                {t("product.size")}
              </span>
              <div className="grid gap-2 sm:grid-cols-2">
                {product.sizes.map((size, idx) => (
                  <button
                    key={size.label}
                    type="button"
                    onClick={() => setSizeIdx(idx)}
                    className={cn(
                      "flex items-center justify-between rounded border px-4 py-2.5 text-left text-xs font-medium transition",
                      sizeIdx === idx
                        ? "border-burgundy bg-burgundy text-white"
                        : "border-border bg-white hover:border-burgundy",
                    )}
                  >
                    <span>{size.label}</span>
                    {size.priceDeltaRwf !== 0 && (
                      <span className="tabular-nums opacity-85">
                        {size.priceDeltaRwf > 0 ? `+${formatRwf(size.priceDeltaRwf)}` : formatRwf(size.priceDeltaRwf)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Flavour */}
            <div className="mt-5 space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                {t("product.flavour")}
              </span>
              <div className="flex flex-wrap gap-2">
                {product.flavours.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFlavour(f)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded border px-3.5 py-2 text-xs font-medium transition",
                      flavour === f
                        ? "border-burgundy bg-burgundy text-white"
                        : "border-border bg-white hover:border-burgundy",
                    )}
                  >
                    {flavour === f && <Check className="size-3.5" />}
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Filling / Finish */}
            <div className="mt-5 space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                {t("product.fillingFinish")}
              </span>
              <div className="flex flex-wrap gap-2">
                {product.toppings.map((tp, idx) => (
                  <button
                    key={tp.label}
                    type="button"
                    onClick={() => setToppingIdx(idx)}
                    className={cn(
                      "rounded border px-3.5 py-2 text-xs font-medium transition",
                      toppingIdx === idx
                        ? "border-gold bg-gold text-[#281A17]"
                        : "border-border bg-white hover:border-gold",
                    )}
                  >
                    {tp.label} {tp.priceDeltaRwf > 0 ? `(+${formatRwf(tp.priceDeltaRwf)})` : ""}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Cake Extras when applicable */}
            {product.customizable && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {product.tiers && (
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                      {t("product.tiers")}
                    </span>
                    <select
                      value={tierLabel}
                      onChange={(e) => setTierLabel(e.target.value)}
                      className="mt-1.5 w-full rounded border border-border bg-white px-3 py-2 text-xs outline-none focus:border-burgundy"
                    >
                      {product.tiers.map((tier) => (
                        <option key={tier}>{tier}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                    {t("product.eventDate")}
                  </span>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1.5 w-full rounded border border-border bg-white px-3 py-2 text-xs outline-none focus:border-burgundy"
                  />
                </label>
              </div>
            )}

            <label className="mt-5 block">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                {t("product.customNotes")}
              </span>
              <input
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Inscription, dietary instructions…"
                className="mt-1.5 w-full rounded border border-border bg-white px-4 py-2.5 text-sm outline-none focus:border-burgundy"
              />
            </label>

            {product.hasConfiguredPrice ? (
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <div className="flex items-center rounded border border-border bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-4 py-3 text-base"
                  >
                    −
                  </button>
                  <span className="px-4 font-display text-xl tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="px-4 py-3 text-base"
                  >
                    +
                  </button>
                </div>
                <Button
                  type="button"
                  onClick={addToBasket}
                  className="h-auto flex-1 gap-2 bg-burgundy px-8 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-burgundy-dark"
                >
                  <Plus className="size-4 text-gold-warm" /> {t("menu.addToCart")} · {formatRwf(unitPrice * quantity)}
                </Button>
              </div>
            ) : (
              <div className="mt-7">
                <Link
                  to="/custom-cake"
                  className="inline-flex items-center gap-2 rounded bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#281A17]"
                >
                  {t("collection.requestCustomCake")}
                </Link>
              </div>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-20 border-t border-border pt-14">
            <h2 className="font-display text-3xl text-[#281A17]">{t("product.related")}</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item, idx) => (
                <BakeryProductCard key={item.id} product={item} index={idx} />
              ))}
            </div>
          </div>
        )}
      </section>

      <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}

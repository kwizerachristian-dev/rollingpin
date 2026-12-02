import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check, Plus, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { Monogram } from "@/components/site/RecipeCard";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { enrichProducts, formatRwf } from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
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
      { title: `${params.slug.replace(/-/g, " ")} — Bakery Shop | The Rolling Pin Bakery` },
      { name: "description", content: "Customize size, flavour, and toppings from The Rolling Pin Bakery." },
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
  const [quantity, setQuantity] = useState(1);
  const [customNote, setCustomNote] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  const cart = useCart();
  const photo = resolveSiteImage(product.image_key, product.imageUrl);
  const chosenSize = product.sizes[sizeIdx] ?? product.sizes[0];
  const chosenTopping = product.toppings[toppingIdx] ?? product.toppings[0];
  const unitPrice = Math.max(
    0,
    product.price_rwf + (chosenSize?.priceDeltaRwf ?? 0) + (chosenTopping?.priceDeltaRwf ?? 0),
  );

  const related = products
    .filter((p) => p.slug !== product.slug && p.canonicalCategory === product.canonicalCategory)
    .slice(0, 4);

  function addToBasket() {
    if (!product) return;
    cart.add(product, {
      quantity,
      orderType: "bakery",
      isSupabaseBacked: product.isSupabaseBacked,
      unitPriceRwf: unitPrice,
      sizeLabel: chosenSize?.label,
      flavour,
      toppingLabel: chosenTopping?.label,
      customNote: customNote.trim() || undefined,
    });
    toast.success(`${product.name} added to your basket.`);
    setCartOpen(true);
  }

  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pb-24 pt-28 md:px-10 md:pt-36">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link to="/shop" className="eyebrow inline-flex items-center gap-2 text-brass hover:underline">
            <ArrowLeft className="size-4" /> Back to Bakery Shop
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => setCartOpen(true)}
            className="eyebrow gap-2"
          >
            <ShoppingBag className="size-4" /> Basket · {cart.count}
          </Button>
        </div>

        <div className="grid gap-12 lg:grid-cols-2">
          <div className="aspect-[4/5] overflow-hidden bg-paper">
            {photo ? (
              <img src={photo.src} alt={photo.caption || product.name} className="h-full w-full object-cover" />
            ) : (
              <Monogram text={product.name} number="01" />
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="eyebrow text-brass">{product.canonicalCategory}</p>
            <h1 className="mt-3 text-4xl leading-tight sm:text-5xl md:text-6xl">{product.name}</h1>
            <p className="mt-4 font-display text-3xl text-brass">{formatRwf(unitPrice)}</p>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{product.description}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              Lead time: {product.leadTime} · Available stock: {product.stockCount} units
              {product.dietary && product.dietary.length > 0 ? ` · ${product.dietary.join(", ")}` : ""}
            </p>

            {/* Size */}
            <div className="mt-8 space-y-3 border-t hairline pt-6">
              <span className="eyebrow block text-muted-foreground">Size / Portion</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {product.sizes.map((size, idx) => (
                  <button
                    key={size.label}
                    type="button"
                    onClick={() => setSizeIdx(idx)}
                    className={cn(
                      "flex items-center justify-between border px-4 py-3 text-left text-sm transition",
                      sizeIdx === idx ? "border-primary bg-primary text-primary-foreground" : "hover:border-brass",
                    )}
                  >
                    <span>{size.label}</span>
                    {size.priceDeltaRwf !== 0 && (
                      <span className="text-xs opacity-80">
                        {size.priceDeltaRwf > 0 ? `+${formatRwf(size.priceDeltaRwf)}` : formatRwf(size.priceDeltaRwf)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Flavour */}
            <div className="mt-6 space-y-3">
              <span className="eyebrow block text-muted-foreground">Flavour Profile</span>
              <div className="flex flex-wrap gap-2">
                {product.flavours.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFlavour(f)}
                    className={cn(
                      "inline-flex items-center gap-1.5 border px-4 py-2 text-xs transition",
                      flavour === f ? "border-brass bg-brass text-cocoa" : "hover:border-brass",
                    )}
                  >
                    {flavour === f && <Check className="size-3.5" />}
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Toppings / Finish */}
            <div className="mt-6 space-y-3">
              <span className="eyebrow block text-muted-foreground">Finish & Toppings</span>
              <div className="flex flex-wrap gap-2">
                {product.toppings.map((t, idx) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => setToppingIdx(idx)}
                    className={cn(
                      "border px-4 py-2 text-xs transition",
                      toppingIdx === idx ? "border-primary bg-primary text-primary-foreground" : "hover:border-brass",
                    )}
                  >
                    {t.label} {t.priceDeltaRwf > 0 ? `(+${formatRwf(t.priceDeltaRwf)})` : ""}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom note */}
            <label className="mt-6 block">
              <span className="eyebrow text-muted-foreground">Customization / Plaque Note (optional)</span>
              <input
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Cake inscription, slicing request, or gift message…"
                className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass"
              />
            </label>

            {/* Quantity & Add */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div className="flex items-center border hairline">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-4 py-3 text-lg"
                >
                  −
                </button>
                <span className="px-4 font-display text-2xl">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="px-4 py-3 text-lg"
                >
                  +
                </button>
              </div>
              <Button
                type="button"
                onClick={addToBasket}
                className="eyebrow h-auto flex-1 gap-2 bg-primary px-8 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"
              >
                <Plus className="size-4" /> Add to Basket · {formatRwf(unitPrice * quantity)}
              </Button>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-24 border-t hairline pt-16">
            <h2 className="text-4xl">More in {product.canonicalCategory}</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => {
                const relImg = resolveSiteImage(item.image_key, item.imageUrl);
                return (
                  <Link key={item.slug} to="/shop/$slug" params={{ slug: item.slug }} className="group block border hairline bg-card">
                    <div className="aspect-[4/3] overflow-hidden">
                      {relImg ? (
                        <img src={relImg.src} alt={item.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <Monogram text={item.name} />
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="text-2xl group-hover:text-brass">{item.name}</h3>
                      <p className="mt-1 font-display text-lg text-brass">{formatRwf(item.price_rwf)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

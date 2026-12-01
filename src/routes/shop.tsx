import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHero } from "@/components/site/PageHero";
import { Monogram } from "@/components/site/RecipeCard";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";
import { photos } from "@/data/book";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { placeOrder } from "@/lib/account.functions";
import { formatRwf, type Product } from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import { cn } from "@/lib/utils";

const productsQueryOptions = queryOptions({
  queryKey: ["shop-products"],
  queryFn: () => listShopProducts(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/shop")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: () => ({
    meta: [
      { title: "Bakery Shop — The Rolling Pin Bakery" },
      { name: "description", content: "Browse breads, celebration cakes, pastries, and individual desserts from The Rolling Pin Bakery and place a customer order." },
      { property: "og:title", content: "Bakery Shop — The Rolling Pin Bakery" },
      { property: "og:description", content: "Browse the bakery catalogue, build a basket, and place an order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

function productPhoto(key: string | null) {
  return key ? Object.values(photos).find((photo) => photo.key === key) : undefined;
}

function ShopPage() {
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [note, setNote] = useState("");
  const [ordering, setOrdering] = useState(false);
  const cart = useCart();
  const { user, isLoading: authLoading } = useAuthUser();
  const navigate = useNavigate();
  const placeOrderFn = useServerFn(placeOrder);
  const categories = ["All", ...Array.from(new Set(products.map((product) => product.category)))];
  const visible = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "All" || product.category === category;
    const text = `${product.name} ${product.description} ${product.category}`.toLowerCase();
    return matchesCategory && text.includes(query.trim().toLowerCase());
  }), [products, category, query]);

  useEffect(() => {
    if (!cartOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setCartOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [cartOpen]);

  async function submitOrder() {
    if (!user) {
      await navigate({ to: "/auth", search: { redirect: "/shop" } });
      return;
    }
    setOrdering(true);
    try {
      await placeOrderFn({ data: { items: cart.lines.map((line) => ({ product_id: line.productId, quantity: line.quantity })), note } });
      cart.clear();
      setNote("");
      setCartOpen(false);
      toast.success("Your order has been sent to the bakery.");
      await navigate({ to: "/account" });
    } catch {
      toast.error("Your order could not be placed. Please try again.");
    } finally {
      setOrdering(false);
    }
  }

  return (
    <>
      <PageHero eyebrow="Bakery shop" title={<>Fresh from <em className="text-brass">Chef Eric's kitchen.</em></>}>
        Browse breads, celebration cakes, pastries, and individual desserts. Sample catalogue — final products, prices, and availability are being confirmed with the bakery.
      </PageHero>
      <section className="mx-auto max-w-7xl px-5 pb-24 md:px-10 md:pb-32">
        <div className="flex flex-col gap-5 border-y hairline py-5 md:flex-row md:items-center md:justify-between">
          <label className="flex max-w-md flex-1 items-center border-b border-foreground/30 pb-2 focus-within:border-brass">
            <span className="sr-only">Search the bakery catalogue</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the catalogue…" className="w-full bg-transparent font-display text-2xl outline-none placeholder:text-muted-foreground/60" />
          </label>
          <Button onClick={() => setCartOpen(true)} className="eyebrow h-auto gap-3 bg-primary px-6 py-3 text-primary-foreground hover:bg-brass hover:text-cocoa">
            <ShoppingBag className="size-4" /> Basket · {cart.count}
          </Button>
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {categories.map((item) => <button key={item} onClick={() => setCategory(item)} aria-pressed={category === item} className={cn("eyebrow shrink-0 border px-4 py-2", category === item ? "border-primary bg-primary text-primary-foreground" : "hover:border-brass")}>{item}</button>)}
        </div>
        {visible.length === 0 ? <div className="mt-12 border hairline py-20 text-center"><p className="font-display text-4xl">No products match that search.</p><button className="eyebrow mt-6 border-b border-brass" onClick={() => { setQuery(""); setCategory("All"); }}>Reset catalogue</button></div> : (
          <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((product, index) => <ProductCard key={product.id} product={product} index={index} onAdd={() => { cart.add(product); toast.success(`${product.name} added to your basket.`); }} />)}
          </div>
        )}
      </section>

      {cartOpen && (
        <div className="no-print fixed inset-0 z-[70]">
          <button aria-label="Close basket" className="absolute inset-0 bg-cocoa/60 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <aside role="dialog" aria-modal="true" aria-label="Your bakery basket" className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col bg-background shadow-2xl animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between border-b hairline p-6"><div><p className="eyebrow text-brass">Your order</p><h2 className="mt-2 text-4xl">Bakery basket</h2></div><button autoFocus aria-label="Close basket" onClick={() => setCartOpen(false)}><X className="size-6" /></button></div>
            <div className="flex-1 overflow-y-auto p-6">
              {cart.lines.length === 0 ? <p className="py-20 text-center font-display text-3xl italic text-muted-foreground">Your basket is empty.</p> : (
                <ul className="space-y-6">
                  {cart.lines.map((line) => (
                    <li key={line.productId} className="border-b hairline pb-6">
                      <div className="flex items-start justify-between gap-4"><div><h3 className="text-2xl">{line.name}</h3><p className="eyebrow mt-1 text-brass">{formatRwf(line.priceRwf)}</p></div><button aria-label={`Remove ${line.name}`} onClick={() => cart.setQuantity(line.productId, 0)}><Trash2 className="size-4" /></button></div>
                      <div className="mt-4 flex items-center gap-4"><button aria-label={`Decrease ${line.name} quantity`} className="border p-2" onClick={() => cart.setQuantity(line.productId, line.quantity - 1)}><Minus className="size-4" /></button><span className="font-display text-2xl">{line.quantity}</span><button aria-label={`Increase ${line.name} quantity`} className="border p-2" onClick={() => cart.setQuantity(line.productId, line.quantity + 1)}><Plus className="size-4" /></button><span className="ml-auto font-display text-xl">{formatRwf(line.priceRwf * line.quantity)}</span></div>
                    </li>
                  ))}
                </ul>
              )}
              {cart.lines.length > 0 && <label className="mt-8 block"><span className="eyebrow text-muted-foreground">Order note</span><textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} rows={4} placeholder="Collection timing or anything the bakery should know…" className="mt-3 w-full resize-none border hairline bg-card p-4 outline-none focus:border-brass" /></label>}
            </div>
            <div className="border-t hairline p-6"><div className="flex items-center justify-between"><span className="eyebrow">Total</span><span className="font-display text-3xl">{formatRwf(cart.total)}</span></div><p className="mt-3 text-xs text-muted-foreground">The bakery confirms availability and collection details after receiving your order.</p><Button disabled={cart.lines.length === 0 || ordering || authLoading} onClick={() => void submitOrder()} className="eyebrow mt-5 h-auto w-full bg-primary py-4 text-primary-foreground hover:bg-brass hover:text-cocoa">{ordering ? "Placing order…" : user ? "Place order" : "Sign in to place order"}</Button></div>
          </aside>
        </div>
      )}
    </>
  );
}

function ProductCard({ product, index, onAdd }: { product: Product; index: number; onAdd: () => void }) {
  const photo = productPhoto(product.image_key);
  return (
    <Reveal delay={index * 60} className="group flex flex-col">
      <div className="aspect-[4/5] overflow-hidden bg-paper">{photo ? <img src={photo.src} alt={photo.caption} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <Monogram text={product.name} number={String(index + 1).padStart(2, "0")} />}</div>
      <p className="eyebrow mt-5 text-brass">{product.category}</p>
      <h2 className="mt-2 text-3xl">{product.name}</h2>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
      <div className="mt-5 flex items-center justify-between gap-3 border-t hairline pt-4"><span className="font-display text-2xl">{formatRwf(product.price_rwf)}</span><button onClick={onAdd} className="eyebrow inline-flex items-center gap-2 border border-brass px-4 py-2 text-brass hover:bg-brass hover:text-cocoa"><Plus className="size-4" /> Add</button></div>
    </Reveal>
  );
}

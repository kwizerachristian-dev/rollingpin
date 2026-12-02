import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Cake, Plus, ShoppingBag, Sparkles, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { PageHero } from "@/components/site/PageHero";
import { Monogram } from "@/components/site/RecipeCard";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";
import { photos } from "@/data/book";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { supabase } from "@/integrations/supabase/client";
import {
  enrichProducts,
  formatRwf,
  SHOP_CATEGORIES,
  type EnrichedProduct,
} from "@/lib/catalog";
import { listShopProducts, submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl } from "@/lib/contact";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type ShopSearch = { cat?: string | undefined; basket?: string | undefined };

const productsQueryOptions = queryOptions({
  queryKey: ["shop-products"],
  queryFn: () => listShopProducts(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): ShopSearch => ({
    cat: typeof search["cat"] === "string" && search["cat"] ? search["cat"] : undefined,
    basket: typeof search["basket"] === "string" ? search["basket"] : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: () => ({
    meta: [
      { title: "Bakery Shop — The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Browse breads, baguettes, celebration cakes, pastries, cookies, savoury bakes, custom cakes, and seasonal specials from The Rolling Pin Bakery.",
      },
      { property: "og:title", content: "Bakery Shop — The Rolling Pin Bakery" },
      { property: "og:description", content: "Order artisan bakery creations, pastries, and custom celebration cakes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const { cat, basket } = Route.useSearch();
  const { data: rawProducts } = useSuspenseQuery(productsQueryOptions);
  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(cat || "All");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [cartOpen, setCartOpen] = useState(basket === "open");
  const [customOpen, setCustomOpen] = useState(cat === "Custom Cakes");

  const cart = useCart();
  const { doc, getPageSections } = useSiteConfig(false);
  const sections = getPageSections("shop");
  const hero = sections.find((s) => s.id === "shop-hero");
  const activePromo = doc.promotions.find((p) => p.active && p.placement === "shop");

  useEffect(() => {
    if (cat) setCategory(cat);
  }, [cat]);

  useEffect(() => {
    if (basket === "open") setCartOpen(true);
  }, [basket]);

  const visible = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesCategory = category === "All" || product.canonicalCategory === category;
      const text = `${product.name} ${product.description} ${product.canonicalCategory} ${product.flavours.join(" ")}`.toLowerCase();
      return matchesCategory && text.includes(query.trim().toLowerCase());
    });
    if (sortBy === "price-asc") return [...filtered].sort((a, b) => a.price_rwf - b.price_rwf);
    if (sortBy === "price-desc") return [...filtered].sort((a, b) => b.price_rwf - a.price_rwf);
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, category, query, sortBy]);

  return (
    <>
      <PageHero
        eyebrow={hero?.eyebrow ?? "Bakery shop"}
        title={<>{hero?.heading ?? "Fresh from Chef Eric's kitchen."}</>}
        meta={
          <div className="space-y-1">
            <p className="eyebrow text-brand">Artisan Patisserie</p>
            <p className="font-display text-2xl tabular-nums text-foreground">
              {products.length} Creations · Custom Cakes Available
            </p>
          </div>
        }
      >
        {hero?.body ??
          "Browse celebration cakes, artisan breads, viennoiserie, cookies, savoury bakes, seasonal specials, and bespoke custom cake commissions."}
      </PageHero>

      <section className="mx-auto max-w-7xl px-5 pb-24 pt-8 md:px-10 md:pb-32">
        {activePromo && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-brass/50 bg-paper px-6 py-4">
            <div className="flex items-center gap-3">
              <Sparkles className="size-4 text-brass" />
              <p className="text-sm">
                <strong className="font-medium">{activePromo.title}:</strong> {activePromo.bannerText}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCustomOpen(true)}
              className="eyebrow border-b border-brass pb-0.5 text-brass hover:text-foreground"
            >
              Commission Custom Cake
            </button>
          </div>
        )}

        <div className="flex flex-col gap-4 border-y hairline py-5 md:flex-row md:items-center md:justify-between">
          <label className="flex max-w-md flex-1 items-center border-b border-foreground/30 pb-2 focus-within:border-brass">
            <span className="sr-only">Search the bakery catalogue</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search cakes, croissants, sablés, loaves…"
              className="w-full bg-transparent font-display text-2xl outline-none placeholder:text-muted-foreground/60"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="eyebrow border hairline bg-card px-4 py-3 outline-none focus:border-brass"
            >
              <option value="featured">Featured first</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCustomOpen((o) => !o)}
              className="eyebrow h-auto gap-2 border-brand px-5 py-3 text-brand transition hover:bg-brand hover:text-white"
            >
              <Cake className="size-4" /> Custom Cake
            </Button>
            <Button
              type="button"
              onClick={() => setCartOpen(true)}
              className="eyebrow h-auto gap-3 bg-primary px-6 py-3 text-white transition hover:bg-brand"
            >
              <ShoppingBag className="size-4" /> Basket · {cart.count}
            </Button>
          </div>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {["All", ...SHOP_CATEGORIES].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={cn(
                "eyebrow shrink-0 border px-4 py-2 transition",
                category === item ? "border-brand bg-brand text-white" : "hover:border-brand hover:text-brand",
              )}
            >
              {item}
            </button>
          ))}
        </div>

        {customOpen && <CustomCakeBuilder onClose={() => setCustomOpen(false)} />}

        {visible.length === 0 ? (
          <div className="mt-12 border hairline py-20 text-center">
            <p className="font-display text-4xl">No products match that search.</p>
            <button
              type="button"
              className="eyebrow mt-6 border-b border-brass"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Reset catalogue
            </button>
          </div>
        ) : (
          <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onAdd={() => {
                  cart.add(product, {
                    orderType: "bakery",
                    isSupabaseBacked: product.isSupabaseBacked,
                    sizeLabel: product.sizes[0]?.label,
                    flavour: product.flavours[0],
                    toppingLabel: product.toppings[0]?.label,
                  });
                  toast.success(`${product.name} added to your basket.`);
                }}
              />
            ))}
          </div>
        )}
      </section>

      <CustomSectionsRenderer sections={sections} />
      <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

function ProductCard({
  product,
  index,
  onAdd,
}: {
  product: EnrichedProduct;
  index: number;
  onAdd: () => void;
}) {
  const photo = resolveSiteImage(product.image_key, product.imageUrl);
  return (
    <Reveal delay={index * 50} className="group flex flex-col">
      <Link to="/shop/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-paper">
          {photo ? (
            <img
              src={photo.src}
              alt={photo.caption || product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <Monogram text={product.name} number={String(index + 1).padStart(2, "0")} />
          )}
          {product.featured && (
            <span className="eyebrow absolute left-3 top-3 bg-brand px-3 py-1 text-[0.6rem] text-white">
              Chef’s Pick
            </span>
          )}
        </div>
        <p className="eyebrow mt-5 text-brand">{product.canonicalCategory}</p>
        <h2 className="mt-2 text-2xl transition-colors group-hover:text-brand md:text-3xl">{product.name}</h2>
      </Link>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
      <p className="mt-2 text-xs text-muted-foreground">{product.leadTime} · {product.sizes.length} sizes</p>
      <div className="mt-4 flex items-center justify-between gap-2 border-t hairline pt-4">
        <span className="font-display text-2xl tabular-nums">{formatRwf(product.price_rwf)}</span>
        <div className="flex items-center gap-2">
          <Link
            to="/shop/$slug"
            params={{ slug: product.slug }}
            className="eyebrow border hairline px-3 py-2 text-[0.62rem] transition hover:border-brand hover:text-brand"
          >
            Options
          </Link>
          <button
            type="button"
            onClick={onAdd}
            className="eyebrow inline-flex items-center gap-1.5 border border-brand px-3.5 py-2 text-brand transition hover:bg-brand hover:text-white"
          >
            <Plus className="size-3.5" /> Add
          </button>
        </div>
      </div>
    </Reveal>
  );
}

function CustomCakeBuilder({ onClose }: { onClose: () => void }) {
  const { user } = useAuthUser();
  const submitEnquiryFn = useServerFn(submitContactEnquiry);
  const userMeta = (user?.user_metadata ?? {}) as Record<string, unknown>;

  const [name, setName] = useState(typeof userMeta["display_name"] === "string" ? userMeta["display_name"] : "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(typeof userMeta["phone"] === "string" ? userMeta["phone"] : "");
  const [occasion, setOccasion] = useState("Birthday Celebration");
  const [servings, setServings] = useState("15-20 Guests (Two-Tier)");
  const [flavour, setFlavour] = useState("Blackberry & Dark Chocolate Opera");
  const [preferredDate, setPreferredDate] = useState("");
  const [inscription, setInscription] = useState("");
  const [referenceName, setReferenceName] = useState("");
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleImageFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setReferenceName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setReferencePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const refCode = `CAKE-${Date.now().toString().slice(-5)}`;
      const summary = [
        `Custom Cake Request #${refCode}`,
        `Occasion: ${occasion}`,
        `Servings: ${servings}`,
        `Flavour: ${flavour}`,
        `Preferred Date: ${preferredDate || "To be confirmed"}`,
        inscription ? `Inscription: "${inscription}"` : "",
        referenceName ? `Reference Image Attached: ${referenceName}` : "",
        notes ? `Instructions: ${notes}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      await submitEnquiryFn({
        data: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: `Custom Cake Request (${occasion}) #${refCode}`.slice(0, 120),
          message: summary.slice(0, 2990),
          company: "",
        },
      });

      if (user) {
        const existing = Array.isArray(userMeta["reservations"]) ? userMeta["reservations"] : [];
        await supabase.auth.updateUser({
          data: {
            reservations: [
              {
                id: refCode,
                type: "custom_cake",
                date: preferredDate || "TBD",
                time: "Bakery Schedule",
                details: `${occasion} · ${servings} · ${flavour}`,
                status: "requested",
                createdAt: new Date().toISOString(),
              },
              ...existing.slice(0, 19),
            ],
          },
        });
      }

      setSubmittedRef(refCode);
      toast.success("Your custom cake specification has been sent to Chef Eric's team.");
    } catch {
      toast.error("Could not submit your custom cake request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-8 border border-brass/60 bg-paper p-6 md:p-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b hairline pb-5">
        <div>
          <p className="eyebrow text-brass">Bespoke Patisserie Atelier</p>
          <h2 className="mt-2 text-3xl md:text-4xl">Custom Celebration Cake Brief</h2>
        </div>
        <button type="button" onClick={onClose} className="eyebrow border hairline px-4 py-2 hover:border-brass">
          Close builder
        </button>
      </div>

      {submittedRef ? (
        <div className="py-8 text-center">
          <p className="eyebrow text-brass">Specification Received · #{submittedRef}</p>
          <h3 className="mt-3 text-4xl">Chef Eric’s pastry team will review your design.</h3>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
            We confirm tiers, pricing, and delivery timing directly via email or WhatsApp.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={buildWhatsAppOrderUrl(`Hello Chef Eric! I just submitted Custom Cake Request #${submittedRef} (${occasion}, ${servings}, ${flavour}).`)}
              target="_blank"
              rel="noreferrer"
              className="eyebrow inline-flex items-center gap-2 bg-[#25D366] px-6 py-3 text-white"
            >
              Send Reference Photos on WhatsApp <ArrowRight className="size-4" />
            </a>
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="eyebrow border hairline px-6 py-3"
            >
              Start another brief
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="eyebrow text-muted-foreground">Your name</span>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Email</span>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Phone / WhatsApp</span>
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+250 7..." className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Preferred Date</span>
            <input required type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Occasion</span>
            <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass">
              <option>Birthday Celebration</option>
              <option>Wedding / Engagement</option>
              <option>Anniversary</option>
              <option>Corporate / Diplomatic Event</option>
              <option>Baby Shower / Baptism</option>
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Size / Servings</span>
            <select value={servings} onChange={(e) => setServings(e.target.value)} className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass">
              <option>8-10 Guests (Single Tier · 18cm)</option>
              <option>15-20 Guests (Two-Tier)</option>
              <option>30-45 Guests (Grand Celebration)</option>
              <option>50+ Guests (Wedding Tiered)</option>
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Flavour & Sponge Profile</span>
            <select value={flavour} onChange={(e) => setFlavour(e.target.value)} className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass">
              <option>Blackberry & Dark Chocolate Opera</option>
              <option>Chocolate Mousse-Crémeux & Salted Caramel</option>
              <option>Vanilla Bean Sponge & Berry Compote</option>
              <option>Passionfruit Mango Chantilly</option>
              <option>Hazelnut Praline & Espresso</option>
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Inscription / Plaque Text</span>
            <input value={inscription} onChange={(e) => setInscription(e.target.value)} placeholder="e.g. Happy Birthday Aline" className="mt-2 w-full border hairline bg-card px-4 py-3 text-sm outline-none focus:border-brass" />
          </label>
          <div className="md:col-span-2">
            <span className="eyebrow block text-muted-foreground">Reference Image (Optional)</span>
            <label className="mt-2 flex cursor-pointer items-center gap-3 border border-dashed border-brass/60 bg-card p-4 text-sm hover:border-brass">
              <Upload className="size-4 text-brass" />
              <span>{referenceName || "Attach inspiration sketch or cake reference photo"}</span>
              <input type="file" accept="image/*" onChange={handleImageFile} className="sr-only" />
            </label>
            {referencePreview && (
              <div className="mt-3 flex items-center gap-4">
                <img src={referencePreview} alt="Cake reference preview" className="size-20 border hairline object-cover" />
                <span className="text-xs text-muted-foreground">Preview attached ({referenceName})</span>
              </div>
            )}
          </div>
          <label className="block md:col-span-2">
            <span className="eyebrow text-muted-foreground">Design & Dietary Instructions</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Colours, florals, gluten-free/eggless notes, delivery timing…" className="mt-2 w-full border hairline bg-card p-4 text-sm outline-none focus:border-brass" />
          </label>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={submitting} className="eyebrow h-auto bg-primary px-8 py-4 text-white transition hover:bg-brand">
              {submitting ? "Sending brief…" : "Submit Custom Cake Brief"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

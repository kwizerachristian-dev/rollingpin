import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Monogram } from "@/components/site/RecipeCard";
import { useCart } from "@/hooks/use-cart";
import { formatRwf, type EnrichedProduct } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";

export function BakeryProductCard({
  product,
  index = 0,
}: {
  product: EnrichedProduct;
  index?: number;
}) {
  const cart = useCart();
  const { t } = useI18n();
  const photo = resolveSiteImage(product.image_key, product.imageUrl);

  const handleQuickAdd = () => {
    if (!product.hasConfiguredPrice) {
      toast.info(t("menu.priceOnRequest"));
      return;
    }
    cart.add(product, {
      orderType: product.customizable ? "custom_cake" : "bakery",
      isSupabaseBacked: product.isSupabaseBacked,
      sizeLabel: product.sizes[0]?.label,
      flavour: product.flavours[0],
      toppingLabel: product.toppings[0]?.label,
    });
    toast.success(`${product.name} — ${t("product.addedToast")}`);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-border bg-white shadow-xs transition duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow-md">
      <Link to="/shop/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-cream">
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
          <span
            className={
              product.available
                ? "absolute left-3 top-3 rounded bg-burgundy px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-wider text-ivory"
                : "absolute left-3 top-3 rounded bg-[#281A17] px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-wider text-white"
            }
          >
            {product.available ? t("menu.inStock") : t("menu.outOfStock")}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[0.68rem] uppercase tracking-wider text-[#8c6313]">
          <span>{product.subcategoryName}</span>
          <span>{product.collectionTitle}</span>
        </div>

        <Link to="/shop/$slug" params={{ slug: product.slug }} className="mt-2 block">
          <h3 className="font-display text-2xl leading-snug text-[#281A17] transition-colors group-hover:text-burgundy">
            {product.name}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[#74645B]">
          {product.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
          <span className="font-display text-xl font-semibold tabular-nums text-burgundy">
            {product.hasConfiguredPrice ? formatRwf(product.price_rwf) : t("menu.priceOnRequest")}
          </span>

          <div className="flex items-center gap-2">
            <Link
              to="/shop/$slug"
              params={{ slug: product.slug }}
              className="rounded border border-border px-3 py-1.5 text-xs font-medium text-[#281A17] transition hover:border-burgundy hover:text-burgundy"
            >
              {t("menu.viewDetails")}
            </Link>
            {product.hasConfiguredPrice && product.available && (
              <button
                type="button"
                onClick={handleQuickAdd}
                className="inline-flex items-center gap-1 rounded bg-burgundy px-3 py-1.5 text-xs font-medium text-white transition hover:bg-burgundy-dark"
              >
                <Plus className="size-3.5" /> {t("menu.addToCart")}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

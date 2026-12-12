import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Monogram } from "@/components/site/RecipeCard";
import { useCart } from "@/hooks/use-cart";
import type { EnrichedProduct } from "@/lib/catalog";
import { useCurrency } from "@/lib/currency";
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
  const { formatPrice } = useCurrency();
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
    <article
      data-stagger-card=""
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-xs transition duration-300 hover:-translate-y-0.5 hover:border-[#B45309]/50 hover:shadow-md"
    >
      <Link to="/shop/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-[#F4EFE8]">
          {photo ? (
            <img
              src={photo.src}
              alt={photo.caption || product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <Monogram text={product.name} number={String(index + 1).padStart(2, "0")} />
          )}
          <span
            className={
              product.available
                ? "absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[0.62rem] font-semibold tracking-wide text-[#1C1917] shadow-xs backdrop-blur-sm"
                : "absolute left-3 top-3 rounded-full bg-[#1C1917] px-2.5 py-1 text-[0.62rem] font-semibold tracking-wide text-white"
            }
          >
            {product.available && <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />}
            {product.available ? t("menu.inStock") : t("menu.outOfStock")}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#B45309]">
          {product.subcategoryName}
        </p>

        <Link to="/shop/$slug" params={{ slug: product.slug }} className="mt-1.5 block">
          <h3 className="font-display text-lg font-semibold leading-snug text-[#1C1917] transition-colors group-hover:text-[#9A3412]">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[#78716C]">
          {product.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E7E2DA] pt-4">
          <span className="font-display text-base font-bold tabular-nums text-[#9A3412]">
            {product.hasConfiguredPrice ? formatPrice(product.price_rwf) : t("menu.priceOnRequest")}
          </span>

          <div className="flex items-center gap-1.5">
            <Link
              to="/shop/$slug"
              params={{ slug: product.slug }}
              className="rounded-full border border-[#E7E2DA] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] active:scale-[0.98]"
            >
              {t("menu.viewDetails")}
            </Link>
            {product.hasConfiguredPrice && product.available && (
              <button
                type="button"
                onClick={handleQuickAdd}
                className="inline-flex items-center gap-1 rounded-full bg-[#9A3412] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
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

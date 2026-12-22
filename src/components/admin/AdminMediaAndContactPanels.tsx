import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Copy, Eye, Image as ImageIcon, Layers, MapPin, Pencil, Plus, RotateCcw, Save, Search, Share2, Tag, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { bakeryPhotos } from "@/assets/bakery";
import type { AdminProductRow } from "@/components/admin/AdminDashboardModules";
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import { photos } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import {
  deleteAdminBanner,
  deleteAdminCategory,
  deleteAdminMediaAsset,
  listBakeryStorageFiles,
  upsertAdminBanner,
  upsertAdminCategory,
  type BannerRecord,
  type CategoryRecord,
  type MediaAssetRecord,
} from "@/lib/commerce.functions";
import { formatRwf } from "@/lib/catalog";
import { resolveSiteImage, type SubcategoryDetail } from "@/lib/site-config";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ============================================================================
 * 1. BANNERS & ADVERTISEMENTS MANAGER
 * ========================================================================== */
export function AdminBannersPanel({
  banners,
  mediaAssets,
  onReload,
}: {
  banners: BannerRecord[];
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<BannerRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [placement, setPlacement] = useState<BannerRecord["placement"]>("homepage_hero");
  const [imageUrl, setImageUrl] = useState("");
  const [imageKey, setImageKey] = useState("");
  const [ctaText, setCtaText] = useState("Order Now");
  const [ctaTo, setCtaTo] = useState("/menu");
  const [active, setActive] = useState(true);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [sortOrder, setSortOrder] = useState(1);

  function openNew() {
    setEditing(null);
    setCreating(true);
    setTitle("");
    setSubtitle("");
    setPlacement("homepage_hero");
    setImageUrl("");
    setImageKey("heroAssortment");
    setCtaText("Order Now");
    setCtaTo("/menu");
    setActive(true);
    setStartsAt("");
    setEndsAt("");
    setSortOrder(banners.length + 1);
  }

  function openEdit(b: BannerRecord) {
    setCreating(false);
    setEditing(b);
    setTitle(b.title);
    setSubtitle(b.subtitle);
    setPlacement(b.placement);
    setImageUrl(b.image_url || "");
    setImageKey(b.image_key || "");
    setCtaText(b.cta_text || "Order Now");
    setCtaTo(b.cta_to || "/menu");
    setActive(b.active);
    setStartsAt(b.starts_at ? b.starts_at.slice(0, 16) : "");
    setEndsAt(b.ends_at ? b.ends_at.slice(0, 16) : "");
    setSortOrder(b.sort_order ?? 1);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertAdminBanner({
        data: {
          id: editing?.id,
          title: title.trim(),
          subtitle: subtitle.trim(),
          placement,
          image_url: imageUrl.trim() || null,
          image_key: imageKey.trim() || null,
          cta_text: ctaText.trim() || "Order Now",
          cta_to: ctaTo.trim() || "/menu",
          active,
          starts_at: startsAt ? new Date(startsAt).toISOString() : null,
          ends_at: endsAt ? new Date(endsAt).toISOString() : null,
          sort_order: sortOrder,
        },
      });
      toast.success(editing ? "Banner updated and live." : "Banner created and published.");
      setEditing(null);
      setCreating(false);
      await onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save banner (ensure 0003 SQL migration has been run).");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteAdminBanner({ data: { id } });
      toast.success("Banner deleted.");
      await onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete banner.");
    }
  }

  const previewImg = resolveSiteImage(imageKey || undefined, imageUrl || undefined);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#FAF8F5]">
            Banners &amp; Visual Advertisements
          </h2>
          <p className="text-xs text-[#78716C] dark:text-[#A89F95]">
            Schedule hero banners, category headers, and seasonal campaign strips directly across the storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-[#9A3412] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7C2D12]"
        >
          <Plus className="size-4" /> Add Banner
        </button>
      </div>

      {(creating || editing) && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916]"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold">{editing ? "Edit Banner" : "New Banner"}</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen((p) => !p)}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] px-3 py-1 text-xs font-semibold dark:border-[#2E2723]"
              >
                <Eye className="size-3.5" /> {previewOpen ? "Hide Preview" : "Preview"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="text-xs font-semibold text-[#78716C] hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>

          {previewOpen && (
            <div className="relative overflow-hidden rounded-2xl bg-[#1C1917] p-6 text-white">
              {previewImg && (
                <img src={previewImg.src} alt={title} className="absolute inset-0 h-full w-full object-cover opacity-45" />
              )}
              <div className="relative z-10 max-w-lg">
                <span className="inline-block rounded-full bg-[#D97706] px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase">
                  {placement}
                </span>
                <h4 className="mt-2 font-display text-2xl font-bold">{title || "Banner Headline"}</h4>
                <p className="mt-1 text-xs text-[#E7E2DA]">{subtitle || "Banner supporting message."}</p>
                <span className="mt-4 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#1C1917]">
                  {ctaText || "Order Now"}
                </span>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">Banner Title *</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">Placement</span>
              <select
                value={placement}
                onChange={(e) => setPlacement(e.target.value as BannerRecord["placement"])}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              >
                <option value="homepage_hero">Homepage Hero Carousel</option>
                <option value="homepage_promo">Homepage Promotional Strip</option>
                <option value="shop">Shop Header Banner</option>
                <option value="menu">Menu Header Banner</option>
                <option value="collections">Collections Page Banner</option>
              </select>
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs font-semibold text-[#78716C]">Subtitle / Offer Copy</span>
              <textarea
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">CTA Button Text</span>
              <input
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">CTA Destination Link</span>
              <input
                value={ctaTo}
                onChange={(e) => setCtaTo(e.target.value)}
                placeholder="/menu or /custom-cake"
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">Schedule Start (optional)</span>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">Schedule End (optional)</span>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
          </div>

          <ImagePickerField
            label="Banner Artwork / Photography"
            imageUrl={imageUrl}
            imageKey={imageKey}
            mediaAssets={mediaAssets}
            onChange={(next) => {
              setImageUrl(next.imageUrl);
              setImageKey(next.imageKey);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-[#9A3412]" />
              Active &amp; visible during schedule window
            </label>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#9A3412] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#7C2D12]"
            >
              {saving ? "Saving…" : editing ? "Save Banner Changes" : "Publish Banner"}
            </button>
          </div>
        </form>
      )}

      {banners.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-10 text-center text-sm text-[#78716C] dark:border-[#2E2723] dark:bg-[#1E1916]">
          No custom banners saved yet. Click <strong>+ Add Banner</strong> above to upload promotional banners.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {banners.map((b) => {
            const img = resolveSiteImage(b.image_key || undefined, b.image_url || undefined);
            return (
              <div
                key={b.id}
                className="flex gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916]"
              >
                {img && <img src={img.src} alt={b.title} className="h-24 w-28 shrink-0 rounded-xl object-cover" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[0.65rem] font-semibold text-[#9A3412]">
                      {b.placement}
                    </span>
                    <span className={`text-[0.65rem] font-semibold ${b.active ? "text-emerald-600" : "text-[#78716C]"}`}>
                      {b.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate font-display text-base font-bold">{b.title}</h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#78716C] dark:text-[#A89F95]">{b.subtitle}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] px-3 py-1 text-[0.68rem] font-semibold hover:border-[#9A3412] dark:border-[#2E2723]"
                    >
                      <Pencil className="size-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(b.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-[0.68rem] font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="size-3" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. FULL CATEGORIES MANAGER
 * ========================================================================== */
export function AdminCategoriesFullPanel({
  categories,
  products,
  mediaAssets,
  onReload,
}: {
  categories: CategoryRecord[];
  products: AdminProductRow[];
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
}) {
  const { draft: siteDraft, mutate: mutateSite } = useSiteConfig(true);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [editingSub, setEditingSub] = useState<{ catId: string; sub: SubcategoryDetail } | null>(null);
  const [subSaving, setSubSaving] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [subcategoriesCsv, setSubcategoriesCsv] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageKey, setImageKey] = useState("");
  const [visible, setVisible] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  function getSubcategoryDetailsFor(cat: CategoryRecord): SubcategoryDetail[] {
    const saved = siteDraft.categorySubcategories?.[cat.slug];
    const names = cat.subcategories || [];
    if (saved && saved.length > 0) {
      // Ensure any DB subcategory string not yet in rich metadata appears automatically
      const existingNames = new Set(saved.map((s) => s.name.toLowerCase()));
      const extras = names
        .filter((n) => !existingNames.has(n.toLowerCase()))
        .map<SubcategoryDetail>((n) => ({
          id: `${cat.slug}-${slugify(n)}`,
          categorySlug: cat.slug,
          name: n,
          description: `Handcrafted ${n.toLowerCase()} inside our ${cat.name} collection.`,
          startingPriceRwf: 0,
          imageKey: cat.image_key || undefined,
          imageUrl: cat.image_url || undefined,
          visible: true,
        }));
      return [...saved, ...extras];
    }
    return names.map<SubcategoryDetail>((n) => ({
      id: `${cat.slug}-${slugify(n)}`,
      categorySlug: cat.slug,
      name: n,
      description: `Handcrafted ${n.toLowerCase()} inside our ${cat.name} collection.`,
      startingPriceRwf: 0,
      imageKey: cat.image_key || undefined,
      imageUrl: cat.image_url || undefined,
      visible: true,
    }));
  }

  async function saveSubcategoryItem(cat: CategoryRecord, nextSub: SubcategoryDetail) {
    setSubSaving(true);
    try {
      const currentList = getSubcategoryDetailsFor(cat);
      const exists = currentList.some((s) => s.id === nextSub.id);
      const updatedList = exists
        ? currentList.map((s) => (s.id === nextSub.id ? nextSub : s))
        : [...currentList, nextSub];
      const nextNames = updatedList.map((s) => s.name.trim()).filter(Boolean);

      // 1. Update real Supabase categories row subcategories array
      await upsertAdminCategory({
        data: {
          id: cat.id,
          slug: cat.slug,
          name: cat.name,
          description: cat.description,
          image_url: cat.image_url || null,
          image_key: cat.image_key || null,
          subcategories: nextNames,
          visible: cat.visible,
          sort_order: cat.sort_order,
        },
      });

      // 2. Persist rich subcategory metadata (description, price, image, visibility) to site_documents
      mutateSite(
        (d) => {
          d.categorySubcategories = d.categorySubcategories ?? {};
          d.categorySubcategories[cat.slug] = updatedList;
        },
        {
          targetPage: "collections",
          description: `${exists ? "Updated" : "Added"} subcategory "${nextSub.name}" in ${cat.name}`,
          actor: "admin",
          actorType: "admin",
          autoPublish: true,
        },
      );

      setEditingSub(null);
      toast.success(`Saved subcategory "${nextSub.name}" in ${cat.name}.`);
      await onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save subcategory.");
    } finally {
      setSubSaving(false);
    }
  }

  async function deleteSubcategoryItem(cat: CategoryRecord, subId: string, subName: string) {
    setSubSaving(true);
    try {
      const updatedList = getSubcategoryDetailsFor(cat).filter((s) => s.id !== subId);
      const nextNames = updatedList.map((s) => s.name.trim()).filter(Boolean);
      await upsertAdminCategory({
        data: {
          id: cat.id,
          slug: cat.slug,
          name: cat.name,
          description: cat.description,
          image_url: cat.image_url || null,
          image_key: cat.image_key || null,
          subcategories: nextNames,
          visible: cat.visible,
          sort_order: cat.sort_order,
        },
      });
      mutateSite(
        (d) => {
          d.categorySubcategories = d.categorySubcategories ?? {};
          d.categorySubcategories[cat.slug] = updatedList;
        },
        {
          targetPage: "collections",
          description: `Removed subcategory "${subName}" from ${cat.name}`,
          actor: "admin",
          actorType: "admin",
          autoPublish: true,
        },
      );
      toast.success(`Removed subcategory "${subName}".`);
      await onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove subcategory.");
    } finally {
      setSubSaving(false);
    }
  }

  function openNew() {
    setEditing(null);
    setCreating(true);
    setName("");
    setSlug("");
    setDescription("");
    setSubcategoriesCsv("");
    setImageUrl("");
    setImageKey("collectionCakes");
    setVisible(true);
    setSortOrder(categories.length + 1);
  }

  function openEdit(c: CategoryRecord) {
    setCreating(false);
    setEditing(c);
    setName(c.name);
    setSlug(c.slug);
    setDescription(c.description);
    setSubcategoriesCsv((c.subcategories || []).join(", "));
    setImageUrl(c.image_url || "");
    setImageKey(c.image_key || "");
    setVisible(c.visible);
    setSortOrder(c.sort_order);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const subcategories = subcategoriesCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await upsertAdminCategory({
        data: {
          id: editing?.id,
          slug: slug.trim() || slugify(name),
          name: name.trim(),
          description: description.trim(),
          image_url: imageUrl.trim() || null,
          image_key: imageKey.trim() || null,
          subcategories,
          visible,
          sort_order: sortOrder,
        },
      });
      toast.success(editing ? "Category updated and synced." : "Category created.");
      setEditing(null);
      setCreating(false);
      await onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save category.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteAdminCategory({ data: { id } });
      toast.success("Category removed.");
      await onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete category.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#FAF8F5]">
            Categories &amp; Subcategories
          </h2>
          <p className="text-xs text-[#78716C] dark:text-[#A89F95]">
            Manage category titles, descriptions, subcategories, cover photos, visibility, and storefront order.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-[#9A3412] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7C2D12]"
        >
          <Plus className="size-4" /> Add Category
        </button>
      </div>

      {(creating || editing) && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916]"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold">{editing ? `Edit ${editing.name}` : "New Category"}</h3>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#78716C] hover:underline"
            >
              Cancel
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">Category Name *</span>
              <input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editing) setSlug(slugify(e.target.value));
                }}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">URL Slug</span>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs font-semibold text-[#78716C]">Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">Subcategories (comma-separated)</span>
              <input
                value={subcategoriesCsv}
                onChange={(e) => setSubcategoriesCsv(e.target.value)}
                placeholder="Wedding Cakes, Birthday Cakes, Custom Cakes"
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#78716C]">Display Order</span>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </label>
          </div>

          <ImagePickerField
            label="Category Cover Photo"
            imageUrl={imageUrl}
            imageKey={imageKey}
            mediaAssets={mediaAssets}
            onChange={(next) => {
              setImageUrl(next.imageUrl);
              setImageKey(next.imageKey);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="accent-[#9A3412]" />
              Visible on Storefront
            </label>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#9A3412] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#7C2D12]"
            >
              {saving ? "Saving…" : "Save Category"}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {categories.map((cat) => {
          const img = resolveSiteImage(cat.image_key || undefined, cat.image_url || undefined);
          const matchingProducts = products.filter(
            (p) => p.category.toLowerCase() === cat.name.toLowerCase() || p.category.toLowerCase() === cat.slug.toLowerCase(),
          );
          return (
            <div
              key={cat.id}
              className="rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916]"
            >
              <div className="flex items-start gap-4">
                {img && <img src={img.src} alt={cat.name} className="size-20 shrink-0 rounded-xl object-cover" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold">{cat.name}</h3>
                    <span className="rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#9A3412] dark:bg-[#14110F]">
                      {matchingProducts.length} items
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#78716C] dark:text-[#A89F95]">{cat.description}</p>
                  {cat.subcategories.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {cat.subcategories.map((sub) => (
                        <span key={sub} className="inline-flex items-center gap-1 rounded bg-[#FFF7ED] px-2 py-0.5 text-[0.65rem] text-[#9A3412]">
                          <Layers className="size-2.5" /> {sub}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] px-3 py-1 text-[0.68rem] font-semibold hover:border-[#9A3412] dark:border-[#2E2723]"
                    >
                      <Pencil className="size-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedCatId((cur) => (cur === cat.id ? null : cat.id))}
                      className="inline-flex items-center gap-1 rounded-full border border-[#C68343]/60 bg-[#F4E6D4]/70 px-3 py-1 text-[0.68rem] font-bold text-[#5E172E] transition hover:bg-[#C68343] hover:text-[#1D120C] dark:bg-[#2A1C14] dark:text-[#E6B177]"
                    >
                      <Layers className="size-3" />
                      Subcategories ({getSubcategoryDetailsFor(cat).length})
                      <ChevronDown
                        className={
                          expandedCatId === cat.id
                            ? "size-3 rotate-180 transition-transform"
                            : "size-3 transition-transform"
                        }
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(cat.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-[0.68rem] font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="size-3" /> Delete
                    </button>
                  </div>
                </div>
              </div>

              {/* Expandable Subcategories Manager (Edit Description, Price, Image, Visibility or Add New) */}
              {expandedCatId === cat.id && (
                <div className="mt-4 space-y-3 border-t border-[#E5D9CB] pt-4 dark:border-[#33261F]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#6E5648]">
                      Manage {cat.name} Subcategories
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingSub({
                          catId: cat.id,
                          sub: {
                            id: `${cat.slug}-sub-${Date.now().toString(36)}`,
                            categorySlug: cat.slug,
                            name: "",
                            description: "",
                            startingPriceRwf: 0,
                            imageKey: cat.image_key || undefined,
                            imageUrl: cat.image_url || undefined,
                            visible: true,
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#1D120C] px-3 py-1 text-[0.68rem] font-semibold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                    >
                      <Plus className="size-3" /> Add Subcategory
                    </button>
                  </div>

                  {editingSub && editingSub.catId === cat.id && (
                    <div className="space-y-3 rounded-xl border border-[#C68343]/50 bg-[#FAF6F0] p-3.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]">
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <label className="block">
                          <span className="font-semibold text-[#6E5648]">Subcategory Name *</span>
                          <input
                            value={editingSub.sub.name}
                            onChange={(e) =>
                              setEditingSub({
                                catId: cat.id,
                                sub: { ...editingSub.sub, name: e.target.value },
                              })
                            }
                            placeholder="e.g. Signature Tarts"
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-white px-2.5 text-xs dark:border-[#33261F] dark:bg-[#1B130F]"
                          />
                        </label>
                        <label className="block">
                          <span className="font-semibold text-[#6E5648]">Starting Price (RWF)</span>
                          <input
                            type="number"
                            min={0}
                            value={editingSub.sub.startingPriceRwf}
                            onChange={(e) =>
                              setEditingSub({
                                catId: cat.id,
                                sub: {
                                  ...editingSub.sub,
                                  startingPriceRwf: Math.max(0, Number(e.target.value) || 0),
                                },
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-white px-2.5 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#1B130F]"
                          />
                        </label>
                      </div>
                      <label className="block">
                        <span className="font-semibold text-[#6E5648]">Description</span>
                        <textarea
                          rows={2}
                          value={editingSub.sub.description}
                          onChange={(e) =>
                            setEditingSub({
                              catId: cat.id,
                              sub: { ...editingSub.sub, description: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-[#E5D9CB] bg-white p-2.5 text-xs dark:border-[#33261F] dark:bg-[#1B130F]"
                        />
                      </label>
                      <ImagePickerField
                        label="Subcategory Image"
                        imageKey={editingSub.sub.imageKey ?? null}
                        imageUrl={editingSub.sub.imageUrl ?? null}
                        mediaAssets={mediaAssets}
                        onChange={({ imageKey: nk, imageUrl: nu }) =>
                          setEditingSub({
                            catId: cat.id,
                            sub: { ...editingSub.sub, imageKey: nk, imageUrl: nu },
                          })
                        }
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 font-semibold">
                          <input
                            type="checkbox"
                            checked={editingSub.sub.visible}
                            onChange={(e) =>
                              setEditingSub({
                                catId: cat.id,
                                sub: { ...editingSub.sub, visible: e.target.checked },
                              })
                            }
                            className="accent-[#C68343]"
                          />
                          Visible
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSub(null)}
                            className="rounded-full border border-[#E5D9CB] px-3 py-1.5 text-[0.68rem] font-semibold"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={subSaving || !editingSub.sub.name.trim()}
                            onClick={() => void saveSubcategoryItem(cat, editingSub.sub)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#C68343] px-4 py-1.5 text-[0.68rem] font-bold text-[#1D120C] disabled:opacity-50"
                          >
                            <Save className="size-3" /> {subSaving ? "Saving…" : "Save Subcategory"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {getSubcategoryDetailsFor(cat).map((sub) => {
                      const subImg = resolveSiteImage(sub.imageKey, sub.imageUrl);
                      return (
                        <div
                          key={sub.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            {subImg && (
                              <img
                                src={subImg.src}
                                alt={sub.name}
                                className="size-11 shrink-0 rounded-lg object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                                {sub.name}{" "}
                                {!sub.visible && (
                                  <span className="ml-1 rounded bg-stone-200 px-1.5 py-0.5 text-[0.58rem] uppercase text-stone-600">
                                    Hidden
                                  </span>
                                )}
                              </p>
                              <p className="line-clamp-1 text-[0.68rem] text-[#6E5648] dark:text-[#BCA89B]">
                                {sub.description}
                              </p>
                              {sub.startingPriceRwf > 0 && (
                                <p className="font-mono text-[0.65rem] font-bold text-[#C68343]">
                                  from {formatRwf(sub.startingPriceRwf)}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingSub({ catId: cat.id, sub })}
                              className="rounded-full border border-[#E5D9CB] bg-white px-2.5 py-1 text-[0.65rem] font-semibold hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={subSaving}
                              onClick={() => void deleteSubcategoryItem(cat, sub.id, sub.name)}
                              className="rounded-full border border-red-200 px-2.5 py-1 text-[0.65rem] font-semibold text-red-700 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {getSubcategoryDetailsFor(cat).length === 0 && (
                      <p className="text-xs italic text-[#6E5648]">
                        No subcategories yet. Click “Add Subcategory” to create one.
                      </p>
                    )}
                  </div>
                </div>
              )}
              {matchingProducts.length > 0 && (
                <div className="mt-3 border-t border-[#E7E2DA] pt-2.5 text-[0.7rem] text-[#78716C] dark:border-[#2E2723]">
                  Products:{" "}
                  {matchingProducts
                    .slice(0, 4)
                    .map((p) => `${p.name} (${formatRwf(p.price_rwf)})`)
                    .join(" · ")}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. CONTACT & SOCIAL MEDIA CONFIGURATION PANEL
 * ========================================================================== */
export function AdminContactSocialPanel() {
  const { doc, mutate } = useSiteConfig(true);
  const [form, setForm] = useState(doc.business);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      mutate(
        (d) => {
          d.business = { ...d.business, ...form };
        },
        {
          targetPage: "contact",
          description: "Updated Contact & Social Media configuration",
          actor: "Administrator",
          actorType: "admin",
          autoPublish: true,
        },
      );
      toast.success("Contact & social links synchronized across footer, WhatsApp buttons, and Contact page.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save contact settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#FAF8F5]">
            Contact Details &amp; Social Media
          </h2>
          <p className="text-xs text-[#78716C] dark:text-[#A89F95]">
            Official WhatsApp ordering number, pickup address, maps link, and social channels sync live across the website.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#9A3412] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#7C2D12]"
        >
          <Save className="size-4" /> {saving ? "Saving…" : "Save Contact & Social"}
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916]">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold">
            <MapPin className="size-4 text-[#9A3412]" /> Business Contact &amp; Pickup Location
          </h3>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Official WhatsApp Ordering Number</span>
            <input
              value={form.whatsappPhone}
              onChange={(e) => setForm({ ...form, whatsappPhone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Contact Telephone</span>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value, phoneDisplay: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Business Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Street Address</span>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Directions / Landmark Note</span>
            <input
              value={form.pickupLandmark}
              onChange={(e) => setForm({ ...form, pickupLandmark: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Google Maps Link</span>
            <input
              value={form.googleMapsUrl}
              onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916]">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold">
            <Share2 className="size-4 text-[#9A3412]" /> Social Media Accounts
          </h3>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Instagram Handle / URL</span>
            <input
              value={form.instagramHandle}
              onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
              placeholder="@therollingpin.rw"
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">Facebook URL</span>
            <input
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              placeholder="https://facebook.com/therollingpinrw"
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">X (Twitter) URL</span>
            <input
              value={form.twitterUrl}
              onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
              placeholder="https://x.com/therollingpinrw"
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#78716C]">TikTok URL</span>
            <input
              value={form.tiktokUrl}
              onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
              placeholder="https://tiktok.com/@therollingpinrw"
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-4 text-xs text-[#78716C] dark:border-[#2E2723] dark:bg-[#14110F]">
            <Tag className="mr-1.5 inline size-3.5 text-[#9A3412]" />
            All WhatsApp links across products, Winnie chat cards, footer, Contact page, and Checkout PAY redirects will automatically use{" "}
            <strong className="text-[#1C1917] dark:text-[#FAF8F5]">{form.whatsappPhone || "+250783354419"}</strong>.
          </div>
        </div>
      </div>
    </form>
  );
}

/* ============================================================================
 * 4. MEDIA LIBRARY PANEL (All Uploaded + Storefront + Master Book Imagery)
 * ========================================================================== */
export function AdminMediaLibraryPanel({
  mediaAssets,
  onReload,
}: {
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
}) {
  const { draft, mutate } = useSiteConfig(true);
  const [filter, setFilter] = useState<"all" | "uploaded" | "storage" | "storefront" | "book">("all");
  const [query, setQuery] = useState("");
  const [previewItem, setPreviewItem] = useState<{ title: string; url: string; caption: string } | null>(null);
  const [newUrl, setNewUrl] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const storageQuery = useQuery({
    queryKey: ["bakery-storage-files"],
    queryFn: () => listBakeryStorageFiles(),
    staleTime: 30_000,
  });

  const hiddenUrls = useMemo(() => new Set(draft.hiddenMediaUrls ?? []), [draft.hiddenMediaUrls]);

  const combinedItems = useMemo(() => {
    const uploaded = mediaAssets.map((a) => ({
      id: a.id,
      dbId: a.id as string | null,
      storagePath: null as string | null,
      title: a.name,
      url: a.url,
      caption: a.caption || a.alt || "Uploaded bakery asset",
      source: "uploaded" as const,
      createdAt: a.created_at,
    }));
    const seenUrls = new Set(uploaded.map((u) => u.url));
    const storageOnly = (storageQuery.data ?? [])
      .filter((f) => !seenUrls.has(f.publicUrl))
      .map((f) => ({
        id: `storage-${f.storagePath}`,
        dbId: null as string | null,
        storagePath: f.storagePath,
        title: f.name,
        url: f.publicUrl,
        caption: `Storage: ${f.storagePath}`,
        source: "storage" as const,
        createdAt: f.createdAt,
      }));
    const storefront = Object.values(bakeryPhotos)
      .filter((p) => !hiddenUrls.has(p.src))
      .map((p) => ({
        id: `bakery-${p.key}`,
        dbId: null as string | null,
        storagePath: null as string | null,
        title: p.key,
        url: p.src,
        caption: p.caption,
        source: "storefront" as const,
        createdAt: "",
      }));
    const book = Object.values(photos)
      .filter((p) => !hiddenUrls.has(p.src))
      .map((p) => ({
        id: `book-${p.key}`,
        dbId: null as string | null,
        storagePath: null as string | null,
        title: p.key,
        url: p.src,
        caption: p.caption,
        source: "book" as const,
        createdAt: "",
      }));
    return [...uploaded, ...storageOnly, ...storefront, ...book];
  }, [mediaAssets, storageQuery.data, hiddenUrls]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedItems.filter((item) => {
      if (filter !== "all" && item.source !== filter) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.caption.toLowerCase().includes(q);
    });
  }, [combinedItems, filter, query]);

  async function handleCopy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Image URL copied to clipboard.");
    } catch {
      toast.info(url);
    }
  }

  async function handleDelete(item: (typeof combinedItems)[number]) {
    setDeletingId(item.id);
    try {
      if (item.source === "uploaded" || item.source === "storage") {
        await deleteAdminMediaAsset({
          data: {
            ...(item.dbId ? { id: item.dbId } : {}),
            url: item.url,
            ...(item.storagePath ? { storagePath: item.storagePath } : {}),
            name: item.title,
          },
        });
        await Promise.all([onReload(), storageQuery.refetch()]);
        toast.success(`Deleted "${item.title}" from Media Library & Storage.`);
      } else {
        mutate(
          (doc) => {
            doc.hiddenMediaUrls = Array.from(new Set([...(doc.hiddenMediaUrls ?? []), item.url]));
            doc.mediaLibrary = doc.mediaLibrary.filter((m) => m.url !== item.url);
          },
          {
            targetPage: "all",
            description: `Removed media "${item.title}" from Media Library`,
            actor: "Administrator",
            actorType: "admin",
            autoPublish: true,
          },
        );
        toast.success(`Removed "${item.title}" from Media Library (recoverable in Settings Rollback).`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete media asset.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#9A3412]">
            Centralized Asset Vault &amp; File Storage
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#1C1917] dark:text-[#FAF8F5]">
            Media Library ({combinedItems.length})
          </h2>
          <p className="mt-1 text-xs text-[#78716C]">
            Browse, upload, copy URLs, and delete images across Storage, Uploaded Assets, Storefront Photography, and Book Plates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(draft.hiddenMediaUrls?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => {
                mutate(
                  (doc) => {
                    doc.hiddenMediaUrls = [];
                  },
                  {
                    targetPage: "all",
                    description: "Restored hidden built-in media plates",
                    actor: "Administrator",
                    actorType: "admin",
                    autoPublish: true,
                  },
                );
                toast.success("Restored removed built-in plates.");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#9A3412]/40 bg-[#FFF7ED] px-3 py-1.5 text-xs font-semibold text-[#9A3412]"
            >
              <RotateCcw className="size-3" /> Restore ({draft.hiddenMediaUrls?.length})
            </button>
          )}
          {(["all", "uploaded", "storage", "storefront", "book"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filter === tab
                  ? "bg-[#9A3412] text-white"
                  : "border border-[#E7E2DA] bg-[#FAF8F5] text-[#78716C] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F]"
              }`}
            >
              {tab === "all" ? `All (${combinedItems.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Upload / Add Image Box */}
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 dark:border-[#2E2723] dark:bg-[#1E1916]">
          <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-[#1C1917] dark:text-[#FAF8F5]">
            <ImageIcon className="size-4 text-[#9A3412]" /> Upload or Add to Media Library
          </h3>
          <ImagePickerField
            label="Upload File or Paste Image URL"
            imageUrl={newUrl}
            mediaAssets={mediaAssets}
            onChange={(next) => setNewUrl(next.imageUrl)}
            onMediaSaved={() => {
              void onReload();
            }}
          />
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E7E2DA] bg-white p-5 dark:border-[#2E2723] dark:bg-[#1E1916]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">Quick Search</p>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#78716C]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search filenames, cake photos, book captions…"
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] py-2.5 pl-9 pr-4 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
              />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#FAF8F5] p-3 dark:bg-[#14110F]">
              <p className="font-display text-lg font-bold text-[#9A3412]">{mediaAssets.length}</p>
              <p className="text-[0.68rem] text-[#78716C]">Uploaded Assets</p>
            </div>
            <div className="rounded-xl bg-[#FAF8F5] p-3 dark:bg-[#14110F]">
              <p className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                {Object.keys(bakeryPhotos).length}
              </p>
              <p className="text-[0.68rem] text-[#78716C]">Storefront Photos</p>
            </div>
            <div className="rounded-xl bg-[#FAF8F5] p-3 dark:bg-[#14110F]">
              <p className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                {Object.keys(photos).length}
              </p>
              <p className="text-[0.68rem] text-[#78716C]">Master Book Plates</p>
            </div>
          </div>
        </div>
      </div>

      {/* Media Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="group overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-2xs transition hover:border-[#9A3412]/50 dark:border-[#2E2723] dark:bg-[#1E1916]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-[#FAF8F5] dark:bg-[#14110F]">
              <img
                src={item.url}
                alt={item.caption}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wider text-white">
                {item.source}
              </span>
            </div>
            <div className="p-3">
              <p className="truncate text-xs font-bold text-[#1C1917] dark:text-[#FAF8F5]">{item.title}</p>
              <p className="mt-0.5 truncate text-[0.68rem] text-[#78716C]">{item.caption}</p>
              <div className="mt-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopy(item.url)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[#E7E2DA] py-1 text-[0.65rem] font-semibold hover:border-[#9A3412] hover:text-[#9A3412] dark:border-[#2E2723]"
                >
                  <Copy className="size-3" /> Copy URL
                </button>
                <button
                  type="button"
                  aria-label={`Preview ${item.title}`}
                  onClick={() => setPreviewItem({ title: item.title, url: item.url, caption: item.caption })}
                  className="rounded-full border border-[#E7E2DA] p-1.5 text-[#78716C] hover:border-[#9A3412] hover:text-[#9A3412] dark:border-[#2E2723]"
                >
                  <Eye className="size-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.title}`}
                  disabled={deletingId === item.id}
                  onClick={() => void handleDelete(item)}
                  className="rounded-full border border-[#E7E2DA] p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-[#2E2723]"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="max-w-2xl overflow-hidden rounded-3xl bg-white p-4 dark:bg-[#1E1916]"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={previewItem.url} alt={previewItem.title} className="max-h-[70vh] w-full rounded-2xl object-contain" />
            <div className="mt-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-base font-bold">{previewItem.title}</p>
                <p className="text-xs text-[#78716C]">{previewItem.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-full bg-[#9A3412] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

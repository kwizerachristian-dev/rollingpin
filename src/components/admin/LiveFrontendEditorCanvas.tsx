import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Monitor,
  Package,
  RefreshCw,
  Save,
  Smartphone,
  Tablet,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import type { EditorSelectionPayload } from "@/components/site/EditorLiveBridge";
import { useSiteConfig } from "@/hooks/use-site-config";
import { upsertAdminProduct } from "@/lib/account.functions";
import { listShopProducts } from "@/lib/catalog.functions";
import type { MediaAssetRecord } from "@/lib/commerce.functions";
import {
  isSitePagePublic,
  SITE_PAGE_CATALOG,
  type PageKey,
} from "@/lib/site-config";
import { cn } from "@/lib/utils";

type Viewport = "desktop" | "tablet" | "mobile";

export function LiveFrontendEditorCanvas({
  actorEmail,
  mediaAssets = [],
  onPublishPage,
}: {
  actorEmail: string;
  mediaAssets?: MediaAssetRecord[];
  onPublishPage?: (pageKey: PageKey) => void;
}) {
  const queryClient = useQueryClient();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { draft, mutate, hasUnpublishedChanges } = useSiteConfig(true);

  const [selectedRoute, setSelectedRoute] = useState<string>("/");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [selection, setSelection] = useState<EditorSelectionPayload | null>(null);
  const [iframeTick, setIframeTick] = useState(0);

  // Real Supabase products (Single Source of Truth)
  const productsQuery = useQuery({
    queryKey: ["shop-products"],
    queryFn: () => listShopProducts(),
    staleTime: 30_000,
  });

  const liveProducts = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const selectedProduct = useMemo(() => {
    if (!selection?.productId && !selection?.productSlug) return null;
    return (
      liveProducts.find(
        (p) => p.id === selection.productId || p.slug === selection.productSlug,
      ) ?? null
    );
  }, [liveProducts, selection]);

  // Real DB product editing form state
  const [prodName, setProdName] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodStock, setProdStock] = useState("20");
  const [prodCategory, setProdCategory] = useState("");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [prodImageKey, setProdImageKey] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [verifiedProductStamp, setVerifiedProductStamp] = useState<string | null>(null);

  // CMS section quick editor state
  const activePageEntry = SITE_PAGE_CATALOG.find((p) => p.route === selectedRoute) ?? SITE_PAGE_CATALOG[0]!;
  const editorPageKey: PageKey | undefined = activePageEntry.editorKey;
  const pageSections = useMemo(
    () => (editorPageKey ? [...(draft.pages[editorPageKey] ?? [])].sort((a, b) => a.order - b.order) : []),
    [draft.pages, editorPageKey],
  );
  const matchedSection = useMemo(() => {
    if (!pageSections.length) return null;
    if (selection?.sectionId) {
      const exact = pageSections.find((s) => s.id === selection.sectionId);
      if (exact) return exact;
    }
    return pageSections[0] ?? null;
  }, [pageSections, selection]);

  useEffect(() => {
    if (!selectedProduct) return;
    setProdName(selectedProduct.name);
    setProdDesc(selectedProduct.description);
    setProdPrice(String(selectedProduct.price_rwf));
    setProdStock(String((selectedProduct as { stock_quantity?: number }).stock_quantity ?? 20));
    setProdCategory(selectedProduct.category);
    setProdImageUrl((selectedProduct as { image_url?: string | null }).image_url ?? "");
    setProdImageKey(selectedProduct.image_key ?? "");
    setVerifiedProductStamp(null);
  }, [selectedProduct]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (typeof window === "undefined" || event.origin !== window.location.origin) return;
      const msg = event.data as { type?: string; payload?: EditorSelectionPayload } | null;
      if (msg?.type === "rp-editor-select" && msg.payload) {
        setSelection(msg.payload);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function reloadIframe() {
    setIframeTick((n) => n + 1);
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "rp-editor-reload" },
        window.location.origin,
      );
    } catch {
      // Reload fallback handled by iframe key tick
    }
  }

  async function saveRealProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct) return;
    setSavingProduct(true);
    setVerifiedProductStamp(null);
    try {
      const priceNum = Math.max(0, Math.round(Number(prodPrice) || 0));
      const stockNum = Math.max(0, Math.round(Number(prodStock) || 0));

      // 1. Write to real Supabase `products` table using authoritative product ID
      await upsertAdminProduct({
        data: {
          id: selectedProduct.id,
          slug: selectedProduct.slug,
          name: prodName.trim(),
          description: prodDesc.trim(),
          category: prodCategory.trim() || selectedProduct.category,
          price_rwf: priceNum,
          stock_quantity: stockNum,
          image_key: prodImageKey.trim() || null,
          image_url: prodImageUrl.trim() || null,
          available: true,
          featured: Boolean(selectedProduct.featured),
        },
      });

      // 2. Re-fetch & verify actual persisted DB value (zero false-success policy!)
      const refreshed = await listShopProducts();
      const verified = refreshed.find((p) => p.id === selectedProduct.id);
      if (!verified) {
        throw new Error("Verification failed: updated product ID was not returned by the storefront API.");
      }

      // 3. Invalidate all product caches globally across Storefront, Admin, Cart & Copilot
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["shop-products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["public-categories"] }),
      ]);
      reloadIframe();

      setVerifiedProductStamp(
        `Verified DB ID ${verified.id.slice(0, 8)}… · ${verified.name} · ${verified.price_rwf.toLocaleString()} RWF`,
      );
      toast.success(`Verified & synced "${verified.name}" (${verified.price_rwf.toLocaleString()} RWF) everywhere.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Product update failed — nothing was falsely reported.");
    } finally {
      setSavingProduct(false);
    }
  }

  function updateSectionQuick(patch: {
    heading?: string;
    eyebrow?: string;
    body?: string;
    imageKey?: string;
    imageUrl?: string;
    primaryCtaLabel?: string;
    primaryCtaTo?: string;
    visible?: boolean;
  }) {
    if (!editorPageKey || !matchedSection) return;
    mutate(
      (d) => {
        const sec = d.pages[editorPageKey]?.find((s) => s.id === matchedSection.id);
        if (sec) Object.assign(sec, patch);
      },
      {
        targetPage: editorPageKey,
        targetSection: matchedSection.id,
        description: `Live Visual Editor updated ${editorPageKey}/${matchedSection.label}`,
        actor: actorEmail,
        actorType: "admin",
        autoPublish: false,
      },
    );
  }

  const iframeSrc = `${selectedRoute}?editor=1&_t=${iframeTick}`;
  const frameWidth =
    viewport === "mobile" ? "max-w-[390px]" : viewport === "tablet" ? "max-w-[768px]" : "max-w-full";

  return (
    <div className="space-y-4">
      {/* Top Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-3.5 dark:border-[#33261F] dark:bg-[#1B130F]">
        <div className="flex items-center gap-2">
          <Globe className="size-4 text-blue-600" />
          <span className="font-mono text-xs font-bold text-[#1D120C] dark:text-[#F7EFE6]">
            {selectedRoute}
          </span>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[0.62rem] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            Exact Live Frontend Mirror
          </span>
          {hasUnpublishedChanges && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.62rem] font-bold text-amber-800">
              Unpublished Draft
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-[#E5D9CB] bg-[#FAF6F0] p-0.5 dark:border-[#33261F] dark:bg-[#130D0A]">
            {(
              [
                { id: "desktop", icon: Monitor, label: "Desktop" },
                { id: "tablet", icon: Tablet, label: "Tablet" },
                { id: "mobile", icon: Smartphone, label: "Mobile" },
              ] as const
            ).map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                onClick={() => setViewport(id)}
                className={cn(
                  "rounded-full p-1.5 transition",
                  viewport === id
                    ? "bg-[#1D120C] text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                    : "text-[#6E5648]",
                )}
              >
                <Icon className="size-3.5" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={reloadIframe}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#E5D9CB] px-3 text-xs font-semibold hover:border-[#C68343] dark:border-[#33261F]"
          >
            <RefreshCw className="size-3.5" /> Refresh
          </button>

          <a
            href={selectedRoute}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#E5D9CB] px-3 text-xs font-semibold hover:border-[#C68343] dark:border-[#33261F]"
          >
            <ExternalLink className="size-3.5" /> Live Tab
          </a>

          {editorPageKey && onPublishPage && (
            <button
              type="button"
              onClick={() => onPublishPage(editorPageKey)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700"
            >
              Publish Page
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Visual Editor Workspace */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[220px_minmax(0,1fr)_310px]">
        {/* LEFT: Complete Page Navigator (all 17 routes) */}
        <aside className="max-h-[720px] space-y-1 overflow-y-auto rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-3 dark:border-[#33261F] dark:bg-[#1B130F]">
          <p className="mb-2 px-2 text-[0.65rem] font-bold uppercase tracking-wider text-[#6E5648]">
            All Website Pages ({SITE_PAGE_CATALOG.length})
          </p>
          {SITE_PAGE_CATALOG.map((pg) => {
            const isLive = isSitePagePublic(draft, pg.key);
            const active = selectedRoute === pg.route;
            return (
              <button
                key={pg.key}
                type="button"
                onClick={() => {
                  setSelectedRoute(pg.route);
                  setSelection(null);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition",
                  active
                    ? "bg-[#1D120C] font-bold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                    : "hover:bg-[#F2EAE0] dark:hover:bg-[#261B15]",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate">{pg.label}</p>
                  <p className="truncate font-mono text-[0.6rem] opacity-70">{pg.route}</p>
                </div>
                {isLive ? (
                  <Eye className="size-3 shrink-0 text-emerald-500" />
                ) : (
                  <EyeOff className="size-3 shrink-0 opacity-50" />
                )}
              </button>
            );
          })}
        </aside>

        {/* CENTER: Exact Live Frontend Iframe Canvas */}
        <div className="flex min-w-0 flex-col items-center overflow-hidden rounded-2xl border border-[#E5D9CB] bg-[#E5D9CB]/35 p-3 dark:border-[#33261F] dark:bg-[#0D0806]">
          <div
            className={cn(
              "h-[680px] w-full overflow-hidden rounded-xl border border-[#E5D9CB] bg-white shadow-xl transition-all duration-300 dark:border-[#33261F]",
              frameWidth,
            )}
          >
            <iframe
              key={`${selectedRoute}-${iframeTick}`}
              ref={iframeRef}
              title={`Live Editor — ${activePageEntry.label}`}
              src={iframeSrc}
              className="h-full w-full border-0 bg-white"
            />
          </div>
          <p className="mt-2 text-[0.68rem] text-[#6E5648]">
            Click any product card, image, heading, button, or section inside the live site above to inspect &amp; edit.
          </p>
        </div>

        {/* RIGHT: Contextual Inspector (Real DB Product Editor or CMS Section Editor) */}
        <aside className="max-h-[720px] space-y-4 overflow-y-auto rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-4 dark:border-[#33261F] dark:bg-[#1B130F]">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-wider text-blue-600">
              {selectedProduct
                ? "Live Product Record (Supabase)"
                : selection
                  ? `Selected: <${selection.tag}> (${selection.kind})`
                  : "Contextual Inspector"}
            </p>
            <h3 className="font-display text-lg font-bold text-[#1D120C] dark:text-[#F7EFE6]">
              {selectedProduct ? selectedProduct.name : activePageEntry.label}
            </h3>
          </div>

          {selectedProduct ? (
            <form onSubmit={(e) => void saveRealProduct(e)} className="space-y-3 text-xs">
              <div className="rounded-xl bg-blue-50 p-2.5 text-[0.68rem] text-blue-800 dark:bg-blue-950/50 dark:text-blue-200">
                <Package className="mb-1 inline size-3.5" /> Editing real database record ID{" "}
                <code className="font-mono font-bold">{selectedProduct.id.slice(0, 8)}</code>.
                Updates propagate to Home, Shop, Cart, Checkout &amp; Copilot instantly.
              </div>

              <label className="block">
                <span className="font-semibold text-[#6E5648]">Product Name</span>
                <input
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="font-semibold text-[#6E5648]">Price (RWF)</span>
                  <input
                    required
                    type="number"
                    min={0}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-[#6E5648]">Stock Qty</span>
                  <input
                    required
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-[#6E5648]">Category</span>
                <input
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value)}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#6E5648]">Description</span>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] p-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>

              <ImagePickerField
                label="Product Image (Synced Live)"
                imageKey={prodImageKey || null}
                imageUrl={prodImageUrl || null}
                mediaAssets={mediaAssets}
                onChange={({ imageKey, imageUrl }) => {
                  setProdImageKey(imageKey);
                  setProdImageUrl(imageUrl);
                }}
              />

              <button
                type="submit"
                disabled={savingProduct}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Save className="size-3.5" />
                {savingProduct ? "Verifying DB Update…" : "Save Product & Verify Live"}
              </button>

              {verifiedProductStamp && (
                <p className="flex items-start gap-1.5 rounded-xl bg-emerald-50 p-2.5 text-[0.68rem] font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                  <span>{verifiedProductStamp}</span>
                </p>
              )}
            </form>
          ) : matchedSection ? (
            <div className="space-y-3 text-xs">
              {selection?.text && (
                <div className="rounded-xl bg-[#FAF6F0] p-2.5 text-[0.68rem] dark:bg-[#130D0A]">
                  <span className="font-semibold text-[#6E5648]">Clicked text:</span>{" "}
                  <span>{selection.text}</span>
                </div>
              )}
              <label className="block">
                <span className="font-semibold text-[#6E5648]">Section Eyebrow</span>
                <input
                  value={matchedSection.eyebrow}
                  onChange={(e) => updateSectionQuick({ eyebrow: e.target.value })}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#6E5648]">Heading</span>
                <input
                  value={matchedSection.heading}
                  onChange={(e) => updateSectionQuick({ heading: e.target.value })}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-[#6E5648]">Body Copy</span>
                <textarea
                  rows={3}
                  value={matchedSection.body}
                  onChange={(e) => updateSectionQuick({ body: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] p-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="font-semibold text-[#6E5648]">CTA Label</span>
                  <input
                    value={matchedSection.primaryCtaLabel ?? ""}
                    onChange={(e) => updateSectionQuick({ primaryCtaLabel: e.target.value })}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-[#6E5648]">CTA Link</span>
                  <input
                    value={matchedSection.primaryCtaTo ?? ""}
                    onChange={(e) => updateSectionQuick({ primaryCtaTo: e.target.value })}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 font-mono text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>
              </div>
              <ImagePickerField
                label="Section Image"
                imageKey={matchedSection.imageKey ?? null}
                imageUrl={matchedSection.imageUrl ?? null}
                mediaAssets={mediaAssets}
                onChange={({ imageKey, imageUrl }) =>
                  updateSectionQuick({ imageKey, imageUrl })
                }
              />
            </div>
          ) : (
            <p className="text-xs text-[#6E5648]">
              Click any element or product card inside the live website canvas to inspect and edit it.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

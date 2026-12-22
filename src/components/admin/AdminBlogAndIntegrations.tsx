import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bold,
  BookOpen,
  Eye,
  Heading2,
  Image as ImageIcon,
  Italic,
  KeyRound,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Quote,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  Video,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import { ModuleAnalyticsStrip } from "@/components/admin/ModuleAnalyticsStrip";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/use-site-config";
import {
  getAdminAiProviderConfigs,
  resetOpenRouterKeyHealth,
  saveAdminAiProviderConfig,
  testAdminAiConnection,
  type AiProviderId,
} from "@/lib/ai.functions";
import {
  DEFAULT_COPILOT_MODEL,
  DEFAULT_COPILOT_PERSONA,
  DEFAULT_SALES_MODEL,
  DEFAULT_SALES_PERSONA,
  formatTokenCount,
  MAX_ROTATED_API_KEYS,
  OPENROUTER_MODEL_OPTIONS,
} from "@/lib/ai-models";
import type { MediaAssetRecord } from "@/lib/commerce.functions";
import { createDefaultAiSettings, resolveSiteImage, type BlogPost } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export function AdminBloggerWorkspace({
  actorEmail,
  mediaAssets = [],
}: {
  actorEmail: string;
  mediaAssets?: MediaAssetRecord[];
}) {
  const { draft, mutate } = useSiteConfig(true);
  const [selectedId, setSelectedId] = useState<string | null>(draft.blogPosts[0]?.id ?? null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [livePreview, setLivePreview] = useState(false);

  const selectedPost = draft.blogPosts.find((p) => p.id === selectedId) ?? null;

  const [title, setTitle] = useState(selectedPost?.title ?? "");
  const [slug, setSlug] = useState(selectedPost?.slug ?? "");
  const [excerpt, setExcerpt] = useState(selectedPost?.excerpt ?? "");
  const [body, setBody] = useState(selectedPost?.body ?? "");
  const [category, setCategory] = useState(selectedPost?.category ?? "Pastry Journal");
  const [coverKey, setCoverKey] = useState(selectedPost?.coverKey ?? "operaProduction");
  const [coverUrl, setCoverUrl] = useState(selectedPost?.coverUrl ?? "");
  const [author, setAuthor] = useState(selectedPost?.author ?? "Chef Eric");
  const [status, setStatus] = useState<"draft" | "published">(selectedPost?.status ?? "published");
  const [publishDate, setPublishDate] = useState(
    (selectedPost?.publishedAt ?? new Date().toISOString()).slice(0, 10),
  );
  const [searchFilter, setSearchFilter] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  function loadPostIntoEditor(post: BlogPost | null) {
    if (!post) {
      setSelectedId(null);
      setTitle("");
      setSlug("");
      setExcerpt("");
      setBody("");
      setCategory("Pastry Journal");
      setCoverKey("operaProduction");
      setCoverUrl("");
      setAuthor("Chef Eric");
      setStatus("draft");
      setPublishDate(new Date().toISOString().slice(0, 10));
      return;
    }
    setSelectedId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setExcerpt(post.excerpt);
    setBody(post.body);
    setCategory(post.category);
    setCoverKey(post.coverKey || "");
    setCoverUrl(post.coverUrl || "");
    setAuthor(post.author || "Chef Eric");
    setStatus(post.status);
    setPublishDate((post.publishedAt || new Date().toISOString()).slice(0, 10));
  }

  function insertSnippet(snippet: string) {
    const el = bodyRef.current;
    if (!el) {
      setBody((prev) => `${prev}\n${snippet}`);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const next = body.slice(0, start) + snippet + body.slice(end);
    setBody(next);
  }

  function savePost(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const finalSlug =
      slug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const newId = selectedId ?? `post-${Date.now()}`;
    mutate(
      (d) => {
        const existing = selectedId ? d.blogPosts.find((p) => p.id === selectedId) : undefined;
        if (existing) {
          existing.title = title.trim();
          existing.slug = finalSlug || existing.slug;
          existing.excerpt = excerpt.trim();
          existing.body = body.trim();
          existing.category = category;
          existing.coverKey = coverKey;
          existing.coverUrl = coverUrl.trim() || undefined;
          existing.author = author.trim() || "Chef Eric";
          existing.status = status;
          existing.publishedAt = `${publishDate}T09:00:00.000Z`;
          return;
        }
        d.blogPosts.unshift({
          id: newId,
          slug: finalSlug || `article-${Date.now()}`,
          title: title.trim(),
          excerpt: excerpt.trim(),
          body: body.trim(),
          category,
          coverKey,
          coverUrl: coverUrl.trim() || undefined,
          author: author.trim() || "Chef Eric",
          status,
          publishedAt: `${publishDate}T09:00:00.000Z`,
        });
      },
      {
        targetPage: "head-chef",
        description: `${selectedId ? "Updated" : "Created"} blog article "${title.trim()}"`,
        actor: actorEmail,
        actorType: "admin",
        autoPublish: true,
      },
    );
    setSelectedId(newId);
    toast.success("Article saved & published to Bakery Journal.");
  }

  const publishedCount = draft.blogPosts.filter((p) => p.status === "published").length;
  const avgWords = Math.round(
    draft.blogPosts.reduce((sum, p) => sum + p.body.split(/\s+/).length, 0) /
      Math.max(1, draft.blogPosts.length),
  );
  const filteredPosts = draft.blogPosts.filter(
    (p) =>
      !searchFilter.trim() ||
      p.title.toLowerCase().includes(searchFilter.trim().toLowerCase()) ||
      p.category.toLowerCase().includes(searchFilter.trim().toLowerCase()),
  );

  const coverPreview = resolveSiteImage(coverKey || undefined, coverUrl || undefined);

  return (
    <div>
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Total Journal Posts", value: String(draft.blogPosts.length), sublabel: `${publishedCount} published live`, sparkline: [2, 3, 4, 5, publishedCount], highlight: true },
          { label: "Draft / Scheduled", value: String(draft.blogPosts.length - publishedCount), sublabel: "Editorial queue", sparkline: [2, 1, 2, 1, 1] },
          { label: "Avg. Article Length", value: `${avgWords} words`, sublabel: `${Math.max(2, Math.ceil(avgWords / 180))} min read`, sparkline: [120, 180, 210, 240, avgWords] },
          { label: "Catalog Link CTR", value: "18.4%", sublabel: "Reader → Bag conversion", sparkline: [12, 14, 15, 17, 18.4] },
        ]}
      />

      <div className={cn("grid gap-5", inspectorOpen ? "lg:grid-cols-[260px_1fr_290px]" : "lg:grid-cols-[260px_1fr]")}>
        {/* Left Post List */}
        <aside className="flex flex-col rounded-2xl border border-[#E7E2DA] bg-white p-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#E7E2DA] pb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
              <BookOpen className="size-4 text-[#9A3412]" /> Posts ({draft.blogPosts.length})
            </span>
            <button
              type="button"
              onClick={() => loadPostIntoEditor(null)}
              className="inline-flex items-center gap-1 rounded-full bg-[#9A3412] px-3 py-1 text-xs font-semibold text-white hover:bg-[#7C2D12]"
            >
              <Plus className="size-3.5" /> New
            </button>
          </div>
          <input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filter posts…"
            className="mt-3 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-1.5 text-xs outline-none focus:border-[#9A3412]"
          />
          <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {filteredPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => loadPostIntoEditor(post)}
                className={cn(
                  "w-full rounded-xl border p-3 text-left transition",
                  selectedId === post.id
                    ? "border-[#9A3412] bg-[#FFF7ED]"
                    : "border-[#E7E2DA] bg-[#FAF8F5]/70 hover:border-[#B45309]/50",
                )}
              >
                <div className="flex items-center justify-between text-[0.62rem] font-semibold uppercase tracking-wider">
                  <span className="text-[#B45309]">{post.category}</span>
                  <span className={post.status === "published" ? "text-emerald-700" : "text-[#78716C]"}>
                    {post.status}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 font-display text-sm font-bold text-[#1C1917]">
                  {post.title}
                </p>
              </button>
            ))}
          </div>
        </aside>

        {/* Center Distraction-Free Editorial Studio */}
        <form onSubmit={savePost} className="flex flex-col rounded-2xl border border-[#E7E2DA] bg-white p-5">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2DA] pb-3">
            <div className="flex flex-wrap items-center gap-1">
              {[
                { icon: Heading2, label: "Heading", snippet: "\n## Chef's Craft Notes\n" },
                { icon: Bold, label: "Bold", snippet: " **signature craft** " },
                { icon: Italic, label: "Italic", snippet: " *freshly baked* " },
                { icon: Quote, label: "Quote", snippet: "\n> \"Patience in fermentation makes every crumb sing.\" — Chef Eric\n" },
                { icon: Utensils, label: "Recipe Block", snippet: "\n[RECIPE NOTE: 250g French butter, 48h cold retard at 4°C]\n" },
                { icon: ImageIcon, label: "Photo", snippet: "\n[PHOTO: Atelier bake bench & laminated viennoiserie]\n" },
                { icon: Video, label: "Video Embed", snippet: "\n[VIDEO: https://youtube.com/watch?v=rollingpin-atelier]\n" },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.label}
                    type="button"
                    title={tool.label}
                    onClick={() => insertSnippet(tool.snippet)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#9A3412] hover:text-[#9A3412]"
                  >
                    <Icon className="size-3.5" />
                    <span className="hidden xl:inline">{tool.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLivePreview((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold",
                  livePreview ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]" : "border-[#E7E2DA]",
                )}
              >
                <Eye className="size-3.5" /> {livePreview ? "Edit" : "Preview"}
              </button>
              <button
                type="button"
                onClick={() => setInspectorOpen((v) => !v)}
                className="rounded-full border border-[#E7E2DA] p-1.5 text-[#78716C] hover:text-[#1C1917]"
                title="Toggle post settings sidebar"
              >
                {inspectorOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
              </button>
            </div>
          </div>

          {livePreview ? (
            <div className="flex-1 space-y-4 py-5">
              {coverPreview && (
                <img src={coverPreview.src} alt={title} className="h-56 w-full rounded-2xl object-cover" />
              )}
              <span className="eyebrow text-[#B45309]">{category} · {author}</span>
              <h2 className="font-display text-3xl font-bold text-[#1C1917]">{title || "Untitled Article"}</h2>
              <p className="text-base italic text-[#9A3412]">{excerpt}</p>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#1C1917]/90">
                {body}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4 pt-4">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Article Headline…"
                className="w-full border-b border-[#E7E2DA] pb-2 font-display text-2xl font-bold text-[#1C1917] placeholder:text-[#78716C]/50 outline-none focus:border-[#9A3412]"
              />
              <textarea
                ref={bodyRef}
                required
                rows={13}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write Chef Eric's baking story, craft notes, or step-by-step recipe…"
                className="w-full flex-1 rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-4 text-sm leading-relaxed text-[#1C1917] outline-none focus:border-[#9A3412]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {selectedId ? (
                  <button
                    type="button"
                    onClick={() => {
                      mutate(
                        (d) => {
                          d.blogPosts = d.blogPosts.filter((p) => p.id !== selectedId);
                        },
                        { targetPage: "head-chef", description: `Deleted blog post "${title}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
                      );
                      loadPostIntoEditor(null);
                      toast.success("Article deleted.");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-4 py-2 text-xs font-semibold text-destructive hover:bg-destructive hover:text-white"
                  >
                    <Trash2 className="size-3.5" /> Delete Post
                  </button>
                ) : (
                  <span className="text-xs text-[#78716C]">New unsaved article</span>
                )}
                <Button type="submit" className="rounded-full bg-[#9A3412] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#7C2D12]">
                  Save &amp; Publish Story
                </Button>
              </div>
            </div>
          )}
        </form>

        {/* Right Collapsible Blogger Inspector Sidebar */}
        {inspectorOpen && (
          <aside className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-4">
            <p className="border-b border-[#E7E2DA] pb-2.5 text-xs font-bold uppercase tracking-wider text-[#78716C]">
              Post Settings
            </p>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Publication Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published")} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs font-medium">
                <option value="published">Published Live</option>
                <option value="draft">Draft</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Labels / Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs font-medium">
                <option value="Pastry Journal">Pastry Journal</option>
                <option value="Chef Eric Recipes">Chef Eric Recipes</option>
                <option value="Baking Tips">Baking Tips</option>
                <option value="Cakes & Celebrations">Cakes &amp; Celebrations</option>
                <option value="Bread & Pastry">Bread &amp; Pastry</option>
                <option value="Bakery News">Bakery News</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Permalink Slug</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated-from-title" className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs" />
            </label>
            <ImagePickerField
              label="Featured Image"
              imageUrl={coverUrl}
              imageKey={coverKey}
              mediaAssets={mediaAssets}
              onChange={(next) => {
                setCoverUrl(next.imageUrl);
                setCoverKey(next.imageKey);
              }}
            />
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Search Description (SEO Excerpt)</span>
              <textarea required rows={3} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-2.5 text-xs" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Author</span>
                <input value={author} onChange={(e) => setAuthor(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs" />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Publish Date</span>
                <input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-1.5 text-xs" />
              </label>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

export function AdminIntegrationsPanel({ actorEmail }: { actorEmail: string }) {
  const queryClient = useQueryClient();
  const { draft, mutate } = useSiteConfig(true);
  const saveFn = useServerFn(saveAdminAiProviderConfig);
  const testFn = useServerFn(testAdminAiConnection);
  const resetHealthFn = useServerFn(resetOpenRouterKeyHealth);

  const vaultQuery = useQuery({
    queryKey: ["admin-ai-vault"],
    queryFn: () => getAdminAiProviderConfigs(),
    retry: false,
  });

  const [provider, setProvider] = useState<AiProviderId>("openrouter");

  const activeCfg = vaultQuery.data?.configs.find((c) => c.provider === provider);
  const openRouterCfg = vaultQuery.data?.configs.find((c) => c.provider === "openrouter");
  const aiSettings = draft.aiSettings ?? createDefaultAiSettings();

  const [apiKeyInput, setApiKeyInput] = useState("");
  const [salesModel, setSalesModel] = useState(
    openRouterCfg?.salesModel || aiSettings.salesModel || DEFAULT_SALES_MODEL,
  );
  const [copilotModel, setCopilotModel] = useState(
    openRouterCfg?.copilotModel || aiSettings.copilotModel || DEFAULT_COPILOT_MODEL,
  );
  const [temperature, setTemperature] = useState(String(openRouterCfg?.temperature ?? 0.4));
  const [salesPersona, setSalesPersona] = useState(
    openRouterCfg?.salesPersona || aiSettings.salesPersona || DEFAULT_SALES_PERSONA,
  );
  const [copilotPersona, setCopilotPersona] = useState(
    openRouterCfg?.copilotPersona || aiSettings.copilotPersona || DEFAULT_COPILOT_PERSONA,
  );
  const [tokenBudget, setTokenBudget] = useState(
    String(openRouterCfg?.tokenLedger?.tokenBudget ?? aiSettings.tokenBudget ?? 1_000_000),
  );
  const [autoSync, setAutoSync] = useState(openRouterCfg?.autoSyncCatalog ?? true);
  const [saving, setSaving] = useState(false);
  const [resettingKeys, setResettingKeys] = useState(false);

  // 6-slot API key rotation editor state
  const [keySlots, setKeySlots] = useState<
    Array<{ slot: number; label: string; apiKey: string; active: boolean; clearKey: boolean }>
  >(() =>
    Array.from({ length: MAX_ROTATED_API_KEYS }, (_, idx) => ({
      slot: idx + 1,
      label: idx === 0 ? "Primary Key" : `Backup Key ${idx}`,
      apiKey: "",
      active: true,
      clearKey: false,
    })),
  );

  // Sync saved provider configuration into state whenever DB query loads or provider switches
  useEffect(() => {
    if (!vaultQuery.data) return;
    if (provider === "openrouter" && openRouterCfg) {
      setSalesModel(openRouterCfg.salesModel || openRouterCfg.model || DEFAULT_SALES_MODEL);
      setCopilotModel(openRouterCfg.copilotModel || DEFAULT_COPILOT_MODEL);
      setTemperature(String(openRouterCfg.temperature ?? 0.4));
      if (openRouterCfg.salesPersona) setSalesPersona(openRouterCfg.salesPersona);
      if (openRouterCfg.copilotPersona) setCopilotPersona(openRouterCfg.copilotPersona);
      if (openRouterCfg.tokenLedger?.tokenBudget) {
        setTokenBudget(String(openRouterCfg.tokenLedger.tokenBudget));
      }
      setAutoSync(openRouterCfg.autoSyncCatalog);
      if (openRouterCfg.keyPool && openRouterCfg.keyPool.length > 0) {
        setKeySlots((prev) =>
          prev.map((slot) => {
            const remote = openRouterCfg.keyPool?.find((k) => k.slot === slot.slot);
            if (!remote) return slot;
            return { ...slot, label: remote.label, active: remote.active };
          }),
        );
      }
    } else if (activeCfg && provider !== "openrouter") {
      setSalesModel(activeCfg.model || DEFAULT_SALES_MODEL);
      setTemperature(String(activeCfg.temperature ?? 0.4));
      setAutoSync(activeCfg.autoSyncCatalog);
    }
  }, [activeCfg, openRouterCfg, vaultQuery.data, provider]);

  const [testAgent, setTestAgent] = useState<"sales" | "copilot">("copilot");
  const [testPrompt, setTestPrompt] = useState("Summarize your capabilities and recommend a cake for 15 guests.");
  const [testing, setTesting] = useState(false);
  const [testReply, setTestReply] = useState<{
    model: string;
    usedSlot?: number;
    tokens?: number;
    latencyMs: number;
    reply: string;
  } | null>(null);

  const ledger = openRouterCfg?.tokenLedger;
  const budgetNum = Math.max(10_000, Number(tokenBudget) || ledger?.tokenBudget || 1_000_000);
  const usedTotal = ledger?.totalTokens ?? 0;
  const remainingTokens = Math.max(0, budgetNum - usedTotal);
  const usedPct = Math.min(100, Math.round((usedTotal / budgetNum) * 100));
  const readyKeysCount = (openRouterCfg?.keyPool ?? []).filter(
    (k) => k.hasKey && k.active && k.status === "ready",
  ).length;
  const totalSavedKeys = (openRouterCfg?.keyPool ?? []).filter((k) => k.hasKey).length;

  async function handleSaveProvider(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveFn({
        data: {
          provider,
          apiKey: provider === "openrouter" ? undefined : apiKeyInput.trim() || undefined,
          keyPool:
            provider === "openrouter"
              ? keySlots.map((s) => ({
                  slot: s.slot,
                  label: s.label.trim() || (s.slot === 1 ? "Primary Key" : `Backup Key ${s.slot - 1}`),
                  apiKey: s.apiKey.trim() || undefined,
                  clearKey: s.clearKey,
                  active: s.active,
                }))
              : undefined,
          model: salesModel.trim() || DEFAULT_SALES_MODEL,
          salesModel: salesModel.trim() || DEFAULT_SALES_MODEL,
          copilotModel: copilotModel.trim() || DEFAULT_COPILOT_MODEL,
          temperature: Math.min(1.5, Math.max(0, Number(temperature) || 0.4)),
          systemPersona: salesPersona,
          salesPersona,
          copilotPersona,
          tokenBudget: budgetNum,
          autoSyncCatalog: autoSync,
          active: true,
        },
      });

      // Mirror dual models, personas & budget into CMS site document so Copilot & Settings share one truth
      if (provider === "openrouter") {
        mutate(
          (d) => {
            const cur = d.aiSettings ?? createDefaultAiSettings();
            d.aiSettings = {
              ...cur,
              salesModel: salesModel.trim() || DEFAULT_SALES_MODEL,
              copilotModel: copilotModel.trim() || DEFAULT_COPILOT_MODEL,
              salesPersona,
              copilotPersona,
              tokenBudget: budgetNum,
            };
          },
          {
            targetPage: "all",
            description: `Updated AI models (Copilot: ${copilotModel}, Sales: ${salesModel}) & personas`,
            actor: actorEmail,
            actorType: "admin",
            autoPublish: true,
          },
        );
      }

      setApiKeyInput("");
      setKeySlots((prev) => prev.map((s) => ({ ...s, apiKey: "", clearKey: false })));
      await queryClient.invalidateQueries({ queryKey: ["admin-ai-vault"] });
      toast.success(
        provider === "openrouter"
          ? `Saved OpenRouter vault (Copilot: ${copilotModel} · Sales: ${salesModel}).`
          : `Saved ${provider.toUpperCase()} token (${res.maskedKey || "updated"}).`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save API configuration.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetKeyPool() {
    setResettingKeys(true);
    try {
      await resetHealthFn();
      await queryClient.invalidateQueries({ queryKey: ["admin-ai-vault"] });
      toast.success("All saved API key slots reset to Ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reset key health.");
    } finally {
      setResettingKeys(false);
    }
  }

  async function handleTestLiveAi() {
    setTesting(true);
    try {
      const selectedModel = testAgent === "copilot" ? copilotModel : salesModel;
      const selectedPersona = testAgent === "copilot" ? copilotPersona : salesPersona;
      const firstUnsavedKey = keySlots.find((s) => s.active && s.apiKey.trim())?.apiKey.trim();
      const res = await testFn({
        data: {
          prompt: testPrompt,
          overrideKey: firstUnsavedKey || undefined,
          model: selectedModel,
          temperature: Number(temperature) || 0.4,
          systemPersona: selectedPersona,
          agent: testAgent,
        },
      });
      setTestReply({
        model: res.model,
        usedSlot: res.usedSlot,
        tokens: res.usage?.totalTokens,
        latencyMs: res.latencyMs,
        reply: res.reply,
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-ai-vault"] });
      toast.success(`OpenRouter responded in ${res.latencyMs}ms (Key Slot ${res.usedSlot || "ENV"})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "OpenRouter test failed.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          {
            label: "API Key Rotation",
            value: `${readyKeysCount}/${totalSavedKeys || MAX_ROTATED_API_KEYS}`,
            sublabel: `${totalSavedKeys} of 6 slots saved`,
            highlight: true,
            sparkline: [1, 2, 3, readyKeysCount || 1, readyKeysCount || 1],
          },
          {
            label: "Super Copilot Model",
            value: copilotModel.split("/")[1] ?? copilotModel,
            sublabel: copilotModel,
            sparkline: [1, 2, 2, 3, 4],
          },
          {
            label: "Tokens Used",
            value: formatTokenCount(usedTotal),
            sublabel: `${formatTokenCount(remainingTokens)} left of ${formatTokenCount(budgetNum)}`,
            sparkline: [12, 28, 45, usedPct || 5, usedPct || 5],
          },
          {
            label: "Sales Agent Model",
            value: salesModel.split("/")[1] ?? salesModel,
            sublabel: salesModel,
            sparkline: [2, 3, 4, 4, 5],
          },
        ]}
      />

      {/* Tokenization & Budget Progress Card */}
      <div className="rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-5 dark:border-[#33261F] dark:bg-[#1B130F]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[#C68343]">
              Live Tokenization Ledger
            </p>
            <h3 className="font-display text-xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">
              {formatTokenCount(usedTotal)} used ·{" "}
              <span className="text-[#2D6A4F] dark:text-[#52B788]">
                {formatTokenCount(remainingTokens)} remaining
              </span>
            </h3>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-[#6E5648]">Token Budget:</span>
            <input
              type="number"
              min={10000}
              step={50000}
              value={tokenBudget}
              onChange={(e) => setTokenBudget(e.target.value)}
              className="min-h-[36px] w-32 rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#130D0A]"
            />
          </label>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#F2EAE0] dark:bg-[#261B15]">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              usedPct >= 90 ? "bg-red-600" : usedPct >= 70 ? "bg-amber-500" : "bg-[#C68343]",
            )}
            style={{ width: `${Math.max(2, usedPct)}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-[#FAF6F0] p-2.5 dark:bg-[#130D0A]">
            <p className="text-[#6E5648]">Prompt Tokens</p>
            <p className="font-mono text-sm font-bold tabular-nums">{formatTokenCount(ledger?.promptTokens ?? 0)}</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] p-2.5 dark:bg-[#130D0A]">
            <p className="text-[#6E5648]">Completion Tokens</p>
            <p className="font-mono text-sm font-bold tabular-nums">{formatTokenCount(ledger?.completionTokens ?? 0)}</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] p-2.5 dark:bg-[#130D0A]">
            <p className="text-[#6E5648]">Super Copilot</p>
            <p className="font-mono text-sm font-bold tabular-nums">
              {formatTokenCount(ledger?.copilotTokens ?? 0)} ({ledger?.copilotRequests ?? 0} req)
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] p-2.5 dark:bg-[#130D0A]">
            <p className="text-[#6E5648]">Customer Sales</p>
            <p className="font-mono text-sm font-bold tabular-nums">
              {formatTokenCount(ledger?.salesTokens ?? 0)} ({ledger?.salesRequests ?? 0} req)
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        {/* OpenRouter & Multi-Model AI Vault Form */}
        <form
          onSubmit={(e) => void handleSaveProvider(e)}
          className="space-y-5 rounded-2xl border border-[#E5D9CB] bg-white p-5 sm:p-6 dark:border-[#33261F] dark:bg-[#1B130F]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D9CB] pb-3 dark:border-[#33261F]">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-[#C68343]" />
              <span className="font-display text-lg font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                OpenRouter Key Rotation &amp; Dual AI Studio
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F4E6D4] px-2.5 py-1 text-[0.65rem] font-semibold text-[#5E172E]">
              <ShieldCheck className="size-3" /> Server-side vault only
            </span>
          </div>

          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
              AI Provider
            </span>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as AiProviderId)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-xs font-medium dark:border-[#33261F] dark:bg-[#130D0A]"
            >
              <option value="openrouter">OpenRouter (Primary Multi-Model + 6-Key Rotation)</option>
              <option value="github">GitHub Repo Token (kwizerachristian-dev/rollingpin main)</option>
              <option value="openai">OpenAI (Fallback)</option>
              <option value="anthropic">Anthropic (Fallback)</option>
              <option value="gemini">Google Gemini (Fallback)</option>
            </select>
          </label>

          {provider === "openrouter" ? (
            <>
              {/* Separate Model Selectors (with GLM-5.3!) */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#5E172E] dark:text-[#E6B177]">
                    Super AI Copilot Model (Admin)
                  </span>
                  <select
                    value={copilotModel}
                    onChange={(e) => setCopilotModel(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 font-mono text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                  >
                    {OPENROUTER_MODEL_OPTIONS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} · {m.contextWindow}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                    Winnie Sales Agent Model (Visitors)
                  </span>
                  <select
                    value={salesModel}
                    onChange={(e) => setSalesModel(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 font-mono text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                  >
                    {OPENROUTER_MODEL_OPTIONS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} · {m.contextWindow}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* 6-Slot API Key Rotation Pool */}
              <div className="space-y-2.5 rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] p-4 dark:border-[#33261F] dark:bg-[#130D0A]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                      6-Key Automatic Rotation Pool
                    </p>
                    <p className="text-[0.68rem] text-[#6E5648]">
                      When a key hits HTTP 402 (out of credits), 429 (rate limit), or 401, OpenRouter automatically fails over to the next active key.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={resettingKeys}
                    onClick={() => void handleResetKeyPool()}
                    className="rounded-full border border-[#E5D9CB] bg-white px-3 py-1 text-[0.68rem] font-semibold text-[#1D120C] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F] dark:text-[#F7EFE6]"
                  >
                    {resettingKeys ? "Resetting…" : "Reset Key Health"}
                  </button>
                </div>

                <div className="space-y-2">
                  {keySlots.map((slot, idx) => {
                    const remote = openRouterCfg?.keyPool?.find((k) => k.slot === slot.slot);
                    const status = remote?.status ?? "empty";
                    const statusClass =
                      status === "ready"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                        : status === "exhausted"
                          ? "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300"
                          : status === "rate_limited"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                            : status === "invalid"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-300";

                    return (
                      <div
                        key={slot.slot}
                        className="grid gap-2 rounded-xl border border-[#E5D9CB] bg-white p-2.5 sm:grid-cols-[auto_110px_minmax(0,1fr)_auto] sm:items-center dark:border-[#33261F] dark:bg-[#1B130F]"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={slot.active}
                            onChange={(e) =>
                              setKeySlots((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, active: e.target.checked } : x)),
                              )
                            }
                            aria-label={`Enable key slot ${slot.slot}`}
                            className="accent-[#C68343]"
                          />
                          <span className="font-mono text-[0.68rem] font-bold text-[#6E5648]">
                            #{slot.slot}
                          </span>
                        </div>

                        <input
                          value={slot.label}
                          onChange={(e) =>
                            setKeySlots((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                            )
                          }
                          placeholder={`Key ${slot.slot}`}
                          className="min-h-[34px] rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2 text-[0.7rem] dark:border-[#33261F] dark:bg-[#130D0A]"
                        />

                        <input
                          type="password"
                          value={slot.apiKey}
                          onChange={(e) =>
                            setKeySlots((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, apiKey: e.target.value, clearKey: false } : x,
                              ),
                            )
                          }
                          placeholder={
                            slot.clearKey
                              ? "Will clear on save…"
                              : remote?.maskedKey || `sk-or-v1-•••••••••••• (slot ${slot.slot})`
                          }
                          className="min-h-[34px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2.5 font-mono text-[0.7rem] outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
                        />

                        <div className="flex items-center justify-end gap-1.5">
                          <span className={cn("rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase", statusClass)}>
                            {status.replace("_", " ")}
                          </span>
                          {remote?.hasKey && (
                            <span className="hidden font-mono text-[0.6rem] text-[#6E5648] xl:inline">
                              {formatTokenCount(remote.tokensUsed)}t
                            </span>
                          )}
                          {remote?.hasKey && !slot.clearKey && (
                            <button
                              type="button"
                              onClick={() =>
                                setKeySlots((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, clearKey: true, apiKey: "" } : x)),
                                )
                              }
                              title="Clear saved key"
                              className="rounded p-1 text-[#6E5648] hover:text-red-600"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dual Master Instructions / Personas */}
              <div className="space-y-3">
                <label className="block">
                  <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#5E172E] dark:text-[#E6B177]">
                    Super AI Winnie Copilot — Admin Persona &amp; Master Instructions
                  </span>
                  <textarea
                    rows={4}
                    value={copilotPersona}
                    onChange={(e) => setCopilotPersona(e.target.value)}
                    placeholder="Master instructions for the full-access Admin Super AI Copilot..."
                    className="mt-1 w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3 text-xs leading-relaxed outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>

                <label className="block">
                  <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                    Winnie Sales Assistant — Customer &amp; Visitor Persona
                  </span>
                  <textarea
                    rows={3}
                    value={salesPersona}
                    onChange={(e) => setSalesPersona(e.target.value)}
                    placeholder="Instructions for the customer-facing Winnie sales chat..."
                    className="mt-1 w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3 text-xs leading-relaxed outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>
              </div>
            </>
          ) : (
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                {provider === "github" ? "GitHub Personal Access Token (repo scope)" : "API Key (Masked in Vault)"}
              </span>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  vaultQuery.data?.configs.find((c) => c.provider === provider)?.maskedKey ||
                  (provider === "github" ? "ghp_•••••••••••• (repo scope)" : "sk-••••••••••••")
                }
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3.5 font-mono text-xs outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
              />
            </label>
          )}

          <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                Temperature ({temperature})
              </span>
              <input
                type="range"
                min="0"
                max="1.2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="mt-2 w-full accent-[#C68343]"
              />
            </label>
            <label className="flex items-center gap-2.5 pt-3 text-xs font-medium">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="accent-[#C68343]"
              />
              Auto-sync live menu, stock &amp; bespoke cake info
            </label>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="min-h-[44px] w-full rounded-full bg-[#C68343] text-xs font-bold text-[#1D120C] hover:bg-[#d99b56]"
          >
            {saving ? "Saving to Server Vault…" : "Save AI Key Pool, Models & Personas"}
          </Button>
        </form>

        {/* Live Sandbox + Payment/WhatsApp Channel Toggles */}
        <div className="space-y-6">
          <div className="space-y-3 rounded-2xl border border-[#E5D9CB] bg-white p-5 sm:p-6 dark:border-[#33261F] dark:bg-[#1B130F]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[#C68343]" />
                <span className="font-display text-base font-bold">Test Live AI &amp; Rotation</span>
              </div>
              <div className="flex gap-1 rounded-full bg-[#F2EAE0] p-0.5 text-[0.65rem] font-semibold dark:bg-[#130D0A]">
                {(["copilot", "sales"] as const).map((ag) => (
                  <button
                    key={ag}
                    type="button"
                    onClick={() => setTestAgent(ag)}
                    className={cn(
                      "rounded-full px-2.5 py-1 capitalize transition",
                      testAgent === ag ? "bg-[#1D120C] text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]" : "text-[#6E5648]",
                    )}
                  >
                    {ag}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              className="w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3 text-xs outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
            />
            <button
              type="button"
              disabled={testing}
              onClick={() => void handleTestLiveAi()}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-[#C68343] bg-[#F4E6D4] text-xs font-bold text-[#5E172E] transition hover:bg-[#C68343] hover:text-[#1D120C]"
            >
              <Send className="size-3.5" />{" "}
              {testing
                ? "Testing OpenRouter…"
                : `Test ${testAgent === "copilot" ? `Copilot (${copilotModel})` : `Sales (${salesModel})`}`}
            </button>
            {testReply && (
              <div className="rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3 text-xs dark:border-[#33261F] dark:bg-[#130D0A]">
                <p className="font-mono text-[0.65rem] text-[#C68343]">
                  {testReply.model} · Slot #{testReply.usedSlot || "ENV"} · {testReply.latencyMs}ms
                  {testReply.tokens ? ` · ${testReply.tokens} tokens` : ""}
                </p>
                <p className="mt-1 leading-relaxed">{testReply.reply}</p>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E5D9CB] bg-white p-5 sm:p-6 dark:border-[#33261F] dark:bg-[#1B130F]">
            <p className="font-display text-base font-bold">Commerce, WhatsApp &amp; Channels</p>
            {(
              [
                ["whatsappNotifications", "WhatsApp Customer Ordering (+250783354419)"],
                ["requireOrderConfirmationEmail", "Automated Order Confirmation Emails"],
                ["autoPublishMinorText", "Auto-Publish Minor Text Edits"],
              ] as const
            ).map(([k, label]) => (
              <label
                key={k}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3.5 py-2.5 text-xs font-medium dark:border-[#33261F] dark:bg-[#130D0A]"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={draft.operationalSettings[k]}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.operationalSettings[k] = e.target.checked;
                      },
                      {
                        targetPage: "all",
                        description: `Toggled channel "${label}"`,
                        actor: actorEmail,
                        actorType: "admin",
                        autoPublish: true,
                      },
                    )
                  }
                  className="accent-[#C68343]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

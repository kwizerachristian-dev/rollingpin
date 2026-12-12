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
  saveAdminAiProviderConfig,
  testAdminAiConnection,
  type AiProviderId,
} from "@/lib/ai.functions";
import type { MediaAssetRecord } from "@/lib/commerce.functions";
import { resolveSiteImage, type BlogPost } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const OPENROUTER_MODELS = [
  "openai/gpt-4o-mini",
  "anthropic/claude-3.5-sonnet",
  "google/gemini-2.5-flash",
  "meta-llama/llama-3.3-70b-instruct",
] as const;

const DEFAULT_OPENROUTER_MODEL = "openai/gpt-4o-mini";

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

  const vaultQuery = useQuery({
    queryKey: ["admin-ai-vault"],
    queryFn: () => getAdminAiProviderConfigs(),
    retry: false,
  });

  const [provider, setProvider] = useState<AiProviderId>("openrouter");

  const activeCfg = vaultQuery.data?.configs.find((c) => c.provider === provider);
  const openRouterCfg = vaultQuery.data?.configs.find((c) => c.provider === "openrouter");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [model, setModel] = useState(openRouterCfg?.model || DEFAULT_OPENROUTER_MODEL);
  const [temperature, setTemperature] = useState(String(openRouterCfg?.temperature ?? 0.4));
  const [persona, setPersona] = useState(
    openRouterCfg?.systemPersona ||
      "You are Winnie – Your Sales Assistant for The Rolling Pin Bakery in Kigali, Rwanda (785 KK 785 St, At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic).",
  );
  const [autoSync, setAutoSync] = useState(openRouterCfg?.autoSyncCatalog ?? true);
  const [saving, setSaving] = useState(false);

  // Sync saved provider configuration into state whenever DB query loads or provider switches
  useEffect(() => {
    if (!vaultQuery.data) return;
    if (activeCfg) {
      setModel(activeCfg.model || DEFAULT_OPENROUTER_MODEL);
      setTemperature(String(activeCfg.temperature ?? 0.4));
      if (activeCfg.systemPersona) setPersona(activeCfg.systemPersona);
      setAutoSync(activeCfg.autoSyncCatalog);
    } else {
      setModel(DEFAULT_OPENROUTER_MODEL);
      setTemperature("0.4");
      setAutoSync(true);
    }
  }, [activeCfg, vaultQuery.data, provider]);

  const [testPrompt, setTestPrompt] = useState("Recommend a cake for 15 guests in Kigali.");
  const [testing, setTesting] = useState(false);
  const [testReply, setTestReply] = useState<{ model: string; latencyMs: number; reply: string } | null>(null);

  async function handleSaveProvider(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveFn({
        data: {
          provider,
          apiKey: apiKeyInput.trim() || undefined,
          model: model.trim() || DEFAULT_OPENROUTER_MODEL,
          temperature: Math.min(1.5, Math.max(0, Number(temperature) || 0.4)),
          systemPersona: persona,
          autoSyncCatalog: autoSync,
          active: true,
        },
      });
      setApiKeyInput("");
      await queryClient.invalidateQueries({ queryKey: ["admin-ai-vault"] });
      toast.success(`Saved ${provider.toUpperCase()} (${model}) to vault (${res.maskedKey || "updated"}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save API configuration. Ensure 0002 migration is applied.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestLiveAi() {
    setTesting(true);
    try {
      const res = await testFn({
        data: {
          prompt: testPrompt,
          overrideKey: apiKeyInput.trim() || undefined,
          model,
          temperature: Number(temperature) || 0.4,
          systemPersona: persona,
        },
      });
      setTestReply({ model: res.model, latencyMs: res.latencyMs, reply: res.reply });
      toast.success(`OpenRouter responded in ${res.latencyMs}ms`);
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
            label: "Primary AI Router",
            value: "OpenRouter",
            sublabel: vaultQuery.data?.envOpenRouterConfigured
              ? "Server ENV live"
              : openRouterCfg?.hasKey
                ? `Vault saved (${openRouterCfg.maskedKey})`
                : "Local concierge fallback",
            highlight: true,
            sparkline: [94, 96, 98, 99, 99],
          },
          { label: "Active Model", value: model.split("/")[1] ?? model, sublabel: model, sparkline: [1, 2, 2, 3, 3] },
          { label: "Knowledge Sync", value: autoSync ? "Synced" : "Manual", sublabel: "Live SKUs, catalog & RW/EN/FR", sparkline: [12, 16, 20, 20, 20] },
          { label: "Admin Vault RLS", value: vaultQuery.data?.vaultReady ? "Locked" : "Pending SQL", sublabel: "Server-only has_role('admin')", sparkline: [1, 1, 1, 1, 1] },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* OpenRouter & AI Key Vault Form */}
        <form onSubmit={(e) => void handleSaveProvider(e)} className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2DA] pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-[#9A3412]" />
              <span className="font-display text-lg font-bold text-[#1C1917]">
                OpenRouter &amp; Multi-Model AI Vault
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-[0.65rem] font-semibold text-[#9A3412]">
              <ShieldCheck className="size-3" /> Never leaked to browser
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">AI Provider</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AiProviderId)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs font-medium"
              >
                <option value="openrouter">OpenRouter (Primary Multi-Model)</option>
                <option value="github">GitHub Repo Token (kwizerachristian-dev/rollingpin main)</option>
                <option value="openai">OpenAI (Fallback)</option>
                <option value="anthropic">Anthropic (Fallback)</option>
                <option value="gemini">Google Gemini (Fallback)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Model Selector</span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs"
              >
                {OPENROUTER_MODELS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">
              API Key (Masked in Vault)
            </span>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={
                vaultQuery.data?.configs.find((c) => c.provider === provider)?.maskedKey ||
                (provider === "github" ? "ghp_•••••••••••• (repo scope)" : "sk-or-v1-••••••••••••")
              }
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#9A3412]"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">
                Temperature ({temperature})
              </span>
              <input
                type="range"
                min="0"
                max="1.2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="mt-2 w-full accent-[#9A3412]"
              />
            </label>
            <label className="flex items-center gap-2.5 pt-3 text-xs font-medium text-[#1C1917]">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="accent-[#9A3412]"
              />
              Auto-sync live menu, stock &amp; bespoke cake info
            </label>
          </div>

          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">
              Winnie Sales Assistant Persona &amp; Store Rules
            </span>
            <textarea
              rows={3}
              value={persona}
              onChange={(e) => setPersona(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs"
            />
          </label>

          <Button type="submit" disabled={saving} className="w-full rounded-full bg-[#9A3412] py-2.5 text-xs font-semibold text-white hover:bg-[#7C2D12]">
            {saving ? "Saving to Server Vault…" : "Save AI Key & Configuration"}
          </Button>
        </form>

        {/* Live Sandbox + Payment/WhatsApp Channel Toggles */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-[#9A3412]" />
              <span className="font-display text-base font-bold text-[#1C1917]">
                Test Live AI Response Sandbox
              </span>
            </div>
            <textarea
              rows={2}
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs outline-none focus:border-[#9A3412]"
            />
            <button
              type="button"
              disabled={testing}
              onClick={() => void handleTestLiveAi()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#9A3412] bg-[#FFF7ED] py-2 text-xs font-semibold text-[#9A3412] transition hover:bg-[#9A3412] hover:text-white"
            >
              <Send className="size-3.5" /> {testing ? "Testing OpenRouter…" : "Test Live OpenRouter Response"}
            </button>
            {testReply && (
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs">
                <p className="font-mono text-[0.65rem] text-[#B45309]">
                  {testReply.model} · {testReply.latencyMs}ms
                </p>
                <p className="mt-1 leading-relaxed text-[#1C1917]">{testReply.reply}</p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-3">
            <p className="font-display text-base font-bold text-[#1C1917]">
              Commerce, WhatsApp &amp; Payment Channels
            </p>
            {(
              [
                ["whatsappNotifications", "WhatsApp Customer Ordering (+250783354419)"],
                ["requireOrderConfirmationEmail", "Automated Order Confirmation Emails"],
                ["autoPublishMinorText", "Auto-Publish Minor Text Edits"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-medium">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={draft.operationalSettings[k]}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.operationalSettings[k] = e.target.checked;
                      },
                      { targetPage: "all", description: `Toggled channel "${label}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    )
                  }
                  className="accent-[#9A3412]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  Layers,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Upload,
  Utensils,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { LiveFrontendEditorCanvas } from "@/components/admin/LiveFrontendEditorCanvas";
import { ModuleAnalyticsStrip } from "@/components/admin/ModuleAnalyticsStrip";
import { Button } from "@/components/ui/button";
import { categories, recipes } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { processAiMessage } from "@/lib/ai-agent-engine";
import {
  PAGE_LABELS,
  resolveSiteImage,
  type CustomRecipeEntry,
  type PageKey,
  type PageSection,
  type SectionLayout,
  type SiteCheckpoint,
} from "@/lib/site-config";
import { cn } from "@/lib/utils";

type EditorTab = "live" | "sections" | "recipes" | "master-book" | "business" | "checkpoints";
type ViewportMode = "desktop" | "tablet" | "mobile";

const ALL_PAGES: PageKey[] = [
  "home",
  "about",
  "collections",
  "shop",
  "menu",
  "custom-cake",
  "head-chef",
  "creations",
  "recipes",
  "master-book",
  "blog",
  "contact",
];

const LAYOUT_OPTIONS: Array<{ value: SectionLayout; label: string }> = [
  { value: "hero", label: "Hero Banner" },
  { value: "editorial-split", label: "Editorial Split (Text + Photo)" },
  { value: "grid", label: "Showcase Grid" },
  { value: "feature-band", label: "Dark Cocoa Feature Band" },
  { value: "banner", label: "Full-Width Banner" },
  { value: "cards", label: "Card Grid" },
];

export function VisualSiteEditor({
  actorEmail,
  initialPage,
}: {
  actorEmail: string;
  initialPage?: PageKey | undefined;
}) {
  const {
    draft,
    published,
    checkpoints,
    hasUnpublishedChanges,
    lastSavedAt,
    lastPublishedAt,
    mutate,
    publish,
    publishPage,
    rollback,
  } = useSiteConfig(true);

  const [activeTab, setActiveTab] = useState<EditorTab>("live");
  const [selectedPage, setSelectedPage] = useState<PageKey>(initialPage ?? "home");

  useEffect(() => {
    if (initialPage) {
      setSelectedPage(initialPage);
      const first = [...(draft.pages[initialPage] ?? [])].sort((a, b) => a.order - b.order)[0];
      if (first) setSelectedSectionId(first.id);
    }
  }, [initialPage]); // eslint-disable-line react-hooks/exhaustive-deps
  const [previewDraft, setPreviewDraft] = useState(true);
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [aiPrompt, setAiPrompt] = useState("");
  const [compareCheckpoint, setCompareCheckpoint] = useState<SiteCheckpoint | null>(null);

  const activeDoc = previewDraft ? draft : published;
  const sections = useMemo(
    () => [...(activeDoc.pages[selectedPage] ?? [])].sort((a, b) => a.order - b.order),
    [activeDoc.pages, selectedPage],
  );

  const [selectedSectionId, setSelectedSectionId] = useState<string>(sections[0]?.id ?? "");
  const selectedSection =
    sections.find((s) => s.id === selectedSectionId) ?? sections[0] ?? null;

  const updateSectionField = (
    sectionId: string,
    patch: Partial<PageSection>,
    description: string,
  ) => {
    mutate(
      (doc) => {
        const target = doc.pages[selectedPage].find((s) => s.id === sectionId);
        if (target) Object.assign(target, patch);
      },
      {
        targetPage: selectedPage,
        targetSection: sectionId,
        description,
        actor: actorEmail,
        actorType: "admin",
        autoPublish: false,
      },
    );
  };

  const moveSection = (sectionId: string, direction: -1 | 1) => {
    const ordered = [...(draft.pages[selectedPage] ?? [])].sort((a, b) => a.order - b.order);
    const idx = ordered.findIndex((s) => s.id === sectionId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    mutate(
      (doc) => {
        const list = [...doc.pages[selectedPage]].sort((a, b) => a.order - b.order);
        const [moved] = list.splice(idx, 1);
        if (!moved) return;
        list.splice(swapIdx, 0, moved);
        list.forEach((item, i) => {
          item.order = i + 1;
        });
        doc.pages[selectedPage] = list;
      },
      {
        targetPage: selectedPage,
        targetSection: sectionId,
        description: `Reordered section on ${PAGE_LABELS[selectedPage]}`,
        actor: actorEmail,
        actorType: "admin",
      },
    );
  };

  const addNewSection = () => {
    const newId = `custom-${Date.now()}`;
    mutate(
      (doc) => {
        const nextOrder = Math.max(0, ...doc.pages[selectedPage].map((s) => s.order)) + 1;
        doc.pages[selectedPage].push({
          id: newId,
          label: `New ${PAGE_LABELS[selectedPage]} Section`,
          eyebrow: "Atelier Highlight",
          heading: "Crafted Fresh Daily in Kigali",
          subheading: "Head Chef Eric & Pastry Team",
          body: "Introduce seasonal offerings, private dining events, or signature creations directly from the visual editor.",
          primaryCtaLabel: "Explore Shop",
          primaryCtaTo: "/shop",
          imageKey: "viennoiserie",
          imageAlt: "Rolling Pin Bakery selection",
          imagePosition: "center",
          layout: "editorial-split",
          visible: true,
          order: nextOrder,
          custom: true,
        });
      },
      {
        targetPage: selectedPage,
        targetSection: newId,
        description: `Added custom section to ${PAGE_LABELS[selectedPage]}`,
        actor: actorEmail,
        actorType: "admin",
      },
    );
    setSelectedSectionId(newId);
    toast.success(`New section added to ${PAGE_LABELS[selectedPage]} draft.`);
  };

  const removeCustomSection = (sectionId: string) => {
    mutate(
      (doc) => {
        doc.pages[selectedPage] = doc.pages[selectedPage].filter((s) => s.id !== sectionId);
      },
      {
        targetPage: selectedPage,
        targetSection: sectionId,
        description: `Removed section from ${PAGE_LABELS[selectedPage]}`,
        actor: actorEmail,
        actorType: "admin",
      },
    );
    toast.success("Section removed (recoverable via Checkpoints).");
  };

  const handleUploadImage = (
    file: File,
    onDone: (assetId: string, url: string, name: string) => void,
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      const assetId = `upload-${Date.now()}`;
      mutate(
        (doc) => {
          doc.mediaLibrary.unshift({
            id: assetId,
            name: cleanName,
            url: dataUrl,
            caption: cleanName,
            alt: cleanName,
            source: "uploaded",
            createdAt: new Date().toISOString(),
          });
        },
        {
          targetPage: selectedPage,
          description: `Uploaded image "${file.name}" to Media Library`,
          actor: actorEmail,
          actorType: "admin",
        },
      );
      onDone(assetId, dataUrl, cleanName);
    };
    reader.readAsDataURL(file);
  };

  const runAiInstruction = (event: React.FormEvent) => {
    event.preventDefault();
    if (!aiPrompt.trim()) return;
    const reply = processAiMessage({
      message: aiPrompt,
      pathname: `/${selectedPage === "home" ? "" : selectedPage}`,
      selectedPage,
      selectedSectionId: selectedSection?.id,
      isAdmin: true,
      doc: draft,
      checkpoints,
    });
    if (reply.proposal) {
      reply.proposal.execute(false, `AI Editor Copilot (${actorEmail})`);
      toast.success(`AI updated draft: ${reply.proposal.summary}`);
      setAiPrompt("");
    } else {
      toast.info(reply.text);
    }
  };

  const pageHasDraftChanges = (page: PageKey) =>
    JSON.stringify(draft.pages[page] ?? []) !== JSON.stringify(published.pages[page] ?? []);

  const selectedPageHasChanges = pageHasDraftChanges(selectedPage);

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Managed Pages", value: String(ALL_PAGES.length), sublabel: `${sections.length} sections on ${PAGE_LABELS[selectedPage]}`, highlight: true, sparkline: [4, 6, 8, 10, ALL_PAGES.length] },
          { label: "Media Library", value: String(activeDoc.mediaLibrary.length), sublabel: "Curated & uploaded assets", sparkline: [12, 16, 18, 22, activeDoc.mediaLibrary.length] },
          { label: "Custom Recipes", value: String(activeDoc.customRecipes.length), sublabel: "+ 44 Master Book recipes", sparkline: [1, 2, 3, 4, activeDoc.customRecipes.length] },
          { label: "Checkpoints", value: String(checkpoints.length), sublabel: hasUnpublishedChanges ? "Draft staged" : "Synced live", sparkline: [1, 2, 4, 5, checkpoints.length] },
        ]}
      />
      {/* Top Editor Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-card p-4 shadow-2xs">
        <div>
          <p className="eyebrow text-brass">Visual Website Builder & Site Configuration</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {selectedPageHasChanges
              ? `${PAGE_LABELS[selectedPage]} has unpublished edits`
              : `${PAGE_LABELS[selectedPage]} matches live`}
            {hasUnpublishedChanges && !selectedPageHasChanges ? " · Other pages have staged edits" : ""}
            {lastSavedAt ? ` · Autosaved ${new Date(lastSavedAt).toLocaleTimeString()}` : ""}
            {lastPublishedAt ? ` · Last published ${new Date(lastPublishedAt).toLocaleTimeString()}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewDraft((p) => !p)}
            className="eyebrow border hairline px-3 py-2 text-[0.65rem] hover:border-brass"
          >
            Viewing: {previewDraft ? "Draft" : "Live Published"}
          </button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              publishPage(selectedPage, actorEmail);
              toast.success(`Published "${PAGE_LABELS[selectedPage]}" live!`);
            }}
            className={cn(
              "eyebrow h-auto gap-1.5 px-4 py-2.5 text-[0.65rem]",
              selectedPageHasChanges ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412] hover:bg-[#9A3412] hover:text-white" : "",
            )}
          >
            <Check className="size-3.5" /> Publish {PAGE_LABELS[selectedPage]} Live
          </Button>
          <Button
            type="button"
            onClick={() => {
              publish(actorEmail);
              toast.success("All visual edits across every page published live.");
            }}
            className="eyebrow h-auto gap-2 bg-primary px-5 py-2.5 text-white transition hover:bg-brand"
          >
            <Check className="size-4" /> Publish All Pages
          </Button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "live", label: "Live Website Canvas", icon: Monitor },
          { id: "sections", label: "Pages & Visual Builder", icon: Layers },
          { id: "recipes", label: "Recipes Manager", icon: Utensils },
          { id: "master-book", label: "Master Book Gallery", icon: BookOpen },
          { id: "business", label: "Business & Nav Config", icon: Settings2 },
          { id: "checkpoints", label: `Checkpoints (${checkpoints.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as EditorTab)}
              className={cn(
                "eyebrow inline-flex shrink-0 items-center gap-2 border px-4 py-2.5 transition",
                activeTab === tab.id ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-brass",
              )}
            >
              <Icon className="size-3.5" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. PAGES & VISUAL BUILDER */}
      {activeTab === "live" && (
        <LiveFrontendEditorCanvas
          actorEmail={actorEmail}
          onPublishPage={(pg) => {
            publishPage(pg, actorEmail);
            toast.success(`Published ${PAGE_LABELS[pg]} live!`);
          }}
        />
      )}

      {activeTab === "sections" && (
        <div className="space-y-4">
          {/* Page Selector + AI Quick Bar */}
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="flex flex-wrap items-center gap-1.5 border hairline bg-card p-3">
              <span className="eyebrow mr-2 text-[0.6rem] text-brass">Page:</span>
              {ALL_PAGES.map((p) => {
                const dirty = pageHasDraftChanges(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setSelectedPage(p);
                      const first = [...(draft.pages[p] ?? [])].sort((a, b) => a.order - b.order)[0];
                      if (first) setSelectedSectionId(first.id);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition",
                      selectedPage === p ? "bg-brand text-white font-medium" : "hover:bg-paper",
                    )}
                  >
                    <span>{PAGE_LABELS[p]}</span>
                    {dirty && (
                      <span
                        title="Unpublished changes on this page"
                        className={cn(
                          "size-1.5 rounded-full",
                          selectedPage === p ? "bg-[#FDE68A]" : "bg-[#9A3412]",
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <form onSubmit={runAiInstruction} className="flex items-center gap-2 border hairline bg-card px-3 py-2">
              <Sparkles className="size-4 shrink-0 text-brass" />
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={`Ask AI to edit ${PAGE_LABELS[selectedPage]} (e.g. "Replace hero image with opera")…`}
                className="flex-1 bg-transparent text-xs outline-none"
              />
              <button type="submit" className="eyebrow bg-primary px-3 py-1.5 text-[0.6rem] text-primary-foreground">
                Run AI Edit
              </button>
            </form>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            {/* Visual Interactive Website Canvas */}
            <div className="border hairline bg-paper p-4">
              <div className="mb-4 flex items-center justify-between gap-3 border-b hairline pb-3">
                <span className="eyebrow text-[0.65rem] text-brass">
                  Visual Preview · {PAGE_LABELS[selectedPage]} (Click any section to edit)
                </span>
                <div className="flex items-center gap-1">
                  {[
                    { id: "desktop", icon: Monitor },
                    { id: "tablet", icon: Tablet },
                    { id: "mobile", icon: Smartphone },
                  ].map((v) => {
                    const Icon = v.icon;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        aria-label={`${v.id} preview`}
                        onClick={() => setViewport(v.id as ViewportMode)}
                        className={cn("p-1.5 border", viewport === v.id ? "border-brass bg-card text-brass" : "border-transparent")}
                      >
                        <Icon className="size-4" />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={addNewSection}
                    className="eyebrow ml-2 inline-flex items-center gap-1 bg-brand px-3 py-1.5 text-[0.6rem] text-white"
                  >
                    <Plus className="size-3" /> Add Section
                  </button>
                </div>
              </div>

              <div
                className={cn(
                  "mx-auto space-y-3 bg-background p-4 shadow-inner transition-all duration-300",
                  viewport === "desktop" ? "w-full" : viewport === "tablet" ? "max-w-[680px]" : "max-w-[375px]",
                )}
              >
                {sections.map((sec, idx) => {
                  const img = resolveSiteImage(sec.imageKey, sec.imageUrl);
                  const isSelected = selectedSection?.id === sec.id;
                  const isDark = sec.layout === "hero" || sec.layout === "feature-band" || sec.layout === "banner";
                  return (
                    <div
                      key={sec.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedSectionId(sec.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedSectionId(sec.id);
                      }}
                      className={cn(
                        "group relative cursor-pointer border p-4 transition",
                        isDark ? "bg-cocoa text-cocoa-foreground" : "bg-card text-card-foreground",
                        isSelected ? "ring-2 ring-brass border-brass" : "border-border hover:border-brass/60",
                        !sec.visible && "opacity-45",
                      )}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2 text-[0.65rem]">
                        <span className="eyebrow text-brass">
                          {String(idx + 1).padStart(2, "0")} · {sec.label} ({sec.layout})
                        </span>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button type="button" aria-label="Move up" onClick={() => moveSection(sec.id, -1)} className="p-1 hover:text-brass">
                            <ArrowUp className="size-3.5" />
                          </button>
                          <button type="button" aria-label="Move down" onClick={() => moveSection(sec.id, 1)} className="p-1 hover:text-brass">
                            <ArrowDown className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={sec.visible ? "Hide section" : "Show section"}
                            onClick={() =>
                              updateSectionField(
                                sec.id,
                                { visible: !sec.visible },
                                `${sec.visible ? "Hid" : "Showed"} "${sec.label}" on ${PAGE_LABELS[selectedPage]}`,
                              )
                            }
                            className="p-1 hover:text-brass"
                          >
                            {sec.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                          </button>
                          {sec.custom && (
                            <button
                              type="button"
                              aria-label="Delete custom section"
                              onClick={() => removeCustomSection(sec.id)}
                              className="p-1 text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className={cn("grid gap-4", img && viewport !== "mobile" ? "grid-cols-[1.4fr_0.6fr] items-center" : "")}>
                        <div>
                          <p className="eyebrow text-[0.6rem] text-brass">{sec.eyebrow}</p>
                          <h3 className="mt-1 font-display text-2xl leading-tight">{sec.heading}</h3>
                          <p className={cn("mt-1.5 line-clamp-2 text-xs", isDark ? "text-cocoa-foreground/75" : "text-muted-foreground")}>
                            {sec.body}
                          </p>
                          {sec.primaryCtaLabel && (
                            <span className="mt-2 inline-block border border-brass/50 px-2.5 py-0.5 text-[0.6rem] uppercase tracking-wider text-brass">
                              {sec.primaryCtaLabel}
                            </span>
                          )}
                        </div>
                        {img && (
                          <div className="aspect-[4/3] overflow-hidden border hairline">
                            <img src={img.src} alt={sec.imageAlt || sec.heading} className="h-full w-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section Property Inspector */}
            {selectedSection && (
              <div className="border hairline bg-card p-5 space-y-4">
                <div className="border-b hairline pb-3">
                  <p className="eyebrow text-brass">Section Inspector</p>
                  <h3 className="mt-1 text-2xl">{selectedSection.label}</h3>
                </div>

                <label className="block">
                  <span className="eyebrow text-muted-foreground">Section Layout</span>
                  <select
                    value={selectedSection.layout}
                    onChange={(e) =>
                      updateSectionField(
                        selectedSection.id,
                        { layout: e.target.value as SectionLayout },
                        `Changed layout of "${selectedSection.label}"`,
                      )
                    }
                    className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                  >
                    {LAYOUT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="eyebrow text-muted-foreground">Eyebrow Label</span>
                  <input
                    value={selectedSection.eyebrow}
                    onChange={(e) =>
                      updateSectionField(
                        selectedSection.id,
                        { eyebrow: e.target.value },
                        `Edited eyebrow on "${selectedSection.label}"`,
                      )
                    }
                    className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                  />
                </label>

                <label className="block">
                  <span className="eyebrow text-muted-foreground">Heading</span>
                  <input
                    value={selectedSection.heading}
                    onChange={(e) =>
                      updateSectionField(
                        selectedSection.id,
                        { heading: e.target.value },
                        `Edited heading on "${selectedSection.label}"`,
                      )
                    }
                    className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                  />
                </label>

                <label className="block">
                  <span className="eyebrow text-muted-foreground">Paragraph / Body</span>
                  <textarea
                    rows={3}
                    value={selectedSection.body}
                    onChange={(e) =>
                      updateSectionField(
                        selectedSection.id,
                        { body: e.target.value },
                        `Edited body copy on "${selectedSection.label}"`,
                      )
                    }
                    className="mt-1 w-full border hairline bg-background p-3 text-sm"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Primary Button Label</span>
                    <input
                      value={selectedSection.primaryCtaLabel ?? ""}
                      onChange={(e) =>
                        updateSectionField(
                          selectedSection.id,
                          { primaryCtaLabel: e.target.value },
                          `Edited CTA label on "${selectedSection.label}"`,
                        )
                      }
                      className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Primary Button Link</span>
                    <input
                      value={selectedSection.primaryCtaTo ?? ""}
                      onChange={(e) =>
                        updateSectionField(
                          selectedSection.id,
                          { primaryCtaTo: e.target.value },
                          `Edited CTA link on "${selectedSection.label}"`,
                        )
                      }
                      className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                {/* Image Management */}
                <div className="space-y-3 border-t hairline pt-4">
                  <div className="flex items-center justify-between">
                    <span className="eyebrow text-brass flex items-center gap-1.5">
                      <ImageIcon className="size-3.5" /> Image Management
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionField(
                          selectedSection.id,
                          { imageKey: undefined, imageUrl: undefined },
                          `Removed image from "${selectedSection.label}"`,
                        )
                      }
                      className="text-xs text-destructive hover:underline"
                    >
                      Remove image
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-brass/60 bg-paper p-3 text-xs hover:border-brass">
                    <Upload className="size-4 text-brass" />
                    <span>Upload new photograph for this section</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        handleUploadImage(file, (_id, url, name) => {
                          updateSectionField(
                            selectedSection.id,
                            { imageUrl: url, imageKey: undefined, imageAlt: name },
                            `Uploaded new image for "${selectedSection.label}"`,
                          );
                          toast.success("Image uploaded and applied to draft.");
                        });
                      }}
                    />
                  </label>

                  <div>
                    <span className="eyebrow text-[0.6rem] text-muted-foreground">Choose from Media Library</span>
                    <div className="mt-2 grid grid-cols-5 gap-1.5 max-h-36 overflow-y-auto">
                      {draft.mediaLibrary.map((asset) => {
                        const active =
                          (asset.source === "book" && selectedSection.imageKey === asset.name) ||
                          (asset.source === "uploaded" && selectedSection.imageUrl === asset.url);
                        return (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() =>
                              updateSectionField(
                                selectedSection.id,
                                asset.source === "book"
                                  ? { imageKey: asset.name, imageUrl: undefined, imageAlt: asset.alt }
                                  : { imageUrl: asset.url, imageKey: undefined, imageAlt: asset.alt },
                                `Selected "${asset.name}" image for "${selectedSection.label}"`,
                              )
                            }
                            className={cn(
                              "aspect-square overflow-hidden border",
                              active ? "ring-2 ring-brass border-brass" : "border-border opacity-80 hover:opacity-100",
                            )}
                            title={asset.caption}
                          >
                            <img src={asset.url} alt={asset.alt} className="h-full w-full object-cover" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Crop / Focus Position</span>
                      <select
                        value={selectedSection.imagePosition ?? "center"}
                        onChange={(e) =>
                          updateSectionField(
                            selectedSection.id,
                            { imagePosition: e.target.value as PageSection["imagePosition"] },
                            `Updated image position on "${selectedSection.label}"`,
                          )
                        }
                        className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                      >
                        <option value="center">Center</option>
                        <option value="top">Top</option>
                        <option value="bottom">Bottom</option>
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="eyebrow text-muted-foreground">Alt Text</span>
                      <input
                        value={selectedSection.imageAlt ?? ""}
                        onChange={(e) =>
                          updateSectionField(
                            selectedSection.id,
                            { imageAlt: e.target.value },
                            `Updated alt text on "${selectedSection.label}"`,
                          )
                        }
                        className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. RECIPES MANAGER */}
      {activeTab === "recipes" && (
        <RecipesManagerTab
          customRecipes={draft.customRecipes}
          mediaLibrary={draft.mediaLibrary}
          onSave={(entry) => {
            mutate(
              (doc) => {
                const idx = doc.customRecipes.findIndex((r) => r.id === entry.id);
                if (idx >= 0) doc.customRecipes[idx] = entry;
                else doc.customRecipes.unshift(entry);
              },
              {
                targetPage: "recipes",
                targetSection: entry.id,
                description: `Saved recipe "${entry.name}"`,
                actor: actorEmail,
                actorType: "admin",
              },
            );
            toast.success(`Recipe "${entry.name}" saved to draft.`);
          }}
          onDelete={(id, name) => {
            mutate(
              (doc) => {
                doc.customRecipes = doc.customRecipes.filter((r) => r.id !== id);
              },
              {
                targetPage: "recipes",
                targetSection: id,
                description: `Deleted custom recipe "${name}"`,
                actor: actorEmail,
                actorType: "admin",
              },
            );
            toast.success("Custom recipe removed from draft.");
          }}
        />
      )}

      {/* 3. MASTER BOOK GALLERY EDITOR */}
      {activeTab === "master-book" && (
        <div className="grid gap-6 lg:grid-cols-2 border hairline bg-card p-6">
          <div className="space-y-4">
            <p className="eyebrow text-brass">Master Book Gallery Settings</p>
            <label className="block">
              <span className="eyebrow text-muted-foreground">Edition Title</span>
              <input
                value={draft.masterBook.editionTitle}
                onChange={(e) =>
                  mutate(
                    (d) => {
                      d.masterBook.editionTitle = e.target.value;
                    },
                    { targetPage: "master-book", description: "Updated Master Book title", actor: actorEmail, actorType: "admin" },
                  )
                }
                className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="eyebrow text-muted-foreground">Edition Year</span>
                <input
                  value={draft.masterBook.editionYear}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.masterBook.editionYear = e.target.value;
                      },
                      { targetPage: "master-book", description: "Updated Master Book year", actor: actorEmail, actorType: "admin" },
                    )
                  }
                  className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="eyebrow text-muted-foreground">Cover Caption</span>
                <input
                  value={draft.masterBook.coverCaption}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.masterBook.coverCaption = e.target.value;
                      },
                      { targetPage: "master-book", description: "Updated Master Book cover caption", actor: actorEmail, actorType: "admin" },
                    )
                  }
                  className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                />
              </label>
            </div>
            <label className="block">
              <span className="eyebrow text-muted-foreground">Book Description</span>
              <textarea
                rows={4}
                value={draft.masterBook.description}
                onChange={(e) =>
                  mutate(
                    (d) => {
                      d.masterBook.description = e.target.value;
                    },
                    { targetPage: "master-book", description: "Updated Master Book description", actor: actorEmail, actorType: "admin" },
                  )
                }
                className="mt-1 w-full border hairline bg-background p-3 text-sm"
              />
            </label>
          </div>

          <div className="space-y-4">
            <p className="eyebrow text-brass">Book Cover Photography</p>
            <div className="aspect-[16/10] overflow-hidden border hairline bg-cocoa">
              {(() => {
                const cover = resolveSiteImage(draft.masterBook.coverImageKey, draft.masterBook.coverImageUrl);
                return cover ? <img src={cover.src} alt={draft.masterBook.coverCaption} className="h-full w-full object-cover" /> : null;
              })()}
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-brass p-3 text-xs">
              <Upload className="size-4 text-brass" /> Upload Replacement Cover Image
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  handleUploadImage(f, (_id, url) => {
                    mutate(
                      (d) => {
                        d.masterBook.coverImageUrl = url;
                      },
                      { targetPage: "master-book", description: "Replaced Master Book cover image", actor: actorEmail, actorType: "admin" },
                    );
                    toast.success("Master Book cover updated in draft.");
                  });
                }}
              />
            </label>
            <div className="grid grid-cols-6 gap-2">
              {draft.mediaLibrary.slice(0, 12).map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() =>
                    mutate(
                      (d) => {
                        if (asset.source === "book") {
                          d.masterBook.coverImageKey = asset.name;
                          d.masterBook.coverImageUrl = undefined;
                        } else {
                          d.masterBook.coverImageUrl = asset.url;
                        }
                      },
                      { targetPage: "master-book", description: `Set Master Book cover to ${asset.name}`, actor: actorEmail, actorType: "admin" },
                    )
                  }
                  className="aspect-square overflow-hidden border hairline hover:border-brass"
                >
                  <img src={asset.url} alt={asset.alt} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. BUSINESS & NAVIGATION CONFIGURATION */}
      {activeTab === "business" && (
        <div className="grid gap-6 lg:grid-cols-2 border hairline bg-card p-6">
          <div className="space-y-4">
            <p className="eyebrow text-brass">Business Contact & Identity</p>
            {(
              [
                ["brandName", "Business Name"],
                ["chefName", "Head Chef Name"],
                ["email", "Email Address"],
                ["phoneDisplay", "Display Phone Number"],
                ["phone", "Dialable Phone (+250...)"],
                ["whatsappPhone", "Official WhatsApp (+250783354419)"],
                ["address", "Physical Address"],
                ["pickupLandmark", "Directions / Landmark"],
                ["city", "City / Country"],
                ["instagramHandle", "Instagram Handle"],
                ["twitterUrl", "X (Twitter) URL"],
                ["tiktokUrl", "TikTok URL"],
                ["footerNote", "Footer Note"],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="block">
                <span className="eyebrow text-muted-foreground">{label}</span>
                <input
                  value={draft.business[field]}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.business[field] = e.target.value;
                      },
                      { targetPage: "contact", description: `Updated business ${label}`, actor: actorEmail, actorType: "admin" },
                    )
                  }
                  className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm"
                />
              </label>
            ))}
          </div>

          <div className="space-y-4">
            <p className="eyebrow text-brass">Opening Hours & Navigation Labels</p>
            {draft.business.openingHours.map((slot, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2">
                <input
                  value={slot.days}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.business.openingHours[idx]!.days = e.target.value;
                      },
                      { targetPage: "contact", description: "Updated opening days", actor: actorEmail, actorType: "admin" },
                    )
                  }
                  className="border hairline bg-background px-3 py-2 text-sm"
                />
                <input
                  value={slot.hours}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.business.openingHours[idx]!.hours = e.target.value;
                      },
                      { targetPage: "contact", description: "Updated opening hours", actor: actorEmail, actorType: "admin" },
                    )
                  }
                  className="border hairline bg-background px-3 py-2 text-sm"
                />
              </div>
            ))}

            <div className="border-t hairline pt-4 space-y-3">
              <p className="eyebrow text-brass">Main Navigation Labels</p>
              {(
                [
                  ["shop", "Shop Link"],
                  ["menu", "Menu Link"],
                  ["headChef", "Head Chef Link"],
                  ["creations", "Dropdown: Creations"],
                  ["recipes", "Dropdown: Recipes"],
                  ["masterBook", "Dropdown: Master Book Gallery"],
                  ["contact", "Contact Link"],
                  ["loginRegister", "Login / Register Link"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="grid grid-cols-[1fr_1.2fr] items-center gap-3">
                  <span className="text-xs text-muted-foreground">{label}</span>
                  <input
                    value={draft.business.navigationLabels[key]}
                    onChange={(e) =>
                      mutate(
                        (d) => {
                          d.business.navigationLabels[key] = e.target.value;
                        },
                        { targetPage: "all", description: `Updated nav label "${label}"`, actor: actorEmail, actorType: "admin" },
                      )
                    }
                    className="border hairline bg-background px-3 py-1.5 text-sm"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. CHECKPOINTS, BEFORE/AFTER DIFF & ROLLBACK */}
      {activeTab === "checkpoints" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="border hairline bg-card p-6 space-y-4">
            <p className="eyebrow text-brass">Recoverable Version History</p>
            {checkpoints.length === 0 ? (
              <p className="py-10 text-sm text-muted-foreground">
                Every edit made in the Visual Editor or by the AI Agent creates a recoverable checkpoint here.
              </p>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto">
                {checkpoints.map((chk) => (
                  <div key={chk.id} className="border hairline bg-background p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="eyebrow text-[0.6rem] text-brass">
                          {chk.actorType === "ai_agent" ? "AI Agent" : "Admin"} · {chk.targetPage}
                        </span>
                        <h4 className="mt-1 font-medium text-sm">{chk.description}</h4>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {chk.actor} · {new Date(chk.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCompareCheckpoint(chk)}
                          className="border hairline px-2.5 py-1 text-xs hover:border-brass"
                        >
                          Compare
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            rollback(chk.id, "previous", actorEmail, true);
                            toast.success("Restored previous version & published.");
                          }}
                          className="inline-flex items-center gap-1 border border-brand px-2.5 py-1 text-xs text-brand transition hover:bg-brand hover:text-white"
                        >
                          <RotateCcw className="size-3" /> Rollback
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border hairline bg-card p-6">
            <p className="eyebrow text-brass">Before / After Comparison</p>
            {compareCheckpoint ? (
              <div className="mt-4 space-y-4 text-xs">
                <p className="font-medium text-sm">{compareCheckpoint.description}</p>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="border hairline bg-paper p-3">
                    <p className="eyebrow text-[0.6rem] text-muted-foreground">Previous Version</p>
                    <p className="mt-2">Phone: {compareCheckpoint.previousState.business.phoneDisplay}</p>
                    <p>Book Cover: {compareCheckpoint.previousState.masterBook.coverImageKey}</p>
                    <p>Custom Recipes: {compareCheckpoint.previousState.customRecipes.length}</p>
                    <p>Home Sections: {compareCheckpoint.previousState.pages.home.length}</p>
                  </div>
                  <div className="border border-brass/50 bg-background p-3">
                    <p className="eyebrow text-[0.6rem] text-brass">Updated Version</p>
                    <p className="mt-2">Phone: {compareCheckpoint.nextState.business.phoneDisplay}</p>
                    <p>Book Cover: {compareCheckpoint.nextState.masterBook.coverImageKey}</p>
                    <p>Custom Recipes: {compareCheckpoint.nextState.customRecipes.length}</p>
                    <p>Home Sections: {compareCheckpoint.nextState.pages.home.length}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      rollback(compareCheckpoint.id, "previous", actorEmail, true);
                      toast.success("Previous snapshot restored.");
                    }}
                    className="eyebrow h-auto bg-primary px-4 py-2 text-primary-foreground"
                  >
                    Restore Previous Version
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      rollback(compareCheckpoint.id, "next", actorEmail, true);
                      toast.success("Updated snapshot applied.");
                    }}
                    className="eyebrow h-auto px-4 py-2"
                  >
                    Re-Apply Updated Version
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Select any checkpoint on the left to inspect its before/after diff and restore it.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function RecipesManagerTab({
  customRecipes,
  mediaLibrary,
  onSave,
  onDelete,
}: {
  customRecipes: CustomRecipeEntry[];
  mediaLibrary: Array<{ id: string; name: string; url: string; source: "book" | "uploaded" }>;
  onSave: (entry: CustomRecipeEntry) => void;
  onDelete: (id: string, name: string) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categories[0]?.id ?? "cakes-tarts");
  const [yieldText, setYieldText] = useState("For 12 portions");
  const [prepTime, setPrepTime] = useState("30 mins");
  const [cookTime, setCookTime] = useState("25 mins");
  const [difficulty, setDifficulty] = useState<CustomRecipeEntry["difficulty"]>("Intermediate");
  const [ingredientsText, setIngredientsText] = useState("Dark Chocolate | 250 g\nUnsalted Butter | 180 g\nCaster Sugar | 140 g");
  const [stepsText, setStepsText] = useState("Prepare mise en place and preheat oven to 175°C.\nCombine ingredients cleanly and bake until set.");
  const [imageKey, setImageKey] = useState("opera");
  const [videoUrl, setVideoUrl] = useState("");

  function submitRecipe(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    const id = `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;
    const ingredients = ingredientsText
      .split("\n")
      .map((line) => line.split("|"))
      .filter(([item]) => item?.trim())
      .map(([item, qty]) => ({ item: item!.trim(), quantity: (qty ?? "").trim() }));
    const steps = stepsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      id,
      name: name.trim(),
      category,
      yield: yieldText.trim(),
      prepTime: prepTime.trim(),
      cookTime: cookTime.trim(),
      difficulty,
      ingredients,
      steps,
      imageKey,
      videoUrl: videoUrl.trim() || undefined,
    });
    setName("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={submitRecipe} className="border hairline bg-card p-6 space-y-4">
        <p className="eyebrow text-brass">Add Recipe to Chef Eric’s Library</p>
        <label className="block">
          <span className="eyebrow text-muted-foreground">Recipe Title</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Passionfruit Caramel Tart" className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="eyebrow text-muted-foreground">Chapter / Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Difficulty</span>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as CustomRecipeEntry["difficulty"])} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
              <option>Classic</option>
              <option>Intermediate</option>
              <option>Master Pastry</option>
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Prep Time</span>
            <input value={prepTime} onChange={(e) => setPrepTime(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Cook / Bake Time</span>
            <input value={cookTime} onChange={(e) => setCookTime(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="eyebrow text-muted-foreground">Yield / Portion</span>
            <input value={yieldText} onChange={(e) => setYieldText(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Photograph</span>
            <select value={imageKey} onChange={(e) => setImageKey(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
              {mediaLibrary.filter((m) => m.source === "book").map((m) => (
                <option key={m.id} value={m.name}>{m.name}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="eyebrow text-muted-foreground">Ingredients (Ingredient | Quantity per line)</span>
          <textarea rows={4} value={ingredientsText} onChange={(e) => setIngredientsText(e.target.value)} className="mt-1 w-full border hairline bg-background p-3 font-mono text-xs" />
        </label>
        <label className="block">
          <span className="eyebrow text-muted-foreground">Preparation Steps (One per line)</span>
          <textarea rows={4} value={stepsText} onChange={(e) => setStepsText(e.target.value)} className="mt-1 w-full border hairline bg-background p-3 text-sm" />
        </label>
        <label className="block">
          <span className="eyebrow text-muted-foreground">Video URL (Optional)</span>
          <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
        </label>
        <Button type="submit" className="eyebrow h-auto w-full gap-2 bg-primary py-3.5 text-primary-foreground">
          <Save className="size-4" /> Save Recipe to Draft
        </Button>
      </form>

      <div className="border hairline bg-card p-6 space-y-4">
        <p className="eyebrow text-brass">Library Summary</p>
        <p className="text-sm text-muted-foreground">
          <strong>{recipes.length}</strong> verbatim Master Book recipes preserved +{" "}
          <strong>{customRecipes.length}</strong> admin-added recipes.
        </p>
        <div className="space-y-3 max-h-[520px] overflow-y-auto">
          {customRecipes.length === 0 ? (
            <p className="border hairline bg-paper p-6 text-sm text-muted-foreground">
              No custom recipes added yet. Use the form or ask the AI Agent to add a recipe.
            </p>
          ) : (
            customRecipes.map((r) => (
              <div key={r.id} className="flex items-start justify-between gap-3 border hairline bg-background p-4">
                <div>
                  <span className="eyebrow text-[0.6rem] text-brass">{r.category} · {r.difficulty}</span>
                  <h4 className="font-display text-2xl">{r.name}</h4>
                  <p className="text-xs text-muted-foreground">{r.yield} · {r.ingredients.length} ingredients</p>
                </div>
                <button type="button" onClick={() => onDelete(r.id, r.name)} className="text-xs text-destructive hover:underline">
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

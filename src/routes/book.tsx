import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, List, Printer, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ChefNotes, RecipeBody } from "@/components/site/RecipeBody";
import { Monogram } from "@/components/site/RecipeCard";
import { categories, categoryNumber, getCategory, recipeImage, recipes, searchRecipes, sourceFragment } from "@/data/book";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/book")({
  validateSearch: (s: Record<string, unknown>): { p?: number | undefined } => {
    const n = Number(s["p"]);
    return { p: Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined };
  },
  head: () => ({
    meta: [
      { title: "Master Book Mode — Chef Eric's 2026 Recipe Book" },
      { name: "description", content: "Read Chef Eric's Master Recipe Book page by page, with table of contents, search and print-ready pages." },
      { property: "og:title", content: "Master Book Mode — Chef Eric" },
      { property: "og:description", content: "Turn through The Pinnacle Pastry Master Recipe Book, page by page." },
      { property: "og:type", content: "book" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookMode,
});

// page 0 = cover, 1 = contents, 2.. = recipes, last = closing
const TOTAL = recipes.length + 3;

function BookMode() {
  const { p = 0 } = Route.useSearch();
  const page = Math.min(p, TOTAL - 1);
  const navigate = useNavigate({ from: "/book" });
  const go = (n: number) => navigate({ search: { p: Math.max(0, Math.min(TOTAL - 1, n)) || undefined }, resetScroll: false });
  const [toc, setToc] = useState(false);
  const [q, setQ] = useState("");
  const found = useMemo(() => (q.trim() ? searchRecipes(q).slice(0, 8) : []), [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") go(page + 1);
      if (e.key === "ArrowLeft") go(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    document.getElementById("book-page")?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [page]);

  const recipe = page >= 2 && page < TOTAL - 1 ? recipes[page - 2] : null;
  const pageOf = (id: string) => recipes.findIndex((r) => r.id === id) + 2;

  return (
    <div className="min-h-screen bg-paper pt-16 md:pt-20">
      <div className="no-print sticky top-16 z-30 border-b hairline bg-paper/90 backdrop-blur md:top-20">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3 md:px-10">
          <button onClick={() => setToc(true)} className="eyebrow inline-flex items-center gap-2 hover:text-brass"><List className="size-4" /> Contents</button>
          <div className="mx-2 h-1 flex-1 bg-border" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={page + 1} aria-label="Reading progress">
            <div className="h-full bg-brass transition-all duration-500" style={{ width: `${((page + 1) / TOTAL) * 100}%` }} />
          </div>
          <span className="eyebrow tabular-nums text-muted-foreground">{page + 1} / {TOTAL}</span>
          <button onClick={() => window.print()} aria-label="Print this page" className="hidden p-1 hover:text-brass sm:block"><Printer className="size-4" /></button>
          <Link to="/recipes" className="eyebrow hidden text-muted-foreground hover:text-foreground md:block">Website mode</Link>
        </div>
      </div>

      <div id="book-page" className="mx-auto max-w-6xl scroll-mt-32 px-3 py-8 md:px-10 md:py-14">
        <div key={page} className="animate-page-turn print-area relative min-h-[70vh] bg-card shadow-[0_30px_80px_-40px] shadow-cocoa/40 md:grid md:grid-cols-[1fr_1fr]">
          <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-cocoa/10 to-transparent md:block" aria-hidden />
          {page === 0 && <Cover onOpen={() => go(1)} />}
          {page === 1 && <Contents go={go} pageOf={pageOf} />}
          {recipe && <RecipeSpread recipeIndex={page - 2} />}
          {page === TOTAL - 1 && <Closing />}
        </div>

        <div className="no-print mt-8 flex items-center justify-between">
          <button disabled={page === 0} onClick={() => go(page - 1)} className="eyebrow inline-flex items-center gap-2 px-4 py-3 disabled:opacity-30 hover:text-brass"><ArrowLeft className="size-4" /> Previous</button>
          <span className="hidden text-xs text-muted-foreground md:block">Use ← → keys to turn pages</span>
          <button disabled={page === TOTAL - 1} onClick={() => go(page + 1)} className="eyebrow inline-flex items-center gap-2 bg-primary px-5 py-3 text-primary-foreground disabled:opacity-30 hover:bg-brass hover:text-cocoa">Next <ArrowRight className="size-4" /></button>
        </div>
      </div>

      {toc && (
        <div role="dialog" aria-modal="true" aria-label="Table of contents" className="no-print fixed inset-0 z-[60] flex justify-start bg-cocoa/60 backdrop-blur-sm animate-in fade-in" onClick={() => setToc(false)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-background p-6 animate-in slide-in-from-left duration-300" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="eyebrow text-brass">Table of contents</p>
              <button autoFocus onClick={() => setToc(false)} aria-label="Close"><X className="size-5" /></button>
            </div>
            <label className="mt-6 flex items-center gap-2 border-b border-foreground/30 pb-2">
              <Search className="size-4 text-brass" />
              <span className="sr-only">Search the book</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the book…" className="w-full bg-transparent outline-none" />
            </label>
            {q.trim() && (
              <ul className="mt-4 space-y-1">
                {found.length === 0 && <li className="text-sm text-muted-foreground">No matches.</li>}
                {found.map((r) => (
                  <li key={r.id}><button onClick={() => { go(pageOf(r.id)); setToc(false); }} className="w-full py-1.5 text-left hover:text-brass">{r.name}</button></li>
                ))}
              </ul>
            )}
            <ol className="mt-6 space-y-6">
              {categories.map((c, ci) => (
                <li key={c.id}>
                  <p className="eyebrow text-brass">{String(ci + 1).padStart(2, "0")} · {c.name}</p>
                  <ul className="mt-2">
                    {recipes.filter((r) => r.category === c.id).map((r) => (
                      <li key={r.id}>
                        <button onClick={() => { go(pageOf(r.id)); setToc(false); }} className={cn("flex w-full justify-between gap-3 py-1.5 text-left font-display text-lg hover:text-brass", page === pageOf(r.id) && "text-brass")}>
                          <span>{r.name}</span><span className="text-sm text-muted-foreground tabular-nums">{pageOf(r.id) + 1}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

function Cover({ onOpen }: { onOpen: () => void }) {
  const opera = recipes.find((r) => r.id === "blackberry-opera-cake")!;
  const img = recipeImage(opera)!;
  return (
    <>
      <div className="flex flex-col items-center justify-center bg-cocoa p-10 text-center text-cocoa-foreground md:p-16">
        <p className="eyebrow text-brass">The Pinnacle Pastry</p>
        <h1 className="mt-8 text-6xl leading-[0.9] md:text-7xl">Master<br />Recipe Book</h1>
        <p className="eyebrow mt-8 text-cocoa-foreground/70">Chef Eric • Head of Pastry • 2026</p>
        <p className="mt-14 eyebrow text-brass">Signature creation</p>
        <p className="mt-2 font-display text-2xl">Blackberry Opera Cake</p>
        <p className="mt-6 font-display italic text-cocoa-foreground/70">Crafted with passion • Professional pastry standards</p>
        <button onClick={onOpen} className="no-print eyebrow mt-10 border border-brass px-6 py-3 text-brass hover:bg-brass hover:text-cocoa">Open the book</button>
      </div>
      <div className="aspect-[3/4] md:aspect-auto"><img src={img.src} alt="Blackberry Opera Cake" className="h-full w-full object-cover" /></div>
    </>
  );
}

function Contents({ go, pageOf }: { go: (n: number) => void; pageOf: (id: string) => number }) {
  return (
    <div className="p-8 md:col-span-2 md:p-16">
      <p className="eyebrow text-brass">Table of contents</p>
      <ol className="mt-10 grid gap-x-16 md:grid-cols-2">
        {categories.map((c, i) => {
          const first = recipes.find((r) => r.category === c.id)!;
          return (
            <li key={c.id}>
              <button onClick={() => go(pageOf(first.id))} className="group flex w-full items-baseline gap-4 border-b hairline py-4 text-left">
                <span className="font-display text-2xl text-brass">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 font-display text-2xl group-hover:text-brass">{c.name}</span>
                <span className="eyebrow text-muted-foreground">{c.count} {c.unit}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RecipeSpread({ recipeIndex }: { recipeIndex: number }) {
  const r = recipes[recipeIndex]!;
  const cat = getCategory(r.category)!;
  const img = recipeImage(r);
  const firstLabel = r.blocks.findIndex((b) => b.type === "label" && b.text === "Method");
  const isSimple = r.blocks.filter((b) => b.type === "component").length === 0 && firstLabel > 0;
  const comps = r.blocks.map((b, i) => (b.type === "component" ? i : -1)).filter((i) => i >= 0);
  const split = isSimple ? firstLabel : comps.length > 1 ? comps[Math.ceil(comps.length / 2)] ?? r.blocks.length : r.blocks.length;
  const left = r.blocks.slice(0, split);
  const right = r.blocks.slice(split);
  return (
    <>
      <div className="p-7 md:p-12">
        <p className="eyebrow text-brass">{categoryNumber(r.category)} · {cat.name}</p>
        <h2 className="mt-4 text-4xl leading-tight md:text-5xl">{r.name}</h2>
        {r.yield && <p className="mt-3 font-display text-xl italic text-muted-foreground">Yield / Portion: {r.yield}</p>}
        <div className="my-8 aspect-[16/10] overflow-hidden">
          {img ? <img src={img.src} alt={r.name} className="h-full w-full object-cover" /> : <Monogram text={r.name} number={categoryNumber(r.category)} />}
        </div>
        <RecipeBody blocks={left} compact />
      </div>
      <div className="p-7 md:p-12">
        {right.length > 0 && <RecipeBody blocks={right} compact />}
        <div className="mt-10"><ChefNotes notes={r.chefNotes} /></div>
        <div className="no-print mt-10 flex items-center justify-between border-t hairline pt-6 text-xs text-muted-foreground">
          <span>Chef Eric • Master Recipe Book • 2026{r.sourcePage ? ` • Source page ${r.sourcePage}` : ""}</span>
          <Link to="/recipes/$id" params={{ id: r.id }} className="eyebrow text-brass hover:underline">Open recipe page</Link>
        </div>
      </div>
    </>
  );
}

function Closing() {
  return (
    <div className="p-8 md:col-span-2 md:p-16">
      <div className="text-center">
        <p className="font-display text-6xl tracking-[0.14em]">CHEF ERIC</p>
        <p className="eyebrow mt-4">Master Recipe Book · 2026 Edition</p>
        <p className="mt-2 font-display italic text-muted-foreground">End of current collection</p>
      </div>
      <details className="mx-auto mt-16 max-w-3xl border-t hairline pt-6">
        <summary className="eyebrow cursor-pointer text-brass">{sourceFragment.title} — preserved as found in the source</summary>
        <p className="mt-4 text-sm text-muted-foreground">
          The source notes that the Ishami Main Kitchen dishes were removed from this edition, yet these untitled component pages remain in the document. They are reproduced unchanged for transparency.
        </p>
        <div className="mt-8"><RecipeBody blocks={sourceFragment.blocks} compact /></div>
        <div className="mt-8"><ChefNotes notes={sourceFragment.chefNotes} /></div>
      </details>
    </div>
  );
}

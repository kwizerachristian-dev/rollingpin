import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHero } from "@/components/site/PageHero";
import { RecipeCard } from "@/components/site/RecipeCard";
import { categories, searchRecipes } from "@/data/book";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

type Search = { q?: string | undefined; cat?: string | undefined; fav?: boolean | undefined };

export const Route = createFileRoute("/recipes/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    q: typeof s["q"] === "string" && s["q"] ? s["q"] : undefined,
    cat: typeof s["cat"] === "string" && s["cat"] ? s["cat"] : undefined,
    fav: s["fav"] === true || s["fav"] === "true" ? true : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Recipe Library — Chef Eric's Master Recipe Book" },
      { name: "description", content: "Search all 44 recipes from Chef Eric's 2026 Master Recipe Book by name, ingredient or chapter." },
      { property: "og:title", content: "Recipe Library — Chef Eric" },
      { property: "og:description", content: "Search Chef Eric's pastry recipes by name, ingredient or chapter." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecipesPage,
});

const quick = ["chocolate", "vanilla", "coconut", "espresso", "caramel", "mango", "vegan", "gluten-free"];

function RecipesPage() {
  const { q = "", cat, fav } = Route.useSearch();
  const navigate = useNavigate({ from: "/recipes/" });
  const [input, setInput] = useState(q);
  const { ids } = useFavorites();
  const set = (patch: Partial<Search>) => navigate({ search: (s: Search) => ({ ...s, ...patch }), replace: true });
  const results = useMemo(() => {
    const r = searchRecipes(input, cat);
    return fav ? r.filter((x) => ids.includes(x.id)) : r;
  }, [input, cat, fav, ids]);

  return (
    <>
      <PageHero eyebrow="The recipe library" title={<>Every recipe, <em className="text-brass">searchable.</em></>}>
        Search by recipe name, ingredient, chapter or source-stated dietary label.
      </PageHero>
      <section className="sticky top-16 z-30 border-y hairline bg-background/90 backdrop-blur-md md:top-20">
        <div className="mx-auto max-w-7xl px-5 py-4 md:px-10">
          <label className="flex items-center gap-3 border-b border-foreground/30 pb-2 focus-within:border-brass">
            <Search className="size-5 text-brass" />
            <span className="sr-only">Search recipes</span>
            <input
              value={input}
              onChange={(e) => { setInput(e.target.value); set({ q: e.target.value || undefined }); }}
              placeholder="Search “chocolate”, “mango”, “sablé”…"
              className="w-full bg-transparent font-display text-2xl outline-none placeholder:text-muted-foreground/60"
            />
            {input && <button aria-label="Clear search" onClick={() => { setInput(""); set({ q: undefined }); }}><X className="size-5" /></button>}
          </label>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <Chip active={!cat && !fav} onClick={() => set({ cat: undefined, fav: undefined })}>All</Chip>
            <Chip active={!!fav} onClick={() => set({ fav: fav ? undefined : true })}>♥ Saved ({ids.length})</Chip>
            {categories.map((c) => (
              <Chip key={c.id} active={cat === c.id} onClick={() => set({ cat: cat === c.id ? undefined : c.id })}>{c.name}</Chip>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-10">
        <div className="mb-8 flex flex-wrap items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
          <span>{results.length} {results.length === 1 ? "recipe" : "recipes"}</span>
          {!input && <span className="hidden md:inline">· Try:</span>}
          {!input && quick.map((t) => (
            <button key={t} onClick={() => { setInput(t); set({ q: t }); }} className="underline decoration-brass underline-offset-4 hover:text-foreground">{t}</button>
          ))}
        </div>
        {results.length === 0 ? (
          <div className="grid place-items-center border hairline py-24 text-center">
            <p className="font-display text-4xl italic">Nothing in the book matches that.</p>
            <p className="mt-3 text-muted-foreground">{fav ? "You haven't saved any recipes here yet." : "Try another ingredient or clear the filters."}</p>
            <button onClick={() => { setInput(""); set({ q: undefined, cat: undefined, fav: undefined }); }} className="eyebrow mt-8 border-b border-brass pb-1">Reset search</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {results.map((r) => <RecipeCard key={r.id} recipe={r} />)}
          </div>
        )}
        <p className="mt-20 text-center text-sm text-muted-foreground">
          Prefer to read in order? <Link to="/book" className="underline decoration-brass underline-offset-4">Open Master Book mode</Link>
        </p>
      </section>
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn("eyebrow shrink-0 whitespace-nowrap border px-4 py-2 transition", active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-brass")}
    >
      {children}
    </button>
  );
}

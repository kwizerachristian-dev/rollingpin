import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Copy, Heart, Printer, Share2 } from "lucide-react";
import { toast } from "sonner";
import { ChefNotes, RecipeBody } from "@/components/site/RecipeBody";
import { Monogram, RecipeCard } from "@/components/site/RecipeCard";
import { categoryNumber, dietaryTags, getCategory, getRecipe, recipeAsText, recipeImage, recipes, recipesIn } from "@/data/book";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

import { useSiteConfig } from "@/hooks/use-site-config";
import { customEntryToRecipe } from "./recipes.index";

export const Route = createFileRoute("/recipes/$id")({
  loader: ({ params }) => {
    const recipe = getRecipe(params.id) ?? null;
    return { recipe, id: params.id };
  },
  head: ({ loaderData }) => {
    const r = loaderData?.recipe;
    const title = r ? `${r.name} — Chef Eric's Master Recipe Book` : "Recipe — Chef Eric";
    const desc = r ? `${r.name} from the ${getCategory(r.category)?.name} chapter of Chef Eric's 2026 Master Recipe Book at The Rolling Pin Bakery.` : "";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-5 py-48 text-center">
      <h1 className="text-5xl">Recipe not found</h1>
      <p className="mt-4 text-muted-foreground">This recipe isn't in the Master Recipe Book.</p>
      <Link to="/recipes" className="eyebrow mt-8 inline-block border-b border-brass pb-1">Back to the library</Link>
    </div>
  ),
  component: RecipePage,
});

function RecipePage() {
  const { recipe: bookRecipe, id } = Route.useLoaderData();
  const { doc } = useSiteConfig(false);
  const { isFav, toggle } = useFavorites();
  const customMatch = !bookRecipe ? doc.customRecipes.find((c) => c.id === id) : undefined;
  const r = bookRecipe ?? (customMatch ? customEntryToRecipe(customMatch) : null);

  if (!r) {
    return (
      <div className="mx-auto max-w-xl px-5 py-48 text-center">
        <h1 className="text-5xl">Recipe not found</h1>
        <p className="mt-4 text-muted-foreground">This recipe isn't in the Master Recipe Book.</p>
        <Link to="/recipes" className="eyebrow mt-8 inline-block border-b border-brass pb-1">Back to the library</Link>
      </div>
    );
  }

  const cat = getCategory(r.category) ?? { id: r.category, name: r.category, count: 1, unit: "recipe" };
  const img = recipeImage(r);
  const heroSrc = r.image || img?.src;
  const fav = isFav(r.id);
  const idx = recipes.findIndex((x) => x.id === r.id);
  const prev = recipes[idx - 1];
  const next = recipes[idx + 1];
  const related = recipesIn(r.category).filter((x) => x.id !== r.id).slice(0, 4);
  const tags = dietaryTags(r);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: r.name, url }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    }
  };
  const copy = async () => {
    await navigator.clipboard.writeText(recipeAsText(r));
    toast("Recipe copied to clipboard");
  };

  return (
    <article className="print-area">
      <header className={cn("relative", img ? "bg-cocoa text-cocoa-foreground" : "bg-paper")}>
        <div className="mx-auto grid max-w-7xl min-w-0 gap-8 px-4 pb-14 pt-24 sm:px-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-10 md:px-10 md:pb-20 md:pt-36">
          <div className="flex flex-col justify-end">
            <Link to="/recipes" search={{ cat: r.category }} className="no-print eyebrow inline-flex items-center gap-2 text-brass hover:underline">
              <ArrowLeft className="size-4" /> {cat.name}
            </Link>
            <p className="eyebrow mt-8 opacity-70">Chapter {categoryNumber(r.category)}{r.sourcePage ? ` · Source page ${r.sourcePage}` : ""}</p>
            <h1 className="mt-4 text-5xl leading-[0.95] md:text-7xl animate-hero-in">{r.name}</h1>
            {r.sourceTitle && <p className="mt-3 font-display text-xl italic opacity-70">As titled in the book: “{r.sourceTitle}”</p>}
            <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-current/20 pt-6">
              {r.yield && (
                <div><p className="eyebrow opacity-60">Yield / Portion</p><p className="mt-1 font-display text-2xl">{r.yield}</p></div>
              )}
              {tags.length > 0 && (
                <div><p className="eyebrow opacity-60">Dietary (as stated)</p><p className="mt-1 font-display text-2xl">{tags.join(" · ")}</p></div>
              )}
            </div>
            <div className="no-print mt-8 flex flex-wrap gap-2">
              <Action onClick={() => toggle(r.id)} pressed={fav} label={fav ? "Saved" : "Save"}><Heart className={cn("size-4", fav && "fill-brass text-brass")} /></Action>
              <Action onClick={() => window.print()} label="Print"><Printer className="size-4" /></Action>
              <Action onClick={share} label="Share"><Share2 className="size-4" /></Action>
              <Action onClick={copy} label="Copy"><Copy className="size-4" /></Action>
            </div>
          </div>
          <div className="aspect-[4/5] overflow-hidden md:max-h-[640px]">
            {heroSrc ? <img src={heroSrc} alt={r.name} className="h-full w-full object-cover animate-hero-zoom" /> : <Monogram text={cat.name} number={categoryNumber(r.category)} />}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-16 md:py-24">
        <RecipeBody blocks={r.blocks} />
        <div className="mt-14"><ChefNotes notes={r.chefNotes} /></div>
        <p className="mt-14 text-center text-xs text-muted-foreground">Chef Eric • Master Recipe Book • 2026{r.sourcePage ? ` • Page ${r.sourcePage}` : ""}</p>
      </div>

      <nav aria-label="Recipe navigation" className="no-print border-y hairline">
        <div className="mx-auto grid max-w-7xl grid-cols-2 px-5 md:px-10">
          {prev ? (
            <Link to="/recipes/$id" params={{ id: prev.id }} className="group py-8 pr-4">
              <span className="eyebrow inline-flex items-center gap-2 text-brass"><ArrowLeft className="size-4" />Previous</span>
              <span className="mt-2 block font-display text-xl md:text-2xl group-hover:text-brass">{prev.name}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link to="/recipes/$id" params={{ id: next.id }} className="group border-l hairline py-8 pl-4 text-right">
              <span className="eyebrow inline-flex items-center gap-2 text-brass">Next<ArrowRight className="size-4" /></span>
              <span className="mt-2 block font-display text-xl md:text-2xl group-hover:text-brass">{next.name}</span>
            </Link>
          )}
        </div>
      </nav>

      {related.length > 0 && (
        <section className="no-print mx-auto max-w-7xl px-5 py-20 md:px-10">
          <h2 className="text-4xl">More from {cat.name}</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((x) => <RecipeCard key={x.id} recipe={x} />)}
          </div>
        </section>
      )}
    </article>
  );
}

function Action({ onClick, label, pressed, children }: { onClick: () => void; label: string; pressed?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={pressed} className="eyebrow inline-flex items-center gap-2 border border-current/25 px-4 py-2.5 transition hover:border-brass hover:text-brass">
      {children}{label}
    </button>
  );
}

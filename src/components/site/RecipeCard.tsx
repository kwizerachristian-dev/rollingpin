import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { categoryNumber, dietaryTags, getCategory, ingredientsOf, recipeImage, type Recipe } from "@/data/book";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

export function Monogram({ text, number, className }: { text: string; number?: string; className?: string }) {
  return (
    <div className={cn("grain relative flex h-full w-full flex-col items-center justify-center bg-paper p-6 text-center", className)}>
      <div className="absolute inset-3 border hairline" />
      {number && <span className="eyebrow text-brass">Nº {number}</span>}
      <span className="mt-3 font-display text-2xl italic leading-tight text-foreground/80">{text}</span>
    </div>
  );
}

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const img = recipeImage(recipe);
  const src = recipe.image || img?.src;
  const cat = getCategory(recipe.category);
  const { isFav, toggle } = useFavorites();
  const fav = isFav(recipe.id);
  const count = ingredientsOf(recipe).length;
  return (
    <article className="group relative flex flex-col animate-in fade-in slide-in-from-bottom-2 duration-500">
      <Link to="/recipes/$id" params={{ id: recipe.id }} className="block">
        <div className="aspect-[4/5] overflow-hidden">
          {src ? (
            <img src={src} alt={recipe.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" />
          ) : (
            <Monogram text={recipe.name} number={categoryNumber(recipe.category)} className="transition-colors duration-500 group-hover:bg-accent" />
          )}
        </div>
        <div className="mt-4">
          <p className="eyebrow text-brass">{cat?.name}</p>
          <h3 className="mt-2 text-2xl leading-tight transition-colors group-hover:text-brass">{recipe.name}</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {recipe.yield ? recipe.yield : `${count} ingredients`}
            {dietaryTags(recipe).length > 0 && ` · ${dietaryTags(recipe).join(" · ")}`}
          </p>
        </div>
      </Link>
      <button
        onClick={() => toggle(recipe.id)}
        aria-label={fav ? `Remove ${recipe.name} from favourites` : `Save ${recipe.name} to favourites`}
        aria-pressed={fav}
        className="absolute right-3 top-3 rounded-full bg-background/80 p-2 backdrop-blur transition hover:bg-background"
      >
        <Heart className={cn("size-4", fav && "fill-brass text-brass")} />
      </button>
    </article>
  );
}

import type { Block } from "@/data/book";
import { cn } from "@/lib/utils";

/** Renders recipe blocks exactly as extracted from the source book. */
export function RecipeBody({ blocks, compact = false }: { blocks: Block[]; compact?: boolean }) {
  let stepOffset = 0;
  return (
    <div className="space-y-5">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "component":
            stepOffset = 0;
            return (
              <h3 key={i} className={cn("border-t hairline pt-8 text-3xl", compact && "pt-5 text-2xl", i === 0 && "border-t-0 pt-0")}>
                {b.text}
              </h3>
            );
          case "label":
            stepOffset = 0;
            return (
              <p key={i} className="eyebrow pt-3 text-brass">
                {b.final ? "Method · Assembly" : b.text}
              </p>
            );
          case "table":
            return (
              <table key={i} className="w-full border-collapse text-[0.95rem]">
                <thead className="sr-only">
                  <tr><th>Ingredient</th><th>Quantity</th></tr>
                </thead>
                <tbody>
                  {b.rows.map((r, j) => (
                    <tr key={j} className="border-b border-dotted border-border">
                      <td className="py-2.5 pr-4">{r[0]}</td>
                      <td className="py-2.5 text-right font-medium tabular-nums whitespace-nowrap">{r[1]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            );
          case "steps": {
            const start = stepOffset;
            stepOffset += b.items.length;
            return (
              <ol key={i} className="space-y-4">
                {b.items.map((s, j) => (
                  <li key={j} className="grid grid-cols-[2.25rem_1fr] gap-3">
                    <span className="font-display text-2xl leading-none text-brass">{start + j + 1}</span>
                    <span className="leading-relaxed">{s}</span>
                  </li>
                ))}
              </ol>
            );
          }
          case "bullets":
            return (
              <ul key={i} className="space-y-2.5">
                {b.items.map((s, j) => (
                  <li key={j} className="grid grid-cols-[1.25rem_1fr] leading-relaxed">
                    <span className="mt-2.5 size-1.5 rotate-45 bg-brass" aria-hidden />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            );
          default:
            return (
              <p key={i} className="leading-relaxed text-foreground/85">
                {b.text}
              </p>
            );
        }
      })}
    </div>
  );
}

export function ChefNotes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <aside className="relative border-l-2 border-brass bg-paper px-6 py-6 md:px-8">
      <p className="eyebrow text-brass">Chef's Notes</p>
      {notes.map((n, i) => (
        <p key={i} className="mt-3 font-display text-xl italic leading-snug md:text-2xl">
          {n}
        </p>
      ))}
    </aside>
  );
}

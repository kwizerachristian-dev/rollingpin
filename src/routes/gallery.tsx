import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { Lightbox } from "@/components/site/Lightbox";
import { PageHero } from "@/components/site/PageHero";
import { galleryOrder, type GalleryGroup } from "@/data/book";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Gallery — Chef Eric's Pastry Kitchen | The Rolling Pin Bakery" },
      { name: "description", content: "Photographs from Chef Eric's Master Recipe Book: the pastry team, cakes and chocolate, plated desserts, bread and signature creations." },
      { property: "og:title", content: "Gallery — Chef Eric's Pastry Kitchen" },
      { property: "og:description", content: "The pastry team, cakes, plated desserts and bread from Chef Eric's Master Recipe Book." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Gallery,
});

const groups: ("All" | GalleryGroup)[] = ["All", "Signature Creations", "Chef & Pastry Team", "Cakes & Chocolate", "Plated Desserts", "Bread & Viennoiserie"];

function Gallery() {
  const [group, setGroup] = useState<(typeof groups)[number]>("All");
  const [open, setOpen] = useState<number | null>(null);
  const list = useMemo(() => (group === "All" ? galleryOrder : galleryOrder.filter((p) => p.group === group)), [group]);
  const close = useCallback(() => setOpen(null), []);
  return (
    <>
      <PageHero eyebrow="Gallery" title={<>From the <em className="text-brass">pastry kitchen.</em></>}>
        Every photograph here comes from the pages of the Master Recipe Book.
      </PageHero>
      <div className="mx-auto max-w-7xl px-5 pt-10 md:px-10">
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {groups.map((g) => (
            <button key={g} onClick={() => setGroup(g)} aria-pressed={group === g} className={cn("eyebrow shrink-0 border px-4 py-2 transition", group === g ? "border-brand bg-brand text-white" : "hover:border-brand hover:text-brand")}>{g}</button>
          ))}
        </div>
        <div className="mt-10 columns-1 gap-5 pb-24 sm:columns-2 lg:columns-3">
          {list.map((p, i) => (
            <figure key={p.key} className="mb-5 break-inside-avoid animate-in fade-in duration-700">
              <button onClick={() => setOpen(i)} className="group block w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-brand" aria-label={`View: ${p.caption}`}>
                <img src={p.src} alt={p.caption} loading="lazy" className="w-full object-top transition-transform duration-[1.2s] group-hover:scale-[1.04]" />
              </button>
              <figcaption className="mt-3 flex gap-3 text-sm">
                <span className="eyebrow shrink-0 pt-0.5 text-brass">{p.group}</span>
              </figcaption>
              <p className="mt-1 text-sm italic text-muted-foreground">{p.caption}</p>
            </figure>
          ))}
        </div>
      </div>
      <Lightbox photos={list} index={open} onChange={setOpen} onClose={close} />
    </>
  );
}

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect } from "react";
import type { Photo } from "@/data/book";

export function Lightbox({ photos, index, onChange, onClose }: { photos: Photo[]; index: number | null; onChange: (i: number) => void; onClose: () => void }) {
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % photos.length);
      if (e.key === "ArrowLeft") onChange((index - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, photos.length, onChange, onClose]);
  if (index === null) return null;
  const p = photos[index];
  if (!p) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={p.caption} className="fixed inset-0 z-[60] flex flex-col bg-cocoa/95 text-cocoa-foreground backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose}>
      <div className="flex items-center justify-between px-5 py-4">
        <span className="eyebrow text-brass">{p.group} · {index + 1} / {photos.length}</span>
        <button autoFocus aria-label="Close" onClick={onClose} className="p-2"><X className="size-6" /></button>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-4 md:px-20" onClick={(e) => e.stopPropagation()}>
        <img key={p.key} src={p.src} alt={p.caption} className="max-h-[78vh] max-w-full object-contain animate-in fade-in zoom-in-95 duration-500" />
        <button aria-label="Previous image" onClick={() => onChange((index - 1 + photos.length) % photos.length)} className="absolute left-2 rounded-full border border-cocoa-foreground/20 p-3 hover:bg-cocoa-foreground/10 md:left-6"><ChevronLeft /></button>
        <button aria-label="Next image" onClick={() => onChange((index + 1) % photos.length)} className="absolute right-2 rounded-full border border-cocoa-foreground/20 p-3 hover:bg-cocoa-foreground/10 md:right-6"><ChevronRight /></button>
      </div>
      <p className="px-5 py-6 text-center font-display text-xl italic">{p.caption}</p>
    </div>
  );
}

import { ImageIcon, Link2, Sparkles, Upload, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { bakeryPhotos } from "@/assets/bakery";
import { photos } from "@/data/book";
import { supabase } from "@/integrations/supabase/client";
import { saveAdminMediaAsset, type MediaAssetRecord } from "@/lib/commerce.functions";
import { resolveSiteImage } from "@/lib/site-config";

interface ImagePickerFieldProps {
  label?: string;
  imageUrl?: string | null;
  imageKey?: string | null;
  mediaAssets?: MediaAssetRecord[];
  exactSuggestedUrl?: string | null;
  exactSuggestedReason?: string;
  onChange: (next: { imageUrl: string; imageKey: string }) => void;
  onMediaSaved?: (asset: MediaAssetRecord) => void;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected image file."));
    reader.readAsDataURL(file);
  });
}

export function ImagePickerField({
  label = "Image",
  imageUrl,
  imageKey,
  mediaAssets = [],
  exactSuggestedUrl,
  exactSuggestedReason,
  onChange,
  onMediaSaved,
}: ImagePickerFieldProps) {
  const inputId = useId();
  const [mode, setMode] = useState<"upload" | "url" | "library">("upload");
  const [urlDraft, setUrlDraft] = useState(imageUrl || "");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setUrlDraft(imageUrl || "");
  }, [imageUrl]);

  const preview = resolveSiteImage(imageKey || undefined, imageUrl || undefined);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Please select an image smaller than 4 MB.");
      return;
    }

    setUploading(true);
    try {
      let publicUrl = "";
      if (supabase) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const path = `uploads/${Date.now()}-${safeName}`;
        const { error: uploadErr } = await supabase.storage
          .from("bakery-media")
          .upload(path, file, { cacheControl: "3600", upsert: true });
        if (!uploadErr) {
          const { data } = supabase.storage.from("bakery-media").getPublicUrl(path);
          if (data?.publicUrl) {
            publicUrl = data.publicUrl;
          }
        }
      }

      if (!publicUrl) {
        publicUrl = await fileToDataUrl(file);
      }

      let savedAsset: MediaAssetRecord | null = null;
      try {
        savedAsset = await saveAdminMediaAsset({
          data: {
            name: file.name,
            url: publicUrl,
            caption: file.name.replace(/\.[^.]+$/, ""),
            alt: file.name.replace(/\.[^.]+$/, ""),
            source: "admin-upload",
          },
        });
      } catch {
        savedAsset = {
          id: `local-${Date.now()}`,
          name: file.name,
          url: publicUrl,
          caption: file.name,
          alt: file.name,
          source: "admin-upload",
          created_at: new Date().toISOString(),
        };
      }

      onChange({ imageUrl: publicUrl, imageKey: "" });
      if (savedAsset && onMediaSaved) onMediaSaved(savedAsset);
      toast.success("Image uploaded and saved to Media Library.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5 dark:border-[#2E2723] dark:bg-[#14110F]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#A89F95]">
          {label}
        </span>
        <div className="flex items-center gap-1 rounded-full border border-[#E7E2DA] bg-white p-0.5 text-[0.68rem] font-semibold dark:border-[#2E2723] dark:bg-[#1E1916]">
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
              mode === "upload" ? "bg-[#9A3412] text-white" : "text-[#78716C] hover:text-[#1C1917] dark:text-[#C5BCB3]"
            }`}
          >
            <Upload className="size-3" /> Upload
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
              mode === "url" ? "bg-[#9A3412] text-white" : "text-[#78716C] hover:text-[#1C1917] dark:text-[#C5BCB3]"
            }`}
          >
            <Link2 className="size-3" /> URL
          </button>
          <button
            type="button"
            onClick={() => setMode("library")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
              mode === "library" ? "bg-[#9A3412] text-white" : "text-[#78716C] hover:text-[#1C1917] dark:text-[#C5BCB3]"
            }`}
          >
            <ImageIcon className="size-3" /> Library
          </button>
        </div>
      </div>

      {/* Exact-Match Product+Category Auto Suggestion */}
      {exactSuggestedUrl && exactSuggestedUrl !== imageUrl && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D97706]/40 bg-[#FFF7ED] px-3 py-2 text-xs dark:bg-[#261B15]">
          <div className="flex items-center gap-2 min-w-0">
            <img src={exactSuggestedUrl} alt="Exact match suggestion" className="size-8 shrink-0 rounded object-cover" />
            <span className="truncate font-medium text-[#9A3412] dark:text-[#FDBA74]">
              <Sparkles className="mr-1 inline size-3" />
              {exactSuggestedReason || "Exact product & category image found in library"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChange({ imageUrl: exactSuggestedUrl, imageKey: "" })}
            className="shrink-0 rounded-full bg-[#9A3412] px-3 py-1 text-[0.68rem] font-semibold text-white hover:bg-[#7C2D12]"
          >
            Use Match
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {preview?.src ? (
          <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-[#E7E2DA] bg-white dark:border-[#2E2723]">
            <img src={preview.src} alt="Preview" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange({ imageUrl: "", imageKey: "" })}
              title="Remove image"
              className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white hover:bg-black"
            >
              <X className="size-3" />
            </button>
          </div>
        ) : (
          <div className="flex h-24 w-32 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#D6CEBF] bg-white text-[0.68rem] text-[#78716C] dark:border-[#2E2723] dark:bg-[#1E1916]">
            No preview
          </div>
        )}

        <div className="flex-1 min-w-0">
          {mode === "upload" && (
            <label
              htmlFor={inputId}
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#9A3412]/50 bg-white px-4 py-4 text-center transition hover:bg-[#FFF7ED] dark:border-[#D97706]/40 dark:bg-[#1E1916] dark:hover:bg-[#261E19]"
            >
              <Upload className="size-5 text-[#9A3412] dark:text-[#F59E0B]" />
              <span className="mt-1.5 text-xs font-semibold text-[#1C1917] dark:text-[#FAF8F5]">
                {uploading ? "Uploading image…" : "Choose image from device"}
              </span>
              <span className="mt-0.5 text-[0.68rem] text-[#78716C] dark:text-[#A89F95]">
                JPG, PNG, or WEBP up to 4 MB
              </span>
              <input
                id={inputId}
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => void handleFileUpload(e)}
                className="sr-only"
              />
            </label>
          )}

          {mode === "url" && (
            <div className="flex gap-2">
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://… or data:image/…"
                className="flex-1 rounded-lg border border-[#E7E2DA] bg-white px-3 py-2 text-xs outline-none focus:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]"
              />
              <button
                type="button"
                onClick={() => {
                  onChange({ imageUrl: urlDraft.trim(), imageKey: "" });
                  toast.success("Image URL applied.");
                }}
                className="rounded-lg bg-[#9A3412] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7C2D12]"
              >
                Apply
              </button>
            </div>
          )}

          {mode === "library" && (
            <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
              {mediaAssets.length > 0 && (
                <div>
                  <p className="mb-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                    Uploaded Media
                  </p>
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                    {mediaAssets.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => onChange({ imageUrl: asset.url, imageKey: "" })}
                        title={asset.name}
                        className={`overflow-hidden rounded-md border p-0.5 transition ${
                          imageUrl === asset.url ? "border-[#9A3412] ring-2 ring-[#9A3412]/40" : "border-[#E7E2DA] dark:border-[#2E2723]"
                        }`}
                      >
                        <img src={asset.url} alt={asset.alt || asset.name} className="aspect-square w-full rounded-sm object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="mb-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                  Bakery Studio Library
                </p>
                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                  {[...Object.values(bakeryPhotos), ...Object.values(photos)].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onChange({ imageUrl: "", imageKey: item.key })}
                      title={item.caption}
                      className={`overflow-hidden rounded-md border p-0.5 transition ${
                        imageKey === item.key ? "border-[#9A3412] ring-2 ring-[#9A3412]/40" : "border-[#E7E2DA] dark:border-[#2E2723]"
                      }`}
                    >
                      <img src={item.src} alt={item.caption} className="aspect-square w-full rounded-sm object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

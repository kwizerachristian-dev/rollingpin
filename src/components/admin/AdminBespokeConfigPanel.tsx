import { Plus, Save, Trash2, Truck, Cake, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import { Button } from "@/components/ui/button";
import { applySiteMutation, useSiteConfig } from "@/hooks/use-site-config";
import {
  KIGALI_DELIVERY_DESTINATIONS,
  type KigaliDeliveryDestination,
} from "@/lib/kigali-delivery";
import {
  createDefaultBespokeConfig,
  resolveSiteImage,
  type BespokeCakeConfig,
  type BespokeOccasionConfig,
  type BespokeSizeOption,
  type BespokeSpongeOption,
} from "@/lib/site-config";
import { cn } from "@/lib/utils";

export function AdminBespokeConfigPanel({ actorEmail }: { actorEmail: string }) {
  const { doc } = useSiteConfig(true);
  const [subTab, setSubTab] = useState<"occasions" | "sponges" | "delivery">("occasions");
  const [draft, setDraft] = useState<BespokeCakeConfig>(() =>
    JSON.parse(JSON.stringify(doc.bespokeConfig ?? createDefaultBespokeConfig())) as BespokeCakeConfig,
  );
  const [selectedOccId, setSelectedOccId] = useState<string>(draft.occasions[0]?.id ?? "wedding");
  const [saving, setSaving] = useState(false);

  const activeOccasion =
    draft.occasions.find((o) => o.id === selectedOccId) ?? draft.occasions[0] ?? null;

  function updateOccasion(occId: string, patch: Partial<BespokeOccasionConfig>) {
    setDraft((prev) => ({
      ...prev,
      occasions: prev.occasions.map((o) => (o.id === occId ? { ...o, ...patch } : o)),
    }));
  }

  function addOccasion() {
    const id = `occ-${Date.now().toString(36)}`;
    const nextOcc: BespokeOccasionConfig = {
      id,
      name: "New Occasion",
      tagline: "Tailored decoration & tasting profile",
      description: "Crafted to order at our Gikondo bakehouse.",
      imageKey: "subCustomCake",
      isWeddingStyle: false,
      sizes: [
        {
          id: `${id}-std`,
          label: '10" Classic',
          guests: "16–20 guests",
          priceRwf: 25000,
          maxMultiplier: 1.35,
          description: "Signature layered celebration cake.",
          imageKey: "subCustomCake",
        },
      ],
    };
    setDraft((prev) => ({ ...prev, occasions: [...prev.occasions, nextOcc] }));
    setSelectedOccId(id);
  }

  function removeOccasion(occId: string) {
    if (draft.occasions.length <= 1) {
      toast.error("Keep at least one occasion option.");
      return;
    }
    const remaining = draft.occasions.filter((o) => o.id !== occId);
    setDraft((prev) => ({ ...prev, occasions: remaining }));
    if (selectedOccId === occId && remaining[0]) {
      setSelectedOccId(remaining[0].id);
    }
  }

  function addSizeToOccasion(occId: string) {
    const size: BespokeSizeOption = {
      id: `sz-${Date.now().toString(36)}`,
      label: 'New Size / Tier',
      guests: "12–16 guests",
      priceRwf: 30000,
      maxMultiplier: 1.35,
      description: "Freshly baked and custom-finished to order.",
      imageKey: "subBirthdayCake",
    };
    setDraft((prev) => ({
      ...prev,
      occasions: prev.occasions.map((o) =>
        o.id === occId ? { ...o, sizes: [...o.sizes, size] } : o,
      ),
    }));
  }

  function updateSize(occId: string, sizeId: string, patch: Partial<BespokeSizeOption>) {
    setDraft((prev) => ({
      ...prev,
      occasions: prev.occasions.map((o) =>
        o.id === occId
          ? {
              ...o,
              sizes: o.sizes.map((s) => (s.id === sizeId ? { ...s, ...patch } : s)),
            }
          : o,
      ),
    }));
  }

  function removeSize(occId: string, sizeId: string) {
    setDraft((prev) => ({
      ...prev,
      occasions: prev.occasions.map((o) =>
        o.id === occId
          ? { ...o, sizes: o.sizes.filter((s) => s.id !== sizeId) }
          : o,
      ),
    }));
  }

  function addSponge() {
    const next: BespokeSpongeOption = {
      id: `sp-${Date.now().toString(36)}`,
      name: "New Sponge & Glaze",
      description: "Silky layers finished with Belgian couverture.",
      priceDeltaRwf: 0,
      imageKey: "opera",
    };
    setDraft((prev) => ({ ...prev, sponges: [...prev.sponges, next] }));
  }

  function updateSponge(id: string, patch: Partial<BespokeSpongeOption>) {
    setDraft((prev) => ({
      ...prev,
      sponges: prev.sponges.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }

  function removeSponge(id: string) {
    if (draft.sponges.length <= 1) {
      toast.error("Keep at least one sponge option.");
      return;
    }
    setDraft((prev) => ({ ...prev, sponges: prev.sponges.filter((s) => s.id !== id) }));
  }

  function updateRate(index: number, patch: Partial<KigaliDeliveryDestination>) {
    setDraft((prev) => ({
      ...prev,
      deliveryDestinations: prev.deliveryDestinations.map((r, i) => {
        if (i !== index) return r;
        const merged = { ...r, ...patch };
        merged.priceLabel =
          merged.priceMinRwf === merged.priceMaxRwf
            ? `${merged.priceMinRwf.toLocaleString()} RWF`
            : `${merged.priceMinRwf.toLocaleString()}–${merged.priceMaxRwf.toLocaleString()} RWF`;
        return merged;
      }),
    }));
  }

  function addDeliveryRow() {
    const nextNo = String(draft.deliveryDestinations.length + 1).padStart(2, "0");
    setDraft((prev) => ({
      ...prev,
      deliveryDestinations: [
        ...prev.deliveryDestinations,
        {
          no: nextNo,
          destination: "New Area",
          aliases: [],
          district: "Gasabo",
          zone: 2,
          priceMinRwf: 2000,
          priceMaxRwf: 2500,
          priceLabel: "2,000–2,500 RWF",
        },
      ],
    }));
  }

  function resetRatesToOfficial() {
    setDraft((prev) => ({
      ...prev,
      deliveryDestinations: KIGALI_DELIVERY_DESTINATIONS,
    }));
    toast.success("Restored official 34-row Kigali delivery list (remember to Save & Publish).");
  }

  function saveAndPublish() {
    setSaving(true);
    try {
      applySiteMutation(
        (siteDraft) => {
          siteDraft.bespokeConfig = JSON.parse(JSON.stringify(draft)) as BespokeCakeConfig;
        },
        {
          targetPage: "custom-cake",
          description: "Updated Bespoke Cake Studio occasions, sizes, sponges & Kigali delivery rates",
          actor: actorEmail,
          actorType: "admin",
          autoPublish: true,
        },
      );
      toast.success("Bespoke Cake Studio & Kigali delivery rates published live!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save bespoke settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-4 dark:border-[#33261F] dark:bg-[#1B130F]">
        <div className="min-w-0">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[#C68343]">
            Live Configurator Manager
          </p>
          <h2 className="font-display text-2xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">
            Bespoke Cake Studio &amp; Delivery Rates
          </h2>
          <p className="text-xs text-[#6E5648] dark:text-[#BCA89B]">
            Edit every occasion, tailored size/tier price, sponge &amp; glaze, preview image, and all 34 Kigali delivery zones.
          </p>
        </div>
        <Button
          onClick={saveAndPublish}
          disabled={saving}
          className="min-h-[42px] rounded-full bg-[#C68343] px-5 text-xs font-bold text-[#1D120C] hover:bg-[#d99b56]"
        >
          <Save className="mr-1.5 size-4" />
          {saving ? "Publishing…" : "Save & Publish Live"}
        </Button>
      </div>

      {/* Sub-navigation */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: "occasions", label: "Occasions & Tailored Sizes", icon: Cake },
            { id: "sponges", label: "Sponges & Glazes", icon: Sparkles },
            { id: "delivery", label: "Kigali Delivery List (34)", icon: Truck },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={cn(
                "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition",
                active
                  ? "bg-[#1D120C] text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                  : "border border-[#E5D9CB] bg-[#FDFBF8] text-[#6E5648] dark:border-[#33261F] dark:bg-[#1B130F] dark:text-[#BCA89B]",
              )}
            >
              <Icon className="size-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OCCASIONS & TAILORED SIZES */}
      {subTab === "occasions" && (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="space-y-2 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-3 dark:border-[#33261F] dark:bg-[#1B130F]">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                Occasions
              </span>
              <button
                type="button"
                onClick={addOccasion}
                className="inline-flex items-center gap-1 rounded-full bg-[#F4E6D4] px-2.5 py-1 text-[0.68rem] font-bold text-[#5E172E]"
              >
                <Plus className="size-3" /> Add
              </button>
            </div>
            {draft.occasions.map((occ) => (
              <button
                key={occ.id}
                type="button"
                onClick={() => setSelectedOccId(occ.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition",
                  activeOccasion?.id === occ.id
                    ? "bg-[#1D120C] text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                    : "hover:bg-[#F2EAE0] dark:hover:bg-[#261B15]",
                )}
              >
                <span className="truncate">{occ.name}</span>
                <span className="ml-2 shrink-0 font-mono text-[0.65rem] opacity-75">
                  {occ.sizes.length} sizes
                </span>
              </button>
            ))}
          </div>

          {activeOccasion && (
            <div className="min-w-0 space-y-5 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-4 sm:p-5 dark:border-[#33261F] dark:bg-[#1B130F]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D9CB] pb-3 dark:border-[#33261F]">
                <h3 className="font-display text-xl font-bold">{activeOccasion.name} Settings</h3>
                <button
                  type="button"
                  onClick={() => removeOccasion(activeOccasion.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-[0.68rem] font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="size-3" /> Remove Occasion
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="font-semibold text-[#6E5648]">Occasion Name</span>
                  <input
                    value={activeOccasion.name}
                    onChange={(e) => updateOccasion(activeOccasion.id, { name: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-[#6E5648]">Short Tagline</span>
                  <input
                    value={activeOccasion.tagline}
                    onChange={(e) => updateOccasion(activeOccasion.id, { tagline: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-[#6E5648]">Description</span>
                <textarea
                  rows={2}
                  value={activeOccasion.description}
                  onChange={(e) => updateOccasion(activeOccasion.id, { description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(activeOccasion.isWeddingStyle)}
                  onChange={(e) =>
                    updateOccasion(activeOccasion.id, { isWeddingStyle: e.target.checked })
                  }
                />
                Use Wedding Cake custom transport &amp; delivery quotation policy
              </label>

              <ImagePickerField
                label="Occasion Preview Image (shown when selected)"
                imageKey={activeOccasion.imageKey ?? null}
                imageUrl={activeOccasion.imageUrl ?? null}
                onChange={({ imageKey, imageUrl }) =>
                  updateOccasion(activeOccasion.id, { imageKey, imageUrl })
                }
              />

              {/* Tailored Sizes & Tiers */}
              <div className="space-y-3 border-t border-[#E5D9CB] pt-4 dark:border-[#33261F]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-lg font-bold">
                      Stage 2: {activeOccasion.name} Sizes &amp; Tiers
                    </h4>
                    <p className="text-xs text-[#6E5648]">
                      These tailored prices appear only when a customer chooses {activeOccasion.name}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addSizeToOccasion(activeOccasion.id)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#1D120C] px-4 text-xs font-semibold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                  >
                    <Plus className="size-3.5" /> Add Size
                  </button>
                </div>

                {activeOccasion.sizes.map((sz) => {
                  const thumb = resolveSiteImage(sz.imageKey, sz.imageUrl);
                  return (
                    <div
                      key={sz.id}
                      className="space-y-3 rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] p-3.5 dark:border-[#33261F] dark:bg-[#130D0A]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {thumb && (
                            <img
                              src={thumb.src}
                              alt={sz.label}
                              className="size-12 shrink-0 rounded-xl object-cover"
                            />
                          )}
                          <p className="truncate font-display text-base font-bold">{sz.label}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSize(activeOccasion.id, sz.id)}
                          aria-label={`Remove ${sz.label}`}
                          className="rounded-full p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="text-xs">
                          <span className="text-[#6E5648]">Label</span>
                          <input
                            value={sz.label}
                            onChange={(e) => updateSize(activeOccasion.id, sz.id, { label: e.target.value })}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-white px-2.5 text-xs dark:border-[#33261F] dark:bg-[#1B130F]"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="text-[#6E5648]">Guests</span>
                          <input
                            value={sz.guests}
                            onChange={(e) => updateSize(activeOccasion.id, sz.id, { guests: e.target.value })}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-white px-2.5 text-xs dark:border-[#33261F] dark:bg-[#1B130F]"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="text-[#6E5648]">Base Price (RWF)</span>
                          <input
                            type="number"
                            min={0}
                            value={sz.priceRwf}
                            onChange={(e) =>
                              updateSize(activeOccasion.id, sz.id, {
                                priceRwf: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-white px-2.5 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#1B130F]"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="text-[#6E5648]">Max Multiplier</span>
                          <input
                            type="number"
                            step={0.05}
                            min={1}
                            max={3}
                            value={sz.maxMultiplier}
                            onChange={(e) =>
                              updateSize(activeOccasion.id, sz.id, {
                                maxMultiplier: Math.max(1, Number(e.target.value) || 1.35),
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-white px-2.5 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#1B130F]"
                          />
                        </label>
                      </div>

                      <input
                        value={sz.description}
                        onChange={(e) => updateSize(activeOccasion.id, sz.id, { description: e.target.value })}
                        placeholder="Short description"
                        className="min-h-[38px] w-full rounded-lg border border-[#E5D9CB] bg-white px-2.5 text-xs dark:border-[#33261F] dark:bg-[#1B130F]"
                      />

                      <ImagePickerField
                        label="Size / Tier Image"
                        imageKey={sz.imageKey ?? null}
                        imageUrl={sz.imageUrl ?? null}
                        onChange={({ imageKey, imageUrl }) =>
                          updateSize(activeOccasion.id, sz.id, { imageKey, imageUrl })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SPONGES & GLAZES */}
      {subTab === "sponges" && (
        <div className="space-y-3 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-4 sm:p-5 dark:border-[#33261F] dark:bg-[#1B130F]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold">Stage 3: Sponges &amp; Glazes</h3>
            <button
              type="button"
              onClick={addSponge}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#1D120C] px-4 text-xs font-semibold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
            >
              <Plus className="size-3.5" /> Add Sponge
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {draft.sponges.map((sp) => (
              <div
                key={sp.id}
                className="space-y-3 rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] p-4 dark:border-[#33261F] dark:bg-[#130D0A]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-base font-bold">{sp.name}</span>
                  <button
                    type="button"
                    onClick={() => removeSponge(sp.id)}
                    className="rounded-full p-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-[1fr_130px]">
                  <input
                    value={sp.name}
                    onChange={(e) => updateSponge(sp.id, { name: e.target.value })}
                    placeholder="Sponge & glaze name"
                    className="min-h-[38px] rounded-lg border border-[#E5D9CB] bg-white px-2.5 text-xs dark:border-[#33261F] dark:bg-[#1B130F]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={sp.priceDeltaRwf}
                    onChange={(e) =>
                      updateSponge(sp.id, { priceDeltaRwf: Math.max(0, Number(e.target.value) || 0) })
                    }
                    placeholder="+RWF"
                    className="min-h-[38px] rounded-lg border border-[#E5D9CB] bg-white px-2.5 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#1B130F]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={sp.description}
                  onChange={(e) => updateSponge(sp.id, { description: e.target.value })}
                  className="w-full rounded-lg border border-[#E5D9CB] bg-white p-2.5 text-xs dark:border-[#33261F] dark:bg-[#1B130F]"
                />
                <ImagePickerField
                  label="Flavour / Cross-section Image"
                  imageKey={sp.imageKey ?? null}
                  imageUrl={sp.imageUrl ?? null}
                  onChange={({ imageKey, imageUrl }) => updateSponge(sp.id, { imageKey, imageUrl })}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KIGALI DELIVERY LIST */}
      {subTab === "delivery" && (
        <div className="space-y-4 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-4 sm:p-5 dark:border-[#33261F] dark:bg-[#1B130F]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-bold">Official Kigali Delivery Price List</h3>
              <p className="text-xs text-[#6E5648]">
                Powers both the /bespoke live GPS AI estimator and customer delivery policy table.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={resetRatesToOfficial}
                className="min-h-[38px] rounded-full border border-[#E5D9CB] px-3.5 text-xs font-semibold hover:border-[#C68343]"
              >
                Reset Official 34
              </button>
              <button
                type="button"
                onClick={addDeliveryRow}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#1D120C] px-4 text-xs font-semibold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
              >
                <Plus className="size-3.5" /> Add Area
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5D9CB] text-[0.65rem] uppercase tracking-wider text-[#6E5648] dark:border-[#33261F]">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Destination</th>
                  <th className="py-2 pr-2">District</th>
                  <th className="py-2 pr-2">Zone</th>
                  <th className="py-2 pr-2">Min RWF</th>
                  <th className="py-2 pr-2">Max RWF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5D9CB]/60 dark:divide-[#33261F]">
                {draft.deliveryDestinations.map((row, idx) => (
                  <tr key={`${row.no}-${idx}`}>
                    <td className="py-2 pr-2 font-mono text-[#6E5648]">{row.no}</td>
                    <td className="py-2 pr-2">
                      <input
                        value={row.destination}
                        onChange={(e) => updateRate(idx, { destination: e.target.value })}
                        className="min-h-[34px] w-full rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <select
                        value={row.district}
                        onChange={(e) =>
                          updateRate(idx, {
                            district: e.target.value as KigaliDeliveryDestination["district"],
                          })
                        }
                        className="min-h-[34px] rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                      >
                        <option value="Kicukiro">Kicukiro</option>
                        <option value="Nyarugenge">Nyarugenge</option>
                        <option value="Gasabo">Gasabo</option>
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <select
                        value={row.zone}
                        onChange={(e) =>
                          updateRate(idx, {
                            zone: Number(e.target.value) as 1 | 2 | 3 | 4,
                          })
                        }
                        className="min-h-[34px] rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2 text-xs dark:border-[#33261F] dark:bg-[#130D0A]"
                      >
                        <option value={1}>Zone 1</option>
                        <option value={2}>Zone 2</option>
                        <option value={3}>Zone 3</option>
                        <option value={4}>Zone 4</option>
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        value={row.priceMinRwf}
                        onChange={(e) =>
                          updateRate(idx, { priceMinRwf: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="min-h-[34px] w-24 rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#130D0A]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        value={row.priceMaxRwf}
                        onChange={(e) =>
                          updateRate(idx, { priceMaxRwf: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="min-h-[34px] w-24 rounded-lg border border-[#E5D9CB] bg-[#FAF6F0] px-2 font-mono text-xs tabular-nums dark:border-[#33261F] dark:bg-[#130D0A]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

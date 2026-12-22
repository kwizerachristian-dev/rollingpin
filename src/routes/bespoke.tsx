import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  LocateFixed,
  MapPin,
  MessageCircle,
  Sparkles,
  Truck,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSiteConfig } from "@/hooks/use-site-config";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl, PICKUP_ADDRESS, PICKUP_LANDMARK } from "@/lib/contact";
import { useCurrency } from "@/lib/currency";
import { estimateKigaliDelivery } from "@/lib/delivery.functions";
import {
  buildLocalDeliveryEstimate,
  DELIVERY_POLICY_FOOTNOTE,
  DELIVERY_POLICY_ITEMS,
  getDestinationsByDistrict,
  KIGALI_DISTRICTS,
  KIGALI_ZONE_GUIDE,
  type DeliveryEstimateResult,
  type KigaliDistrict,
} from "@/lib/kigali-delivery";
import { createDefaultBespokeConfig, resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/bespoke")({
  head: () => ({
    meta: [
      { title: "Bespoke Custom Cake Configurator — The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Design your custom wedding, birthday, corporate, or anniversary cake step-by-step with live RWF pricing, GPS Kigali delivery rates, and instant WhatsApp brief.",
      },
    ],
  }),
  component: BespokeConfiguratorPage,
});

const STEPS = [
  { id: 0, short: "1. Occasion", label: "Occasion" },
  { id: 1, short: "2. Size & Tiers", label: "Size & Tiers" },
  { id: 2, short: "3. Sponge & Glaze", label: "Sponge & Glaze" },
  { id: 3, short: "4. Details", label: "Details" },
  { id: 4, short: "5. Schedule", label: "Schedule & Delivery" },
] as const;

function BespokeConfiguratorPage() {
  const submitEnquiryFn = useServerFn(submitContactEnquiry);
  const estimateDeliveryFn = useServerFn(estimateKigaliDelivery);
  const { formatPrice } = useCurrency();
  const { doc } = useSiteConfig(false);

  const bespokeConfig = useMemo(
    () => doc.bespokeConfig ?? createDefaultBespokeConfig(),
    [doc.bespokeConfig],
  );

  const occasions = bespokeConfig.occasions;
  const sponges = bespokeConfig.sponges;
  const deliveryDestinations = bespokeConfig.deliveryDestinations;

  const [step, setStep] = useState(0);
  const [occasionId, setOccasionId] = useState<string>(occasions[0]?.id ?? "wedding");
  const activeOccasion = useMemo(
    () => occasions.find((o) => o.id === occasionId) ?? occasions[0]!,
    [occasions, occasionId],
  );

  const [sizeId, setSizeId] = useState<string>(activeOccasion.sizes[0]?.id ?? "");
  const activeSize = useMemo(
    () => activeOccasion.sizes.find((s) => s.id === sizeId) ?? activeOccasion.sizes[0]!,
    [activeOccasion, sizeId],
  );

  const [spongeId, setSpongeId] = useState<string>(sponges[0]?.id ?? "");
  const activeSponge = useMemo(
    () => sponges.find((s) => s.id === spongeId) ?? sponges[0]!,
    [sponges, spongeId],
  );

  const [inscription, setInscription] = useState("");
  const [referenceName, setReferenceName] = useState("");
  const [designNotes, setDesignNotes] = useState("");

  // Default fulfillment is DELIVERY
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("delivery");
  const [selectedDistrict, setSelectedDistrict] = useState<KigaliDistrict | "">("");
  const [selectedZoneNo, setSelectedZoneNo] = useState<string>("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [deliveryLoading, setDeliveryLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [deliveryEstimate, setDeliveryEstimate] = useState<DeliveryEstimateResult | null>(null);
  const [showRateGuide, setShowRateGuide] = useState(false);

  const districtDestinations = useMemo(
    () => (selectedDistrict ? getDestinationsByDistrict(selectedDistrict, deliveryDestinations) : []),
    [selectedDistrict, deliveryDestinations],
  );

  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("14:00");

  useEffect(() => {
    setEventDate((prev) => prev || new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 10));
  }, []);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [doneRef, setDoneRef] = useState<string | null>(null);

  const isWeddingCake = Boolean(activeOccasion.isWeddingStyle);

  // Single dynamic preview image representing ONLY the currently selected option for the active stage
  const stagePreview = useMemo(() => {
    if (step === 0) {
      return {
        image: resolveSiteImage(activeOccasion.imageKey, activeOccasion.imageUrl),
        eyebrow: `Selected Occasion`,
        title: activeOccasion.name,
        caption: activeOccasion.description,
      };
    }
    if (step === 1) {
      return {
        image: resolveSiteImage(
          activeSize.imageKey ?? activeOccasion.imageKey,
          activeSize.imageUrl ?? activeOccasion.imageUrl,
        ),
        eyebrow: `${activeOccasion.name} · ${activeSize.guests}`,
        title: activeSize.label,
        caption: activeSize.description,
      };
    }
    if (step === 2) {
      return {
        image: resolveSiteImage(
          activeSponge.imageKey ?? activeOccasion.imageKey,
          activeSponge.imageUrl ?? activeOccasion.imageUrl,
        ),
        eyebrow:
          activeSponge.priceDeltaRwf > 0
            ? `Sponge & Glaze · +${formatPrice(activeSponge.priceDeltaRwf)}`
            : `Sponge & Glaze · Included`,
        title: activeSponge.name,
        caption: activeSponge.description,
      };
    }
    if (step === 3) {
      return {
        image: resolveSiteImage(
          bespokeConfig.detailsPreviewImageKey ?? activeSize.imageKey,
          bespokeConfig.detailsPreviewImageUrl ?? activeSize.imageUrl,
        ),
        eyebrow: "Bespoke Finishing Details",
        title: inscription.trim() ? `“${inscription.trim()}”` : "Custom Plaque & Decoration",
        caption: referenceName
          ? `Reference image attached: ${referenceName}`
          : "Add an inscription plaque message, inspiration photo, or colour instructions.",
      };
    }
    return {
      image: resolveSiteImage(
        bespokeConfig.schedulePreviewImageKey ?? activeOccasion.imageKey,
        bespokeConfig.schedulePreviewImageUrl ?? activeOccasion.imageUrl,
      ),
      eyebrow: fulfillment === "delivery" ? "Kigali Chilled Delivery" : "Gikondo Counter Pickup",
      title:
        fulfillment === "delivery"
          ? deliveryEstimate?.matched
            ? `${deliveryEstimate.sectorOrArea} · Zone ${deliveryEstimate.zone}`
            : "Door-to-Door Kigali Courier"
          : PICKUP_ADDRESS,
      caption:
        fulfillment === "delivery"
          ? deliveryEstimate?.explanation ||
            "Share your live GPS location or type your Kigali sector to calculate your exact delivery fee."
          : PICKUP_LANDMARK,
    };
  }, [
    step,
    activeOccasion,
    activeSize,
    activeSponge,
    bespokeConfig,
    inscription,
    referenceName,
    fulfillment,
    deliveryEstimate,
    formatPrice,
  ]);

  const baseCakePrice = activeSize.priceRwf + (activeSponge.priceDeltaRwf || 0);
  const minEst = baseCakePrice;
  const maxEst = Math.round(baseCakePrice * (activeSize.maxMultiplier || 1.35));

  const deliverySummaryText =
    fulfillment === "pickup"
      ? `Pickup · ${PICKUP_ADDRESS} (Free)`
      : deliveryEstimate
        ? `${deliveryEstimate.resolvedAddress} (${deliveryEstimate.district}${deliveryEstimate.zone ? `, Zone ${deliveryEstimate.zone}` : ""}) — ${deliveryEstimate.priceLabel}`
        : deliveryAddress.trim()
          ? `${deliveryAddress.trim()} (Pending delivery fee check)`
          : "Delivery · Kigali (Share location or enter address)";

  const summaryMessage = [
    `Bespoke ${activeOccasion.name} Cake Brief`,
    `Size/Tier: ${activeSize.label} (${activeSize.guests})`,
    `Sponge & Glaze: ${activeSponge.name}`,
    `Inscription: ${inscription.trim() || "None"}`,
    designNotes.trim() ? `Notes: ${designNotes.trim()}` : "",
    `Fulfillment: ${deliverySummaryText}`,
    gpsCoords ? `GPS Pin: https://maps.google.com/?q=${gpsCoords.lat},${gpsCoords.lng}` : "",
    `Date/Time: ${eventDate} at ${eventTime}`,
    `Cake Estimate: ${formatPrice(minEst)} – ${formatPrice(maxEst)}`,
    fulfillment === "delivery" && deliveryEstimate?.matched && !isWeddingCake
      ? `Estimated Delivery Fee: ${deliveryEstimate.priceLabel}`
      : isWeddingCake
        ? "Wedding Delivery: Custom quotation confirmed by team"
        : "",
    referenceName ? `Reference Photo: ${referenceName}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  function handleSelectOccasion(nextId: string) {
    setOccasionId(nextId);
    const nextOcc = occasions.find((o) => o.id === nextId);
    if (nextOcc?.sizes[0]) {
      setSizeId(nextOcc.sizes[0].id);
    }
    // Re-evaluate wedding policy flag on existing delivery estimate if present
    if (deliveryEstimate && nextOcc) {
      setDeliveryEstimate(
        buildLocalDeliveryEstimate(
          deliveryEstimate.resolvedAddress,
          Boolean(nextOcc.isWeddingStyle),
          deliveryDestinations,
        ),
      );
    }
  }

  async function calculateDeliveryFee(addressText: string, coords?: { lat: number; lng: number }) {
    const clean = addressText.trim();
    if (!clean && !coords) {
      toast.error("Please enter your delivery sector/address or share your live location.");
      return;
    }

    setDeliveryLoading(true);
    try {
      const result = await estimateDeliveryFn({
        data: {
          address: clean || undefined,
          lat: coords?.lat,
          lng: coords?.lng,
          isWeddingCake,
        },
      });
      setDeliveryEstimate(result);
      if (result.matched) {
        const matchedRow = deliveryDestinations.find(
          (d) =>
            d.destination.toLowerCase() === result.destinationName.toLowerCase() ||
            d.destination.toLowerCase().startsWith(result.sectorOrArea.toLowerCase()),
        );
        if (matchedRow) {
          setSelectedDistrict(matchedRow.district);
          setSelectedZoneNo(matchedRow.no);
        }
      }
      if (result.resolvedAddress && !clean) {
        setDeliveryAddress(result.resolvedAddress);
      }
      if (result.matched) {
        toast.success(
          `Zone ${result.zone} (${result.district}) matched — ${result.priceLabel}`,
        );
      } else {
        toast.info("Location noted — our team will confirm a custom delivery quotation.");
      }
    } catch {
      const local = buildLocalDeliveryEstimate(clean, isWeddingCake, deliveryDestinations);
      setDeliveryEstimate(local);
      toast.info(local.matched ? `Matched ${local.priceLabel}` : "Custom delivery quote required.");
    } finally {
      setDeliveryLoading(false);
    }
  }

  function handleShareLiveLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Live location is not supported on this device/browser. Please type your sector.");
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setGpsCoords(coords);
        setGpsLoading(false);
        toast.success("Location captured! Calculating Kigali delivery zone…");
        void calculateDeliveryFee(deliveryAddress, coords);
      },
      (err) => {
        setGpsLoading(false);
        toast.error(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Please type your Kigali sector (e.g. Remera, Kicukiro, Kimironko)."
            : "Could not read your GPS position. Please type your Kigali address.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  async function submitToQueue() {
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error("Please enter your name and WhatsApp / phone number.");
      return;
    }
    if (fulfillment === "delivery" && !deliveryAddress.trim() && !gpsCoords) {
      toast.error("Please enter your delivery address or tap Share my live location.");
      return;
    }
    setSubmitting(true);
    try {
      await submitEnquiryFn({
        data: {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: customerEmail.trim() || "bespoke@therollingpin.rw",
          subject: `Custom Cake Request (${activeOccasion.name} · ${activeSize.label})`,
          message: summaryMessage,
          company: "",
        },
      });
      const ref = `CAKE-${Date.now().toString().slice(-5)}`;
      setDoneRef(ref);
      toast.success(`Custom cake brief ${ref} sent to Chef Eric's queue!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FAF6F0] pt-20 pb-24 text-[#1D120C] sm:pt-24 dark:bg-[#130D0A] dark:text-[#F7EFE6]">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 md:px-10">
        {/* Header */}
        <div className="mb-7 max-w-2xl sm:mb-9">
          <p className="eyebrow text-[#C68343]">Bespoke Cake Atelier · Kigali</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
            Build your <em className="font-normal text-[#5E172E] dark:text-[#E6B177]">Custom Cake</em>
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#6E5648] dark:text-[#BCA89B]">
            Every occasion carries its own tailored tiers, tasting profiles, and Kigali delivery options — crafted fresh at {PICKUP_ADDRESS}.
          </p>
        </div>

        {/* Main Responsive Layout */}
        <div className="grid w-full min-w-0 gap-6 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] lg:gap-8">
          {/* LEFT: Step-by-Step Configurator */}
          <div className="w-full min-w-0 overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] p-4 shadow-xs sm:p-6 md:p-8 dark:border-[#33261F] dark:bg-[#1B130F]">
            {doneRef ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto size-12 text-[#2D6A4F]" />
                <h2 className="mt-4 font-display text-3xl font-bold">Commission Received</h2>
                <p className="mt-2 font-mono text-sm font-bold text-[#C68343]">{doneRef}</p>
                <p className="mx-auto mt-3 max-w-md text-sm text-[#6E5648] dark:text-[#BCA89B]">
                  Chef Eric&apos;s team has your bespoke brief and will confirm final design, delivery, and deposit shortly.
                </p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <a
                    href={buildWhatsAppOrderUrl(`Ref ${doneRef}\n${summaryMessage}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#2D6A4F] px-6 text-xs font-bold text-white"
                  >
                    <MessageCircle className="size-4" /> Share Brief on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setDoneRef(null);
                      setStep(0);
                    }}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#E5D9CB] px-6 text-xs font-semibold dark:border-[#33261F]"
                  >
                    Design Another Cake
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Scrollable Step Tabs */}
                <div className="mb-5 flex w-full gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {STEPS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={cn(
                        "min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition",
                        step === s.id
                          ? "bg-[#1D120C] text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                          : "bg-[#F2EAE0] text-[#6E5648] hover:text-[#1D120C] dark:bg-[#211712] dark:text-[#BCA89B]",
                      )}
                    >
                      {s.short}
                    </button>
                  ))}
                </div>

                {/* Single Dynamic Preview Image for the CURRENTLY SELECTED option in this stage */}
                <div className="mb-6 overflow-hidden rounded-2xl border border-[#E5D9CB] bg-[#1D120C] text-[#FAF6F0] dark:border-[#33261F]">
                  <div className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-[16/9]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={`${step}-${stagePreview.title}-${stagePreview.image?.src ?? "fallback"}`}
                        src={stagePreview.image?.src || ""}
                        alt={stagePreview.title}
                        initial={{ opacity: 0.25, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.2 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full w-full object-cover object-center"
                      />
                    </AnimatePresence>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D120C]/90 via-[#1D120C]/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                      <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-[#E6B177]">
                        {stagePreview.eyebrow}
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                        {stagePreview.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#FAF6F0]/90">
                        {stagePreview.caption}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stage Selection Options */}
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                  className="min-h-[210px] w-full min-w-0"
                >
                  {/* STAGE 1: OCCASION */}
                  {step === 0 && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {occasions.map((occ) => {
                        const selected = activeOccasion.id === occ.id;
                        return (
                          <button
                            key={occ.id}
                            type="button"
                            onClick={() => handleSelectOccasion(occ.id)}
                            className={cn(
                              "min-w-0 rounded-2xl border p-4 text-left transition active:scale-[0.99]",
                              selected
                                ? "border-[#C68343] bg-[#F4E6D4] shadow-xs dark:bg-[#2A1C14]"
                                : "border-[#E5D9CB] bg-[#FAF6F0] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]",
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-display text-2xl font-bold leading-tight">{occ.name}</p>
                              <span
                                className={cn(
                                  "mt-1 inline-flex shrink-0 rounded-full px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wide",
                                  selected
                                    ? "bg-[#5E172E] text-[#FAF6F0]"
                                    : "bg-[#E5D9CB]/60 text-[#6E5648] dark:bg-[#261B15] dark:text-[#BCA89B]",
                                )}
                              >
                                {selected ? "Selected" : `${occ.sizes.length} tiers`}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#6E5648] dark:text-[#BCA89B]">
                              {occ.tagline}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STAGE 2: TAILORED SIZE & TIERS FOR SELECTED OCCASION */}
                  {step === 1 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#6E5648] dark:text-[#BCA89B]">
                        Tailored options for <strong className="text-[#5E172E] dark:text-[#E6B177]">{activeOccasion.name}</strong>:
                      </p>
                      {activeOccasion.sizes.map((sz) => {
                        const selected = activeSize.id === sz.id;
                        return (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => setSizeId(sz.id)}
                            className={cn(
                              "flex w-full min-w-0 flex-col gap-1 rounded-2xl border p-4 text-left transition sm:flex-row sm:items-center sm:justify-between",
                              selected
                                ? "border-[#C68343] bg-[#F4E6D4] shadow-xs dark:bg-[#2A1C14]"
                                : "border-[#E5D9CB] bg-[#FAF6F0] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]",
                            )}
                          >
                            <div className="min-w-0">
                              <p className="font-display text-xl font-bold leading-tight">{sz.label}</p>
                              <p className="mt-0.5 text-xs text-[#6E5648] dark:text-[#BCA89B]">
                                {sz.guests} · {sz.description}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#C68343]">
                              from {formatPrice(sz.priceRwf)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STAGE 3: SPONGE & GLAZE */}
                  {step === 2 && (
                    <div className="space-y-2.5">
                      {sponges.map((sp) => {
                        const selected = activeSponge.id === sp.id;
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => setSpongeId(sp.id)}
                            className={cn(
                              "flex w-full min-w-0 flex-col gap-1 rounded-2xl border p-4 text-left transition sm:flex-row sm:items-center sm:justify-between",
                              selected
                                ? "border-[#5E172E] bg-[#5E172E] text-[#FAF6F0]"
                                : "border-[#E5D9CB] bg-[#FAF6F0] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]",
                            )}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold leading-snug">{sp.name}</p>
                              <p
                                className={cn(
                                  "mt-0.5 text-xs leading-relaxed",
                                  selected ? "text-[#FAF6F0]/85" : "text-[#6E5648] dark:text-[#BCA89B]",
                                )}
                              >
                                {sp.description}
                              </p>
                            </div>
                            <span
                              className={cn(
                                "shrink-0 font-mono text-xs font-bold tabular-nums",
                                selected ? "text-[#FDE68A]" : "text-[#C68343]",
                              )}
                            >
                              {sp.priceDeltaRwf > 0 ? `+${formatPrice(sp.priceDeltaRwf)}` : "Included"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STAGE 4: DETAILS */}
                  {step === 3 && (
                    <div className="space-y-4">
                      <label className="block">
                        <span className="text-xs font-semibold text-[#6E5648] dark:text-[#BCA89B]">
                          Inscription Plaque Text
                        </span>
                        <input
                          value={inscription}
                          onChange={(e) => setInscription(e.target.value)}
                          placeholder='e.g. "Happy 30th Birthday Aline!"'
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-4 text-sm outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-semibold text-[#6E5648] dark:text-[#BCA89B]">
                          Colours, Florals or Theme Notes (Optional)
                        </span>
                        <textarea
                          rows={2}
                          value={designNotes}
                          onChange={(e) => setDesignNotes(e.target.value)}
                          placeholder="e.g. Warm ivory buttercream, champagne gold leaf, fresh berries, egg-free..."
                          className="mt-1.5 w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3.5 text-sm outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
                        />
                      </label>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#C68343]/60 bg-[#FAF6F0] p-5 text-center text-xs transition hover:border-[#C68343] dark:bg-[#130D0A]">
                        <Upload className="mb-2 size-5 text-[#C68343]" />
                        <span className="font-semibold">
                          {referenceName || "Attach Inspiration / Reference Photo (Optional)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => setReferenceName(e.target.files?.[0]?.name || "")}
                        />
                      </label>
                    </div>
                  )}

                  {/* STAGE 5: SCHEDULE & KIGALI DELIVERY (DEFAULT: DELIVERY) */}
                  {step === 4 && (
                    <div className="space-y-4">
                      {/* Fulfillment toggle — DELIVERY is default */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setFulfillment("delivery")}
                          className={cn(
                            "flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition",
                            fulfillment === "delivery"
                              ? "border-[#C68343] bg-[#F4E6D4] text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]"
                              : "border-[#E5D9CB] bg-[#FAF6F0] dark:border-[#33261F] dark:bg-[#130D0A]",
                          )}
                        >
                          <Truck className="size-4" /> Kigali Delivery
                        </button>
                        <button
                          type="button"
                          onClick={() => setFulfillment("pickup")}
                          className={cn(
                            "flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition",
                            fulfillment === "pickup"
                              ? "border-[#C68343] bg-[#F4E6D4] text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]"
                              : "border-[#E5D9CB] bg-[#FAF6F0] dark:border-[#33261F] dark:bg-[#130D0A]",
                          )}
                        >
                          <MapPin className="size-4" /> Gikondo Pickup
                        </button>
                      </div>

                      {fulfillment === "delivery" ? (
                        <div className="space-y-3 rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] p-4 dark:border-[#33261F] dark:bg-[#130D0A]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                              Delivery Destination &amp; Instant Zone Pricing
                            </span>
                            <button
                              type="button"
                              onClick={handleShareLiveLocation}
                              disabled={gpsLoading || deliveryLoading}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#2D6A4F] px-3.5 text-[0.7rem] font-bold text-white transition hover:opacity-95 disabled:opacity-60"
                            >
                              {gpsLoading ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <LocateFixed className="size-3.5" />
                              )}
                              {gpsLoading ? "Getting location…" : "Share my live location"}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <label className="block">
                              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                                1. Select District
                              </span>
                              <select
                                value={selectedDistrict}
                                onChange={(e) => {
                                  const nextDist = e.target.value as KigaliDistrict | "";
                                  setSelectedDistrict(nextDist);
                                  setSelectedZoneNo("");
                                  setDeliveryEstimate(null);
                                }}
                                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-white px-3 text-xs font-semibold outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                              >
                                <option value="">Choose District…</option>
                                {KIGALI_DISTRICTS.map((dist) => (
                                  <option key={dist} value={dist}>
                                    {dist} District
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="block">
                              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                                2. Select Sector / Zone
                              </span>
                              <select
                                value={selectedZoneNo}
                                disabled={!selectedDistrict}
                                onChange={(e) => {
                                  const no = e.target.value;
                                  setSelectedZoneNo(no);
                                  const dest = deliveryDestinations.find((d) => d.no === no);
                                  if (dest) {
                                    setDeliveryAddress(`${dest.destination}, ${dest.district}`);
                                    setDeliveryEstimate({
                                      matched: true,
                                      destinationName: dest.destination,
                                      district: dest.district,
                                      sectorOrArea: dest.destination.split("(")[0]!.trim(),
                                      zone: dest.zone,
                                      priceMinRwf: dest.priceMinRwf,
                                      priceMaxRwf: dest.priceMaxRwf,
                                      priceLabel: isWeddingCake
                                        ? `Custom quote (standard ${dest.priceLabel})`
                                        : dest.priceLabel,
                                      source: "table",
                                      explanation: isWeddingCake
                                        ? `Selected ${dest.destination} (${dest.district} District, Zone ${dest.zone}). Standard rate is ${dest.priceLabel}; wedding cakes receive custom transport confirmation.`
                                        : `Selected ${dest.destination} (${dest.district} District, Zone ${dest.zone}) — exact delivery fee ${dest.priceLabel}.`,
                                      requiresCustomQuote: isWeddingCake,
                                      resolvedAddress: `${dest.destination}, ${dest.district}`,
                                      policyNote: isWeddingCake
                                        ? "Wedding Cake: Custom delivery arrangements and charges apply depending on cake size, design, destination and transportation requirements."
                                        : DELIVERY_POLICY_FOOTNOTE,
                                    });
                                  }
                                }}
                                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-white px-3 text-xs font-semibold outline-none focus:border-[#C68343] disabled:opacity-50 dark:border-[#33261F] dark:bg-[#1B130F]"
                              >
                                <option value="">
                                  {selectedDistrict ? "Choose Zone / Area…" : "Pick District first"}
                                </option>
                                {districtDestinations.map((dest) => (
                                  <option key={dest.no} value={dest.no}>
                                    Zone {dest.zone} · {dest.destination} ({dest.priceLabel})
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>

                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              value={deliveryAddress}
                              onChange={(e) => setDeliveryAddress(e.target.value)}
                              placeholder="Or type street / landmark (e.g. near Amahoro Stadium, KK 785 St)"
                              className="min-h-[44px] w-full min-w-0 flex-1 rounded-xl border border-[#E5D9CB] bg-white px-3.5 text-sm outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                            />
                            <button
                              type="button"
                              disabled={deliveryLoading}
                              onClick={() => void calculateDeliveryFee(deliveryAddress, gpsCoords ?? undefined)}
                              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1D120C] px-4 text-xs font-bold text-[#FAF6F0] hover:bg-[#5E172E] disabled:opacity-60 dark:bg-[#C68343] dark:text-[#130D0A]"
                            >
                              {deliveryLoading ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="size-3.5" />
                              )}
                              Calculate Fee
                            </button>
                          </div>

                          {deliveryEstimate && (
                            <div className="rounded-xl border border-[#C68343]/40 bg-[#FDFBF8] p-3.5 text-xs dark:bg-[#1B130F]">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                                    {deliveryEstimate.district} District
                                    {deliveryEstimate.zone ? ` · Zone ${deliveryEstimate.zone}` : ""}
                                  </p>
                                  <p className="mt-0.5 text-[#6E5648] dark:text-[#BCA89B]">
                                    {deliveryEstimate.sectorOrArea}
                                  </p>
                                </div>
                                <span className="shrink-0 rounded-full bg-[#F4E6D4] px-3 py-1 font-mono text-xs font-bold tabular-nums text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]">
                                  {deliveryEstimate.priceLabel}
                                </span>
                              </div>
                              <p className="mt-2 leading-relaxed text-[#6E5648] dark:text-[#BCA89B]">
                                {deliveryEstimate.explanation}
                              </p>
                              <p className="mt-1.5 border-t border-[#E5D9CB]/60 pt-1.5 text-[0.68rem] text-[#6E5648] dark:border-[#33261F]">
                                {deliveryEstimate.policyNote}
                              </p>
                            </div>
                          )}

                          {isWeddingCake && (
                            <p className="rounded-xl bg-[#5E172E]/10 px-3 py-2 text-[0.72rem] leading-relaxed text-[#5E172E] dark:bg-[#5E172E]/25 dark:text-[#F2C4D4]">
                              <strong>Wedding Cake Delivery:</strong> Custom delivery arrangements and charges apply depending on cake size, design, destination, and transportation requirements.
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] p-4 text-xs dark:border-[#33261F] dark:bg-[#130D0A]">
                          <p className="font-bold text-[#1D120C] dark:text-[#F7EFE6]">{PICKUP_ADDRESS}</p>
                          <p className="mt-0.5 text-[#6E5648] dark:text-[#BCA89B]">
                            {PICKUP_LANDMARK} · Counter Pickup 07:00 – 21:00 Daily (Free)
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-[#6E5648] dark:text-[#BCA89B]">
                            Event Date
                          </span>
                          <input
                            type="date"
                            value={eventDate}
                            onChange={(e) => setEventDate(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-[#6E5648] dark:text-[#BCA89B]">
                            Preferred Time
                          </span>
                          <input
                            type="time"
                            value={eventTime}
                            onChange={(e) => setEventTime(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          required
                          placeholder="Your Full Name *"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3.5 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                        />
                        <input
                          required
                          placeholder="WhatsApp / Phone *"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3.5 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                        />
                      </div>

                      <input
                        type="email"
                        placeholder="Email (optional)"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3.5 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                      />
                    </div>
                  )}
                </motion.div>

                {/* Stepper Navigation Buttons */}
                <div className="mt-7 flex flex-col-reverse gap-2.5 border-t border-[#E5D9CB] pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-[#33261F]">
                  <button
                    type="button"
                    disabled={step === 0}
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full border border-[#E5D9CB] px-5 text-xs font-semibold disabled:opacity-40 dark:border-[#33261F]"
                  >
                    <ArrowLeft className="size-3.5" /> Back
                  </button>
                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.min(4, s + 1))}
                      className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[#1D120C] px-7 text-xs font-bold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                    >
                      Continue to {STEPS[step + 1]?.label} <ArrowRight className="size-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitToQueue()}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#C68343] px-7 text-xs font-bold text-[#1D120C] hover:bg-[#d99b56] disabled:opacity-60"
                    >
                      {submitting ? "Submitting…" : "Submit to Order Queue"}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* RIGHT: Live Summary & Estimate Card */}
          <aside className="w-full min-w-0 space-y-4">
            <div className="overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#1D120C] p-5 text-[#FAF6F0] shadow-xl sm:p-6">
              <p className="eyebrow text-[#E6B177]">Live Cake Estimate</p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums sm:text-4xl">
                {formatPrice(minEst)} – {formatPrice(maxEst)}
              </p>
              {fulfillment === "delivery" && (
                <p className="mt-1 text-xs text-[#E6B177]">
                  Delivery:{" "}
                  {deliveryEstimate
                    ? deliveryEstimate.priceLabel
                    : isWeddingCake
                      ? "Custom wedding quote"
                      : "Calculated in Step 5"}
                </p>
              )}

              <div className="mt-4 space-y-2 rounded-2xl bg-white/6 p-4 text-xs leading-relaxed text-[#E7D8CA] break-words">
                <p>
                  <strong className="text-white">Occasion:</strong> {activeOccasion.name}
                </p>
                <p>
                  <strong className="text-white">Size/Tier:</strong> {activeSize.label} ({activeSize.guests})
                </p>
                <p>
                  <strong className="text-white">Sponge:</strong> {activeSponge.name}
                </p>
                {inscription.trim() && (
                  <p>
                    <strong className="text-white">Plaque:</strong> “{inscription.trim()}”
                  </p>
                )}
                <p>
                  <strong className="text-white">Fulfillment:</strong> {deliverySummaryText}
                </p>
                <p>
                  <strong className="text-white">Date:</strong> {eventDate} at {eventTime}
                </p>
              </div>

              <a
                href={buildWhatsAppOrderUrl(summaryMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2D6A4F] px-5 text-xs font-bold text-white transition hover:opacity-95"
              >
                <MessageCircle className="size-4" /> Send Brief via WhatsApp
              </a>
            </div>

            {/* Official Kigali Zone Guide & Special Policies Accordion */}
            <div className="overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] dark:border-[#33261F] dark:bg-[#1B130F]">
              <button
                type="button"
                onClick={() => setShowRateGuide((v) => !v)}
                className="flex w-full items-center justify-between gap-3 p-4 text-left sm:p-5"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-wider text-[#C68343]">
                    Kigali Delivery Guide
                  </p>
                  <p className="font-display text-lg font-bold">
                    Zones 1–4 &amp; Special Policies
                  </p>
                </div>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-[#6E5648] transition-transform",
                    showRateGuide && "rotate-180",
                  )}
                />
              </button>

              {showRateGuide && (
                <div className="space-y-4 border-t border-[#E5D9CB] p-4 text-xs sm:p-5 dark:border-[#33261F]">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                    {KIGALI_ZONE_GUIDE.map((z) => (
                      <div
                        key={z.zone}
                        className="rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3 dark:border-[#33261F] dark:bg-[#130D0A]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{z.title}</span>
                          <span className="font-mono text-[0.68rem] font-bold text-[#C68343]">
                            {z.priceRangeLabel}
                          </span>
                        </div>
                        <p className="mt-1 leading-snug text-[#6E5648] dark:text-[#BCA89B]">
                          {z.summary}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="max-h-60 overflow-x-auto overflow-y-auto rounded-xl border border-[#E5D9CB] dark:border-[#33261F]">
                    <table className="w-full min-w-[360px] text-left text-[0.68rem]">
                      <thead className="sticky top-0 bg-[#F2EAE0] text-[#1D120C] dark:bg-[#211712] dark:text-[#F7EFE6]">
                        <tr>
                          <th className="p-2">Destination</th>
                          <th className="p-2">District</th>
                          <th className="p-2">Zone</th>
                          <th className="p-2 text-right">RWF</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5D9CB]/60 dark:divide-[#33261F]">
                        {deliveryDestinations.map((r) => (
                          <tr key={r.no}>
                            <td className="p-2 font-medium">{r.destination}</td>
                            <td className="p-2 text-[#6E5648]">{r.district}</td>
                            <td className="p-2 font-mono">{r.zone}</td>
                            <td className="p-2 text-right font-mono font-semibold text-[#C68343]">
                              {r.priceLabel.replace(" RWF", "")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-2">
                    {DELIVERY_POLICY_ITEMS.map((pol) => (
                      <div key={pol.id} className="rounded-xl bg-[#FAF6F0] p-2.5 dark:bg-[#130D0A]">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-[#1D120C] dark:text-[#F7EFE6]">{pol.title}</strong>
                          <span className="rounded-full bg-[#F4E6D4] px-2 py-0.5 text-[0.6rem] font-bold text-[#5E172E]">
                            {pol.badge}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[0.68rem] leading-snug text-[#6E5648] dark:text-[#BCA89B]">
                          {pol.description}
                        </p>
                      </div>
                    ))}
                    <p className="text-[0.65rem] italic leading-relaxed text-[#6E5648]">
                      {DELIVERY_POLICY_FOOTNOTE}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

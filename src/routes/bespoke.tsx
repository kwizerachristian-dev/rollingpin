import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, MessageCircle, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { bakeryPhotos } from "@/assets/bakery";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl, PICKUP_ADDRESS, PICKUP_LANDMARK } from "@/lib/contact";
import { useCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/bespoke")({
  head: () => ({
    meta: [
      { title: "Bespoke Custom Cake Configurator — The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Design your custom wedding, birthday, or corporate cake step-by-step and get an instant RWF estimate or WhatsApp brief.",
      },
    ],
  }),
  component: BespokeConfiguratorPage,
});

const OCCASIONS = ["Wedding", "Birthday", "Corporate", "Anniversary"] as const;
const SIZES = [
  { id: '6"', label: '6" Classic (8–10 guests)', price: 15000 },
  { id: '10"', label: '10" Celebration (16–20 guests)', price: 20000 },
  { id: '12"', label: '12" Grand (25–30 guests)', price: 25000 },
  { id: "multi", label: "Multi-Tier Sculpted (40+ guests)", price: 85000 },
] as const;
const SPONGES = [
  "Almond Joconde & 70% Couverture",
  "Dark Belgian Chocolate & Espresso",
  "Madagascar Vanilla & Strawberry Compote",
  "Lemon Velvet & White Chocolate",
  "Classic Marble & Praline Cream",
] as const;

function BespokeConfiguratorPage() {
  const submitEnquiryFn = useServerFn(submitContactEnquiry);
  const { formatPrice } = useCurrency();

  const [step, setStep] = useState(0);
  const [occasion, setOccasion] = useState<string>("Birthday");
  const [sizeId, setSizeId] = useState<string>('10"');
  const [sponge, setSponge] = useState<string>(SPONGES[0]);
  const [inscription, setInscription] = useState("");
  const [referenceName, setReferenceName] = useState("");
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("pickup");
  const [eventDate, setEventDate] = useState(() =>
    new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 10),
  );
  const [eventTime, setEventTime] = useState("14:00");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [doneRef, setDoneRef] = useState<string | null>(null);

  const sizeObj = SIZES.find((s) => s.id === sizeId) ?? SIZES[1];
  const minEst = sizeObj.price;
  const maxEst = Math.round(sizeObj.price * 1.45);

  const summaryMessage = [
    `Bespoke ${occasion} Cake Brief`,
    `Size/Tier: ${sizeObj.label}`,
    `Sponge & Filling: ${sponge}`,
    `Inscription: ${inscription || "None"}`,
    `Fulfillment: ${fulfillment === "pickup" ? `Pickup · ${PICKUP_ADDRESS}` : "Kigali Temp-Controlled Courier"}`,
    `Date/Time: ${eventDate} at ${eventTime}`,
    `Estimate: ${formatPrice(minEst)} – ${formatPrice(maxEst)}`,
    referenceName ? `Reference Photo: ${referenceName}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  async function submitToQueue() {
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error("Please enter your name and phone number.");
      return;
    }
    setSubmitting(true);
    try {
      await submitEnquiryFn({
        data: {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: customerEmail.trim() || "bespoke@therollingpin.rw",
          subject: `Custom Cake Request (${occasion} · ${sizeObj.id})`,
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
    <div className="min-h-screen bg-[#FAF6F0] pt-24 pb-24 text-[#1D120C] dark:bg-[#130D0A] dark:text-[#F7EFE6]">
      <div className="mx-auto max-w-6xl px-5 md:px-10">
        <div className="mb-10 max-w-2xl">
          <p className="eyebrow text-[#C68343]">Bespoke Cake Atelier · Kigali</p>
          <h1 className="mt-2 font-display text-4xl font-semibold sm:text-6xl">
            Build your <em className="font-normal text-[#5E172E] dark:text-[#E6B177]">Custom Cake</em>
          </h1>
          <p className="mt-3 text-sm text-[#6E5648] dark:text-[#BCA89B]">
            Crafted to order at {PICKUP_ADDRESS} ({PICKUP_LANDMARK}). Estimate updates live as you configure.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Step-by-Step Configurator */}
          <div className="rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] p-6 shadow-xs dark:border-[#33261F] dark:bg-[#1B130F] md:p-8">
            {doneRef ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto size-12 text-[#2D6A4F]" />
                <h2 className="mt-4 font-display text-3xl font-bold">Commission Received</h2>
                <p className="mt-2 font-mono text-sm font-bold text-[#C68343]">{doneRef}</p>
                <p className="mx-auto mt-3 max-w-md text-sm text-[#6E5648]">
                  Chef Eric&apos;s team has your bespoke brief and will confirm final design and deposit shortly.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <a
                    href={buildWhatsAppOrderUrl(`Ref ${doneRef}\n${summaryMessage}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#2D6A4F] px-6 text-xs font-bold text-white"
                  >
                    <MessageCircle className="size-4" /> Share Brief on WhatsApp
                  </a>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-7 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {["1. Occasion", "2. Size & Tiers", "3. Sponge & Glaze", "4. Details", "5. Schedule"].map((lbl, i) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setStep(i)}
                      className={cn(
                        "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                        step === i
                          ? "bg-[#1D120C] text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                          : "bg-[#F2EAE0] text-[#6E5648] dark:bg-[#211712] dark:text-[#BCA89B]",
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="min-h-[240px]"
                >
                  {step === 0 && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {OCCASIONS.map((occ) => (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => {
                            setOccasion(occ);
                            setStep(1);
                          }}
                          className={cn(
                            "rounded-2xl border p-5 text-left transition",
                            occasion === occ
                              ? "border-[#C68343] bg-[#F4E6D4] dark:bg-[#2A1C14]"
                              : "border-[#E5D9CB] bg-[#FAF6F0] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]",
                          )}
                        >
                          <p className="font-display text-2xl font-bold">{occ}</p>
                          <p className="mt-1 text-xs text-[#6E5648]">Tailored decoration &amp; tasting profile</p>
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-2.5">
                      {SIZES.map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => {
                            setSizeId(sz.id);
                            setStep(2);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-2xl border p-4 text-left transition",
                            sizeId === sz.id
                              ? "border-[#C68343] bg-[#F4E6D4] dark:bg-[#2A1C14]"
                              : "border-[#E5D9CB] bg-[#FAF6F0] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]",
                          )}
                        >
                          <span className="font-display text-xl font-bold">{sz.label}</span>
                          <span className="font-mono text-xs font-bold tabular-nums text-[#C68343]">
                            from {formatPrice(sz.price)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-2.5">
                      {SPONGES.map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => {
                            setSponge(sp);
                            setStep(3);
                          }}
                          className={cn(
                            "w-full rounded-2xl border p-4 text-left text-sm font-semibold transition",
                            sponge === sp
                              ? "border-[#5E172E] bg-[#5E172E] text-[#FAF6F0]"
                              : "border-[#E5D9CB] bg-[#FAF6F0] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]",
                          )}
                        >
                          {sp}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      <label className="block">
                        <span className="text-xs font-semibold text-[#6E5648]">Inscription Plaque Text</span>
                        <input
                          value={inscription}
                          onChange={(e) => setInscription(e.target.value)}
                          placeholder='e.g. "Happy 30th Birthday Aline!"'
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-4 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                        />
                      </label>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#C68343]/60 bg-[#FAF6F0] p-6 text-center text-xs dark:bg-[#130D0A]">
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

                  {step === 4 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-2.5">
                        {(["pickup", "delivery"] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setFulfillment(mode)}
                            className={cn(
                              "min-h-[44px] rounded-xl border px-3 text-xs font-bold capitalize",
                              fulfillment === mode
                                ? "border-[#C68343] bg-[#F4E6D4] text-[#5E172E]"
                                : "border-[#E5D9CB] bg-[#FAF6F0] dark:border-[#33261F] dark:bg-[#130D0A]",
                            )}
                          >
                            {mode === "pickup" ? "Gikondo Pickup" : "Kigali Delivery"}
                          </button>
                        ))}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-[#6E5648]">Event Date</span>
                          <input
                            type="date"
                            value={eventDate}
                            onChange={(e) => setEventDate(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-[#6E5648]">Preferred Time</span>
                          <input
                            type="time"
                            value={eventTime}
                            onChange={(e) => setEventTime(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                          />
                        </label>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          required
                          placeholder="Your Full Name *"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="min-h-[44px] rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3.5 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
                        />
                        <input
                          required
                          placeholder="WhatsApp / Phone *"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="min-h-[44px] rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3.5 text-sm dark:border-[#33261F] dark:bg-[#130D0A]"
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

                <div className="mt-8 flex items-center justify-between border-t border-[#E5D9CB] pt-5 dark:border-[#33261F]">
                  <button
                    type="button"
                    disabled={step === 0}
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    className="inline-flex min-h-[42px] items-center gap-1 rounded-full border border-[#E5D9CB] px-4 text-xs font-semibold disabled:opacity-40"
                  >
                    <ArrowLeft className="size-3.5" /> Back
                  </button>
                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.min(4, s + 1))}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1D120C] px-6 text-xs font-bold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                    >
                      Continue <ArrowRight className="size-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitToQueue()}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C68343] px-7 text-xs font-bold text-[#1D120C] hover:bg-[#d99b56] disabled:opacity-60"
                    >
                      {submitting ? "Submitting…" : "Submit to Order Queue"}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Live Summary & Estimate Card */}
          <aside className="space-y-4">
            <div className="overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#1D120C] text-[#FAF6F0] shadow-xl">
              <img
                src={bakeryPhotos.subWeddingCake.src}
                alt="Custom cake preview"
                className="aspect-[16/10] w-full object-cover opacity-85"
              />
              <div className="space-y-3 p-6">
                <p className="eyebrow text-[#E6B177]">Live Estimate</p>
                <p className="font-display text-3xl font-bold tabular-nums">
                  {formatPrice(minEst)} – {formatPrice(maxEst)}
                </p>
                <pre className="whitespace-pre-wrap rounded-2xl bg-white/5 p-3.5 font-sans text-xs leading-relaxed text-[#E7D8CA]">
                  {summaryMessage}
                </pre>
                <a
                  href={buildWhatsAppOrderUrl(summaryMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2D6A4F] px-5 text-xs font-bold text-white transition hover:opacity-95"
                >
                  <MessageCircle className="size-4" /> Send Brief via WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

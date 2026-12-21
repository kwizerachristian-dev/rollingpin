import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, MessageCircle, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { bakeryPhotos } from "@/assets/bakery";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { Button } from "@/components/ui/button";
import { photos } from "@/data/book";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useSiteConfig } from "@/hooks/use-site-config";
import { supabase } from "@/integrations/supabase/client";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl } from "@/lib/contact";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/custom-cake")({
  head: () => ({
    meta: [
      { title: "Request a Custom Cake — The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Request bespoke wedding cakes, birthday cakes, corporate cakes, and custom designs crafted to order by The Rolling Pin Bakery in Kigali.",
      },
    ],
  }),
  component: CustomCakePage,
});

function CustomCakePage() {
  const { user } = useAuthUser();
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();
  const submitEnquiryFn = useServerFn(submitContactEnquiry);
  const userMeta = (user?.user_metadata ?? {}) as Record<string, unknown>;

  const [fullName, setFullName] = useState(
    typeof userMeta["display_name"] === "string" ? userMeta["display_name"] : "",
  );
  const [phone, setPhone] = useState(typeof userMeta["phone"] === "string" ? userMeta["phone"] : "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [cakeType, setCakeType] = useState("Birthday & Celebration Cake");
  const [eventType, setEventType] = useState("Birthday Party");
  const [eventDate, setEventDate] = useState("");
  const [guests, setGuests] = useState("20 Guests");
  const [cakeSize, setCakeSize] = useState("Two Tiers (20cm + 15cm)");
  const [flavour, setFlavour] = useState("Blackberry & Dark Chocolate");
  const [filling, setFilling] = useState("Dark Couverture Ganache & Compote");
  const [budgetRange, setBudgetRange] = useState("50,000 – 120,000 RWF");
  const [designDescription, setDesignDescription] = useState("");
  const [referenceName, setReferenceName] = useState("");
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setReferenceName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setReferencePreview(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const refCode = `CAKE-${Date.now().toString().slice(-6)}`;
      const msg = [
        `Custom Cake Request #${refCode}`,
        `Cake Type: ${cakeType}`,
        `Event Type: ${eventType}`,
        `Event Date: ${eventDate}`,
        `Number of Guests: ${guests}`,
        `Cake Size / Format: ${cakeSize}`,
        `Preferred Flavour: ${flavour}`,
        `Preferred Filling: ${filling}`,
        `Budget Range: ${budgetRange}`,
        referenceName ? `Reference Photo: ${referenceName}` : "",
        `Design Description: ${designDescription}`,
      ]
        .filter(Boolean)
        .join("\n");

      await submitEnquiryFn({
        data: {
          name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: `Custom Cake Request (${cakeType}) #${refCode}`.slice(0, 120),
          message: msg.slice(0, 2990),
          company: "",
        },
      });

      if (user) {
        const existing = Array.isArray(userMeta["reservations"]) ? userMeta["reservations"] : [];
        await supabase.auth.updateUser({
          data: {
            reservations: [
              {
                id: refCode,
                type: "custom_cake",
                date: eventDate || "TBD",
                time: eventType,
                details: `${cakeType} · ${guests} · ${flavour}`,
                status: "pending_review",
                createdAt: new Date().toISOString(),
              },
              ...existing.slice(0, 19),
            ],
          },
        });
      }

      setSubmittedRef(refCode);
      toast.success("Custom cake request saved cleanly for pastry team review.");
    } catch {
      toast.error("We could not submit your cake request right now. Please try WhatsApp or email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-ivory text-[#281A17] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      <section className="border-b border-border bg-cream/75 pt-28 pb-12 dark:border-[#2E2723] dark:bg-[#1E1916] md:pt-36">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs
            items={[
              { label: t("col.cakes"), to: "/collections/cakes" },
              { label: "Custom Cake" },
            ]}
          />
          <p className="eyebrow text-[#8c6313]">{t("customCake.eyebrow")}</p>
          <h1 className="mt-3 font-display text-4xl text-burgundy-dark dark:text-[#FAF8F5] sm:text-6xl">
            {t("customCake.title")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#74645B] dark:text-[#C5BCB3] sm:text-lg">
            {t("customCake.subtitle")}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl min-w-0 gap-8 px-4 py-12 sm:px-5 md:gap-12 md:px-10 md:py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        {/* Complete Bespoke Form */}
        <div className="rounded-lg border border-border bg-white p-6 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916] md:p-10">
          {submittedRef ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto size-12 text-burgundy" />
              <p className="eyebrow mt-4 text-[#8c6313]">Request Reference · #{submittedRef}</p>
              <h2 className="mt-2 font-display text-4xl text-[#281A17]">{t("customCake.receivedTitle")}</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#74645B]">
                {t("customCake.receivedNote")}
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <a
                  href={buildWhatsAppOrderUrl(
                    `Hello The Rolling Pin Bakery! I submitted Custom Cake Request #${submittedRef} (${cakeType}, ${eventDate}, ${guests}).`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded bg-[#25D366] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white"
                >
                  <MessageCircle className="size-4" /> Send Inspiration via WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="rounded border border-burgundy px-6 py-3 text-xs font-semibold uppercase tracking-wider text-burgundy"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Full Name *</span>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Phone / WhatsApp *</span>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+250 7..."
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Email *</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Cake Type</span>
                <select
                  value={cakeType}
                  onChange={(e) => setCakeType(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                >
                  <option>Wedding Cake</option>
                  <option>Birthday &amp; Celebration Cake</option>
                  <option>Custom Designed Cake</option>
                  <option>Corporate / Diplomatic Reception Cake</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Event Type</span>
                <input
                  required
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  placeholder="Wedding, Birthday, Anniversary…"
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Event Date *</span>
                <input
                  required
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Number of Guests</span>
                <input
                  required
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  placeholder="e.g. 40 Guests"
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Cake Size / Tiers</span>
                <select
                  value={cakeSize}
                  onChange={(e) => setCakeSize(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                >
                  <option>Single Tier (18cm · 10-12 Guests)</option>
                  <option>Single Tier Large (24cm · 16-20 Guests)</option>
                  <option>Two Tiers (25-40 Guests)</option>
                  <option>Three Tiers (50-90 Guests)</option>
                  <option>Multi-Tier Grand Wedding (100+ Guests)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Preferred Flavour</span>
                <select
                  value={flavour}
                  onChange={(e) => setFlavour(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                >
                  <option>Blackberry &amp; Dark Chocolate</option>
                  <option>Madagascar Vanilla Bean &amp; Berry</option>
                  <option>Rich Belgian Chocolate Fudge</option>
                  <option>Red Velvet &amp; Mascarpone Cream</option>
                  <option>Passionfruit Mango Chantilly</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Preferred Filling</span>
                <input
                  value={filling}
                  onChange={(e) => setFilling(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Budget Range (RWF)</span>
                <select
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-burgundy"
                >
                  <option>40,000 – 75,000 RWF</option>
                  <option>75,000 – 150,000 RWF</option>
                  <option>150,000 – 350,000 RWF</option>
                  <option>350,000+ RWF (Bespoke Tiered)</option>
                </select>
              </label>

              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                  Reference Image Upload (Optional)
                </span>
                <label className="mt-1.5 flex cursor-pointer items-center gap-3 rounded border border-dashed border-gold bg-cream/40 px-4 py-3 text-sm hover:border-burgundy">
                  <Upload className="size-4 text-burgundy" />
                  <span>{referenceName || "Attach inspiration cake photo or colour swatch"}</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
                </label>
                {referencePreview && (
                  <div className="mt-3 flex items-center gap-3">
                    <img src={referencePreview} alt="Reference cake preview" className="size-16 rounded border border-border object-cover" />
                    <span className="text-xs text-[#74645B]">{referenceName} attached</span>
                  </div>
                )}
              </div>

              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                  Design Description, Flowers &amp; Plaque Text *
                </span>
                <textarea
                  required
                  rows={4}
                  value={designDescription}
                  onChange={(e) => setDesignDescription(e.target.value)}
                  placeholder="Describe colour palette, floral styling, dietary needs, or celebratory wording…"
                  className="mt-1.5 w-full rounded border border-border bg-ivory p-3.5 text-sm outline-none focus:border-burgundy"
                />
              </label>

              <div className="sm:col-span-2 pt-2">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-auto w-full bg-burgundy py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-burgundy-dark"
                >
                  {submitting ? "Submitting Request…" : t("customCake.submit")}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Inspiration Gallery */}
        <aside className="space-y-6">
          <div className="rounded-lg border border-border bg-white p-6">
            <p className="eyebrow text-[#8c6313]">{t("customCake.inspiration")}</p>
            <h2 className="mt-2 font-display text-3xl text-[#281A17]">Recent Atelier Creations</h2>
            <div className="mt-6 grid grid-cols-2 gap-3.5">
              {[
                { label: t("sub.wedding-cakes"), img: bakeryPhotos.subWeddingCake.src },
                { label: t("sub.birthday-celebration-cakes"), img: bakeryPhotos.subBirthdayCake.src },
                { label: "Piped Custom Cake", img: bakeryPhotos.subCustomCake.src },
                { label: "Blackberry Opera", img: photos.opera.src },
              ].map((ex) => (
                <div key={ex.label} className="overflow-hidden rounded border border-border bg-ivory">
                  <img src={ex.img} alt={ex.label} className="aspect-[4/3] w-full object-cover" />
                  <p className="p-2.5 font-display text-sm font-medium text-[#281A17]">{ex.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-[#74645B]">
              Prefer to browse ready celebration cakes first?{" "}
              <Link to="/collections/$slug" params={{ slug: "cakes" }} className="font-semibold text-burgundy underline">
                {t("col.cakes")} →
              </Link>
            </div>
          </div>
        </aside>
      </section>
      <CustomSectionsRenderer sections={doc.pages["custom-cake"]} />
    </div>
  );
}

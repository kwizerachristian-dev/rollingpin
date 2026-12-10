import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, ExternalLink, MapPin, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { Button } from "@/components/ui/button";
import { photos } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl, EMAIL, PHONE, PHONE_DISPLAY } from "@/lib/contact";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Chef Eric | The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Email Chef Eric at chefericnorman@gmail.com or call +250 787 333 729. Reach The Rolling Pin Bakery directly.",
      },
      { property: "og:title", content: "Contact — Chef Eric | The Rolling Pin Bakery" },
      {
        property: "og:description",
        content: "Email chefericnorman@gmail.com or call +250 787 333 729 — The Rolling Pin Bakery.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { doc, getPageSections } = useSiteConfig(false);
  const { t } = useI18n();
  const sections = getPageSections("contact");
  const hero = sections.find((s) => s.id === "contact-hero");
  const business = doc.business;

  const email = business.email || EMAIL;
  const phone = business.phone || PHONE;
  const phoneDisplay = business.phoneDisplay || PHONE_DISPLAY;
  const sideImg = resolveSiteImage(hero?.imageKey ?? "teamGlazing", hero?.imageUrl) ?? photos.teamGlazing;

  const submitFn = useServerFn(submitContactEnquiry);
  const [name, setName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [subject, setSubject] = useState("Bakery / Celebration Cake Enquiry");
  const [message, setMessage] = useState("");
  const [company, setCompany] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await submitFn({
        data: {
          name: name.trim(),
          email: senderEmail.trim(),
          phone: senderPhone.trim(),
          subject: subject.trim(),
          message: message.trim(),
          company,
        },
      });
      setSent(true);
      setMessage("");
      toast.success("Your message has been delivered to our bakery team.");
    } catch {
      toast.error("Could not send enquiry. Please email or call us directly.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="bg-ivory text-[#281A17]">
      <section className="border-b border-border bg-cream/75 pt-28 pb-12 md:pt-36">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs items={[{ label: t("nav.contact") }]} />
          <p className="eyebrow text-[#8c6313]">{t("contact.eyebrow")}</p>
          <h1 className="mt-3 font-display text-4xl text-[#281A17] sm:text-6xl">
            {hero?.heading ?? t("contact.title")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#74645B] sm:text-lg">
            {hero?.body ?? "Reach The Rolling Pin Bakery directly by phone, WhatsApp, email, or the enquiry form below."}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[0.95fr_1.05fr] md:px-10">
        <div className="space-y-7">
          <div className="rounded-lg border border-border bg-white p-6 space-y-6">
            <div>
              <p className="eyebrow text-[#8c6313]">Email</p>
              <a href={`mailto:${email}`} className="mt-1.5 inline-block font-display text-2xl text-[#281A17] hover:text-burgundy">
                {email}
              </a>
            </div>
            <div>
              <p className="eyebrow text-[#8c6313]">Phone</p>
              <a href={`tel:${phone}`} className="mt-1.5 inline-block font-display text-2xl tabular-nums text-[#281A17] hover:text-burgundy">
                {phoneDisplay}
              </a>
            </div>
            <div>
              <p className="eyebrow text-[#8c6313]">Location</p>
              <p className="mt-1.5 flex items-start gap-2 font-display text-xl text-[#281A17]">
                <MapPin className="mt-1 size-5 shrink-0 text-burgundy" />
                <span>{business.address}, {business.city}</span>
              </p>
              {business.googleMapsUrl && (
                <a
                  href={business.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy hover:underline"
                >
                  Open in Google Maps <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
            <div>
              <p className="eyebrow text-[#8c6313]">{t("footer.hours")}</p>
              <ul className="mt-2.5 space-y-1.5 text-sm text-[#74645B]">
                {business.openingHours.map((slot) => (
                  <li key={slot.days} className="flex items-center gap-2.5">
                    <Clock className="size-4 text-burgundy" />
                    <span className="font-medium text-[#281A17]">{slot.days}:</span>
                    <span className="tabular-nums">{slot.hours}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-border pt-5">
              <a
                href={buildWhatsAppOrderUrl(`Hello ${business.brandName}! I would like to get in touch.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded bg-[#25D366] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
              >
                <MessageCircle className="size-4" /> {t("contact.whatsapp")}
              </a>
              <Link
                to="/custom-cake"
                className="inline-flex items-center rounded border border-burgundy px-5 py-3 text-xs font-semibold uppercase tracking-wider text-burgundy hover:bg-burgundy hover:text-white"
              >
                {t("collection.requestCustomCake")}
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-white p-2">
            <img
              src={sideImg.src}
              alt={hero?.imageAlt || photos.teamGlazing.caption}
              loading="lazy"
              className="aspect-[16/10] w-full rounded object-cover object-top"
            />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-white p-6 shadow-xs md:p-10">
          <p className="eyebrow text-[#8c6313]">Send an Enquiry</p>
          <h2 className="mt-2 font-display text-4xl text-[#281A17]">Write to the Bakery</h2>
          <p className="mt-2 text-sm text-[#74645B]">
            Custom wedding cakes, catering platters, corporate orders, or general enquiries.
          </p>

          {sent ? (
            <div className="mt-8 rounded border border-gold/50 bg-cream/60 p-8 text-center">
              <CheckCircle2 className="mx-auto size-10 text-burgundy" />
              <h3 className="mt-3 font-display text-3xl text-[#281A17]">Message Received</h3>
              <p className="mt-2 text-sm text-[#74645B]">
                Thank you for reaching out. Our team will respond promptly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-5 rounded bg-burgundy px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-5">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Name</span>
                <input
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-4 py-3 text-sm outline-none focus:border-burgundy"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Email</span>
                  <input
                    required
                    type="email"
                    maxLength={254}
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    className="mt-1.5 w-full rounded border border-border bg-ivory px-4 py-3 text-sm outline-none focus:border-burgundy"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Phone</span>
                  <input
                    maxLength={40}
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="+250 7..."
                    className="mt-1.5 w-full rounded border border-border bg-ivory px-4 py-3 text-sm outline-none focus:border-burgundy"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Subject</span>
                <input
                  required
                  maxLength={120}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded border border-border bg-ivory px-4 py-3 text-sm outline-none focus:border-burgundy"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">Message</span>
                <textarea
                  required
                  maxLength={3000}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Preferred date, product quantities, or question…"
                  className="mt-1.5 w-full rounded border border-border bg-ivory p-4 text-sm outline-none focus:border-burgundy"
                />
              </label>
              <Button
                type="submit"
                disabled={sending}
                className="h-auto w-full gap-2 bg-burgundy py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-burgundy-dark"
              >
                <Send className="size-4 text-gold-warm" /> {sending ? "Sending…" : t("contact.send")}
              </Button>
            </form>
          )}
        </div>
      </section>

      <CustomSectionsRenderer sections={sections} />
    </div>
  );
}

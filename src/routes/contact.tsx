import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, MapPin, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { photos } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl, EMAIL, PHONE, PHONE_DISPLAY } from "@/lib/contact";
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
  component: Contact,
});

function Contact() {
  const { doc, getPageSections } = useSiteConfig(false);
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
  const [company, setCompany] = useState(""); // honeypot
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
      toast.success("Your message has been delivered to Chef Eric's team.");
    } catch {
      toast.error("Could not send enquiry. Please email or call us directly.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageHero
        eyebrow={hero?.eyebrow ?? "Contact & Reservations"}
        title={<>{hero?.heading ?? "Chef Eric at The Rolling Pin Bakery."}</>}
      >
        {hero?.body ?? "Reach Chef Eric at The Rolling Pin Bakery directly by email, phone, WhatsApp, or the enquiry form below."}
      </PageHero>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 pb-28 md:grid-cols-[0.95fr_1.05fr] md:px-10">
        <div className="space-y-8 border-t hairline pt-8">
          <div>
            <p className="eyebrow text-brass">Email</p>
            <a href={`mailto:${email}`} className="mt-2 inline-block font-display text-3xl hover:text-brass">
              {email}
            </a>
          </div>
          <div>
            <p className="eyebrow text-brass">Phone</p>
            <a href={`tel:${phone}`} className="mt-2 inline-block font-display text-3xl hover:text-brass">
              {phoneDisplay}
            </a>
          </div>
          <div>
            <p className="eyebrow text-brass">Location</p>
            <p className="mt-2 flex items-start gap-2 font-display text-2xl">
              <MapPin className="mt-1 size-5 shrink-0 text-brass" />
              <span>{business.address}, {business.city}</span>
            </p>
          </div>
          <div>
            <p className="eyebrow text-brass">Opening Hours</p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
              {business.openingHours.map((slot) => (
                <li key={slot.days} className="flex items-center gap-3">
                  <Clock className="size-4 text-brass" />
                  <span className="font-medium text-foreground">{slot.days}:</span>
                  <span>{slot.hours}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={buildWhatsAppOrderUrl(`Hello ${business.brandName}! I would like to get in touch.`)}
              target="_blank"
              rel="noreferrer"
              className="eyebrow inline-flex items-center gap-2 bg-[#25D366] px-6 py-3 text-white hover:opacity-90"
            >
              <MessageCircle className="size-4" /> WhatsApp Chat
            </a>
            <a
              href={`mailto:${email}`}
              className="eyebrow border border-brass px-6 py-3 text-brass hover:bg-brass hover:text-cocoa"
            >
              Email Chef Eric
            </a>
            <Link to="/recipes" className="eyebrow inline-block border-b border-brass pb-1 pt-3">
              Browse the recipes
            </Link>
          </div>

          <div className="aspect-[16/10] overflow-hidden pt-4">
            <img src={sideImg.src} alt={hero?.imageAlt || photos.teamGlazing.caption} loading="lazy" className="h-full w-full object-cover" />
          </div>
        </div>

        <div className="border hairline bg-card p-6 md:p-10">
          <p className="eyebrow text-brass">Send an Enquiry</p>
          <h2 className="mt-2 text-4xl">Write to the bakery</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Whether you are planning a custom celebration cake, private dining, catering, or wholesale bread supply, we respond promptly.
          </p>

          {sent ? (
            <div className="mt-8 border border-brass/50 bg-paper p-8 text-center">
              <CheckCircle2 className="mx-auto size-8 text-brass" />
              <h3 className="mt-4 text-3xl">Message received</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Thank you for reaching out. Chef Eric’s team will reply shortly via email or phone.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="eyebrow mt-6 border-b border-brass pb-1 text-brass"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-5">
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
                <span className="eyebrow text-muted-foreground">Your Name</span>
                <input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="mt-2 w-full border hairline bg-background px-4 py-3 text-sm outline-none focus:border-brass" />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Email</span>
                  <input required type="email" maxLength={254} value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} className="mt-2 w-full border hairline bg-background px-4 py-3 text-sm outline-none focus:border-brass" />
                </label>
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Phone (Optional)</span>
                  <input maxLength={40} value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="+250 7..." className="mt-2 w-full border hairline bg-background px-4 py-3 text-sm outline-none focus:border-brass" />
                </label>
              </div>
              <label className="block">
                <span className="eyebrow text-muted-foreground">Topic / Subject</span>
                <select value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-2 w-full border hairline bg-background px-4 py-3 text-sm outline-none focus:border-brass">
                  <option>Bakery / Celebration Cake Enquiry</option>
                  <option>Restaurant Table Reservation</option>
                  <option>Catering & Corporate Events</option>
                  <option>Master Recipe Book & Workshops</option>
                  <option>General Feedback</option>
                </select>
              </label>
              <label className="block">
                <span className="eyebrow text-muted-foreground">Message</span>
                <textarea required maxLength={3000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us your preferred date, guest count, or question…" className="mt-2 w-full border hairline bg-background p-4 text-sm outline-none focus:border-brass" />
              </label>
              <Button type="submit" disabled={sending} className="eyebrow h-auto w-full gap-2 bg-primary py-4 text-primary-foreground hover:bg-brass hover:text-cocoa">
                <Send className="size-4" /> {sending ? "Sending…" : "Send Enquiry"}
              </Button>
            </form>
          )}
        </div>
      </section>

      <CustomSectionsRenderer sections={sections} />
    </>
  );
}

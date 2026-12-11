import { Link, useLocation } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { BAKERY_COLLECTIONS } from "@/lib/catalog";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { EMAIL, PHONE, PHONE_DISPLAY } from "@/lib/contact";
import { useI18n } from "@/lib/i18n";
import { useSiteConfig } from "@/hooks/use-site-config";
import { BakeryLogo } from "./BakeryLogo";

export function SiteFooter() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const isAdminPanel = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();
  const subscribeFn = useServerFn(submitContactEnquiry);
  const [emailInput, setEmailInput] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  if (isAdminPanel) return null;

  const business = doc.business;
  const email = business.email || EMAIL;
  const phone = business.phone || PHONE;
  const phoneDisplay = business.phoneDisplay || PHONE_DISPLAY;

  async function handleSubscribe(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = emailInput.trim();
    if (!cleaned || subscribing) return;
    setSubscribing(true);
    try {
      await subscribeFn({
        data: {
          name: "Newsletter Subscriber",
          email: cleaned,
          phone: "",
          subject: "Newsletter Subscription",
          message: `Subscribed via site footer on ${pathname}.`,
          company: "",
        },
      });
      setSubscribed(true);
      setEmailInput("");
      toast.success(t("home.newsletter.success"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save subscription right now.");
    } finally {
      setSubscribing(false);
    }
  }

  return (
    <footer className="no-print bg-burgundy-dark text-ivory">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_0.85fr_0.9fr_1.15fr] md:px-10 md:py-20">
        {/* Brand column */}
        <div>
          <Link to="/" aria-label="The Rolling Pin Bakery — Home" className="inline-flex">
            <BakeryLogo surface="dark" className="h-24 w-[126px]" />
          </Link>
          <p className="mt-5 font-display text-3xl text-ivory">{business.brandName}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ivory/75">
            {business.tagline}
          </p>
          <div className="mt-6 space-y-1.5 text-sm text-ivory/85">
            <p className="text-gold-warm">{business.address} · {business.city}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2">
              <a href={`mailto:${email}`} className="hover:text-gold-warm underline-offset-4 hover:underline">
                {email}
              </a>
              <a href={`tel:${phone}`} className="hover:text-gold-warm underline-offset-4 hover:underline">
                {phoneDisplay}
              </a>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-4 text-xs text-ivory/70">
            <span>{business.instagramHandle}</span>
            <span>·</span>
            <Link to="/contact" className="hover:text-gold-warm">WhatsApp</Link>
          </div>
        </div>

        {/* Quick Links & Collections */}
        <div>
          <p className="eyebrow text-gold-warm">{t("footer.quickLinks")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/80">
            <li><Link to="/" className="hover:text-gold-warm">{t("nav.home")}</Link></li>
            <li><Link to="/about" className="hover:text-gold-warm">{t("nav.ourStory")}</Link></li>
            <li><Link to="/menu" className="hover:text-gold-warm">{t("nav.menu")}</Link></li>
            <li><Link to="/custom-cake" className="hover:text-gold-warm">Custom Cakes</Link></li>
            <li><Link to="/blog" className="hover:text-gold-warm">{t("nav.blog")}</Link></li>
            <li><Link to="/recipes" className="hover:text-gold-warm">Recipe Book</Link></li>
            <li><Link to="/contact" className="hover:text-gold-warm">{t("nav.contact")}</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow text-gold-warm">{t("footer.collections")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/80">
            {BAKERY_COLLECTIONS.map((col) => (
              <li key={col.slug}>
                <Link
                  to="/collections/$slug"
                  params={{ slug: col.slug }}
                  className="hover:text-gold-warm"
                >
                  {t(col.translationKey as keyof typeof import("@/lib/i18n").DEFAULT_TRANSLATIONS.en, col.title)}
                </Link>
              </li>
            ))}
          </ul>

          <p className="eyebrow mt-8 text-gold-warm">{t("footer.support")}</p>
          <ul className="mt-3 space-y-2 text-sm text-ivory/80">
            <li><Link to="/cart" className="hover:text-gold-warm">{t("nav.cart")}</Link></li>
            <li><Link to="/account" className="hover:text-gold-warm">{t("nav.account")}</Link></li>
            <li><Link to="/admin/login" className="hover:text-gold-warm">Admin Portal</Link></li>
          </ul>
        </div>

        {/* Hours & Newsletter */}
        <div>
          <p className="eyebrow text-gold-warm">{t("footer.hours")}</p>
          <ul className="mt-4 space-y-1.5 text-sm text-ivory/80">
            {business.openingHours.map((slot) => (
              <li key={slot.days} className="flex justify-between gap-4 border-b border-ivory/10 pb-1.5">
                <span>{slot.days}</span>
                <span className="tabular-nums text-gold-warm">{slot.hours}</span>
              </li>
            ))}
          </ul>

          <p className="eyebrow mt-7 text-gold-warm">{t("footer.newsletter")}</p>
          {subscribed ? (
            <p className="mt-3 rounded border border-gold/40 bg-burgundy px-4 py-3 text-xs text-ivory">
              {t("home.newsletter.success")}
            </p>
          ) : (
            <form onSubmit={handleSubscribe} className="mt-3 flex gap-2">
              <label className="sr-only" htmlFor="footer-newsletter">
                {t("home.newsletter.placeholder")}
              </label>
              <input
                id="footer-newsletter"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={t("home.newsletter.placeholder")}
                className="min-w-0 flex-1 rounded border border-ivory/25 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-ivory/50 outline-none focus:border-gold"
              />
              <button
                type="submit"
                className="rounded bg-gold px-4 py-2 text-xs font-semibold text-[#281A17] transition hover:bg-gold-warm"
              >
                {t("home.newsletter.cta")}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-ivory/15">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 text-xs text-ivory/65 md:px-10">
          <p>{business.footerNote}</p>
          <span>{t("footer.rights")}</span>
        </div>
      </div>
    </footer>
  );
}

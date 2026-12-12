import { Link, useLocation } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, MapPin, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BAKERY_COLLECTIONS } from "@/lib/catalog";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import {
  buildWhatsAppOrderUrl,
  EMAIL,
  MAPS_URL_DEFAULT,
  PHONE,
  PHONE_DISPLAY,
  PICKUP_ADDRESS,
  PICKUP_LANDMARK,
} from "@/lib/contact";
import { useI18n } from "@/lib/i18n";
import { isSitePagePublic } from "@/lib/site-config";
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
  const address = business.address || PICKUP_ADDRESS;
  const landmark = business.pickupLandmark || PICKUP_LANDMARK;
  const mapUrl = business.googleMapsUrl || MAPS_URL_DEFAULT;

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
          message: `Subscribed via footer on ${pathname}.`,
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
    <footer className="no-print border-t border-[#E7E2DA] bg-[#1C1917] text-[#FAF8F5] dark:border-[#332C27]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2 lg:grid-cols-[1.35fr_0.85fr_0.9fr_1.15fr] md:px-8 md:py-18">
        {/* Column 1: Brand, Official Pickup Location & Contact */}
        <div>
          <Link to="/" aria-label="The Rolling Pin Bakery — Home" className="inline-flex">
            <BakeryLogo surface="dark" className="h-20 w-[108px]" />
          </Link>
          <p className="mt-4 font-display text-2xl font-bold text-white">{business.brandName}</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#A8A29E]">
            {business.tagline}
          </p>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-[#F59E0B]">
              <MapPin className="size-3.5 shrink-0" /> {t("brand.pickupTitle")}
            </p>
            <p className="mt-1 font-medium text-white">{address}</p>
            <p className="mt-0.5 text-[#D6D3D1]">{landmark}</p>
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 font-semibold text-[#F59E0B] hover:underline"
            >
              {t("brand.viewMap")} <ExternalLink className="size-3" />
            </a>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#E7E2DA]">
            <a href={`mailto:${email}`} className="underline-offset-4 hover:text-[#F59E0B] hover:underline">
              {email}
            </a>
            <a href={`tel:${phone}`} className="tabular-nums underline-offset-4 hover:text-[#F59E0B] hover:underline">
              {phoneDisplay}
            </a>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href={buildWhatsAppOrderUrl("Hello The Rolling Pin Bakery! I would like to place an order.", business.whatsappPhone)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="size-3.5" /> {t("nav.whatsappOrder")}
            </a>
            <div className="flex items-center gap-3 text-xs text-[#A8A29E]">
              <span>{business.instagramHandle}</span>
              {business.twitterUrl && (
                <a href={business.twitterUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#F59E0B]">
                  X
                </a>
              )}
              {business.facebookUrl && (
                <a href={business.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#F59E0B]">
                  Facebook
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div>
          <p className="eyebrow text-[#F59E0B]">{t("footer.quickLinks")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-[#D6D3D1]">
            {[
              { to: "/" as const, label: t("nav.home") },
              { to: "/about" as const, label: t("nav.ourStory") },
              { to: "/menu" as const, label: t("nav.menu") },
              { to: "/custom-cake" as const, label: t("nav.customCake") },
              { to: "/blog" as const, label: t("nav.blog") },
              { to: "/recipes" as const, label: "Recipe Book" },
              { to: "/contact" as const, label: t("nav.contact") },
            ]
              .filter((lnk) => isSitePagePublic(doc, lnk.to))
              .map((lnk) => (
                <li key={lnk.to}>
                  <Link to={lnk.to} className="hover:text-white">
                    {lnk.label}
                  </Link>
                </li>
              ))}
          </ul>
        </div>

        {/* Column 3: Collections & Account */}
        <div>
          <p className="eyebrow text-[#F59E0B]">{t("footer.collections")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-[#D6D3D1]">
            {isSitePagePublic(doc, "/collections") &&
              BAKERY_COLLECTIONS.map((col) => (
                <li key={col.slug}>
                  <Link to="/collections/$slug" params={{ slug: col.slug }} className="hover:text-white">
                    {t(col.translationKey as keyof typeof import("@/lib/i18n").DEFAULT_TRANSLATIONS.en, col.title)}
                  </Link>
                </li>
              ))}
          </ul>

          <p className="eyebrow mt-7 text-[#F59E0B]">{t("footer.support")}</p>
          <ul className="mt-3 space-y-2 text-sm text-[#D6D3D1]">
            {isSitePagePublic(doc, "/cart") && (
              <li><Link to="/cart" className="hover:text-white">{t("nav.cart")}</Link></li>
            )}
            <li><Link to="/account" className="hover:text-white">{t("nav.account")}</Link></li>
            <li><Link to="/admin/login" className="hover:text-white">Admin Suite</Link></li>
          </ul>
        </div>

        {/* Column 4: 24/7 Hours & Newsletter */}
        <div>
          <p className="eyebrow text-[#F59E0B]">{t("footer.hours")}</p>
          <p className="mt-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-[0.68rem] font-semibold text-[#F59E0B]">
            {t("brand.availability247")}
          </p>
          <ul className="mt-3 space-y-1.5 text-xs text-[#D6D3D1]">
            {business.openingHours.map((slot) => (
              <li key={slot.days} className="flex justify-between gap-3 border-b border-white/10 pb-1.5">
                <span>{slot.days}</span>
                <span className="tabular-nums text-[#F59E0B]">{slot.hours}</span>
              </li>
            ))}
          </ul>

          <p className="eyebrow mt-6 text-[#F59E0B]">{t("footer.newsletter")}</p>
          {subscribed ? (
            <p className="mt-3 rounded-xl border border-[#B45309]/40 bg-white/5 px-4 py-3 text-xs text-[#FAF8F5]">
              {t("home.newsletter.success")}
            </p>
          ) : (
            <form onSubmit={(e) => void handleSubscribe(e)} className="mt-3 flex gap-2">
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
                className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs text-white placeholder:text-white/50 outline-none focus:border-[#D97706]"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="rounded-full bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#7C2D12]"
              >
                {subscribing ? "…" : t("home.newsletter.cta")}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 text-xs text-[#A8A29E] md:px-8">
          <p>© 2026 The Rolling Pin Bakery · {address}</p>
          <span>{t("footer.rights")}</span>
        </div>
      </div>
    </footer>
  );
}

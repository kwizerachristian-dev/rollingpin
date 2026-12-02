import { Link } from "@tanstack/react-router";
import { useSiteConfig } from "@/hooks/use-site-config";
import { EMAIL, PHONE, PHONE_DISPLAY } from "@/lib/contact";
import { BakeryLogo } from "./BakeryLogo";
import { footerNavItems } from "./SiteHeader";

export function SiteFooter() {
  const { doc } = useSiteConfig(false);
  const business = doc.business;
  const email = business.email || EMAIL;
  const phone = business.phone || PHONE;
  const phoneDisplay = business.phoneDisplay || PHONE_DISPLAY;

  return (
    <footer className="no-print bg-cocoa text-cocoa-foreground">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-[1.4fr_1fr] md:px-10">
        <div>
          <Link to="/" aria-label="The Rolling Pin Bakery — Home" className="inline-flex">
            <BakeryLogo surface="dark" className="h-28 w-[148px]" />
          </Link>
          <p className="mt-5 font-display text-4xl md:text-5xl">{business.brandName}</p>
          <div className="mt-6 space-y-1 text-cocoa-foreground/75">
            <p>{business.chefName} · {business.brandName}</p>
            <p className="text-brass">{business.address} · {business.city}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-cocoa-foreground/65">
            {business.openingHours.map((slot) => (
              <span key={slot.days}>{slot.days}: {slot.hours}</span>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
            <a
              href={`mailto:${email}`}
              className="eyebrow text-cocoa-foreground/70 transition-colors hover:text-brass"
            >
              {email}
            </a>
            <a
              href={`tel:${phone}`}
              className="eyebrow text-cocoa-foreground/70 transition-colors hover:text-brass"
            >
              {phoneDisplay}
            </a>
          </div>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-3">
            {footerNavItems.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="eyebrow text-cocoa-foreground/70 hover:text-brass">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-cocoa-foreground/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-cocoa-foreground/50 md:px-10">
          <p>{business.footerNote}</p>
          <div className="flex items-center gap-6">
            <Link to="/admin/login" className="hover:text-brass">Admin Portal</Link>
            <span>{business.instagramHandle}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

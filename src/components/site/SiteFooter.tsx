import { Link } from "@tanstack/react-router";
import { navItems } from "./SiteHeader";
import { EMAIL, PHONE, PHONE_DISPLAY } from "@/lib/contact";

export function SiteFooter() {
  return (
    <footer className="no-print bg-cocoa text-cocoa-foreground">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-[1.4fr_1fr] md:px-10">
        <div>
          <p className="font-display text-5xl tracking-[0.14em] md:text-6xl">CHEF ERIC</p>
          <div className="mt-6 space-y-1 text-cocoa-foreground/70">
            <p>Head of Pastry</p>
            <p>The Pinnacle Kigali</p>
            <p className="text-brass">2026 Master Recipe Book</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
            <a
              href={`mailto:${EMAIL}`}
              className="eyebrow text-cocoa-foreground/70 transition-colors hover:text-brass"
            >
              {EMAIL}
            </a>
            <a
              href={`tel:${PHONE}`}
              className="eyebrow text-cocoa-foreground/70 transition-colors hover:text-brass"
            >
              {PHONE_DISPLAY}
            </a>
          </div>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-3">
            {navItems.map((n) => (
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
        <p className="mx-auto max-w-7xl px-5 py-6 text-xs text-cocoa-foreground/50 md:px-10">
          © 2026 Chef Eric • The Pinnacle Kigali • Crafted with passion • Professional pastry standards
        </p>
      </div>
    </footer>
  );
}

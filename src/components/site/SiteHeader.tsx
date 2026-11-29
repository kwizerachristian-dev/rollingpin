import { Link, useLocation } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { BakeryLogo } from "./BakeryLogo";

export const navItems = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/events", label: "Custom Cakes" },
  { to: "/blog", label: "Journal" },
  { to: "/chef", label: "Meet Chef Eric" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const onDark = useLocation({ select: (l) => l.pathname === "/" }) && !scrolled && !open;
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header
      className={cn(
        "no-print fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled ? "border-b hairline bg-background/85 backdrop-blur-md" : "bg-transparent",
        onDark && "text-foreground",
      )}
      style={
        onDark ? ({ "--foreground": "var(--cocoa-foreground)" } as React.CSSProperties) : undefined
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-24 md:px-10">
        <Link
          to="/"
          aria-label="The Rolling Pin Bakery — Home"
          className="group flex items-center"
          onClick={() => setOpen(false)}
        >
          <BakeryLogo className="h-14 w-[74px] md:h-20 md:w-[104px]" />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {navItems.map((n) => (
              <li key={n.to}>
                <Link
                  to={n.to}
                  activeOptions={{ exact: n.to === "/" }}
                  className="eyebrow relative py-2 text-foreground/70 transition-colors hover:text-foreground data-[status=active]:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-brass after:transition-transform hover:after:scale-x-100 data-[status=active]:after:scale-x-100"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden -mr-2"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </Button>
      </div>
      <div
        className={cn(
          "fixed inset-0 top-16 z-40 bg-cocoa text-cocoa-foreground transition-[opacity,clip-path] duration-500 md:top-24 lg:hidden",
          open
            ? "opacity-100 [clip-path:inset(0_0_0_0)]"
            : "pointer-events-none opacity-0 [clip-path:inset(0_0_100%_0)]",
        )}
      >
        <nav aria-label="Mobile" className="flex h-full flex-col justify-center px-8 pb-20">
          {navItems.map((n, i) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="group flex items-baseline gap-4 border-b border-cocoa-foreground/10 py-4"
              style={{ transitionDelay: `${i * 40}ms` }}
            >
              <span className="eyebrow text-brass">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-display text-4xl">{n.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

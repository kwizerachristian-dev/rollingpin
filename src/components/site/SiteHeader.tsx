import { Link, useLocation } from "@tanstack/react-router";
import { ChevronDown, Menu, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { cn } from "@/lib/utils";
import { BakeryLogo } from "./BakeryLogo";

export const headChefSubItems = [
  { to: "/creations", label: "Creations", description: "Signature cakes, pastries & plated entremets" },
  { to: "/recipes", label: "Recipes", description: "44 searchable culinary formulas" },
  { to: "/master-book", label: "Master Book Gallery", description: "Editions, covers, chapters & reader" },
] as const;

export const footerNavItems = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/menu", label: "Menu" },
  { to: "/head-chef", label: "Head Chef" },
  { to: "/creations", label: "Creations" },
  { to: "/recipes", label: "Recipes" },
  { to: "/master-book", label: "Master Book Gallery" },
  { to: "/blog", label: "Journal" },
  { to: "/contact", label: "Contact" },
  { to: "/auth", label: "Login / Register" },
] as const;

// Preserved export for compatibility with any downstream imports
export const navItems = [
  { to: "/shop", label: "Shop" },
  { to: "/menu", label: "Menu" },
  { to: "/head-chef", label: "Head Chef" },
  { to: "/contact", label: "Contact" },
  { to: "/auth", label: "Login / Register" },
] as const;

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chefMenuOpen, setChefMenuOpen] = useState(false);
  const [mobileChefOpen, setMobileChefOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLLIElement>(null);
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pathname = useLocation({ select: (l) => l.pathname });
  const isHome = pathname === "/";
  const onDark = isHome && !scrolled && !mobileOpen;

  const { user } = useAuthUser();
  const cart = useCart();
  const { doc } = useSiteConfig(false);
  const labels = doc.business.navigationLabels;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Track scroll position reliably without attaching CSS filters/transforms to <header>
  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  // Close menus on route navigation
  useEffect(() => {
    setMobileOpen(false);
    setChefMenuOpen(false);
  }, [pathname]);

  // Body scroll lock with proper cleanup on unmount
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  // Close Head Chef dropdown & mobile drawer on Escape or outside click
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setChefMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setChefMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, []);

  const openChefOnHover = () => {
    if (hoverCloseTimer.current) {
      clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    setChefMenuOpen(true);
  };

  const closeChefWithDelay = () => {
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = setTimeout(() => setChefMenuOpen(false), 140);
  };

  const isChefActive =
    pathname === "/head-chef" ||
    pathname === "/about" ||
    pathname === "/creations" ||
    pathname.startsWith("/recipes") ||
    pathname === "/master-book" ||
    pathname === "/book" ||
    pathname === "/gallery";

  const mobileDrawerContent = (
    <div
      id="mobile-navigation-drawer"
      aria-hidden={!mobileOpen}
      className={cn(
        "no-print fixed inset-x-0 bottom-0 top-16 z-[65] overflow-y-auto bg-cocoa text-cocoa-foreground transition-[opacity,visibility] duration-300 md:top-24 lg:hidden",
        mobileOpen ? "visible opacity-100 pointer-events-auto" : "invisible opacity-0 pointer-events-none",
      )}
    >
      <nav aria-label="Mobile" className="mx-auto flex min-h-full max-w-2xl flex-col justify-between px-6 py-8 pb-24">
        <div className="space-y-1">
          <Link
            to="/shop"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline justify-between border-b border-cocoa-foreground/15 py-4"
          >
            <span className="flex items-baseline gap-4">
              <span className="eyebrow text-brass">01</span>
              <span className="font-display text-3xl sm:text-4xl">{labels.shop}</span>
            </span>
            {cart.count > 0 && <span className="eyebrow text-brass">{cart.count} in basket</span>}
          </Link>

          <Link
            to="/menu"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-cocoa-foreground/15 py-4"
          >
            <span className="eyebrow text-brass">02</span>
            <span className="font-display text-3xl sm:text-4xl">{labels.menu}</span>
          </Link>

          <div className="border-b border-cocoa-foreground/15 py-4">
            <div className="flex items-center justify-between gap-4">
              <Link
                to="/head-chef"
                onClick={() => setMobileOpen(false)}
                className="flex flex-1 items-baseline gap-4"
              >
                <span className="eyebrow text-brass">03</span>
                <span className="font-display text-3xl sm:text-4xl">{labels.headChef}</span>
              </Link>
              <button
                type="button"
                aria-label="Toggle Head Chef submenu"
                aria-expanded={mobileChefOpen}
                onClick={() => setMobileChefOpen((open) => !open)}
                className="inline-flex size-11 items-center justify-center rounded-sm border border-cocoa-foreground/20 text-brass transition hover:border-brass"
              >
                <ChevronDown className={cn("size-5 transition-transform duration-300", mobileChefOpen && "rotate-180")} />
              </button>
            </div>
            {mobileChefOpen && (
              <div className="mt-4 ml-8 space-y-3 border-l border-brass/40 pl-5">
                {headChefSubItems.map((sub) => (
                  <Link
                    key={sub.to}
                    to={sub.to}
                    onClick={() => setMobileOpen(false)}
                    className="block py-1.5"
                  >
                    <span className="block font-display text-2xl text-cocoa-foreground hover:text-brass">
                      {sub.label}
                    </span>
                    <span className="block text-xs text-cocoa-foreground/65">{sub.description}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-cocoa-foreground/15 py-4"
          >
            <span className="eyebrow text-brass">04</span>
            <span className="font-display text-3xl sm:text-4xl">{labels.contact}</span>
          </Link>

          <Link
            to={user ? "/account" : "/auth"}
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-cocoa-foreground/15 py-4"
          >
            <span className="eyebrow text-brass">05</span>
            <span className="font-display text-3xl sm:text-4xl">
              {user ? "My Account" : labels.loginRegister}
            </span>
          </Link>
        </div>

        <div className="mt-10 border-t border-cocoa-foreground/15 pt-6 text-xs text-cocoa-foreground/70">
          <p className="eyebrow text-brass">{doc.business.brandName}</p>
          <p className="mt-2">{doc.business.address} · {doc.business.phoneDisplay}</p>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <header
        className={cn(
          "no-print fixed inset-x-0 top-0 z-50 transition-colors duration-500",
          onDark ? "text-cocoa-foreground" : "text-foreground",
        )}
        style={onDark ? ({ "--foreground": "var(--cocoa-foreground)" } as React.CSSProperties) : undefined}
      >
        {/* Separate backdrop element keeps backdrop-filter off <header> so fixed menus & dropdowns are never clipped */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 -z-10 transition-all duration-500",
            scrolled || mobileOpen
              ? "border-b hairline bg-background/90 backdrop-blur-md shadow-sm"
              : "bg-transparent",
          )}
        />

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-24 md:px-10">
          <Link
            to="/"
            aria-label="The Rolling Pin Bakery — Home"
            className="group flex items-center"
            onClick={() => {
              setMobileOpen(false);
              setChefMenuOpen(false);
            }}
          >
            <BakeryLogo
              surface={onDark ? "dark" : "light"}
              className="h-12 w-[64px] md:h-16 md:w-[86px]"
            />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-7 xl:gap-9">
              <li>
                <Link
                  to="/shop"
                  className="eyebrow relative py-2 text-foreground/80 transition-colors hover:text-foreground data-[status=active]:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-brass after:transition-transform hover:after:scale-x-100 data-[status=active]:after:scale-x-100"
                >
                  {labels.shop}
                </Link>
              </li>

              <li>
                <Link
                  to="/menu"
                  className="eyebrow relative py-2 text-foreground/80 transition-colors hover:text-foreground data-[status=active]:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-brass after:transition-transform hover:after:scale-x-100 data-[status=active]:after:scale-x-100"
                >
                  {labels.menu}
                </Link>
              </li>

              <li
                ref={dropdownRef}
                className="relative"
                onMouseEnter={openChefOnHover}
                onMouseLeave={closeChefWithDelay}
              >
                <div className="flex items-center gap-1">
                  <Link
                    to="/head-chef"
                    className={cn(
                      "eyebrow relative py-2 text-foreground/80 transition-colors hover:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-brass after:transition-transform hover:after:scale-x-100",
                      isChefActive && "text-foreground after:scale-x-100",
                    )}
                  >
                    {labels.headChef}
                  </Link>
                  <button
                    type="button"
                    aria-label="Open Head Chef submenu"
                    aria-expanded={chefMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setChefMenuOpen((open) => !open)}
                    className="inline-flex size-7 items-center justify-center rounded-sm text-foreground/75 transition-colors hover:text-brass focus-visible:outline-2 focus-visible:outline-brass"
                  >
                    <ChevronDown
                      className={cn("size-3.5 transition-transform duration-300", chefMenuOpen && "rotate-180 text-brass")}
                    />
                  </button>
                </div>

                {chefMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Head Chef submenu"
                    className="absolute left-0 top-full z-[60] mt-2 w-72 border border-t-2 border-t-brand hairline bg-card/98 p-2 text-card-foreground shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-1 duration-200"
                  >
                    {headChefSubItems.map((item, idx) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setChefMenuOpen(false)}
                        className="group block border-b hairline px-4 py-3 transition-colors last:border-b-0 hover:bg-paper"
                      >
                        <div className="flex items-baseline justify-between">
                          <span className="font-display text-xl text-foreground group-hover:text-brass">
                            {item.label}
                          </span>
                          <span className="eyebrow text-[0.6rem] text-brass">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </li>

              <li>
                <Link
                  to="/contact"
                  className="eyebrow relative py-2 text-foreground/80 transition-colors hover:text-foreground data-[status=active]:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-brass after:transition-transform hover:after:scale-x-100 data-[status=active]:after:scale-x-100"
                >
                  {labels.contact}
                </Link>
              </li>

              <li>
                <Link
                  to={user ? "/account" : "/auth"}
                  className={cn(
                    "eyebrow inline-flex items-center gap-2 border px-4 py-2 transition-colors",
                    onDark
                      ? "border-white/45 text-white hover:border-brand hover:bg-brand hover:text-white"
                      : "border-foreground/30 text-foreground hover:border-brand hover:bg-brand hover:text-white",
                  )}
                >
                  {user && <User className="size-3.5" />}
                  {user ? "Account" : labels.loginRegister}
                </Link>
              </li>

              {cart.count > 0 && (
                <li>
                  <Link
                    to="/shop"
                    search={{ basket: "open" }}
                    aria-label={`View bakery basket (${cart.count} items)`}
                    className="eyebrow inline-flex items-center gap-1.5 text-brass hover:text-foreground"
                  >
                    <ShoppingBag className="size-4" />
                    <span>{cart.count}</span>
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <div className="flex items-center gap-2 lg:hidden">
            {cart.count > 0 && (
              <Link
                to="/shop"
                search={{ basket: "open" }}
                aria-label={`Bakery basket (${cart.count} items)`}
                className="inline-flex items-center gap-1 rounded-sm border border-brass/50 px-2.5 py-1.5 text-xs text-brass"
              >
                <ShoppingBag className="size-4" />
                <span>{cart.count}</span>
              </Link>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-mr-2"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </Button>
          </div>
        </div>
      </header>

      {mounted && typeof document !== "undefined"
        ? createPortal(mobileDrawerContent, document.body)
        : mobileDrawerContent}
    </>
  );
}

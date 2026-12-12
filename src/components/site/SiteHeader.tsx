import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ChevronDown,
  Globe,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { verifyAdminRole } from "@/lib/account.functions";
import { BAKERY_COLLECTIONS } from "@/lib/catalog";
import { useCurrency } from "@/lib/currency";
import { LOCALES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { BakeryLogo } from "./BakeryLogo";

export const collectionSubItems = BAKERY_COLLECTIONS.map((col) => ({
  to: `/collections/${col.slug}` as const,
  slug: col.slug,
  labelKey: col.translationKey as `col.${string}`,
  defaultLabel: col.title,
}));

export const footerNavItems = [
  { to: "/", label: "Home" },
  { to: "/about", label: "Our Story" },
  { to: "/collections", label: "Collections" },
  { to: "/menu", label: "Menu" },
  { to: "/custom-cake", label: "Custom Cakes" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
  { to: "/recipes", label: "Recipe Book" },
  { to: "/auth", label: "Login / Register" },
] as const;

const BAKERY_HUB_ITEMS = [
  { label: "Artisan Breads", sub: "White, Brown & Whole Wheat loaves", to: "/collections/$slug" as const, slug: "breads" },
  { label: "Viennoiserie", sub: "Croissants, Muffins, Cookies & Donuts", to: "/collections/$slug" as const, slug: "pastries-treats" },
  { label: "Patisserie & Cakes", sub: "Wedding & Celebration cakes", to: "/collections/$slug" as const, slug: "cakes" },
  { label: "Savouries & Snacks", sub: "Samosas, Sausage Rolls & Pies", to: "/collections/$slug" as const, slug: "snacks-savouries" },
  { label: "Custom 48h Cakes", sub: "Bespoke multi-tier commissions", to: "/custom-cake" as const, slug: undefined },
  { label: "Café & Savoury Menu", sub: "Breakfast, Bagels, Samosas & Coffee", to: "/menu" as const, slug: undefined },
  { label: "Blog & Recipe Book", sub: "Chef Eric's 44-recipe culinary book", to: "/recipes" as const, slug: undefined },
  { label: "Kigali Ateliers", sub: "Kigali Heights & Blvd de la Révolution", to: "/contact" as const, slug: undefined },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [langCurrencyOpen, setLangCurrencyOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [badgeAnimating, setBadgeAnimating] = useState(false);

  const hubRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pathname = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();
  const isAdminPanel = pathname.startsWith("/admin") && pathname !== "/admin/login";

  const { user } = useAuthUser();
  const cart = useCart();
  const { doc } = useSiteConfig(false);
  const { lang, setLang, t } = useI18n();
  const { currency, setCurrency, formatPrice } = useCurrency();

  const adminCheck = useQuery({
    queryKey: ["header-admin-check", user?.id ?? "anon"],
    queryFn: () => verifyAdminRole(),
    enabled: Boolean(user),
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 12);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setHubOpen(false);
    setLangCurrencyOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (cart.count > 0) {
      setBadgeAnimating(true);
      const timer = setTimeout(() => setBadgeAnimating(false), 380);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [cart.count]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHubOpen(false);
        setLangCurrencyOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (hubRef.current && !hubRef.current.contains(target)) {
        setHubOpen(false);
      }
      if (langRef.current && !langRef.current.contains(target)) {
        setLangCurrencyOpen(false);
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

  if (isAdminPanel) return null;

  const currentLocaleObj = LOCALES.find((l) => l.code === lang) ?? LOCALES[0]!;
  const accountDestination = user
    ? adminCheck.data?.isAdmin
      ? "/admin"
      : "/account"
    : "/auth";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileOpen(false);
    void navigate({ to: "/menu", search: q ? { q } : {} });
  };

  return (
    <>
      <header
        className={cn(
          "no-print fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled
            ? "border-b border-[#E7E2DA] bg-white/95 shadow-xs backdrop-blur-md"
            : "border-b border-[#E7E2DA]/80 bg-[#FAF8F5]/92 backdrop-blur-md",
        )}
      >
        <nav
          aria-label="Main"
          className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:h-[72px] md:px-6"
        >
          {/* Left: Compact Logo + ONE "Menu & Bakery ▾" capsule */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex size-10 items-center justify-center rounded-full border border-[#E7E2DA] bg-white text-[#1C1917] transition hover:border-[#9A3412] lg:hidden"
            >
              <Menu className="size-4" />
            </button>

            <Link
              to="/"
              aria-label="The Rolling Pin Bakery — Home"
              className="flex shrink-0 items-center gap-2.5"
            >
              <BakeryLogo surface="light" className="h-10 w-16 md:h-11 md:w-[70px]" />
              <div className="hidden xl:block">
                <span className="block font-display text-sm font-bold tracking-tight text-[#1C1917]">
                  {doc.business.brandName}
                </span>
                <span className="block text-[0.65rem] font-medium text-[#78716C]">
                  Kigali Atelier
                </span>
              </div>
            </Link>

            {/* ONE Menu & Bakery Capsule Dropdown */}
            <div
              ref={hubRef}
              className="relative hidden lg:block"
              onMouseEnter={() => {
                if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
                setHubOpen(true);
              }}
              onMouseLeave={() => {
                hoverCloseTimer.current = setTimeout(() => setHubOpen(false), 160);
              }}
            >
              <button
                type="button"
                aria-expanded={hubOpen}
                aria-haspopup="menu"
                aria-label="Menu & Bakery categories"
                onClick={() => setHubOpen((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition active:scale-[0.98]",
                  hubOpen
                    ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]"
                    : "border-[#E7E2DA] bg-white text-[#1C1917] hover:border-[#9A3412]/50",
                )}
              >
                <span>Menu &amp; Bakery</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-[#78716C] transition-transform duration-200",
                    hubOpen && "rotate-180 text-[#9A3412]",
                  )}
                />
              </button>

              {hubOpen && (
                <div
                  role="menu"
                  aria-label="Menu and Bakery categories"
                  className="absolute left-0 top-full z-[65] mt-2 w-80 overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white p-2 shadow-xl"
                >
                  <div className="mb-1 flex items-center justify-between px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                    <span>Browse The Atelier</span>
                    <Link
                      to="/collections"
                      onClick={() => setHubOpen(false)}
                      className="text-[#9A3412] hover:underline"
                    >
                      All Collections
                    </Link>
                  </div>
                  {BAKERY_HUB_ITEMS.map((item) =>
                    item.slug ? (
                      <Link
                        key={item.label}
                        to="/collections/$slug"
                        params={{ slug: item.slug }}
                        role="menuitem"
                        onClick={() => setHubOpen(false)}
                        className="block rounded-xl px-3 py-2.5 transition hover:bg-[#FFF7ED]"
                      >
                        <span className="block text-sm font-semibold text-[#1C1917]">{item.label}</span>
                        <span className="block text-xs text-[#78716C]">{item.sub}</span>
                      </Link>
                    ) : (
                      <Link
                        key={item.label}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setHubOpen(false)}
                        className="block rounded-xl px-3 py-2.5 transition hover:bg-[#FFF7ED]"
                      >
                        <span className="block text-sm font-semibold text-[#1C1917]">{item.label}</span>
                        <span className="block text-xs text-[#78716C]">{item.sub}</span>
                      </Link>
                    ),
                  )}
                  <div className="mt-1 border-t border-[#E7E2DA] pt-1.5 flex items-center justify-between px-3 py-1.5 text-xs">
                    <Link to="/blog" onClick={() => setHubOpen(false)} className="font-medium text-[#78716C] hover:text-[#9A3412]">
                      Culinary Blog
                    </Link>
                    <Link to="/about" onClick={() => setHubOpen(false)} className="font-medium text-[#78716C] hover:text-[#9A3412]">
                      Chef Eric&apos;s Story
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Center: Single Pill Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden flex-1 max-w-lg items-center rounded-full border border-[#E7E2DA] bg-white p-1 pl-4 shadow-2xs transition focus-within:border-[#9A3412] md:flex"
          >
            <Search className="size-4 shrink-0 text-[#78716C]" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sourdough, opera cake, croissants…"
              aria-label="Search bakery menu"
              className="w-full bg-transparent px-3 py-1.5 text-xs text-[#1C1917] placeholder:text-[#78716C] outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-[#9A3412] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
            >
              Search
            </button>
          </form>

          {/* Right: 4 compact pill controls */}
          <div className="flex shrink-0 items-center gap-2">
            {/* 1. Language & Currency Pill */}
            <div ref={langRef} className="relative">
              <button
                type="button"
                aria-label={`${t("nav.language")} & Currency`}
                aria-expanded={langCurrencyOpen}
                onClick={() => setLangCurrencyOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#9A3412]/50 active:scale-[0.98]"
              >
                <Globe className="size-3.5 text-[#9A3412]" />
                <span>{currentLocaleObj.short}</span>
                <span className="text-[#E7E2DA]">•</span>
                <span className="tabular-nums text-[#78716C]">{currency}</span>
                <ChevronDown className="size-3 text-[#78716C]" />
              </button>

              {langCurrencyOpen && (
                <div
                  role="menu"
                  aria-label="Select Language and Currency"
                  className="absolute right-0 top-full z-[65] mt-2 w-56 rounded-2xl border border-[#E7E2DA] bg-white p-2 shadow-xl"
                >
                  <p className="px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                    Language
                  </p>
                  {LOCALES.map((loc) => (
                    <button
                      key={loc.code}
                      type="button"
                      onClick={() => {
                        setLang(loc.code);
                        setLangCurrencyOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition",
                        lang === loc.code
                          ? "bg-[#FFF7ED] font-semibold text-[#9A3412]"
                          : "text-[#1C1917] hover:bg-[#FAF8F5]",
                      )}
                    >
                      <span>{loc.label}</span>
                      <span className="font-mono text-[0.65rem]">{loc.short}</span>
                    </button>
                  ))}
                  <div className="my-1.5 border-t border-[#E7E2DA]" />
                  <p className="px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                    Display Currency
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 px-1 pb-1">
                    {(["RWF", "USD"] as const).map((curr) => (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => {
                          setCurrency(curr);
                          setLangCurrencyOpen(false);
                        }}
                        className={cn(
                          "rounded-xl border py-1.5 text-xs font-semibold tabular-nums transition",
                          currency === curr
                            ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]"
                            : "border-[#E7E2DA] text-[#78716C] hover:border-[#9A3412]/40",
                        )}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Custom Cake / Book Table pill */}
            <Link
              to="/custom-cake"
              className="hidden items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] active:scale-[0.98] xl:inline-flex"
            >
              <Sparkles className="size-3.5 text-[#B45309]" />
              <span>Custom Cake / Table</span>
            </Link>

            {/* 3. Solid Accent Bag pill */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open bag with ${cart.count} items`}
              className={cn(
                "inline-flex items-center gap-2 rounded-full bg-[#9A3412] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#7C2D12] active:scale-[0.98]",
                badgeAnimating && "animate-badge-pop",
              )}
            >
              <ShoppingBag className="size-3.5" />
              <span className="tabular-nums">
                {cart.count > 0 ? `${cart.count} · ${formatPrice(cart.total)}` : "Bag"}
              </span>
            </button>

            {/* 4. Account / Admin pill */}
            <Link
              to={accountDestination}
              aria-label={user ? (adminCheck.data?.isAdmin ? "Admin Suite" : t("nav.account")) : t("nav.loginRegister")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] active:scale-[0.98]"
            >
              <User className="size-3.5 text-[#78716C]" />
              <span className="hidden sm:inline">
                {user ? (adminCheck.data?.isAdmin ? "Admin" : "Account") : "Sign in"}
              </span>
            </Link>
          </div>
        </nav>
      </header>

      {/* Mobile Full-Screen Navigation Portal */}
      {mounted &&
        mobileOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-0 z-[95] flex flex-col overflow-y-auto bg-[#FAF8F5] text-[#1C1917] lg:hidden"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E7E2DA] bg-white px-4">
              <div className="flex items-center gap-2">
                <BakeryLogo surface="light" className="h-9 w-14" />
                <span className="font-display text-sm font-bold text-[#1C1917]">
                  The Rolling Pin
                </span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="flex size-10 items-center justify-center rounded-full border border-[#E7E2DA] text-[#1C1917]"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-5 px-4 py-6">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center rounded-full border border-[#E7E2DA] bg-white p-1 pl-4"
              >
                <Search className="size-4 text-[#78716C]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search bakes, cakes, pastries…"
                  className="w-full bg-transparent px-2.5 py-1.5 text-sm outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#9A3412] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Go
                </button>
              </form>

              <div className="space-y-1 rounded-2xl border border-[#E7E2DA] bg-white p-2">
                {BAKERY_HUB_ITEMS.map((item) =>
                  item.slug ? (
                    <Link
                      key={item.label}
                      to="/collections/$slug"
                      params={{ slug: item.slug }}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-[#1C1917] hover:bg-[#FFF7ED]"
                    >
                      <span>{item.label}</span>
                      <span className="text-xs font-normal text-[#78716C]">View</span>
                    </Link>
                  ) : (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-[#1C1917] hover:bg-[#FFF7ED]"
                    >
                      <span>{item.label}</span>
                      <span className="text-xs font-normal text-[#78716C]">View</span>
                    </Link>
                  ),
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/custom-cake"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl border border-[#E7E2DA] bg-white p-3.5 text-center text-xs font-semibold text-[#1C1917]"
                >
                  Custom Cake 48h
                </Link>
                <Link
                  to={accountDestination}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl bg-[#9A3412] p-3.5 text-center text-xs font-semibold text-white"
                >
                  {user ? (adminCheck.data?.isAdmin ? "Admin Suite" : "My Account") : "Sign In / Register"}
                </Link>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <CheckoutDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ChevronDown,
  Globe,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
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
import { isSitePagePublic } from "@/lib/site-config";
import { useTheme } from "@/lib/theme";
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
  { to: "/collections", label: "Collections" },
  { to: "/menu", label: "Menu" },
  { to: "/custom-cake", label: "Custom Cakes" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
  { to: "/recipes", label: "Recipe Book" },
  { to: "/auth", label: "Login / Register" },
] as const;

const RAW_BAKERY_HUB_ITEMS = [
  { label: "Artisan Breads", sub: "White, Brown & Whole Wheat loaves", to: "/collections/$slug" as const, slug: "breads", pageKey: "collections" },
  { label: "Viennoiserie", sub: "Croissants, Muffins, Cookies & Donuts", to: "/collections/$slug" as const, slug: "pastries-treats", pageKey: "collections" },
  { label: "Patisserie & Cakes", sub: "Wedding, Birthday & Celebration cakes", to: "/collections/$slug" as const, slug: "cakes", pageKey: "collections" },
  { label: "Savouries & Snacks", sub: "Samosas, Sausage Rolls & Pies", to: "/collections/$slug" as const, slug: "snacks-savouries", pageKey: "collections" },
  { label: "Unified Boutique", sub: "Bakery & café counter in one view", to: "/shop" as const, slug: undefined, pageKey: "shop" },
  { label: "Bespoke Cake Studio", sub: "5-step custom cake configurator", to: "/bespoke" as const, slug: undefined, pageKey: "custom-cake" },
  { label: "Custom Cakes", sub: "Order your favourite cakes with ease", to: "/custom-cake" as const, slug: undefined, pageKey: "custom-cake" },
  { label: "Recipe Book", sub: "Chef Eric's culinary collection", to: "/recipes" as const, slug: undefined, pageKey: "recipes" },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [langCurrencyOpen, setLangCurrencyOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [badgeAnimating, setBadgeAnimating] = useState(false);

  const hubRef = useRef<HTMLDivElement>(null);
  const discoverRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pathname = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();
  const isAdminPanel = pathname.startsWith("/admin") && pathname !== "/admin/login";

  const { user } = useAuthUser();
  const cart = useCart();
  const { doc } = useSiteConfig(false);
  const { lang, setLang, t } = useI18n();
  const { currency, setCurrency, formatPrice } = useCurrency();
  const { theme, toggleTheme } = useTheme();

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
    setDiscoverOpen(false);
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
        setDiscoverOpen(false);
        setLangCurrencyOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (hubRef.current && !hubRef.current.contains(target)) {
        setHubOpen(false);
      }
      if (discoverRef.current && !discoverRef.current.contains(target)) {
        setDiscoverOpen(false);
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

  const BAKERY_HUB_ITEMS = RAW_BAKERY_HUB_ITEMS.filter((item) => isSitePagePublic(doc, item.pageKey));

  const DISCOVER_ITEMS = [
    { label: t("nav.ourStory"), sub: "Heritage & baking craft", to: "/about" as const },
    { label: "The Atelier", sub: "Chef Eric's craft, journal & book", to: "/atelier" as const },
    { label: t("nav.menu"), sub: "Complete bakery catalogue", to: "/menu" as const },
    { label: t("nav.blog"), sub: "Stories & tips from our kitchen", to: "/blog" as const },
    { label: t("nav.contact"), sub: "785 KK 785 St, Gikondo & WhatsApp", to: "/contact" as const },
  ].filter((item) => isSitePagePublic(doc, item.to));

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
            ? "border-b border-[#E7E2DA] bg-white/95 shadow-xs backdrop-blur-md dark:border-[#332C27] dark:bg-[#14110F]/95"
            : "border-b border-[#E7E2DA]/80 bg-[#FAF8F5]/92 backdrop-blur-md dark:border-[#332C27]/80 dark:bg-[#14110F]/92",
        )}
      >
        <nav
          aria-label="Main"
          className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4 md:h-[72px] md:px-6"
        >
          {/* Left: Compact Logo + Menu & Bakery Dropdown + Discover Dropdown */}
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#E7E2DA] bg-white text-[#1C1917] transition hover:border-[#9A3412] dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5] lg:hidden"
            >
              <Menu className="size-4" />
            </button>

            <Link
              to="/"
              aria-label="The Rolling Pin Bakery — Home"
              className="flex shrink-0 items-center gap-2"
            >
              <BakeryLogo surface={theme === "dark" ? "dark" : "light"} className="h-9 w-14 md:h-11 md:w-[68px]" />
              <div className="hidden 2xl:block">
                <span className="block font-display text-sm font-bold tracking-tight text-[#1C1917] dark:text-[#FAF8F5]">
                  {doc.business.brandName}
                </span>
                <span className="block text-[0.62rem] font-medium text-[#78716C]">
                  785 KK 785 St · Open 24/7
                </span>
              </div>
            </Link>

            {/* Menu & Bakery Capsule Dropdown */}
            <div
              ref={hubRef}
              className="relative hidden lg:block"
              onMouseEnter={() => {
                if (hoverTimer.current) clearTimeout(hoverTimer.current);
                setDiscoverOpen(false);
                setHubOpen(true);
              }}
              onMouseLeave={() => {
                hoverTimer.current = setTimeout(() => setHubOpen(false), 160);
              }}
            >
              <button
                type="button"
                aria-expanded={hubOpen}
                aria-haspopup="menu"
                aria-label="Menu & Bakery categories"
                onClick={() => {
                  setDiscoverOpen(false);
                  setHubOpen((prev) => !prev);
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold transition active:scale-[0.98]",
                  hubOpen
                    ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412] dark:bg-[#2C1E15]"
                    : "border-[#E7E2DA] bg-white text-[#1C1917] hover:border-[#9A3412]/50 dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5]",
                )}
              >
                <span>{t("nav.menuBakery")}</span>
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
                  className="absolute left-0 top-full z-[65] mt-2 w-72 overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white p-2 shadow-xl dark:border-[#332C27] dark:bg-[#1E1A17]"
                >
                  <div className="mb-1 flex items-center justify-between px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-wider text-[#78716C]">
                    <span>Shop &amp; Bakehouse</span>
                    <Link
                      to="/collections"
                      onClick={() => setHubOpen(false)}
                      className="text-[#9A3412] hover:underline"
                    >
                      {t("nav.allCollections")}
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
                        className="block rounded-xl px-3 py-2 transition hover:bg-[#FFF7ED] dark:hover:bg-[#2C1E15]"
                      >
                        <span className="block text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F5]">{item.label}</span>
                        <span className="block text-xs text-[#78716C]">{item.sub}</span>
                      </Link>
                    ) : (
                      <Link
                        key={item.label}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setHubOpen(false)}
                        className="block rounded-xl px-3 py-2 transition hover:bg-[#FFF7ED] dark:hover:bg-[#2C1E15]"
                      >
                        <span className="block text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F5]">{item.label}</span>
                        <span className="block text-xs text-[#78716C]">{item.sub}</span>
                      </Link>
                    ),
                  )}
                </div>
              )}
            </div>

            {/* Discover Capsule Dropdown */}
            <div
              ref={discoverRef}
              className="relative hidden lg:block"
              onMouseEnter={() => {
                if (hoverTimer.current) clearTimeout(hoverTimer.current);
                setHubOpen(false);
                setDiscoverOpen(true);
              }}
              onMouseLeave={() => {
                hoverTimer.current = setTimeout(() => setDiscoverOpen(false), 160);
              }}
            >
              <button
                type="button"
                aria-expanded={discoverOpen}
                aria-haspopup="menu"
                aria-label="Discover Rolling Pin"
                onClick={() => {
                  setHubOpen(false);
                  setDiscoverOpen((prev) => !prev);
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold transition active:scale-[0.98]",
                  discoverOpen
                    ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412] dark:bg-[#2C1E15]"
                    : "border-[#E7E2DA] bg-white text-[#1C1917] hover:border-[#9A3412]/50 dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5]",
                )}
              >
                <span>{t("nav.discover")}</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-[#78716C] transition-transform duration-200",
                    discoverOpen && "rotate-180 text-[#9A3412]",
                  )}
                />
              </button>

              {discoverOpen && (
                <div
                  role="menu"
                  aria-label="Discover menu"
                  className="absolute left-0 top-full z-[65] mt-2 w-64 overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white p-2 shadow-xl dark:border-[#332C27] dark:bg-[#1E1A17]"
                >
                  {DISCOVER_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      onClick={() => setDiscoverOpen(false)}
                      className="block rounded-xl px-3 py-2.5 transition hover:bg-[#FFF7ED] dark:hover:bg-[#2C1E15]"
                    >
                      <span className="block text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F5]">{item.label}</span>
                      <span className="block text-xs text-[#78716C]">{item.sub}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Center: Single Pill Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden min-w-0 flex-1 max-w-md items-center rounded-full border border-[#E7E2DA] bg-white p-1 pl-3.5 shadow-2xs transition focus-within:border-[#9A3412] dark:border-[#332C27] dark:bg-[#1E1A17] md:flex"
          >
            <Search className="size-3.5 shrink-0 text-[#78716C]" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("nav.searchPlaceholder")}
              aria-label="Search bakery menu"
              className="min-w-0 w-full bg-transparent px-2.5 py-1.5 text-xs text-[#1C1917] placeholder:text-[#78716C] outline-none dark:text-[#FAF8F5]"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-[#9A3412] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
            >
              {t("nav.searchBtn")}
            </button>
          </form>

          {/* Right Compact Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Theme Switcher (Light / Dark Mode) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
              className="flex size-9 items-center justify-center rounded-full border border-[#E7E2DA] bg-white text-[#1C1917] transition hover:border-[#9A3412] dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5]"
            >
              {theme === "dark" ? <Sun className="size-3.5 text-[#F59E0B]" /> : <Moon className="size-3.5 text-[#78716C]" />}
            </button>

            {/* 1. Language & Currency Pill */}
            <div ref={langRef} className="relative">
              <button
                type="button"
                aria-label={`${t("nav.language")} & Currency`}
                aria-expanded={langCurrencyOpen}
                onClick={() => setLangCurrencyOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] bg-white px-2.5 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#9A3412]/50 active:scale-[0.98] dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5]"
              >
                <Globe className="size-3.5 text-[#9A3412]" />
                <span>{currentLocaleObj.short}</span>
                <span className="hidden text-[#E7E2DA] sm:inline">•</span>
                <span className="hidden tabular-nums text-[#78716C] sm:inline">{currency}</span>
                <ChevronDown className="size-3 text-[#78716C]" />
              </button>

              {langCurrencyOpen && (
                <div
                  role="menu"
                  aria-label="Select Language and Currency"
                  className="absolute right-0 top-full z-[65] mt-2 w-56 rounded-2xl border border-[#E7E2DA] bg-white p-2 shadow-xl dark:border-[#332C27] dark:bg-[#1E1A17]"
                >
                  <p className="px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                    {t("nav.language")}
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
                          ? "bg-[#FFF7ED] font-semibold text-[#9A3412] dark:bg-[#2C1E15]"
                          : "text-[#1C1917] hover:bg-[#FAF8F5] dark:text-[#FAF8F5] dark:hover:bg-[#26201C]",
                      )}
                    >
                      <span>{loc.label}</span>
                      <span className="font-mono text-[0.65rem]">{loc.short}</span>
                    </button>
                  ))}
                  <div className="my-1.5 border-t border-[#E7E2DA] dark:border-[#332C27]" />
                  <p className="px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                    Currency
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
                            ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412] dark:bg-[#2C1E15]"
                            : "border-[#E7E2DA] text-[#78716C] hover:border-[#9A3412]/40 dark:border-[#332C27]",
                        )}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Custom Cake pill */}
            <Link
              to="/bespoke"
              className="hidden items-center gap-1 rounded-full border border-[#E7E2DA] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] active:scale-[0.98] dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5] xl:inline-flex"
            >
              <Sparkles className="size-3.5 text-[#B45309]" />
              <span>{t("nav.customCake")}</span>
            </Link>

            {/* 3. Solid Accent Bag pill */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open bag with ${cart.count} items`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full bg-[#9A3412] px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#7C2D12] active:scale-[0.98]",
                badgeAnimating && "animate-badge-pop",
              )}
            >
              <ShoppingBag className="size-3.5" />
              <span className="tabular-nums">
                {cart.count > 0 ? `${cart.count} · ${formatPrice(cart.total)}` : t("nav.bag")}
              </span>
            </button>

            {/* 4. Account / Admin pill */}
            <Link
              to={accountDestination}
              aria-label={user ? (adminCheck.data?.isAdmin ? "Admin Suite" : t("nav.account")) : t("nav.loginRegister")}
              className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] bg-white px-2.5 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] active:scale-[0.98] dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5]"
            >
              <User className="size-3.5 text-[#78716C]" />
              <span className="hidden sm:inline">
                {user ? (adminCheck.data?.isAdmin ? "Admin" : t("nav.account")) : t("nav.signIn")}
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
            className="fixed inset-0 z-[95] flex max-w-full flex-col overflow-x-hidden overflow-y-auto bg-[#FAF8F5] text-[#1C1917] dark:bg-[#14110F] dark:text-[#FAF8F5] lg:hidden"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E7E2DA] bg-white px-4 dark:border-[#332C27] dark:bg-[#1E1A17]">
              <div className="flex items-center gap-2">
                <BakeryLogo surface={theme === "dark" ? "dark" : "light"} className="h-9 w-14" />
                <span className="font-display text-sm font-bold">The Rolling Pin</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle color theme"
                  className="flex size-9 items-center justify-center rounded-full border border-[#E7E2DA] dark:border-[#332C27]"
                >
                  {theme === "dark" ? <Sun className="size-4 text-[#F59E0B]" /> : <Moon className="size-4" />}
                </button>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMobileOpen(false)}
                  className="flex size-9 items-center justify-center rounded-full border border-[#E7E2DA] dark:border-[#332C27]"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-5 px-4 py-5">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center rounded-full border border-[#E7E2DA] bg-white p-1 pl-4 dark:border-[#332C27] dark:bg-[#1E1A17]"
              >
                <Search className="size-4 text-[#78716C]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("nav.searchPlaceholder")}
                  className="min-w-0 w-full bg-transparent px-2.5 py-1.5 text-sm outline-none"
                />
                <button type="submit" className="rounded-full bg-[#9A3412] px-4 py-1.5 text-xs font-semibold text-white">
                  {t("nav.searchBtn")}
                </button>
              </form>

              <div>
                <p className="mb-1.5 px-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                  {t("nav.menuBakery")}
                </p>
                <div className="space-y-1 rounded-2xl border border-[#E7E2DA] bg-white p-2 dark:border-[#332C27] dark:bg-[#1E1A17]">
                  {BAKERY_HUB_ITEMS.map((item) =>
                    item.slug ? (
                      <Link
                        key={item.label}
                        to="/collections/$slug"
                        params={{ slug: item.slug }}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-[#FFF7ED] dark:hover:bg-[#2C1E15]"
                      >
                        <span>{item.label}</span>
                        <span className="text-xs font-normal text-[#78716C]">View</span>
                      </Link>
                    ) : (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-[#FFF7ED] dark:hover:bg-[#2C1E15]"
                      >
                        <span>{item.label}</span>
                        <span className="text-xs font-normal text-[#78716C]">View</span>
                      </Link>
                    ),
                  )}
                </div>
              </div>

              <div>
                <p className="mb-1.5 px-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[#78716C]">
                  {t("nav.discover")}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DISCOVER_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-2xl border border-[#E7E2DA] bg-white px-3.5 py-3 text-xs font-semibold hover:border-[#9A3412] dark:border-[#332C27] dark:bg-[#1E1A17]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/bespoke"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl border border-[#E7E2DA] bg-white p-3.5 text-center text-xs font-semibold dark:border-[#332C27] dark:bg-[#1E1A17]"
                >
                  {t("nav.customCake")}
                </Link>
                <Link
                  to={accountDestination}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl bg-[#9A3412] p-3.5 text-center text-xs font-semibold text-white"
                >
                  {user ? (adminCheck.data?.isAdmin ? "Admin Suite" : t("nav.account")) : t("nav.loginRegister")}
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

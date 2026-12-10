import { Link, useLocation } from "@tanstack/react-router";
import { ChevronDown, Globe, Menu, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { bakeryPhotos } from "@/assets/bakery";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { BAKERY_COLLECTIONS } from "@/lib/catalog";
import { LOCALES, useI18n } from "@/lib/i18n";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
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

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [mobileCollectionsOpen, setMobileCollectionsOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);

  const dropdownRef = useRef<HTMLLIElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pathname = useLocation({ select: (l) => l.pathname });
  const isAdminPanel = pathname.startsWith("/admin") && pathname !== "/admin/login";

  const { user } = useAuthUser();
  const cart = useCart();
  const { doc } = useSiteConfig(false);
  const { lang, setLang, t } = useI18n();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setCollectionsOpen(false);
    setLangOpen(false);
  }, [pathname]);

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
        setCollectionsOpen(false);
        setLangOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setCollectionsOpen(false);
      }
      if (langRef.current && !langRef.current.contains(target)) {
        setLangOpen(false);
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

  const openCollectionsHover = () => {
    if (hoverCloseTimer.current) {
      clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    setCollectionsOpen(true);
  };

  const closeCollectionsWithDelay = () => {
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = setTimeout(() => setCollectionsOpen(false), 140);
  };

  const isCollectionActive = pathname.startsWith("/collections");

  if (isAdminPanel) {
    return (
      <header className="no-print sticky top-0 z-50 border-b border-border bg-white text-foreground shadow-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-10">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3">
              <BakeryLogo className="h-11 w-[58px]" />
            </Link>
            <div className="hidden border-l border-border pl-4 sm:block">
              <p className="eyebrow text-[0.65rem] text-burgundy">The Rolling Pin Bakery</p>
              <p className="font-display text-lg">Administration Console (English)</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="eyebrow border border-border px-4 py-2 text-[0.65rem] text-foreground transition hover:border-burgundy hover:text-burgundy"
            >
              View Live Storefront
            </Link>
            <Link
              to="/account"
              className="eyebrow inline-flex items-center gap-1.5 bg-burgundy px-4 py-2 text-[0.65rem] text-white transition hover:bg-burgundy-dark"
            >
              <User className="size-3.5" /> Account
            </Link>
          </div>
        </div>
      </header>
    );
  }

  const mobileDrawerContent = (
    <div
      id="mobile-navigation-drawer"
      aria-hidden={!mobileOpen}
      className={cn(
        "no-print fixed inset-x-0 bottom-0 top-16 z-[65] overflow-y-auto bg-burgundy-dark text-ivory transition-[opacity,visibility] duration-300 md:top-20 lg:hidden",
        mobileOpen ? "visible opacity-100 pointer-events-auto" : "invisible opacity-0 pointer-events-none",
      )}
    >
      <nav aria-label="Mobile" className="mx-auto flex min-h-full max-w-2xl flex-col justify-between px-6 py-8 pb-24">
        <div className="space-y-1">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-ivory/15 py-3.5"
          >
            <span className="eyebrow text-gold-warm">01</span>
            <span className="font-display text-3xl">{t("nav.home")}</span>
          </Link>

          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-ivory/15 py-3.5"
          >
            <span className="eyebrow text-gold-warm">02</span>
            <span className="font-display text-3xl">{t("nav.ourStory")}</span>
          </Link>

          <div className="border-b border-ivory/15 py-3.5">
            <div className="flex items-center justify-between gap-4">
              <Link
                to="/collections"
                onClick={() => setMobileOpen(false)}
                className="flex flex-1 items-baseline gap-4"
              >
                <span className="eyebrow text-gold-warm">03</span>
                <span className="font-display text-3xl">{t("nav.collections")}</span>
              </Link>
              <button
                type="button"
                aria-label="Toggle Collections submenu"
                aria-expanded={mobileCollectionsOpen}
                onClick={() => setMobileCollectionsOpen((open) => !open)}
                className="inline-flex size-10 items-center justify-center rounded border border-ivory/25 text-gold-warm"
              >
                <ChevronDown className={cn("size-5 transition-transform duration-300", mobileCollectionsOpen && "rotate-180")} />
              </button>
            </div>
            {mobileCollectionsOpen && (
              <div className="mt-3 ml-8 space-y-2.5 border-l border-gold/40 pl-5">
                {BAKERY_COLLECTIONS.map((col) => (
                  <Link
                    key={col.slug}
                    to="/collections/$slug"
                    params={{ slug: col.slug }}
                    onClick={() => setMobileOpen(false)}
                    className="block py-1 font-display text-2xl text-ivory/90 hover:text-gold-warm"
                  >
                    {t(col.translationKey as keyof typeof import("@/lib/i18n").DEFAULT_TRANSLATIONS.en, col.title)}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/menu"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-ivory/15 py-3.5"
          >
            <span className="eyebrow text-gold-warm">04</span>
            <span className="font-display text-3xl">{t("nav.menu")}</span>
          </Link>

          <Link
            to="/blog"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-ivory/15 py-3.5"
          >
            <span className="eyebrow text-gold-warm">05</span>
            <span className="font-display text-3xl">{t("nav.blog")}</span>
          </Link>

          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-ivory/15 py-3.5"
          >
            <span className="eyebrow text-gold-warm">06</span>
            <span className="font-display text-3xl">{t("nav.contact")}</span>
          </Link>

          <Link
            to={user ? "/account" : "/auth"}
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-4 border-b border-ivory/15 py-3.5"
          >
            <span className="eyebrow text-gold-warm">07</span>
            <span className="font-display text-3xl">
              {user ? t("nav.account") : t("nav.loginRegister")}
            </span>
          </Link>

          <div className="pt-5">
            <Link
              to="/menu"
              onClick={() => setMobileOpen(false)}
              className="eyebrow flex w-full items-center justify-center rounded bg-gold px-6 py-3.5 text-[#281A17] transition hover:bg-gold-warm"
            >
              {t("nav.orderOnline")}
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-ivory/15 pt-5 text-xs text-ivory/75">
          <p className="eyebrow text-gold-warm">{doc.business.brandName}</p>
          <p className="mt-2">{doc.business.address} · {doc.business.phoneDisplay}</p>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <header className="no-print fixed inset-x-0 top-0 z-50 text-white">
        {/* Transparent blurred photographic background layer (separate from <header> so fixed mobile drawer is never clipped) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden border-b border-gold/25"
        >
          <img
            src={bakeryPhotos.heroAssortment.src}
            alt=""
            className="h-full w-full scale-105 object-cover object-center opacity-70"
          />
          <div
            className={cn(
              "absolute inset-0 backdrop-blur-md transition-colors duration-300",
              scrolled || mobileOpen ? "bg-[#240606]/82" : "bg-[#240606]/64",
            )}
          />
        </div>

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:h-20 md:px-8">
          <Link
            to="/"
            aria-label="The Rolling Pin Bakery — Home"
            className="group flex shrink-0 items-center"
            onClick={() => {
              setMobileOpen(false);
              setCollectionsOpen(false);
            }}
          >
            <BakeryLogo surface="dark" className="h-11 w-[58px] md:h-14 md:w-[74px]" />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Main" className="hidden items-center gap-5 lg:flex xl:gap-7">
            <ul className="flex items-center gap-5 xl:gap-6">
              <li>
                <Link
                  to="/"
                  className="eyebrow text-[0.68rem] text-white/90 transition-colors hover:text-gold-warm data-[status=active]:text-gold-warm"
                >
                  {t("nav.home")}
                </Link>
              </li>

              <li>
                <Link
                  to="/about"
                  className="eyebrow text-[0.68rem] text-white/90 transition-colors hover:text-gold-warm data-[status=active]:text-gold-warm"
                >
                  {t("nav.ourStory")}
                </Link>
              </li>

              <li
                ref={dropdownRef}
                className="relative"
                onMouseEnter={openCollectionsHover}
                onMouseLeave={closeCollectionsWithDelay}
              >
                <div className="flex items-center gap-0.5">
                  <Link
                    to="/collections"
                    className={cn(
                      "eyebrow text-[0.68rem] text-white/90 transition-colors hover:text-gold-warm",
                      isCollectionActive && "text-gold-warm",
                    )}
                  >
                    {t("nav.collections")}
                  </Link>
                  <button
                    type="button"
                    aria-label="Open Collections submenu"
                    aria-expanded={collectionsOpen}
                    aria-haspopup="menu"
                    onClick={() => setCollectionsOpen((open) => !open)}
                    className="inline-flex size-6 items-center justify-center rounded text-white/85 hover:text-gold-warm"
                  >
                    <ChevronDown
                      className={cn("size-3.5 transition-transform duration-200", collectionsOpen && "rotate-180 text-gold-warm")}
                    />
                  </button>
                </div>

                {collectionsOpen && (
                  <div
                    role="menu"
                    aria-label="Collections submenu"
                    className="absolute left-0 top-full z-[60] mt-3 w-64 rounded-md border border-gold/30 bg-white p-2 text-[#281A17] shadow-2xl animate-in fade-in slide-in-from-top-1 duration-200"
                  >
                    {BAKERY_COLLECTIONS.map((col, idx) => (
                      <Link
                        key={col.slug}
                        to="/collections/$slug"
                        params={{ slug: col.slug }}
                        role="menuitem"
                        onClick={() => setCollectionsOpen(false)}
                        className="group flex items-baseline justify-between rounded px-3.5 py-2.5 transition hover:bg-cream"
                      >
                        <span className="font-display text-lg font-medium text-[#281A17] group-hover:text-burgundy">
                          {t(col.translationKey as keyof typeof import("@/lib/i18n").DEFAULT_TRANSLATIONS.en, col.title)}
                        </span>
                        <span className="eyebrow text-[0.58rem] text-[#8c6313]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </Link>
                    ))}
                    <div className="mt-1 border-t border-border pt-1">
                      <Link
                        to="/collections"
                        role="menuitem"
                        onClick={() => setCollectionsOpen(false)}
                        className="block rounded px-3.5 py-2 text-xs font-medium text-burgundy hover:bg-cream"
                      >
                        {t("nav.allCollections")} →
                      </Link>
                    </div>
                  </div>
                )}
              </li>

              <li>
                <Link
                  to="/menu"
                  className="eyebrow text-[0.68rem] text-white/90 transition-colors hover:text-gold-warm data-[status=active]:text-gold-warm"
                >
                  {t("nav.menu")}
                </Link>
              </li>

              <li>
                <Link
                  to="/blog"
                  className="eyebrow text-[0.68rem] text-white/90 transition-colors hover:text-gold-warm data-[status=active]:text-gold-warm"
                >
                  {t("nav.blog")}
                </Link>
              </li>

              <li>
                <Link
                  to="/contact"
                  className="eyebrow text-[0.68rem] text-white/90 transition-colors hover:text-gold-warm data-[status=active]:text-gold-warm"
                >
                  {t("nav.contact")}
                </Link>
              </li>
            </ul>

            <div className="flex items-center gap-2.5 border-l border-white/20 pl-4">
              {/* Language Selector */}
              <div ref={langRef} className="relative">
                <button
                  type="button"
                  aria-label={t("nav.language")}
                  aria-expanded={langOpen}
                  onClick={() => setLangOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/10 hover:text-gold-warm"
                >
                  <Globe className="size-4" />
                  <span className="uppercase">{lang}</span>
                </button>
                {langOpen && (
                  <div
                    role="menu"
                    aria-label="Select Language"
                    className="absolute right-0 top-full z-[60] mt-2 w-40 rounded-md border border-gold/30 bg-white p-1.5 text-[#281A17] shadow-xl"
                  >
                    {LOCALES.map((loc) => (
                      <button
                        key={loc.code}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setLang(loc.code);
                          setLangOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded px-3 py-2 text-left text-xs transition",
                          lang === loc.code
                            ? "bg-burgundy font-semibold text-white"
                            : "hover:bg-cream text-[#281A17]",
                        )}
                      >
                        <span>{loc.label}</span>
                        <span className="uppercase opacity-75">{loc.short}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Account Icon */}
              <Link
                to={user ? "/account" : "/auth"}
                aria-label={user ? t("nav.account") : t("nav.loginRegister")}
                className="inline-flex size-9 items-center justify-center rounded text-white/90 transition hover:bg-white/10 hover:text-gold-warm"
              >
                <User className="size-4" />
              </Link>

              {/* Cart Icon */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={`${t("nav.cart")} (${cart.count})`}
                className="relative inline-flex size-9 items-center justify-center rounded text-white/90 transition hover:bg-white/10 hover:text-gold-warm"
              >
                <ShoppingBag className="size-4" />
                {cart.count > 0 && (
                  <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-gold text-[0.6rem] font-bold text-[#281A17]">
                    {cart.count}
                  </span>
                )}
              </button>

              {/* Prominent Order Online Button */}
              <Link
                to="/menu"
                className="eyebrow ml-1 rounded bg-gold px-4 py-2 text-[0.65rem] text-[#281A17] transition hover:bg-gold-warm"
              >
                {t("nav.orderOnline")}
              </Link>
            </div>
          </nav>

          {/* Compact Mobile Controls: Language + Account + Cart + Hamburger */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <div ref={langRef} className="relative">
              <button
                type="button"
                aria-label="Language"
                onClick={() => setLangOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1 rounded px-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Globe className="size-4" />
                <span className="uppercase">{lang}</span>
              </button>
              {langOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-[70] mt-2 w-36 rounded-md border border-gold/30 bg-white p-1 text-[#281A17] shadow-xl"
                >
                  {LOCALES.map((loc) => (
                    <button
                      key={loc.code}
                      type="button"
                      onClick={() => {
                        setLang(loc.code);
                        setLangOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs",
                        lang === loc.code ? "bg-burgundy text-white" : "hover:bg-cream",
                      )}
                    >
                      <span>{loc.label}</span>
                      <span className="uppercase">{loc.short}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              to={user ? "/account" : "/auth"}
              aria-label={user ? t("nav.account") : t("nav.loginRegister")}
              className="inline-flex size-9 items-center justify-center rounded text-white hover:bg-white/10"
            >
              <User className="size-4" />
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`${t("nav.cart")} (${cart.count})`}
              className="relative inline-flex size-9 items-center justify-center rounded text-white hover:bg-white/10"
            >
              <ShoppingBag className="size-4" />
              {cart.count > 0 && (
                <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-gold text-[0.58rem] font-bold text-[#281A17]">
                  {cart.count}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => setMobileOpen((open) => !open)}
              className="inline-flex size-9 items-center justify-center rounded text-white hover:bg-white/10"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      {mounted && typeof document !== "undefined"
        ? createPortal(mobileDrawerContent, document.body)
        : mobileDrawerContent}

      <CheckoutDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

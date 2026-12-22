import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  rootRouteId,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AuthSocialButtons } from "@/components/site/AuthSocialButtons";
import { BakeryLogo } from "@/components/site/BakeryLogo";
import { RollingPinAiAgent } from "@/components/site/RollingPinAiAgent";
import { SiteHeader } from "@/components/site/SiteHeader";
import {
  applySiteMutation,
  publishSitePage,
  rollbackSiteCheckpoint,
} from "@/hooks/use-site-config";
import { processAiMessage } from "@/lib/ai-agent-engine";
import {
  ALL_SUBCATEGORIES,
  BAKERY_COLLECTIONS,
  PRODUCT_META_BY_SLUG,
  buildProductCounters,
  enrichProducts,
  resolveProductTaxonomy,
} from "@/lib/catalog";
import { extractBakeryStoragePath } from "@/lib/commerce.functions";
import { PICKUP_ADDRESS, PICKUP_LANDMARK, WHATSAPP_PHONE } from "@/lib/contact";
import { CurrencyProvider } from "@/lib/currency";
import { I18nProvider } from "@/lib/i18n";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";
import {
  KIGALI_DELIVERY_DESTINATIONS,
  buildLocalDeliveryEstimate,
  findNearestKigaliDestinationByCoords,
  getDestinationsByDistrict,
  matchKigaliDestination,
} from "@/lib/kigali-delivery";
import {
  DEFAULT_COPILOT_MODEL,
  DEFAULT_SALES_MODEL,
  isReasoningModelId,
  MAX_ROTATED_API_KEYS,
  normalizeOpenRouterModelId,
  OPENROUTER_MODEL_OPTIONS,
} from "@/lib/ai-models";
import {
  applyTokenUsageToLedger,
  classifyOpenRouterFailure,
  createEmptyTokenLedger,
  parsePersonaEnvelope,
  parseStoredKeyPool,
  selectRotationCandidates,
  serializeKeyPool,
  serializePersonaEnvelope,
} from "@/lib/ai-vault";
import {
  createDefaultAiSettings,
  createDefaultBespokeConfig,
  createDefaultSiteDocument,
  isSitePagePublic,
} from "@/lib/site-config";
import { ThemeProvider } from "@/lib/theme";
import { routeTree } from "@/routeTree.gen";

async function renderHeaderOnly(initialPath = "/") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <I18nProvider>
            <CurrencyProvider>
              <SiteHeader />
              <main>
                <Outlet />
              </main>
              <RollingPinAiAgent />
            </CurrencyProvider>
          </I18nProvider>
        </ThemeProvider>
      </QueryClientProvider>
    ),
  });
  const paths = [
    "/",
    "/about",
    "/collections",
    "/collections/$slug",
    "/menu",
    "/blog",
    "/contact",
    "/cart",
    "/checkout",
    "/auth",
    "/account",
  ];
  const children = paths.map((p) =>
    createRoute({
      getParentRoute: () => root,
      path: p,
      component: () => <div>{p}</div>,
    }),
  );
  const testTree = root.addChildren(children);

  const router = createRouter({
    routeTree: testTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
}

describe("Rolling Pin luxury bakery storefront, i18n, routes, and governance", () => {
  afterEach(cleanup);

  it("matches every required public, collection, checkout, and admin route", () => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/"] }),
      context: { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    });
    const paths = [
      "/",
      "/about",
      "/collections",
      "/collections/cakes",
      "/collections/breads",
      "/collections/pastries-treats",
      "/collections/snacks-savouries",
      "/menu",
      "/shop",
      "/shop/blackberry-opera-cake",
      "/bespoke",
      "/atelier",
      "/custom-cake",
      "/blog",
      "/blog/inside-the-blackberry-opera-cake",
      "/contact",
      "/cart",
      "/checkout",
      "/order-confirmation",
      "/auth",
      "/admin/login",
      "/account",
      "/admin",
      "/head-chef",
      "/creations",
      "/recipes",
      "/recipes/blackberry-opera-cake",
      "/master-book",
      "/book",
      "/gallery",
    ];
    for (const path of paths) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("renders single-row sticky header with Menu & Bakery dropdown, search bar, currency/language switcher, and mobile drawer", async () => {
    await renderHeaderOnly("/");
    const navEl = screen.getByLabelText("Main");
    const mainNav = within(navEl);

    expect(mainNav.getByLabelText("Search bakery menu")).toBeInTheDocument();
    expect(mainNav.getByLabelText("Menu & Bakery categories")).toBeInTheDocument();

    // Menu & Bakery dropdown opens all categories
    fireEvent.click(mainNav.getByLabelText("Menu & Bakery categories"));
    const submenuEl = mainNav.getByLabelText("Menu and Bakery categories");
    expect(submenuEl.querySelector('a[href="/collections/cakes"]')).not.toBeNull();
    expect(submenuEl.querySelector('a[href="/collections/breads"]')).not.toBeNull();
    expect(submenuEl.querySelector('a[href="/collections/pastries-treats"]')).not.toBeNull();
    expect(submenuEl.querySelector('a[href="/collections/snacks-savouries"]')).not.toBeNull();

    // Switch language & currency cleanly
    fireEvent.click(mainNav.getByLabelText("Language & Currency"));
    const menu = mainNav.getByLabelText("Select Language and Currency");
    fireEvent.click(within(menu).getByText("Français"));
    expect(mainNav.getByText("FR")).toBeInTheDocument();

    fireEvent.click(mainNav.getByLabelText("Langue & Currency"));
    fireEvent.click(
      within(mainNav.getByLabelText("Select Language and Currency")).getByText("USD"),
    );
    expect(mainNav.getByText("USD")).toBeInTheDocument();

    fireEvent.click(mainNav.getByLabelText("Langue & Currency"));
    fireEvent.click(
      within(mainNav.getByLabelText("Select Language and Currency")).getByText("English"),
    );
    fireEvent.click(mainNav.getByLabelText("Language & Currency"));
    fireEvent.click(
      within(mainNav.getByLabelText("Select Language and Currency")).getByText("RWF"),
    );
  });

  it("opens the hamburger mobile drawer reliably at any scroll position outside <header>", async () => {
    await renderHeaderOnly("/");
    const header = document.querySelector("header")!;

    Object.defineProperty(window, "scrollY", { value: 650, writable: true, configurable: true });
    fireEvent.scroll(window);

    fireEvent.click(screen.getByLabelText("Open menu"));
    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });

    expect(header.contains(dialog)).toBe(false);
    expect(dialog.querySelector('a[href="/collections/cakes"]')).not.toBeNull();
    expect(dialog.querySelector('a[href="/collections/snacks-savouries"]')).not.toBeNull();

    fireEvent.click(screen.getByLabelText("Close menu"));
    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).toBeNull();
  });

  it("enforces strictly 4 collections & 14 subcategories without inventing unbacked shop prices", () => {
    expect(BAKERY_COLLECTIONS.length).toBe(4);
    expect(ALL_SUBCATEGORIES.length).toBe(14);
    expect(enrichProducts([])).toEqual([]);

    const seeded = enrichProducts([
      {
        id: "uuid-1",
        slug: "blackberry-opera-cake",
        name: "Blackberry Opera Cake",
        description: "Layered signature cake",
        category: "Celebration Cakes",
        price_rwf: 45000,
        image_key: "opera",
        featured: true,
      },
      {
        id: "uuid-2",
        slug: "custom-wedding-creation",
        name: "Three-Tier Wedding Cake",
        description: "Priced per consultation",
        category: "Wedding Cakes",
        price_rwf: 0,
        image_key: "subWeddingCake",
        featured: false,
      },
    ]);
    expect(seeded[0]?.collectionSlug).toBe("cakes");
    expect(seeded[0]?.hasConfiguredPrice).toBe(true);
    expect(seeded[1]?.collectionSlug).toBe("cakes");
    expect(seeded[1]?.subcategoryName).toBe("Wedding Cakes");
    expect(seeded[1]?.hasConfiguredPrice).toBe(false);

    expect(resolveProductTaxonomy("Samosas").collectionSlug).toBe("snacks-savouries");
    expect(resolveProductTaxonomy("Whole Wheat Bread").collectionSlug).toBe("breads");
    expect(resolveProductTaxonomy("Croissants").collectionSlug).toBe("pastries-treats");

    expect(resolveProductTaxonomy("Coffee & Drinks", "espresso").subcategoryName).not.toBe(
      "Cupcakes",
    );
    expect(resolveProductTaxonomy("Coffee & Drinks", "water").subcategoryName).not.toBe("Cupcakes");
    expect(resolveProductTaxonomy("Pastries & Treats", "apple-pie").subcategoryName).not.toBe(
      "Cupcakes",
    );
    expect(resolveProductTaxonomy("Pastries & Treats", "strawberry-tart").subcategoryName).not.toBe(
      "Cupcakes",
    );
  });

  it("builds homepage and shop counters from populated database categories", () => {
    const products = enrichProducts([
      {
        id: "cake-1",
        slug: "birthday-cake",
        name: "Birthday Cake",
        description: "Vanilla cake",
        category: "Cakes",
        price_rwf: 12000,
        stock_quantity: 3,
        image_key: null,
        featured: false,
      },
      {
        id: "cake-2",
        slug: "opera-cake",
        name: "Opera Cake",
        description: "Chocolate cake",
        category: "Cakes",
        price_rwf: 18000,
        stock_quantity: 0,
        image_key: null,
        featured: false,
      },
      {
        id: "bread-1",
        slug: "white-bread",
        name: "White Bread",
        description: "Daily loaf",
        category: "Breads",
        price_rwf: 2500,
        stock_quantity: 8,
        image_key: null,
        featured: false,
      },
    ]);

    const counters = buildProductCounters(products);
    expect(counters.map(({ category }) => category)).toEqual(["Cakes", "Breads"]);
    expect(counters.map(({ collectionTitle }) => collectionTitle)).toEqual(["Cakes", "Breads"]);
    expect(counters[0]?.products.map(({ name }) => name)).toEqual(["Birthday Cake", "Opera Cake"]);
    expect(counters[0]?.products[0]?.stockCount).toBe(3);
    expect(counters[0]?.products[1]?.stockCount).toBe(0);
    expect(counters.some(({ category }) => category === "Snacks & Savouries")).toBe(false);
  });

  it("enforces AI admin vs public separation and supports checkpoint rollback", () => {
    const doc = createDefaultSiteDocument();

    const publicReply = processAiMessage({
      message: "Update the bakery contact number to +250 788 123 456",
      pathname: "/",
      isAdmin: false,
      doc,
      checkpoints: [],
    });
    expect(publicReply.proposal).toBeUndefined();
    expect(publicReply.text).toMatch(/Administrator/i);

    const adminReply = processAiMessage({
      message: "Update the bakery contact number to +250 788 123 456",
      pathname: "/contact",
      isAdmin: true,
      doc,
      checkpoints: [],
    });
    expect(adminReply.proposal).toBeDefined();
    const chk = adminReply.proposal!.execute(true, "admin@therollingpin.rw");
    expect(chk).not.toBeNull();
    expect(chk!.nextState.business.phoneDisplay).toBe("+250 788 123 456");

    const chk2 = applySiteMutation(
      (draft) => {
        draft.business.brandName = "Temp Name";
      },
      {
        targetPage: "home",
        description: "Temporary brand edit",
        actor: "admin@therollingpin.rw",
        actorType: "admin",
        autoPublish: true,
      },
    );
    expect(chk2.nextState.business.brandName).toBe("Temp Name");
    expect(rollbackSiteCheckpoint(chk2.id, "previous", "admin@therollingpin.rw", true)).toBe(true);
  });

  it("frames BakeryLogo for light and dark surfaces and registers GSAP safely", () => {
    const { container } = render(
      <div>
        <BakeryLogo surface="light" />
        <BakeryLogo surface="dark" />
      </div>,
    );
    const wrappers = container.querySelectorAll("span");
    expect(wrappers[0]?.className).not.toContain("bg-white/95");
    expect(wrappers[1]?.className).toContain("bg-white/95");

    expect(typeof prefersReducedMotion()).toBe("boolean");
    expect(ensureGsap()).toBe(true);
  });

  it("provides Google sign-in without Lovable authentication options", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const root = createRootRoute({
      component: () => (
        <QueryClientProvider client={queryClient}>
          <AuthSocialButtons redirectPath="/account" onError={() => {}} />
        </QueryClientProvider>
      ),
    });
    const router = createRouter({
      routeTree: root,
      history: createMemoryHistory({ initialEntries: ["/"] }),
      context: { queryClient },
    });
    await router.load();
    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("button", { name: /continue with google/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /lovable/i })).not.toBeInTheDocument();
  });

  it("hides /about from Discover navigation and footer by default, toggles Light/Dark, places Winnie bottom-right", async () => {
    await renderHeaderOnly("/");
    const mainNav = within(screen.getByLabelText("Main"));

    // Discover dropdown holds Menu, Blog, Contact (Our Story / /about is hidden by default)
    const discoverBtn = mainNav.getByRole("button", { name: /discover/i });
    fireEvent.click(discoverBtn);
    expect(mainNav.queryByRole("menuitem", { name: /our story/i })).not.toBeInTheDocument();
    expect(mainNav.getByRole("menuitem", { name: /blog/i })).toBeInTheDocument();
    expect(mainNav.getByRole("menuitem", { name: /contact/i })).toBeInTheDocument();

    const defaultDoc = createDefaultSiteDocument();
    expect(isSitePagePublic(defaultDoc, "/about")).toBe(false);
    expect(isSitePagePublic(defaultDoc, "/menu")).toBe(true);
    expect(isSitePagePublic(defaultDoc, "/shop")).toBe(true);

    // Theme toggle toggles html.dark class
    const themeBtn = mainNav.getByRole("button", { name: /switch to dark mode/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    fireEvent.click(mainNav.getByRole("button", { name: /switch to light mode/i }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    // Winnie launcher in bottom-right corner with official logo
    const winnieLauncher = screen.getByRole("button", { name: /winnie/i });
    expect(winnieLauncher.closest("div")?.className).toContain("right-4");
    expect(winnieLauncher.querySelector("img")).not.toBeNull();

    // Official Gikondo pickup address & WhatsApp number
    expect(WHATSAPP_PHONE).toBe("+250783354419");
    expect(PICKUP_ADDRESS).toBe("785 KK 785 St");
    expect(PICKUP_LANDMARK).toBe(
      "At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic",
    );
  });

  it("supports per-page Visual Site Editor publishing and exact menu product variations/taxonomy", () => {
    const docBefore = createDefaultSiteDocument();
    expect(docBefore.pages.collections).toBeDefined();
    expect(docBefore.pages.blog).toBeDefined();
    expect(docBefore.pages["custom-cake"]).toBeDefined();

    // Stage drafts on two separate pages, then publish only one page live individually
    const firstCheckpoint = applySiteMutation(
      (doc) => {
        if (doc.pages.menu[0]) doc.pages.menu[0].heading = "Edited Menu Heading";
      },
      {
        targetPage: "menu",
        description: "Edit Menu heading",
        actor: "admin",
        actorType: "admin",
        autoPublish: false,
      },
    );
    applySiteMutation(
      (doc) => {
        if (doc.pages.blog[0]) doc.pages.blog[0].heading = "Staged Blog Heading";
      },
      {
        targetPage: "blog",
        description: "Edit Blog heading",
        actor: "admin",
        actorType: "admin",
        autoPublish: false,
      },
    );

    const publishedMenuCp = publishSitePage("menu", "chefericnorman@gmail.com");
    expect(publishedMenuCp.nextState.pages.menu[0]?.heading).toBe("Edited Menu Heading");
    expect(publishedMenuCp.nextState.pages.blog[0]?.heading).not.toBe("Staged Blog Heading");
    rollbackSiteCheckpoint(firstCheckpoint.id, "previous", "test", true);

    // Exact menu products & price/flavour variants
    expect(PRODUCT_META_BY_SLUG["birthday-cake"]?.sizes?.length).toBe(3);
    expect(PRODUCT_META_BY_SLUG["strawberry-tartelettes"]?.sizes?.[0]?.priceDeltaRwf).toBe(0);
    expect(PRODUCT_META_BY_SLUG["strawberry-tartelettes"]?.sizes?.[1]?.priceDeltaRwf).toBe(18000);
    expect(PRODUCT_META_BY_SLUG["chocolate-tartlets"]?.sizes?.[1]?.priceDeltaRwf).toBe(18000);
    expect(PRODUCT_META_BY_SLUG["cookies-packet"]?.flavours).toEqual([
      "Vanilla",
      "Marble",
      "Chocolate Chip",
    ]);

    // Apple pie must map to Pastries & Treats -> Pastries & Treats (never Meat Pies)
    const applePieTax = resolveProductTaxonomy("Pastries & Treats", "apple-pie");
    expect(applePieTax.collectionSlug).toBe("pastries-treats");
    expect(applePieTax.subcategoryName).not.toBe("Meat Pies");

    const bananaLoafTax = resolveProductTaxonomy("Birthday & Celebration Cakes", "banana-loaf");
    expect(bananaLoafTax.collectionSlug).toBe("cakes");
    expect(bananaLoafTax.subcategoryName).toBe("Birthday & Celebration Cakes");

    // About page exposes 6 CMS image/content sections + storage path extractor parses bakery-media URLs
    expect(docBefore.pages.about.map((s) => s.id)).toEqual([
      "about-hero",
      "about-story",
      "about-quality",
      "about-craft",
      "about-founder",
      "about-team",
    ]);
    expect(
      extractBakeryStoragePath(
        "https://odictciupsuamwvomfmt.supabase.co/storage/v1/object/public/bakery-media/uploads/1797-cake.jpg",
      ),
    ).toBe("uploads/1797-cake.jpg");
  });

  it("ships official 34-row Kigali delivery table and occasion-tailored bespoke cake config", () => {
    expect(KIGALI_DELIVERY_DESTINATIONS.length).toBe(34);

    const gikondo = matchKigaliDestination("785 KK 785 St, Gikondo");
    expect(gikondo?.zone).toBe(1);
    expect(gikondo?.priceMinRwf).toBe(1000);
    expect(gikondo?.priceMaxRwf).toBe(1000);

    const remera = matchKigaliDestination("Gisimenti, Remera");
    expect(remera?.district).toBe("Gasabo");
    expect(remera?.zone).toBe(2);
    expect(remera?.priceLabel).toBe("2,000–2,500 RWF");

    const masaka = matchKigaliDestination("Masaka, Kicukiro");
    expect(masaka?.zone).toBe(4);
    expect(masaka?.priceLabel).toBe("3,000–3,500 RWF");

    const weddingEst = buildLocalDeliveryEstimate("Kacyiru", true);
    expect(weddingEst.requiresCustomQuote).toBe(true);
    expect(weddingEst.policyNote).toMatch(/Wedding Cake/i);

    const cfg = createDefaultBespokeConfig();
    expect(cfg.occasions.map((o) => o.id)).toEqual([
      "wedding",
      "birthday",
      "corporate",
      "anniversary",
    ]);
    expect(cfg.occasions.find((o) => o.id === "wedding")?.sizes[0]?.priceRwf).toBeGreaterThan(
      cfg.occasions.find((o) => o.id === "birthday")?.sizes[0]?.priceRwf ?? 0,
    );
    expect(cfg.sponges.length).toBeGreaterThanOrEqual(4);
    expect(cfg.deliveryDestinations.length).toBe(34);
  });

  it("supports GLM-5.3, 6-key rotation failover, dual personas, tokens, and AI modes", () => {
    expect(OPENROUTER_MODEL_OPTIONS.some((m) => m.id === "z-ai/glm-5.3")).toBe(true);
    expect(OPENROUTER_MODEL_OPTIONS.some((m) => m.id === "anthropic/claude-sonnet-4.6")).toBe(true);
    expect(OPENROUTER_MODEL_OPTIONS.some((m) => m.id === "google/gemini-3.5-flash")).toBe(true);
    expect(OPENROUTER_MODEL_OPTIONS.some((m) => m.id === "anthropic/claude-3.5-sonnet")).toBe(
      false,
    );
    expect(normalizeOpenRouterModelId("anthropic/claude-3.5-sonnet", DEFAULT_COPILOT_MODEL)).toBe(
      "anthropic/claude-sonnet-4.6",
    );
    expect(normalizeOpenRouterModelId("google/gemini-2.5-flash", DEFAULT_SALES_MODEL)).toBe(
      "google/gemini-3.5-flash",
    );
    expect(isReasoningModelId("z-ai/glm-5.3")).toBe(true);
    expect(isReasoningModelId("openai/gpt-4o-mini")).toBe(false);
    expect(DEFAULT_COPILOT_MODEL).toBe("z-ai/glm-5.3");
    expect(DEFAULT_SALES_MODEL).toBe("openai/gpt-4o-mini");
    expect(MAX_ROTATED_API_KEYS).toBe(6);

    const pool = parseStoredKeyPool("sk-or-legacy-primary");
    expect(pool.length).toBe(6);
    expect(pool[0]?.key).toBe("sk-or-legacy-primary");
    pool[1] = { ...pool[1]!, key: "sk-or-backup-2", active: true, status: "ready" };
    pool[0] = {
      ...pool[0]!,
      status: classifyOpenRouterFailure(402, "insufficient credits") ?? "exhausted",
    };

    const reparsed = parseStoredKeyPool(serializeKeyPool(pool));
    const candidates = selectRotationCandidates(reparsed);
    expect(candidates[0]?.slot).toBe(2);
    expect(candidates[0]?.key).toBe("sk-or-backup-2");

    const ledger = applyTokenUsageToLedger(createEmptyTokenLedger(500_000), "copilot", {
      promptTokens: 1200,
      completionTokens: 400,
      totalTokens: 1600,
    });
    const env = parsePersonaEnvelope(
      serializePersonaEnvelope({
        v: 2,
        salesPersona: "Sales prompt",
        copilotPersona: "Copilot master prompt",
        salesModel: "openai/gpt-4o-mini",
        copilotModel: "z-ai/glm-5.3",
        tokenLedger: ledger,
      }),
    );
    expect(env.copilotModel).toBe("z-ai/glm-5.3");
    expect(env.copilotPersona).toBe("Copilot master prompt");
    expect(env.tokenLedger.totalTokens).toBe(1600);
    expect(env.tokenLedger.tokenBudget - env.tokenLedger.totalTokens).toBe(498_400);

    const aiCfg = createDefaultAiSettings();
    expect(aiCfg.permissions.githubMainCommits).toBe(true);
    expect(aiCfg.permissions.documentProcessing).toBe(true);
    expect(aiCfg.turboMode).toBe(false);

    // Verify Kigali District → Zone dropdown filtering & Haversine GPS coordinate lookup
    const kic = getDestinationsByDistrict("Kicukiro");
    const nyar = getDestinationsByDistrict("Nyarugenge");
    const gas = getDestinationsByDistrict("Gasabo");
    expect(kic.length + nyar.length + gas.length).toBe(34);

    const gikondoPin = findNearestKigaliDestinationByCoords(-1.9692, 30.0722);
    expect(gikondoPin?.destination.destination).toBe("Gikondo");
    expect(gikondoPin?.destination.zone).toBe(1);
    expect(gikondoPin?.destination.priceMinRwf).toBe(1000);

    const remeraPin = findNearestKigaliDestinationByCoords(-1.9562, 30.1145);
    expect(remeraPin?.destination.destination).toBe("Remera");
    expect(remeraPin?.destination.district).toBe("Gasabo");
    expect(remeraPin?.destination.zone).toBe(2);

    // Coordinates far outside Kigali must not falsely match a Kigali zone
    expect(findNearestKigaliDestinationByCoords(-1.2921, 36.8219)).toBeNull();
  });
});

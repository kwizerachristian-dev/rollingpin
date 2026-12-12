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
import { SiteHeader } from "@/components/site/SiteHeader";
import { applySiteMutation, rollbackSiteCheckpoint } from "@/hooks/use-site-config";
import { processAiMessage } from "@/lib/ai-agent-engine";
import {
  ALL_SUBCATEGORIES,
  BAKERY_COLLECTIONS,
  enrichProducts,
  resolveProductTaxonomy,
} from "@/lib/catalog";
import { CurrencyProvider } from "@/lib/currency";
import { I18nProvider } from "@/lib/i18n";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";
import { createDefaultSiteDocument } from "@/lib/site-config";
import { routeTree } from "@/routeTree.gen";

async function renderHeaderOnly(initialPath = "/") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <CurrencyProvider>
            <SiteHeader />
            <main>
              <Outlet />
            </main>
          </CurrencyProvider>
        </I18nProvider>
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
    expect(submenuEl.querySelector('a[href="/menu"]')).not.toBeNull();

    // Switch language & currency cleanly
    fireEvent.click(mainNav.getByLabelText("Language & Currency"));
    const menu = mainNav.getByLabelText("Select Language and Currency");
    fireEvent.click(within(menu).getByText("Français"));
    expect(mainNav.getByText("FR")).toBeInTheDocument();

    fireEvent.click(mainNav.getByLabelText("Langue & Currency"));
    fireEvent.click(within(mainNav.getByLabelText("Select Language and Currency")).getByText("USD"));
    expect(mainNav.getByText("USD")).toBeInTheDocument();

    fireEvent.click(mainNav.getByLabelText("Langue & Currency"));
    fireEvent.click(within(mainNav.getByLabelText("Select Language and Currency")).getByText("English"));
    fireEvent.click(mainNav.getByLabelText("Language & Currency"));
    fireEvent.click(within(mainNav.getByLabelText("Select Language and Currency")).getByText("RWF"));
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

    expect(await screen.findByRole("button", { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /lovable/i })).not.toBeInTheDocument();
  });
});

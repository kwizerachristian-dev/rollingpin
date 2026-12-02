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
import { BakeryLogo } from "@/components/site/BakeryLogo";
import { SiteHeader } from "@/components/site/SiteHeader";
import { applySiteMutation, rollbackSiteCheckpoint } from "@/hooks/use-site-config";
import { processAiMessage } from "@/lib/ai-agent-engine";
import {
  enrichMenuItems,
  enrichProducts,
  MENU_CATEGORIES,
  SHOP_CATEGORIES,
} from "@/lib/catalog";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";
import { createDefaultSiteDocument } from "@/lib/site-config";
import { routeTree } from "@/routeTree.gen";

async function renderHeaderOnly(initialPath = "/") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <SiteHeader />
        <main>
          <Outlet />
        </main>
      </QueryClientProvider>
    ),
  });
  const indexRoute = createRoute({ getParentRoute: () => root, path: "/", component: () => <div>Home</div> });
  const shopRoute = createRoute({ getParentRoute: () => root, path: "/shop", component: () => <div>Shop</div> });
  const menuRoute = createRoute({ getParentRoute: () => root, path: "/menu", component: () => <div>Menu</div> });
  const chefRoute = createRoute({ getParentRoute: () => root, path: "/head-chef", component: () => <div>Chef</div> });
  const creationsRoute = createRoute({ getParentRoute: () => root, path: "/creations", component: () => <div>Creations</div> });
  const recipesRoute = createRoute({ getParentRoute: () => root, path: "/recipes", component: () => <div>Recipes</div> });
  const bookRoute = createRoute({ getParentRoute: () => root, path: "/master-book", component: () => <div>Book</div> });
  const contactRoute = createRoute({ getParentRoute: () => root, path: "/contact", component: () => <div>Contact</div> });
  const authRoute = createRoute({ getParentRoute: () => root, path: "/auth", component: () => <div>Auth</div> });
  const testTree = root.addChildren([
    indexRoute,
    shopRoute,
    menuRoute,
    chefRoute,
    creationsRoute,
    recipesRoute,
    bookRoute,
    contactRoute,
    authRoute,
  ]);

  const router = createRouter({
    routeTree: testTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
}

describe("Platform navigation, routes, commerce, and AI governance", () => {
  afterEach(cleanup);

  it("matches every required public and protected route", () => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/"] }),
      context: { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    });
    const paths = [
      "/",
      "/shop",
      "/shop/blackberry-opera-cake",
      "/menu",
      "/head-chef",
      "/about",
      "/creations",
      "/recipes",
      "/recipes/blackberry-opera-cake",
      "/master-book",
      "/book",
      "/gallery",
      "/blog",
      "/contact",
      "/auth",
      "/admin/login",
      "/account",
      "/admin",
    ];
    for (const path of paths) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("renders the exact top-level navigation and interactive Head Chef dropdown", async () => {
    await renderHeaderOnly("/");
    const navEl = screen.getByLabelText("Main");
    const mainNav = within(navEl);

    expect(navEl.querySelector('a[href="/shop"]')?.textContent).toContain("Shop");
    expect(navEl.querySelector('a[href="/menu"]')?.textContent).toContain("Menu");
    expect(navEl.querySelector('a[href="/head-chef"]')?.textContent).toContain("Head Chef");
    expect(navEl.querySelector('a[href="/contact"]')?.textContent).toContain("Contact");
    expect(navEl.querySelector('a[href="/auth"]')?.textContent).toMatch(/Login \/ Register/i);

    // Creations, Recipes, and Master Book Gallery must NOT be separate top-level items
    expect(navEl.querySelector('a[href="/creations"]')).toBeNull();
    expect(navEl.querySelector('a[href="/recipes"]')).toBeNull();
    expect(navEl.querySelector('a[href="/master-book"]')).toBeNull();

    // Clicking dropdown chevron reveals the 3 Head Chef submenu links
    const toggle = mainNav.getByLabelText("Open Head Chef submenu");
    fireEvent.click(toggle);

    const submenuEl = mainNav.getByLabelText("Head Chef submenu");
    expect(submenuEl.querySelector('a[href="/creations"]')).not.toBeNull();
    expect(submenuEl.querySelector('a[href="/recipes"]')).not.toBeNull();
    expect(submenuEl.querySelector('a[href="/master-book"]')).not.toBeNull();

    // Pressing Escape dismisses the dropdown
    fireEvent.keyDown(window, { key: "Escape" });
    expect(mainNav.queryByLabelText("Head Chef submenu")).toBeNull();
  });

  it("opens the hamburger mobile drawer reliably at any scroll position outside <header>", async () => {
    await renderHeaderOnly("/");
    const header = document.querySelector("header")!;
    expect(header.className).not.toContain("backdrop-blur");

    // Simulate scrolling down the page away from the top
    Object.defineProperty(window, "scrollY", { value: 650, writable: true, configurable: true });
    fireEvent.scroll(window);

    const openBtn = screen.getByLabelText("Open menu");
    fireEvent.click(openBtn);

    const mobileNav = screen.getByLabelText("Mobile");
    const drawer = document.getElementById("mobile-navigation-drawer")!;

    // Drawer is portaled outside <header> so scrolled backdrop-blur never traps fixed height
    expect(header.contains(drawer)).toBe(false);
    expect(drawer.getAttribute("aria-hidden")).toBe("false");
    expect(mobileNav.querySelector('a[href="/shop"]')).not.toBeNull();
    expect(mobileNav.querySelector('a[href="/menu"]')).not.toBeNull();
    expect(mobileNav.querySelector('a[href="/head-chef"]')).not.toBeNull();
    expect(mobileNav.querySelector('a[href="/contact"]')).not.toBeNull();

    // Expand Head Chef submenu inside mobile drawer
    fireEvent.click(within(mobileNav).getByLabelText("Toggle Head Chef submenu"));
    expect(mobileNav.querySelector('a[href="/creations"]')).not.toBeNull();
    expect(mobileNav.querySelector('a[href="/recipes"]')).not.toBeNull();
    expect(mobileNav.querySelector('a[href="/master-book"]')).not.toBeNull();

    // Selecting a destination closes the drawer
    fireEvent.click(mobileNav.querySelector('a[href="/contact"]')!);
    expect(drawer.getAttribute("aria-hidden")).toBe("true");
  });

  it("maps all 8 shop categories and 8 restaurant menu categories cleanly", () => {
    const shop = enrichProducts([]);
    const shopCats = new Set(shop.map((p) => p.canonicalCategory));
    expect(SHOP_CATEGORIES.length).toBe(8);
    expect(shopCats.has("Cookies and Biscuits")).toBe(true);
    expect(shopCats.has("Custom Cakes")).toBe(true);

    const menu = enrichMenuItems([]);
    const menuCats = new Set(menu.map((m) => m.canonicalCategory));
    expect(MENU_CATEGORIES.length).toBe(8);
    expect(menuCats.has("Starters")).toBe(true);
    expect(menuCats.has("Main Courses")).toBe(true);
    expect(menuCats.has("Cold Beverages")).toBe(true);
  });

  it("enforces AI admin vs public separation and supports checkpoint rollback", () => {
    const doc = createDefaultSiteDocument();

    // Public user cannot execute website edits via AI
    const publicReply = processAiMessage({
      message: "Update the bakery contact number to +250 788 123 456",
      pathname: "/",
      isAdmin: false,
      doc,
      checkpoints: [],
    });
    expect(publicReply.proposal).toBeUndefined();
    expect(publicReply.text).toMatch(/Administrator/i);

    // Authenticated admin gets an actionable proposal + checkpoint + rollback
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

    // Manual mutation & rollback test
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
    const rolledBack = rollbackSiteCheckpoint(chk2.id, "previous", "admin@therollingpin.rw", true);
    expect(rolledBack).toBe(true);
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
});

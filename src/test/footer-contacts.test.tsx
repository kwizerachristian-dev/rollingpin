import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

async function renderApp(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  render(<RouterProvider router={router} />);
}

// Chef Eric asked for his contact details in the footer, so they appear on every page.
describe("Site footer", () => {
  afterEach(cleanup);

  it("links the email address and phone number on the home page", async () => {
    await renderApp("/");
    const footer = within(await screen.findByRole("contentinfo"));

    expect(footer.getByRole("link", { name: "chefericnorman@gmail.com" })).toHaveAttribute(
      "href",
      "mailto:chefericnorman@gmail.com",
    );
    expect(footer.getByRole("link", { name: "+250 787 333 729" })).toHaveAttribute(
      "href",
      "tel:+250787333729",
    );
  });

  it("links them on the gallery page too", async () => {
    await renderApp("/gallery");
    const footer = within(await screen.findByRole("contentinfo"));

    expect(footer.getByRole("link", { name: "chefericnorman@gmail.com" })).toHaveAttribute(
      "href",
      "mailto:chefericnorman@gmail.com",
    );
    expect(footer.getByRole("link", { name: "+250 787 333 729" })).toHaveAttribute(
      "href",
      "tel:+250787333729",
    );
  });
});

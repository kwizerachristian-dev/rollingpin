import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Route } from "@/routes/contact";
import { routeTree } from "@/routeTree.gen";

async function renderContact() {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/contact"] }),
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  render(<RouterProvider router={router} />);
}

// Chef Eric's published contact details: email chefericnorman@gmail.com, phone +250787333729.
// Assertions are scoped to <main> because the footer repeats the same details on every page.
describe("Contact page", () => {
  afterEach(cleanup);

  it("links the email address and phone number given by Chef Eric", async () => {
    await renderContact();
    const page = within(screen.getByRole("main"));

    expect(page.getByRole("link", { name: "chefericnorman@gmail.com" })).toHaveAttribute(
      "href",
      "mailto:chefericnorman@gmail.com",
    );
    expect(page.getByRole("link", { name: "+250 787 333 729" })).toHaveAttribute(
      "href",
      "tel:+250787333729",
    );
  });

  it("publishes both details in the page metadata", async () => {
    const headOption = Route.options.head;
    const head = await (typeof headOption === "function" ? headOption({} as never) : headOption);
    const meta = (head?.meta ?? [])
      .map((m) => (m && "content" in m ? String(m.content) : ""))
      .join(" ");

    expect(meta).toContain("chefericnorman@gmail.com");
    expect(meta).toContain("+250 787 333 729");
  });
});

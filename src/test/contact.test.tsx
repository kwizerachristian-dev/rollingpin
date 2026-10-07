import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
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

// Chef Eric's published contact details: email chefericnorman@gmail.com, phone +250783354419.
describe("Contact page", () => {
  afterEach(cleanup);

  it("links the email address and phone number given by Chef Eric", async () => {
    await renderContact();

    expect(screen.getByRole("link", { name: "chefericnorman@gmail.com" })).toHaveAttribute(
      "href",
      "mailto:chefericnorman@gmail.com",
    );
    expect(screen.getByRole("link", { name: "+250 783 354 419" })).toHaveAttribute("href", "tel:+250783354419");
  });

  it("publishes both details in the page metadata", async () => {
    const headOption = Route.options.head;
    const head = await (typeof headOption === "function" ? headOption({} as never) : headOption);
    const meta = (head?.meta ?? [])
      .map((m) => (m && "content" in m ? String(m.content) : ""))
      .join(" ");

    expect(meta).toContain("chefericnorman@gmail.com");
    expect(meta).toContain("+250 783 354 419");
  });
});

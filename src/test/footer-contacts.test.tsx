import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "@/components/site/SiteFooter";

// Chef Eric asked for his contact details in the footer, so they appear on every page.
describe("Site footer", () => {
  it("links the email address and phone number on every page", () => {
    render(<SiteFooter />);

    expect(screen.getByRole("link", { name: "chefericnorman@gmail.com" })).toHaveAttribute(
      "href",
      "mailto:chefericnorman@gmail.com",
    );
    expect(screen.getByRole("link", { name: "+250 787 333 729" })).toHaveAttribute(
      "href",
      "tel:+250787333729",
    );
  });
});

import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";

export interface EditorSelectionPayload {
  kind: "product" | "image" | "text" | "link" | "section";
  tag: string;
  text: string;
  pathname: string;
  productId?: string | undefined;
  productSlug?: string | undefined;
  sectionId?: string | undefined;
  src?: string | undefined;
  alt?: string | undefined;
  href?: string | undefined;
  bgColor?: string | undefined;
  textColor?: string | undefined;
}

/**
 * Lightweight, zero-overhead bridge mounted on the real frontend.
 * Completely inert for normal visitors; activates ONLY when opened inside
 * the Admin Full-Fidelity Visual Site Editor (`?editor=1`).
 */
export function EditorLiveBridge() {
  const queryClient = useQueryClient();
  const pathname = useLocation({ select: (l) => l.pathname });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isEditor = new URLSearchParams(window.location.search).get("editor") === "1";
    if (!isEditor) return;

    let hoveredEl: HTMLElement | null = null;
    let selectedEl: HTMLElement | null = null;

    const clearOutline = (el: HTMLElement | null, token: string) => {
      if (!el) return;
      if (el.dataset["rpOutline"] === token) {
        el.style.outline = "";
        el.style.outlineOffset = "";
        delete el.dataset["rpOutline"];
      }
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target === document.body || target === document.documentElement) return;
      const candidate =
        target.closest<HTMLElement>("[data-product-id], [data-section-id], img, h1, h2, h3, h4, p, a, button, section") ??
        target;
      if (candidate === hoveredEl || candidate === selectedEl) return;
      clearOutline(hoveredEl, "hover");
      hoveredEl = candidate;
      hoveredEl.style.outline = "2px dashed rgba(198, 131, 67, 0.85)";
      hoveredEl.style.outlineOffset = "2px";
      hoveredEl.dataset["rpOutline"] = "hover";
    };

    const onMouseOut = () => {
      clearOutline(hoveredEl, "hover");
      hoveredEl = null;
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const productCard = target.closest<HTMLElement>("[data-product-id]");
      const sectionEl = target.closest<HTMLElement>("[data-section-id], section");
      const imgEl = target.closest<HTMLImageElement>("img");
      const linkEl = target.closest<HTMLElement>("a, button");
      const textEl = target.closest<HTMLElement>("h1, h2, h3, h4, p");

      const chosen = productCard ?? imgEl ?? textEl ?? linkEl ?? sectionEl ?? target;
      e.preventDefault();
      e.stopPropagation();

      clearOutline(selectedEl, "selected");
      selectedEl = chosen;
      selectedEl.style.outline = "2.5px solid #2563EB";
      selectedEl.style.outlineOffset = "2px";
      selectedEl.dataset["rpOutline"] = "selected";

      const cs = window.getComputedStyle(chosen);
      const kind: EditorSelectionPayload["kind"] = productCard
        ? "product"
        : imgEl
          ? "image"
          : linkEl && !textEl
            ? "link"
            : textEl
              ? "text"
              : "section";

      const payload: EditorSelectionPayload = {
        kind,
        tag: chosen.tagName.toLowerCase(),
        text: (chosen.innerText || chosen.textContent || "").trim().slice(0, 180),
        pathname,
        productId: productCard?.dataset["productId"],
        productSlug: productCard?.dataset["productSlug"],
        sectionId: sectionEl?.dataset["sectionId"],
        src: imgEl?.currentSrc || imgEl?.src,
        alt: imgEl?.alt,
        href: linkEl instanceof HTMLAnchorElement ? linkEl.getAttribute("href") ?? undefined : undefined,
        bgColor: cs.backgroundColor,
        textColor: cs.color,
      };

      window.parent.postMessage({ type: "rp-editor-select", payload }, window.location.origin);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data as { type?: string } | null;
      if (msg?.type === "rp-editor-reload") {
        void queryClient.invalidateQueries();
      }
    };

    document.addEventListener("mouseover", onMouseOver, true);
    document.addEventListener("mouseout", onMouseOut, true);
    document.addEventListener("click", onClick, true);
    window.addEventListener("message", onMessage);

    window.parent.postMessage(
      { type: "rp-editor-ready", pathname },
      window.location.origin,
    );

    return () => {
      clearOutline(hoveredEl, "hover");
      clearOutline(selectedEl, "selected");
      document.removeEventListener("mouseover", onMouseOver, true);
      document.removeEventListener("mouseout", onMouseOut, true);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("message", onMessage);
    };
  }, [pathname, queryClient]);

  return null;
}

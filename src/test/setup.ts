import "@testing-library/jest-dom/vitest";

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// jsdom has no IntersectionObserver; the site's reveal-on-scroll wrapper needs one,
// and reporting every element as already on screen lets page content render in tests.
class StubIntersectionObserver {
  root = null;
  rootMargin = "";
  thresholds: number[] = [];

  constructor(private callback: IntersectionObserverCallback) {}

  observe(target: Element) {
    const entry = {
      isIntersecting: true,
      target,
      intersectionRatio: 1,
    } as unknown as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }

  unobserve() {}

  disconnect() {}

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

Object.defineProperty(window, "IntersectionObserver", {
  writable: true,
  value: StubIntersectionObserver,
});

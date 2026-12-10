import { useCallback, useEffect, useMemo, useState } from "react";
import { cartCount, cartTotal, type CartLine, type Product } from "@/lib/catalog";

const STORAGE_KEY = "rolling-pin-cart";

export interface AddCartOptions {
  quantity?: number | undefined;
  orderType?: "bakery" | "custom_cake" | undefined;
  isSupabaseBacked?: boolean | undefined;
  unitPriceRwf?: number | undefined;
  sizeLabel?: string | undefined;
  flavour?: string | undefined;
  toppingLabel?: string | undefined;
  tierLabel?: string | undefined;
  eventDate?: string | undefined;
  customNote?: string | undefined;
}

function buildLineKey(productId: string, opts?: AddCartOptions): string {
  return [
    productId,
    opts?.orderType ?? "bakery",
    opts?.sizeLabel ?? "",
    opts?.flavour ?? "",
    opts?.toppingLabel ?? "",
    opts?.tierLabel ?? "",
    opts?.eventDate ?? "",
    opts?.customNote ?? "",
  ].join("::");
}

function normalizeStoredLine(raw: Partial<CartLine> & { productId: string }): CartLine {
  const rawType = raw.orderType as string | undefined;
  const orderType: CartLine["orderType"] = rawType === "custom_cake" ? "custom_cake" : "bakery";
  return {
    lineKey: raw.lineKey ?? buildLineKey(raw.productId, { orderType, sizeLabel: raw.sizeLabel, flavour: raw.flavour, toppingLabel: raw.toppingLabel, tierLabel: raw.tierLabel, eventDate: raw.eventDate, customNote: raw.customNote }),
    productId: raw.productId,
    slug: raw.slug ?? raw.productId,
    name: raw.name ?? "Bakery item",
    priceRwf: Number(raw.priceRwf ?? 0),
    imageKey: raw.imageKey ?? null,
    quantity: Math.max(1, Math.min(20, Number(raw.quantity ?? 1))),
    orderType,
    isSupabaseBacked: raw.isSupabaseBacked ?? (!String(raw.productId).startsWith("ext-") && !String(raw.productId).startsWith("menu-")),
    sizeLabel: raw.sizeLabel,
    flavour: raw.flavour,
    toppingLabel: raw.toppingLabel,
    tierLabel: raw.tierLabel,
    eventDate: raw.eventDate,
    customNote: raw.customNote,
  };
}

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      if (typeof window !== "undefined" && typeof window.localStorage?.getItem === "function") {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Array<Partial<CartLine> & { productId: string }>;
          if (Array.isArray(parsed)) setLines(parsed.map(normalizeStoredLine));
        }
      }
    } catch {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage cleanup error
      }
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      if (typeof window !== "undefined" && typeof window.localStorage?.setItem === "function") {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
      }
    } catch {
      // Ignore storage error
    }
  }, [lines, ready]);

  const add = useCallback((product: Product, opts?: AddCartOptions) => {
    const lineKey = buildLineKey(product.id, opts);
    const qtyToAdd = Math.max(1, Math.min(20, opts?.quantity ?? 1));
    const unitPrice = opts?.unitPriceRwf ?? product.price_rwf;
    const orderType = opts?.orderType ?? "bakery";
    const isSupabaseBacked =
      opts?.isSupabaseBacked ?? (!product.id.startsWith("ext-") && !product.id.startsWith("menu-"));

    setLines((current) => {
      const existing = current.find((line) => line.lineKey === lineKey);
      if (existing) {
        return current.map((line) =>
          line.lineKey === lineKey
            ? { ...line, quantity: Math.min(20, line.quantity + qtyToAdd) }
            : line,
        );
      }
      return [
        ...current,
        {
          lineKey,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          priceRwf: unitPrice,
          imageKey: product.image_key,
          quantity: qtyToAdd,
          orderType,
          isSupabaseBacked,
          sizeLabel: opts?.sizeLabel,
          flavour: opts?.flavour,
          toppingLabel: opts?.toppingLabel,
          tierLabel: opts?.tierLabel,
          eventDate: opts?.eventDate,
          customNote: opts?.customNote,
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((lineKeyOrProductId: string, quantity: number) => {
    setLines((current) =>
      quantity <= 0
        ? current.filter((line) => line.lineKey !== lineKeyOrProductId && line.productId !== lineKeyOrProductId)
        : current.map((line) =>
            line.lineKey === lineKeyOrProductId || line.productId === lineKeyOrProductId
              ? { ...line, quantity: Math.min(20, quantity) }
              : line,
          ),
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);
  const total = useMemo(() => cartTotal(lines), [lines]);
  const count = useMemo(() => cartCount(lines), [lines]);

  return { lines, add, setQuantity, clear, total, count };
}

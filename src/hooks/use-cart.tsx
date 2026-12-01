import { useCallback, useEffect, useMemo, useState } from "react";
import { cartCount, cartTotal, type CartLine, type Product } from "@/lib/catalog";

const STORAGE_KEY = "rolling-pin-cart";

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setLines(JSON.parse(stored) as CartLine[]);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const add = useCallback((product: Product) => {
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        return current.map((line) => line.productId === product.id ? { ...line, quantity: Math.min(20, line.quantity + 1) } : line);
      }
      return [...current, { productId: product.id, name: product.name, priceRwf: product.price_rwf, imageKey: product.image_key, quantity: 1 }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setLines((current) => quantity <= 0
      ? current.filter((line) => line.productId !== productId)
      : current.map((line) => line.productId === productId ? { ...line, quantity: Math.min(20, quantity) } : line));
  }, []);

  const clear = useCallback(() => setLines([]), []);
  const total = useMemo(() => cartTotal(lines), [lines]);
  const count = useMemo(() => cartCount(lines), [lines]);

  return { lines, add, setQuantity, clear, total, count };
}

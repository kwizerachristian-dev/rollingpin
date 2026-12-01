export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_rwf: number;
  image_key: string | null;
  featured: boolean;
}

export interface MenuItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_rwf: number;
}

export interface CartLine {
  productId: string;
  name: string;
  priceRwf: number;
  imageKey: string | null;
  quantity: number;
}

export function formatRwf(value: number): string {
  return `${new Intl.NumberFormat("en-US").format(value)} RWF`;
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.priceRwf * line.quantity, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { MenuItem, Product } from "@/lib/catalog";

function publicClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function resolveSupabasePublicEnv() {
  const url =
    process.env["SUPABASE_URL"] ||
    (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ||
    "";
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ||
    "";
  return { url, key };
}

async function fetchAllShopProducts(
  client: ReturnType<typeof publicClient>,
  columns: string,
): Promise<{ data: Product[] | null; error: Error | null }> {
  const pageSize = 1000;
  const products: Product[] = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await client
      .from("products")
      .select(columns as never)
      .eq("available", true)
      .order("sort_order")
      .order("id")
      .range(from, from + pageSize - 1);
    if (error) return { data: null, error };

    const page = Array.isArray(data) ? (data as unknown as Product[]) : [];
    products.push(...page);
    if (page.length < pageSize) break;
  }

  return { data: products, error: null };
}

export const listShopProducts = createServerFn({ method: "GET" }).handler(
  async (): Promise<Product[]> => {
    const { url, key } = resolveSupabasePublicEnv();
    if (!url || !key) return [];
    try {
      const client = publicClient(url, key);
      const { data, error } = await fetchAllShopProducts(
        client,
        "id, slug, name, description, category, price_rwf, stock_quantity, image_key, image_url, featured",
      );
      if (!error && data) return data;

      // Fallback query before 0003 migration columns are applied
      const { data: legacyData, error: legacyErr } = await fetchAllShopProducts(
        client,
        "id, slug, name, description, category, price_rwf, image_key, featured",
      );
      if (legacyErr || !legacyData) return [];
      return legacyData;
    } catch {
      return [];
    }
  },
);

export const listMenuItems = createServerFn({ method: "GET" }).handler(
  async (): Promise<MenuItem[]> => {
    const { url, key } = resolveSupabasePublicEnv();
    if (!url || !key) return [];
    try {
      const client = publicClient(url, key);
      const { data, error } = await client
        .from("menu_items")
        .select("id, slug, name, description, category, price_rwf")
        .eq("available", true)
        .order("sort_order")
        .limit(100);
      if (error || !data) return [];
      return data;
    } catch {
      return [];
    }
  },
);

const enquirySchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  subject: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(3000),
  company: z.string().max(0).optional().or(z.literal("")),
});

export const submitContactEnquiry = createServerFn({ method: "POST" })
  .validator(enquirySchema)
  .handler(async ({ data }) => {
    if (data.company) return { ok: true as const };
    const { url, key } = resolveSupabasePublicEnv();
    if (!url || !key) {
      throw new Error(
        "Supabase backend is not configured yet. Please email or WhatsApp us directly.",
      );
    }
    const client = publicClient(url, key);
    const { error } = await client.from("contact_enquiries").insert({
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      subject: data.subject,
      message: data.message,
    });
    if (error)
      throw new Error(
        "Your request could not be saved right now. Please email or WhatsApp us directly.",
      );
    return { ok: true as const };
  });

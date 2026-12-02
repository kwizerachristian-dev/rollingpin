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

export const listShopProducts = createServerFn({ method: "GET" }).handler(async (): Promise<Product[]> => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return [];
  const client = publicClient(url, key);
  const { data, error } = await client
    .from("products")
    .select("id, slug, name, description, category, price_rwf, image_key, featured")
    .eq("available", true)
    .order("sort_order")
    .limit(100);
  if (error) throw new Error("The bakery catalogue could not be loaded.");
  return data;
});

export const listMenuItems = createServerFn({ method: "GET" }).handler(async (): Promise<MenuItem[]> => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return [];
  const client = publicClient(url, key);
  const { data, error } = await client
    .from("menu_items")
    .select("id, slug, name, description, category, price_rwf")
    .eq("available", true)
    .order("sort_order")
    .limit(100);
  if (error) throw new Error("The restaurant menu could not be loaded.");
  return data;
});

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
    const client = publicClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!);
    const { error } = await client.from("contact_enquiries").insert({
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      subject: data.subject,
      message: data.message,
    });
    if (error) throw new Error("Your enquiry could not be sent. Please email or call us instead.");
    return { ok: true as const };
  });

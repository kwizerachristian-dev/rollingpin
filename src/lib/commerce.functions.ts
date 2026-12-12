import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { recordSystemCheckpoint } from "@/lib/rollback.functions";

export interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string | null;
  image_key: string | null;
  subcategories: string[];
  visible: boolean;
  sort_order: number;
}

export interface BannerRecord {
  id: string;
  title: string;
  subtitle: string;
  placement: string;
  image_url: string | null;
  image_key: string | null;
  cta_text: string;
  cta_to: string;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  sort_order: number;
}

export interface PromotionRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  code: string | null;
  discount_percent: number;
  badge: string | null;
  placement: string;
  promotion_type: string;
  target_category: string | null;
  image_url: string | null;
  cta_text: string;
  cta_to: string;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

export interface MediaAssetRecord {
  id: string;
  name: string;
  url: string;
  caption: string;
  alt: string;
  source: string;
  created_at: string;
}

function resolvePublicEnv() {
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

type SupabaseAuthContext = {
  supabase: import("@supabase/supabase-js").SupabaseClient<Database>;
  userId: string;
};

async function assertAdmin(context: SupabaseAuthContext) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !isAdmin) {
    throw new Error("Forbidden: Administrator role is required.");
  }
}

export function isWithinSchedule(startsAt?: string | null, endsAt?: string | null): boolean {
  const now = Date.now();
  if (startsAt) {
    const startMs = Date.parse(startsAt);
    if (!Number.isNaN(startMs) && startMs > now) return false;
  }
  if (endsAt) {
    const endMs = Date.parse(endsAt);
    if (!Number.isNaN(endMs) && endMs < now) return false;
  }
  return true;
}

export const listPublicCategories = createServerFn({ method: "GET" }).handler(async (): Promise<CategoryRecord[]> => {
  const { url, key } = resolvePublicEnv();
  if (!url || !key) return [];
  try {
    const client = publicClient(url, key);
    const { data, error } = await client
      .from("categories" as never)
      .select("id, slug, name, description, image_url, image_key, subcategories, visible, sort_order")
      .eq("visible", true)
      .order("sort_order")
      .limit(50);
    if (error || !Array.isArray(data)) return [];
    return (data as CategoryRecord[]).map((row) => ({
      ...row,
      subcategories: Array.isArray(row.subcategories) ? row.subcategories : [],
    }));
  } catch {
    return [];
  }
});

export const listPublicBannersAndPromotions = createServerFn({ method: "GET" }).handler(async () => {
  const { url, key } = resolvePublicEnv();
  if (!url || !key) {
    return { banners: [] as BannerRecord[], promotions: [] as PromotionRecord[] };
  }
  try {
    const client = publicClient(url, key);
    const [bRes, pRes] = await Promise.all([
      client
        .from("banners" as never)
        .select("id, title, subtitle, placement, image_url, image_key, cta_text, cta_to, active, starts_at, ends_at, sort_order")
        .eq("active", true)
        .order("sort_order")
        .limit(30),
      client
        .from("promotions" as never)
        .select("id, slug, title, subtitle, code, discount_percent, badge, placement, promotion_type, target_category, image_url, cta_text, cta_to, active, starts_at, ends_at")
        .eq("active", true)
        .limit(30),
    ]);

    const banners = (Array.isArray(bRes.data) ? (bRes.data as BannerRecord[]) : []).filter((b) =>
      isWithinSchedule(b.starts_at, b.ends_at),
    );
    const promotions = (Array.isArray(pRes.data) ? (pRes.data as PromotionRecord[]) : []).filter((p) =>
      isWithinSchedule(p.starts_at, p.ends_at),
    );
    return { banners, promotions };
  } catch {
    return { banners: [] as BannerRecord[], promotions: [] as PromotionRecord[] };
  }
});

export const listMediaAssets = createServerFn({ method: "GET" }).handler(async (): Promise<MediaAssetRecord[]> => {
  const { url, key } = resolvePublicEnv();
  if (!url || !key) return [];
  try {
    const client = publicClient(url, key);
    const { data, error } = await client
      .from("media_assets" as never)
      .select("id, name, url, caption, alt, source, created_at")
      .order("created_at", { ascending: false })
      .limit(120);
    if (error || !Array.isArray(data)) return [];
    return data as MediaAssetRecord[];
  } catch {
    return [];
  }
});

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(600).default(""),
  image_url: z.string().trim().max(2000).nullable().optional(),
  image_key: z.string().trim().max(80).nullable().optional(),
  subcategories: z.array(z.string().trim().min(1).max(80)).default([]),
  visible: z.boolean().default(true),
  sort_order: z.number().int().default(0),
});

async function getActorEmail(context: SupabaseAuthContext): Promise<string> {
  const res = await context.supabase.auth.getUser();
  return res.data.user?.email || "administrator";
}

export function extractBakeryStoragePath(url?: string | null): string | null {
  if (!url) return null;
  const marker = "/storage/v1/object/public/bakery-media/";
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split("?")[0] || "");
}

export interface StorageMediaFile {
  name: string;
  storagePath: string;
  publicUrl: string;
  createdAt: string;
}

export const listBakeryStorageFiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StorageMediaFile[]> => {
    await assertAdmin(context);
    const results: StorageMediaFile[] = [];
    for (const folder of ["uploads", ""]) {
      try {
        const { data } = await context.supabase.storage
          .from("bakery-media")
          .list(folder, { limit: 150, sortBy: { column: "created_at", order: "desc" } });
        if (!Array.isArray(data)) continue;
        for (const item of data) {
          if (!item.name || item.id === null) continue; // skip folder placeholders
          const storagePath = folder ? `${folder}/${item.name}` : item.name;
          const { data: pub } = context.supabase.storage.from("bakery-media").getPublicUrl(storagePath);
          if (pub?.publicUrl) {
            results.push({
              name: item.name,
              storagePath,
              publicUrl: pub.publicUrl,
              createdAt: String(item.created_at ?? new Date().toISOString()),
            });
          }
        }
      } catch {
        // Bucket folder empty or unavailable
      }
    }
    return results;
  });

export const upsertAdminCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(categorySchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const payload = {
      slug: data.slug,
      name: data.name,
      description: data.description,
      image_url: data.image_url ?? null,
      image_key: data.image_key ?? null,
      subcategories: data.subcategories,
      visible: data.visible,
      sort_order: data.sort_order,
      updated_at: new Date().toISOString(),
    };
    if (data.id) {
      const { data: prev } = await context.supabase
        .from("categories" as never)
        .select("*")
        .eq("id", data.id)
        .maybeSingle();
      const { data: updated, error } = await context.supabase
        .from("categories" as never)
        .update(payload as never)
        .eq("id", data.id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message || "Could not update category.");
      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        module: "categories",
        action: "update",
        targetTable: "categories",
        targetId: data.id,
        summary: `Updated category "${data.name}"`,
        previousData: prev,
        nextData: updated,
      });
      return { ok: true as const };
    }
    const { data: inserted, error } = await context.supabase
      .from("categories" as never)
      .insert(payload as never)
      .select("*")
      .single();
    if (error) throw new Error(error.message || "Could not create category.");
    const newId = (inserted as { id?: string } | null)?.id;
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "categories",
      action: "create",
      targetTable: "categories",
      targetId: newId,
      summary: `Created category "${data.name}"`,
      previousData: null,
      nextData: inserted,
    });
    return { ok: true as const, id: newId };
  });

export const deleteAdminCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: prev } = await context.supabase
      .from("categories" as never)
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    const { error } = await context.supabase.from("categories" as never).delete().eq("id", data.id);
    if (error) throw new Error(error.message || "Could not delete category.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "categories",
      action: "delete",
      targetTable: "categories",
      targetId: data.id,
      summary: `Deleted category "${(prev as { name?: string } | null)?.name || data.id}"`,
      previousData: prev,
      nextData: null,
    });
    return { ok: true as const };
  });

const bannerSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(500).default(""),
  placement: z.string().trim().max(60).default("homepage"),
  image_url: z.string().trim().max(2000).nullable().optional(),
  image_key: z.string().trim().max(80).nullable().optional(),
  cta_text: z.string().trim().max(60).default("Order Now"),
  cta_to: z.string().trim().max(200).default("/menu"),
  active: z.boolean().default(true),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
  sort_order: z.number().int().default(0),
});

export const upsertAdminBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(bannerSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const payload = {
      title: data.title,
      subtitle: data.subtitle,
      placement: data.placement,
      image_url: data.image_url ?? null,
      image_key: data.image_key ?? null,
      cta_text: data.cta_text,
      cta_to: data.cta_to,
      active: data.active,
      starts_at: data.starts_at || null,
      ends_at: data.ends_at || null,
      sort_order: data.sort_order,
    };
    if (data.id) {
      const { data: prev } = await context.supabase
        .from("banners" as never)
        .select("*")
        .eq("id", data.id)
        .maybeSingle();
      const { data: updated, error } = await context.supabase
        .from("banners" as never)
        .update(payload as never)
        .eq("id", data.id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message || "Could not update banner.");
      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        module: "banners",
        action: "update",
        targetTable: "banners",
        targetId: data.id,
        summary: `Updated banner "${data.title}"`,
        previousData: prev,
        nextData: updated,
      });
      return { ok: true as const };
    }
    const { data: inserted, error } = await context.supabase
      .from("banners" as never)
      .insert(payload as never)
      .select("*")
      .single();
    if (error) throw new Error(error.message || "Could not create banner.");
    const newId = (inserted as { id?: string } | null)?.id ?? null;
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "banners",
      action: "create",
      targetTable: "banners",
      targetId: newId,
      summary: `Created banner "${data.title}"`,
      previousData: null,
      nextData: inserted,
    });
    return { ok: true as const };
  });

export const deleteAdminBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: prev } = await context.supabase
      .from("banners" as never)
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    const { error } = await context.supabase.from("banners" as never).delete().eq("id", data.id);
    if (error) throw new Error(error.message || "Could not delete banner.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "banners",
      action: "delete",
      targetTable: "banners",
      targetId: data.id,
      summary: `Deleted banner "${(prev as { title?: string } | null)?.title || data.id}"`,
      previousData: prev,
      nextData: null,
    });
    return { ok: true as const };
  });

const promotionSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(400).default(""),
  code: z.string().trim().max(40).nullable().optional(),
  discount_percent: z.number().int().min(0).max(90).default(0),
  badge: z.string().trim().max(40).nullable().optional(),
  placement: z.string().trim().max(60).default("homepage"),
  promotion_type: z.string().trim().max(60).default("product_discount"),
  target_category: z.string().trim().max(80).nullable().optional(),
  image_url: z.string().trim().max(2000).nullable().optional(),
  cta_text: z.string().trim().max(60).default("Order Now"),
  cta_to: z.string().trim().max(200).default("/menu"),
  active: z.boolean().default(true),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
});

export const upsertAdminPromotion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(promotionSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const payload = {
      slug: data.slug,
      title: data.title,
      subtitle: data.subtitle || data.title,
      code: data.code ? data.code.toUpperCase() : null,
      discount_percent: data.discount_percent,
      badge: data.badge ?? "Campaign",
      placement: data.placement,
      promotion_type: data.promotion_type,
      target_category: data.target_category ?? null,
      image_url: data.image_url ?? null,
      cta_text: data.cta_text,
      cta_to: data.cta_to,
      active: data.active,
      starts_at: data.starts_at || null,
      ends_at: data.ends_at || null,
    };
    if (data.id) {
      const { data: prev } = await context.supabase
        .from("promotions" as never)
        .select("*")
        .eq("id", data.id)
        .maybeSingle();
      const { data: updated, error } = await context.supabase
        .from("promotions" as never)
        .update(payload as never)
        .eq("id", data.id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message || "Could not update promotion.");
      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        module: "promotions",
        action: "update",
        targetTable: "promotions",
        targetId: data.id,
        summary: `Updated promotion "${data.title}"`,
        previousData: prev,
        nextData: updated,
      });
      return { ok: true as const };
    }
    const { data: prevBySlug } = await context.supabase
      .from("promotions" as never)
      .select("*")
      .eq("slug", data.slug)
      .maybeSingle();
    const { data: upserted, error } = await context.supabase
      .from("promotions" as never)
      .upsert(payload as never, { onConflict: "slug" })
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message || "Could not create promotion.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "promotions",
      action: prevBySlug ? "update" : "create",
      targetTable: "promotions",
      targetId: ((upserted ?? prevBySlug) as { id?: string } | null)?.id ?? null,
      summary: `${prevBySlug ? "Updated" : "Created"} promotion "${data.title}"`,
      previousData: prevBySlug ?? null,
      nextData: upserted,
    });
    return { ok: true as const };
  });

export const deleteAdminPromotion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: prev } = await context.supabase
      .from("promotions" as never)
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    const { error } = await context.supabase.from("promotions" as never).delete().eq("id", data.id);
    if (error) throw new Error(error.message || "Could not delete promotion.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "promotions",
      action: "delete",
      targetTable: "promotions",
      targetId: data.id,
      summary: `Deleted promotion "${(prev as { title?: string } | null)?.title || data.id}"`,
      previousData: prev,
      nextData: null,
    });
    return { ok: true as const };
  });

export const saveAdminMediaAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      name: z.string().trim().min(1).max(160),
      url: z.string().trim().min(1).max(4000),
      caption: z.string().trim().max(300).default(""),
      alt: z.string().trim().max(300).default(""),
      source: z.string().trim().max(40).default("uploaded"),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: inserted, error } = await context.supabase
      .from("media_assets" as never)
      .insert(data as never)
      .select("id, name, url, caption, alt, source, created_at")
      .single();
    if (error) throw new Error(error.message || "Could not save media asset.");
    const rec = inserted as MediaAssetRecord;
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "media_assets",
      action: "create",
      targetTable: "media_assets",
      targetId: rec.id,
      summary: `Added media asset "${rec.name}"`,
      previousData: null,
      nextData: rec,
    });
    return rec;
  });

export const deleteAdminMediaAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string().uuid().optional(),
      url: z.string().trim().max(4000).optional(),
      storagePath: z.string().trim().max(500).optional(),
      name: z.string().trim().max(200).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);

    let prevRow: Record<string, unknown> | null = null;
    if (data.id) {
      const { data: existing } = await context.supabase
        .from("media_assets" as never)
        .select("*")
        .eq("id", data.id)
        .maybeSingle();
      prevRow = (existing as Record<string, unknown> | null) ?? null;
      const { error } = await context.supabase.from("media_assets" as never).delete().eq("id", data.id);
      if (error) throw new Error(error.message || "Could not delete media asset.");
    } else if (data.url) {
      const { data: existing } = await context.supabase
        .from("media_assets" as never)
        .select("*")
        .eq("url", data.url)
        .maybeSingle();
      prevRow = (existing as Record<string, unknown> | null) ?? null;
      await context.supabase.from("media_assets" as never).delete().eq("url", data.url);
    }

    const storagePath =
      data.storagePath ||
      extractBakeryStoragePath(data.url || (typeof prevRow?.["url"] === "string" ? prevRow["url"] : null));
    if (storagePath) {
      await context.supabase.storage.from("bakery-media").remove([storagePath]);
    }

    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "media_assets",
      action: "delete",
      targetTable: "media_assets",
      targetId: (typeof prevRow?.["id"] === "string" ? prevRow["id"] : data.id) ?? null,
      summary: `Deleted media "${data.name || (typeof prevRow?.["name"] === "string" ? prevRow["name"] : storagePath || "asset")}"`,
      previousData: prevRow,
      nextData: null,
    });

    return { ok: true as const, removedStoragePath: storagePath };
  });

const storefrontOrderSchema = z.object({
  items: z
    .array(z.object({ product_id: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
    .min(1)
    .max(50),
  customerName: z.string().trim().min(1).max(100),
  customerPhone: z.string().trim().min(5).max(40),
  customerEmail: z.string().trim().max(254).optional().default(""),
  fulfillmentType: z.enum(["delivery", "pickup"]),
  deliveryAddress: z.string().trim().max(300).optional().default(""),
  gpsLat: z.number().min(-90).max(90).nullable().optional(),
  gpsLng: z.number().min(-180).max(180).nullable().optional(),
  paymentMethod: z.string().trim().min(1).max(80),
  promoCode: z.string().trim().max(40).optional().default(""),
  note: z.string().trim().max(1000).optional().default(""),
  channel: z.string().trim().max(40).optional().default("online"),
  deliveryFeeRwf: z.number().int().min(0).max(50000).optional().default(2500),
});

export interface StorefrontOrderResult {
  order_id: string;
  order_reference: string;
  subtotal_rwf: number;
  discount_rwf: number;
  delivery_fee_rwf: number;
  total_rwf: number;
  payment_status: string;
  status: string;
}

export const submitStorefrontOrder = createServerFn({ method: "POST" })
  .validator(storefrontOrderSchema)
  .handler(async ({ data }): Promise<StorefrontOrderResult> => {
    const { url, key } = resolvePublicEnv();
    if (!url || !key) {
      throw new Error("Order service is not connected to Supabase yet.");
    }
    const client = publicClient(url, key);
    const { data: result, error } = await client.rpc("submit_storefront_order" as never, {
      p_items: data.items,
      p_customer_name: data.customerName,
      p_customer_phone: data.customerPhone,
      p_customer_email: data.customerEmail,
      p_fulfillment_type: data.fulfillmentType,
      p_delivery_address: data.deliveryAddress,
      p_gps_lat: data.gpsLat ?? null,
      p_gps_lng: data.gpsLng ?? null,
      p_payment_method: data.paymentMethod,
      p_promo_code: data.promoCode,
      p_note: data.note,
      p_channel: data.channel,
      p_delivery_fee_rwf: data.deliveryFeeRwf,
    } as never);

    if (error || !result) {
      throw new Error(error?.message || "Order could not be created. Verify products and delivery information.");
    }

    const parsed = result as StorefrontOrderResult;

    // Trigger non-blocking server admin notification webhook / Resend email if configured
    const resendKey = process.env["RESEND_API_KEY"];
    const webhookUrl = process.env["ORDER_NOTIFY_WEBHOOK_URL"];
    if (resendKey) {
      void fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "The Rolling Pin Orders <orders@therollingpin.rw>",
          to: ["chefericnorman@gmail.com"],
          subject: `New Order ${parsed.order_reference} (${parsed.total_rwf} RWF)`,
          text: `New order ${parsed.order_reference} from ${data.customerName} (${data.customerPhone}). Fulfillment: ${data.fulfillmentType}. Payment: ${data.paymentMethod} (${parsed.payment_status}). Total: ${parsed.total_rwf} RWF.`,
        }),
      }).catch((e) => console.error("[Order Email Notify Error]", e));
    }
    if (webhookUrl) {
      void fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed, customer: data }),
      }).catch((e) => console.error("[Order Webhook Error]", e));
    }

    return parsed;
  });

export const updateAdminOrderManagement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      orderId: z.string().uuid(),
      status: z
        .enum(["pending", "confirmed", "processing", "ready_for_pickup", "out_for_delivery", "completed", "cancelled"])
        .optional(),
      payment_status: z.enum(["pending", "pending_verification", "paid", "failed"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: prev } = await context.supabase
      .from("orders")
      .select("*")
      .eq("id", data.orderId)
      .maybeSingle();
    const patch: Record<string, string> = {};
    if (data.status) patch["status"] = data.status;
    if (data.payment_status) patch["payment_status"] = data.payment_status;
    const { data: updated, error } = await context.supabase
      .from("orders")
      .update(patch as never)
      .eq("id", data.orderId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message || "Could not update order.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "orders",
      action: "update",
      targetTable: "orders",
      targetId: data.orderId,
      summary: `Updated order ${data.orderId.slice(0, 8).toUpperCase()} (${Object.values(patch).join(" · ")})`,
      previousData: prev,
      nextData: updated,
    });
    return { ok: true as const };
  });

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { recordSystemCheckpoint } from "@/lib/rollback.functions";

type SupabaseAuthContext = {
  supabase: import("@supabase/supabase-js").SupabaseClient<Database>;
  userId: string;
};

async function assertAdmin(context: SupabaseAuthContext) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw new Error("Administrator access could not be verified.");
  if (!isAdmin) throw new Error("Forbidden: Administrator role is required.");
}

const orderSchema = z.object({
  items: z
    .array(z.object({ product_id: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
    .min(1)
    .max(50),
  note: z.string().trim().max(1000),
});

export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(orderSchema)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("place_order", {
      p_items: data.items,
      p_note: data.note,
    });
    if (error) throw new Error("Your order could not be placed. Please review the basket and try again.");
    return result as { order_id: string; total_rwf: number };
  });

export interface CustomerDeliveryDetails {
  phone: string;
  address: string;
  neighborhood: string;
  deliveryNote: string;
  preferredFulfillment: "delivery" | "pickup";
}

export interface CustomerReservationSummary {
  id: string;
  type: "table_reservation" | "custom_cake";
  date: string;
  time: string;
  details: string;
  status: string;
  createdAt: string;
}

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileResult, ordersResult, userResult, adminRoleResult] = await Promise.all([
      context.supabase.from("profiles").select("id, display_name").eq("id", context.userId).maybeSingle(),
      context.supabase
        .from("orders")
        .select("id, status, total_rwf, customer_note, created_at, order_items(product_name, quantity, unit_price_rwf, line_total_rwf)")
        .order("created_at", { ascending: false })
        .limit(30),
      context.supabase.auth.getUser(),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    ]);
    if (profileResult.error || ordersResult.error) throw new Error("Your account could not be loaded.");
    const meta = (userResult.data.user?.user_metadata ?? {}) as Record<string, unknown>;
    const delivery: CustomerDeliveryDetails = {
      phone: typeof meta["phone"] === "string" ? meta["phone"] : "",
      address: typeof meta["address"] === "string" ? meta["address"] : "",
      neighborhood: typeof meta["neighborhood"] === "string" ? meta["neighborhood"] : "",
      deliveryNote: typeof meta["deliveryNote"] === "string" ? meta["deliveryNote"] : "",
      preferredFulfillment: meta["preferredFulfillment"] === "pickup" ? "pickup" : "delivery",
    };
    const reservations = Array.isArray(meta["reservations"])
      ? (meta["reservations"] as CustomerReservationSummary[])
      : [];

    return {
      profile: profileResult.data,
      email: userResult.data.user?.email ?? "",
      isAdmin: Boolean(adminRoleResult.data),
      delivery,
      reservations,
      orders: ordersResult.data,
    };
  });

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(40).optional().default(""),
  address: z.string().trim().max(240).optional().default(""),
  neighborhood: z.string().trim().max(120).optional().default(""),
  deliveryNote: z.string().trim().max(400).optional().default(""),
  preferredFulfillment: z.enum(["delivery", "pickup"]).optional().default("delivery"),
});

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateProfileSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.displayName, updated_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (error) throw new Error("Your profile could not be updated.");

    await context.supabase.auth.updateUser({
      data: {
        display_name: data.displayName,
        phone: data.phone,
        address: data.address,
        neighborhood: data.neighborhood,
        deliveryNote: data.deliveryNote,
        preferredFulfillment: data.preferredFulfillment,
      },
    });
    return { ok: true as const };
  });

export const verifyAdminRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) return { isAdmin: false as const };
    return { isAdmin: Boolean(isAdmin) };
  });

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError) throw new Error("Administrator access could not be verified.");
    if (!isAdmin) {
      return {
        isAdmin: false as const,
        orders: [],
        enquiries: [],
        products: [],
        menuItems: [],
        profiles: [],
        orderCount: 0,
        enquiryCount: 0,
        categories: [],
        banners: [],
        promotions: [],
        mediaAssets: [],
      };
    }

    const [orders, enquiries, products, menuItems, profiles, orderCount, enquiryCount, categoriesRes, bannersRes, promosRes, mediaRes] = await Promise.all([
      context.supabase
        .from("orders")
        .select("id, user_id, order_reference, status, payment_status, payment_method, fulfillment_type, delivery_address, gps_lat, gps_lng, subtotal_rwf, delivery_fee_rwf, total_rwf, order_channel, customer_name, customer_phone, customer_email, customer_note, created_at, order_items(product_name, quantity, unit_price_rwf, line_total_rwf)" as never)
        .order("created_at", { ascending: false })
        .limit(80),
      context.supabase
        .from("contact_enquiries")
        .select("id, name, email, phone, subject, message, status, created_at")
        .order("created_at", { ascending: false })
        .limit(80),
      context.supabase
        .from("products")
        .select("id, slug, name, description, category, price_rwf, stock_quantity, image_key, image_url, available, featured, sort_order, created_at" as never)
        .order("sort_order")
        .limit(200),
      context.supabase
        .from("menu_items")
        .select("id, slug, name, description, category, price_rwf, available, sort_order, created_at")
        .order("sort_order")
        .limit(200),
      context.supabase
        .from("profiles")
        .select("id, display_name, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      context.supabase.from("orders").select("id", { count: "exact", head: true }),
      context.supabase.from("contact_enquiries").select("id", { count: "exact", head: true }),
      context.supabase.from("categories" as never).select("id, slug, name, description, image_url, image_key, subcategories, visible, sort_order").order("sort_order"),
      context.supabase.from("banners" as never).select("id, title, subtitle, placement, image_url, image_key, cta_text, cta_to, active, starts_at, ends_at, sort_order").order("sort_order"),
      context.supabase.from("promotions" as never).select("id, slug, title, subtitle, code, discount_percent, badge, placement, promotion_type, target_category, image_url, cta_text, cta_to, active, starts_at, ends_at").order("created_at", { ascending: false }),
      context.supabase.from("media_assets" as never).select("id, name, url, caption, alt, source, created_at").order("created_at", { ascending: false }).limit(120),
    ]);

    if (orders.error || enquiries.error || products.error || menuItems.error || orderCount.error || enquiryCount.error) {
      throw new Error("The administrator overview could not be loaded.");
    }

    return {
      isAdmin: true as const,
      orders: orders.data as unknown as Array<{
        id: string;
        user_id: string | null;
        order_reference: string | null;
        status: string;
        payment_status: string;
        payment_method: string;
        fulfillment_type: string;
        delivery_address: string;
        gps_lat: number | null;
        gps_lng: number | null;
        subtotal_rwf: number;
        delivery_fee_rwf: number;
        total_rwf: number;
        order_channel: string;
        customer_name: string;
        customer_phone: string;
        customer_email: string;
        customer_note: string;
        created_at: string;
        order_items: Array<{
          product_name: string;
          quantity: number;
          unit_price_rwf: number;
          line_total_rwf: number;
        }>;
      }>,
      enquiries: enquiries.data,
      products: products.data as unknown as Array<{
        id: string;
        slug: string;
        name: string;
        description: string;
        category: string;
        price_rwf: number;
        stock_quantity: number;
        image_key: string | null;
        image_url: string | null;
        available: boolean;
        featured: boolean;
        sort_order: number;
        created_at: string;
      }>,
      menuItems: menuItems.data,
      profiles: profiles.data ?? [],
      orderCount: orderCount.count ?? 0,
      enquiryCount: enquiryCount.count ?? 0,
      categories: Array.isArray(categoriesRes.data) ? categoriesRes.data : [],
      banners: Array.isArray(bannersRes.data) ? bannersRes.data : [],
      promotions: Array.isArray(promosRes.data) ? promosRes.data : [],
      mediaAssets: Array.isArray(mediaRes.data) ? mediaRes.data : [],
    };
  });

async function getActorEmail(context: SupabaseAuthContext): Promise<string> {
  const res = await context.supabase.auth.getUser();
  return res.data.user?.email || "administrator";
}

export const updateAdminOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      orderId: z.string().uuid(),
      status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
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
    const { data: updated, error } = await context.supabase
      .from("orders")
      .update({ status: data.status })
      .eq("id", data.orderId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error("Order status could not be updated.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "orders",
      action: "update",
      targetTable: "orders",
      targetId: data.orderId,
      summary: `Set order ${data.orderId.slice(0, 8).toUpperCase()} status to "${data.status}"`,
      previousData: prev,
      nextData: updated,
    });
    return { ok: true as const };
  });

export const updateAdminEnquiryStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      enquiryId: z.string().uuid(),
      status: z.enum(["new", "read", "archived"]),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: prev } = await context.supabase
      .from("contact_enquiries")
      .select("*")
      .eq("id", data.enquiryId)
      .maybeSingle();
    const { data: updated, error } = await context.supabase
      .from("contact_enquiries")
      .update({ status: data.status })
      .eq("id", data.enquiryId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error("Enquiry status could not be updated.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "enquiries",
      action: "update",
      targetTable: "contact_enquiries",
      targetId: data.enquiryId,
      summary: `Marked enquiry "${(prev as { subject?: string } | null)?.subject || data.enquiryId.slice(0, 8)}" as ${data.status}`,
      previousData: prev,
      nextData: updated,
    });
    return { ok: true as const };
  });

export const upsertAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string().uuid().optional(),
      slug: z.string().trim().min(2).max(120),
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().min(2).max(600),
      category: z.string().trim().min(2).max(80),
      price_rwf: z.number().int().min(0),
      stock_quantity: z.number().int().min(0).default(25),
      image_key: z.string().trim().max(80).nullable().optional(),
      image_url: z.string().trim().max(4000).nullable().optional(),
      available: z.boolean().default(true),
      featured: z.boolean().default(false),
      sort_order: z.number().int().default(0),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    if (data.id) {
      const { data: prev } = await context.supabase
        .from("products")
        .select("*")
        .eq("id", data.id)
        .maybeSingle();
      const { data: updated, error } = await context.supabase
        .from("products")
        .update({
          slug: data.slug,
          name: data.name,
          description: data.description,
          category: data.category,
          price_rwf: data.price_rwf,
          stock_quantity: data.stock_quantity,
          image_key: data.image_key ?? null,
          image_url: data.image_url ?? null,
          available: data.available,
          featured: data.featured,
          sort_order: data.sort_order,
        } as never)
        .eq("id", data.id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error("Product could not be updated.");
      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        module: "products",
        action: "update",
        targetTable: "products",
        targetId: data.id,
        summary: `Updated product "${data.name}" (${data.price_rwf} RWF, stock ${data.stock_quantity})`,
        previousData: prev,
        nextData: updated,
      });
      return { ok: true as const };
    }
    const { data: inserted, error } = await context.supabase
      .from("products")
      .insert({
        slug: data.slug,
        name: data.name,
        description: data.description,
        category: data.category,
        price_rwf: data.price_rwf,
        stock_quantity: data.stock_quantity,
        image_key: data.image_key ?? null,
        image_url: data.image_url ?? null,
        available: data.available,
        featured: data.featured,
        sort_order: data.sort_order,
      } as never)
      .select("*")
      .single();
    if (error) throw new Error("Product could not be created.");
    const newId = (inserted as { id?: string } | null)?.id;
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "products",
      action: "create",
      targetTable: "products",
      targetId: newId,
      summary: `Created product "${data.name}" (${data.price_rwf} RWF)`,
      previousData: null,
      nextData: inserted,
    });
    return { ok: true as const, id: newId };
  });

export const deleteAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: prev } = await context.supabase
      .from("products")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    const { error } = await context.supabase.from("products").delete().eq("id", data.id);
    if (error) throw new Error("Product could not be deleted (it may be referenced by an existing order).");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "products",
      action: "delete",
      targetTable: "products",
      targetId: data.id,
      summary: `Deleted product "${(prev as { name?: string } | null)?.name || data.id}"`,
      previousData: prev,
      nextData: null,
    });
    return { ok: true as const };
  });

export const upsertAdminMenuItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string().uuid().optional(),
      slug: z.string().trim().min(2).max(120),
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().min(2).max(600),
      category: z.string().trim().min(2).max(80),
      price_rwf: z.number().int().min(0),
      available: z.boolean().default(true),
      sort_order: z.number().int().default(0),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    if (data.id) {
      const { data: prev } = await context.supabase
        .from("menu_items")
        .select("*")
        .eq("id", data.id)
        .maybeSingle();
      const { data: updated, error } = await context.supabase
        .from("menu_items")
        .update({
          slug: data.slug,
          name: data.name,
          description: data.description,
          category: data.category,
          price_rwf: data.price_rwf,
          available: data.available,
          sort_order: data.sort_order,
        })
        .eq("id", data.id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error("Menu item could not be updated.");
      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        module: "menu_items",
        action: "update",
        targetTable: "menu_items",
        targetId: data.id,
        summary: `Updated menu dish "${data.name}"`,
        previousData: prev,
        nextData: updated,
      });
      return { ok: true as const };
    }
    const { data: inserted, error } = await context.supabase
      .from("menu_items")
      .insert({
        slug: data.slug,
        name: data.name,
        description: data.description,
        category: data.category,
        price_rwf: data.price_rwf,
        available: data.available,
        sort_order: data.sort_order,
      })
      .select("*")
      .single();
    if (error) throw new Error("Menu item could not be created.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "menu_items",
      action: "create",
      targetTable: "menu_items",
      targetId: (inserted as { id?: string } | null)?.id ?? null,
      summary: `Created menu dish "${data.name}"`,
      previousData: null,
      nextData: inserted,
    });
    return { ok: true as const };
  });

export const deleteAdminMenuItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const actorEmail = await getActorEmail(context);
    const { data: prev } = await context.supabase
      .from("menu_items")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    const { error } = await context.supabase.from("menu_items").delete().eq("id", data.id);
    if (error) throw new Error("Menu item could not be deleted.");
    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      module: "menu_items",
      action: "delete",
      targetTable: "menu_items",
      targetId: data.id,
      summary: `Deleted menu dish "${(prev as { name?: string } | null)?.name || data.id}"`,
      previousData: prev,
      nextData: null,
    });
    return { ok: true as const };
  });

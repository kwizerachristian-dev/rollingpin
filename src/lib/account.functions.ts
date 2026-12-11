import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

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
      };
    }

    const [orders, enquiries, products, menuItems, profiles, orderCount, enquiryCount] = await Promise.all([
      context.supabase
        .from("orders")
        .select("id, user_id, status, total_rwf, customer_note, created_at, order_items(product_name, quantity, unit_price_rwf, line_total_rwf)")
        .order("created_at", { ascending: false })
        .limit(60),
      context.supabase
        .from("contact_enquiries")
        .select("id, name, email, phone, subject, message, status, created_at")
        .order("created_at", { ascending: false })
        .limit(60),
      context.supabase
        .from("products")
        .select("id, slug, name, description, category, price_rwf, image_key, available, featured, sort_order, created_at")
        .order("sort_order")
        .limit(150),
      context.supabase
        .from("menu_items")
        .select("id, slug, name, description, category, price_rwf, available, sort_order, created_at")
        .order("sort_order")
        .limit(150),
      context.supabase
        .from("profiles")
        .select("id, display_name, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      context.supabase.from("orders").select("id", { count: "exact", head: true }),
      context.supabase.from("contact_enquiries").select("id", { count: "exact", head: true }),
    ]);

    if (orders.error || enquiries.error || products.error || menuItems.error || orderCount.error || enquiryCount.error) {
      throw new Error("The administrator overview could not be loaded.");
    }

    return {
      isAdmin: true as const,
      orders: orders.data,
      enquiries: enquiries.data,
      products: products.data,
      menuItems: menuItems.data,
      profiles: profiles.data ?? [],
      orderCount: orderCount.count ?? 0,
      enquiryCount: enquiryCount.count ?? 0,
    };
  });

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
    const { error } = await context.supabase
      .from("orders")
      .update({ status: data.status })
      .eq("id", data.orderId);
    if (error) throw new Error("Order status could not be updated.");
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
    const { error } = await context.supabase
      .from("contact_enquiries")
      .update({ status: data.status })
      .eq("id", data.enquiryId);
    if (error) throw new Error("Enquiry status could not be updated.");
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
      image_key: z.string().trim().max(80).nullable().optional(),
      available: z.boolean().default(true),
      featured: z.boolean().default(false),
      sort_order: z.number().int().default(0),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    if (data.id) {
      const { error } = await context.supabase
        .from("products")
        .update({
          slug: data.slug,
          name: data.name,
          description: data.description,
          category: data.category,
          price_rwf: data.price_rwf,
          image_key: data.image_key ?? null,
          available: data.available,
          featured: data.featured,
          sort_order: data.sort_order,
        })
        .eq("id", data.id);
      if (error) throw new Error("Product could not be updated.");
      return { ok: true as const };
    }
    const { error } = await context.supabase.from("products").insert({
      slug: data.slug,
      name: data.name,
      description: data.description,
      category: data.category,
      price_rwf: data.price_rwf,
      image_key: data.image_key ?? null,
      available: data.available,
      featured: data.featured,
      sort_order: data.sort_order,
    });
    if (error) throw new Error("Product could not be created.");
    return { ok: true as const };
  });

export const deleteAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("products").delete().eq("id", data.id);
    if (error) throw new Error("Product could not be deleted (it may be referenced by an existing order).");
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
    if (data.id) {
      const { error } = await context.supabase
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
        .eq("id", data.id);
      if (error) throw new Error("Menu item could not be updated.");
      return { ok: true as const };
    }
    const { error } = await context.supabase.from("menu_items").insert({
      slug: data.slug,
      name: data.name,
      description: data.description,
      category: data.category,
      price_rwf: data.price_rwf,
      available: data.available,
      sort_order: data.sort_order,
    });
    if (error) throw new Error("Menu item could not be created.");
    return { ok: true as const };
  });

export const deleteAdminMenuItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("menu_items").delete().eq("id", data.id);
    if (error) throw new Error("Menu item could not be deleted.");
    return { ok: true as const };
  });

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const orderSchema = z.object({
  items: z.array(z.object({ product_id: z.string().uuid(), quantity: z.number().int().min(1).max(20) })).min(1).max(50),
  note: z.string().trim().max(1000),
});

export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(orderSchema)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("place_order", {
      p_items: data.items,
      p_note: data.note,
    });
    if (error) throw new Error("Your order could not be placed. Please review the basket and try again.");
    return result as { order_id: string; total_rwf: number };
  });

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileResult, ordersResult, userResult] = await Promise.all([
      context.supabase.from("profiles").select("id, display_name").eq("id", context.userId).maybeSingle(),
      context.supabase
        .from("orders")
        .select("id, status, total_rwf, customer_note, created_at, order_items(product_name, quantity, unit_price_rwf, line_total_rwf)")
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase.auth.getUser(),
    ]);
    if (profileResult.error || ordersResult.error) throw new Error("Your account could not be loaded.");
    return {
      profile: profileResult.data,
      email: userResult.data.user?.email ?? "",
      orders: ordersResult.data,
    };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ displayName: z.string().trim().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.displayName, updated_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (error) throw new Error("Your profile could not be updated.");
    return { ok: true as const };
  });

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError) throw new Error("Administrator access could not be verified.");
    if (!isAdmin) return { isAdmin: false as const, orders: [], enquiries: [], orderCount: 0, enquiryCount: 0 };

    const [orders, enquiries, orderCount, enquiryCount] = await Promise.all([
      context.supabase
        .from("orders")
        .select("id, user_id, status, total_rwf, customer_note, created_at, order_items(product_name, quantity, unit_price_rwf, line_total_rwf)")
        .order("created_at", { ascending: false })
        .limit(30),
      context.supabase.from("contact_enquiries").select("id, name, email, phone, subject, message, status, created_at").order("created_at", { ascending: false }).limit(30),
      context.supabase.from("orders").select("id", { count: "exact", head: true }),
      context.supabase.from("contact_enquiries").select("id", { count: "exact", head: true }),
    ]);
    if (orders.error || enquiries.error || orderCount.error || enquiryCount.error) {
      throw new Error("The administrator overview could not be loaded.");
    }
    return {
      isAdmin: true as const,
      orders: orders.data,
      enquiries: enquiries.data,
      orderCount: orderCount.count ?? 0,
      enquiryCount: enquiryCount.count ?? 0,
    };
  });

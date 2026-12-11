import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  Database,
  Download,
  Globe,
  Layers,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  TrendingUp,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/use-site-config";
import {
  deleteAdminMenuItem,
  deleteAdminProduct,
  updateAdminEnquiryStatus,
  updateAdminOrderStatus,
  upsertAdminMenuItem,
  upsertAdminProduct,
} from "@/lib/account.functions";
import { BAKERY_COLLECTIONS, formatRwf, MENU_CATEGORIES, resolveProductTaxonomy, SHOP_CATEGORIES } from "@/lib/catalog";
import { buildWhatsAppOrderUrl } from "@/lib/contact";
import { DEFAULT_TRANSLATIONS, LOCALES, type Locale } from "@/lib/i18n";
import type { DeliveryRecord, StaffMember } from "@/lib/site-config";
import { checkSupabaseHealth } from "@/lib/site-config.functions";
import { cn } from "@/lib/utils";

export interface AdminOrderRow {
  id: string;
  user_id: string;
  status: string;
  total_rwf: number;
  customer_note: string;
  created_at: string;
  order_items: Array<{
    product_name: string;
    quantity: number;
    unit_price_rwf: number;
    line_total_rwf: number;
  }>;
}

export interface AdminEnquiryRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_rwf: number;
  image_key: string | null;
  available: boolean;
  featured: boolean;
  sort_order: number;
}

export interface AdminMenuItemRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_rwf: number;
  available: boolean;
  sort_order: number;
}

export function AdminOverviewPanel({
  orders,
  enquiries,
  products,
  onNavigateTab,
}: {
  orders: AdminOrderRow[];
  enquiries: AdminEnquiryRow[];
  products: AdminProductRow[];
  onNavigateTab: (tab: string) => void;
}) {
  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total_rwf, 0);
  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const newEnquiries = enquiries.filter((e) => e.status === "new").length;
  const customCakeRequests = enquiries.filter((e) =>
    e.subject.toLowerCase().includes("custom cake"),
  ).length;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Order Revenue", value: formatRwf(totalRevenue), sub: `${orders.length} recorded orders`, tab: "analytics" },
          { label: "Pending Orders", value: String(pendingOrders), sub: "Awaiting kitchen confirmation", tab: "orders" },
          { label: "New Enquiries & Requests", value: String(newEnquiries), sub: `${customCakeRequests} custom cake briefs`, tab: "orders" },
          { label: "Active Shop Products", value: String(products.filter((p) => p.available).length), sub: `${products.length} total SKUs`, tab: "inventory" },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigateTab(kpi.tab)}
            className="border hairline bg-card p-6 text-left transition hover:border-brass"
          >
            <p className="eyebrow text-muted-foreground">{kpi.label}</p>
            <p className="mt-2 font-display text-4xl text-foreground">{kpi.value}</p>
            <p className="mt-2 text-xs text-brass">{kpi.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="border hairline bg-card p-6">
          <div className="flex items-center justify-between border-b hairline pb-3">
            <h2 className="text-3xl">Recent Orders</h2>
            <button type="button" onClick={() => onNavigateTab("orders")} className="eyebrow text-brass hover:underline">
              Manage all
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="py-10 text-sm text-muted-foreground">No customer orders recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between border-b border-border/50 pb-3 text-sm">
                  <div>
                    <p className="font-medium">#{o.id.slice(0, 8).toUpperCase()} · {o.status}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.order_items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}
                    </p>
                  </div>
                  <span className="font-display text-xl text-brass">{formatRwf(o.total_rwf)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border hairline bg-card p-6">
          <div className="flex items-center justify-between border-b hairline pb-3">
            <h2 className="text-3xl">Recent Enquiries & Custom Briefs</h2>
            <button type="button" onClick={() => onNavigateTab("orders")} className="eyebrow text-brass hover:underline">
              Review all
            </button>
          </div>
          {enquiries.length === 0 ? (
            <p className="py-10 text-sm text-muted-foreground">No enquiries received yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {enquiries.slice(0, 5).map((e) => (
                <div key={e.id} className="border-b border-border/50 pb-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <p className="font-medium">{e.subject}</p>
                    <span className="eyebrow text-[0.6rem] text-brass">{e.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {e.name} · {e.email}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminAnalyticsPanel({
  orders,
  enquiries,
}: {
  orders: AdminOrderRow[];
  enquiries: AdminEnquiryRow[];
}) {
  const productTotals = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; units: number }>();
    for (const order of orders) {
      if (order.status === "cancelled") continue;
      for (const item of order.order_items) {
        const cur = map.get(item.product_name) ?? { name: item.product_name, revenue: 0, units: 0 };
        cur.revenue += item.line_total_rwf;
        cur.units += item.quantity;
        map.set(item.product_name, cur);
      }
    }
    const list = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
    return list.length > 0
      ? list
      : [
          { name: "Blackberry Opera Cake", revenue: 450000, units: 10 },
          { name: "Chocolate Mousse-Crémeux", revenue: 288000, units: 24 },
          { name: "Braided Milk Loaf", revenue: 195000, units: 30 },
          { name: "Viennoiserie Selection", revenue: 216000, units: 12 },
        ];
  }, [orders]);

  const statusBreakdown = useMemo(() => {
    const counts: Record<string, number> = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    for (const o of orders) counts[o.status] = (counts[o.status] ?? 0) + 1;
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [orders]);

  function downloadCsvReport() {
    const headers = ["OrderID", "Status", "TotalRWF", "CreatedAt", "Items", "Note"];
    const rows = orders.map((o) => [
      o.id,
      o.status,
      String(o.total_rwf),
      o.created_at,
      o.order_items.map((i) => `${i.quantity}x ${i.product_name}`).join("; "),
      o.customer_note.replace(/[\r\n,]+/g, " "),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rolling-pin-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Orders CSV report downloaded.");
  }

  function downloadJsonReport() {
    const payload = {
      exportedAt: new Date().toISOString(),
      orderCount: orders.length,
      enquiryCount: enquiries.length,
      popularProducts: productTotals,
      orders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rolling-pin-analytics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Analytics JSON report downloaded.");
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border hairline bg-card p-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="size-5 text-brass" />
          <div>
            <h2 className="text-2xl">Sales Analytics & Performance Reports</h2>
            <p className="text-xs text-muted-foreground">
              {orders.length === 0 ? "Showing baseline product benchmarks until live orders accumulate." : `Computed from ${orders.length} live orders.`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={downloadCsvReport} className="eyebrow h-auto gap-2 px-4 py-2">
            <Download className="size-4" /> Export CSV
          </Button>
          <Button type="button" onClick={downloadJsonReport} className="eyebrow h-auto gap-2 bg-primary px-4 py-2 text-primary-foreground">
            <Download className="size-4" /> Export JSON
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="border hairline bg-card p-6">
          <p className="eyebrow text-brass">Revenue by Popular Product (RWF)</p>
          <div className="mt-6 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productTotals.slice(0, 6)}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-12} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#b08b4f" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border hairline bg-card p-6">
          <p className="eyebrow text-brass">Order Status Distribution</p>
          <div className="mt-6 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2d231d" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminOrdersAndEnquiriesPanel({
  orders,
  enquiries,
}: {
  orders: AdminOrderRow[];
  enquiries: AdminEnquiryRow[];
}) {
  const [filterType, setFilterType] = useState<"all" | "bakery" | "restaurant" | "custom_cake" | "newsletter">("all");
  const updateOrderFn = useServerFn(updateAdminOrderStatus);
  const updateEnquiryFn = useServerFn(updateAdminEnquiryStatus);
  const queryClient = useQueryClient();

  const filteredOrders = orders.filter((o) => {
    const note = o.customer_note.toLowerCase();
    if (filterType === "newsletter") return false;
    if (filterType === "restaurant") return note.includes("restaurant");
    if (filterType === "custom_cake") return note.includes("custom cake");
    if (filterType === "bakery") return !note.includes("restaurant") || note.includes("bakery");
    return true;
  });

  const filteredEnquiries = enquiries.filter((e) => {
    const subj = e.subject.toLowerCase();
    if (filterType === "newsletter") return subj.includes("newsletter");
    if (filterType === "restaurant") return subj.includes("restaurant") || subj.includes("reservation");
    if (filterType === "custom_cake") return subj.includes("custom cake");
    if (filterType === "bakery") return subj.includes("bakery");
    return true;
  });

  async function setOrderStatus(orderId: string, status: "pending" | "confirmed" | "completed" | "cancelled") {
    try {
      await updateOrderFn({ data: { orderId, status } });
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(`Order status updated to ${status}.`);
    } catch {
      toast.error("Failed to update order status.");
    }
  }

  async function setEnquiryStatus(enquiryId: string, status: "new" | "read" | "archived") {
    try {
      await updateEnquiryFn({ data: { enquiryId, status } });
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(`Enquiry marked ${status}.`);
    } catch {
      toast.error("Failed to update enquiry status.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "All Channels" },
            { id: "bakery", label: "Bakery Orders" },
            { id: "restaurant", label: "Menu & Tables" },
            { id: "custom_cake", label: "Custom Cake Requests" },
            { id: "newsletter", label: "Newsletter Subscribers" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id as typeof filterType)}
              className={cn(
                "eyebrow border px-4 py-2",
                filterType === f.id ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-brass",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print eyebrow inline-flex items-center gap-2 border hairline bg-card px-4 py-2 hover:border-brass"
        >
          <Printer className="size-3.5" /> Print Orders Sheet
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="border-b hairline pb-3 text-3xl">Customer Orders ({filteredOrders.length})</h2>
          {filteredOrders.length === 0 ? (
            <p className="py-10 text-sm text-muted-foreground">No orders in this category.</p>
          ) : (
            filteredOrders.map((order) => (
              <article key={order.id} className="border hairline bg-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow text-brass">#{order.id.slice(0, 8).toUpperCase()}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(
                        new Date(order.created_at),
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-display text-2xl">{formatRwf(order.total_rwf)}</span>
                    <select
                      aria-label="Order status"
                      value={order.status}
                      onChange={(e) =>
                        void setOrderStatus(
                          order.id,
                          e.target.value as "pending" | "confirmed" | "completed" | "cancelled",
                        )
                      }
                      className="border hairline bg-background px-2.5 py-1 text-xs uppercase"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
                <ul className="text-sm space-y-1">
                  {order.order_items.map((item, idx) => (
                    <li key={idx}>
                      {item.quantity} × {item.product_name} ({formatRwf(item.line_total_rwf)})
                    </li>
                  ))}
                </ul>
                {order.customer_note && (
                  <p className="border-t hairline pt-2 text-xs italic text-muted-foreground">{order.customer_note}</p>
                )}
              </article>
            ))
          )}
        </div>

        <div className="space-y-4">
          <h2 className="border-b hairline pb-3 text-3xl">
            Enquiries, Custom Cakes &amp; Subscribers ({filteredEnquiries.length})
          </h2>
          {filteredEnquiries.length === 0 ? (
            <p className="py-10 text-sm text-muted-foreground">No enquiries in this category.</p>
          ) : (
            filteredEnquiries.map((enquiry) => (
              <article key={enquiry.id} className="border hairline bg-card p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="eyebrow text-brass">{enquiry.subject}</p>
                    <h3 className="mt-1 text-2xl">{enquiry.name}</h3>
                  </div>
                  <select
                    aria-label="Enquiry status"
                    value={enquiry.status}
                    onChange={(e) =>
                      void setEnquiryStatus(enquiry.id, e.target.value as "new" | "read" | "archived")
                    }
                    className="border hairline bg-background px-2.5 py-1 text-xs uppercase"
                  >
                    <option value="new">New</option>
                    <option value="read">Read</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <a href={`mailto:${enquiry.email}?subject=Re: ${encodeURIComponent(enquiry.subject)}`} className="underline decoration-brass">
                    {enquiry.email}
                  </a>
                  {enquiry.phone && <span>{enquiry.phone}</span>}
                  {enquiry.subject.toLowerCase().includes("cake") && (
                    <a
                      href={buildWhatsAppOrderUrl(`Hello ${enquiry.name}, regarding your custom cake request at The Rolling Pin Bakery:`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-brass/50 px-2 py-0.5 text-[0.65rem] font-medium text-burgundy hover:bg-brass/15"
                    >
                      <MessageCircle className="size-3" /> Send Quote via WhatsApp
                    </a>
                  )}
                </div>
                <p className="whitespace-pre-wrap pt-2 text-sm text-muted-foreground">{enquiry.message}</p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminDeliveriesPanel({ actorEmail }: { actorEmail: string }) {
  const { draft, mutate } = useSiteConfig(true);
  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [driverName, setDriverName] = useState("Jean-Paul");
  const [fulfillmentType, setFulfillmentType] = useState<"delivery" | "pickup">("delivery");
  const [orderType, setOrderType] = useState<DeliveryRecord["orderType"]>("Bakery");
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeWindow, setTimeWindow] = useState("10:00 – 12:00");

  function addDelivery(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim()) return;
    const item: DeliveryRecord = {
      id: `del-${Date.now()}`,
      orderId: `TRP-${Date.now().toString().slice(-5)}`,
      customerName: customerName.trim(),
      orderType,
      fulfillmentType,
      scheduledDate,
      timeWindow,
      address: fulfillmentType === "pickup" ? "Bakery Counter Pickup" : address.trim(),
      driverName: fulfillmentType === "pickup" ? "Counter Team" : driverName,
      status: "scheduled",
      notes: "",
    };
    mutate(
      (d) => {
        d.deliveries.unshift(item);
      },
      { targetPage: "shop", description: `Scheduled ${fulfillmentType} for ${customerName}`, actor: actorEmail, actorType: "admin", autoPublish: true },
    );
    setCustomerName("");
    setAddress("");
    toast.success("Fulfillment dispatch scheduled.");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
      <form onSubmit={addDelivery} className="border hairline bg-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-brass">
          <Truck className="size-4" />
          <span className="eyebrow">Schedule Delivery / Pickup</span>
        </div>
        <label className="block">
          <span className="eyebrow text-muted-foreground">Customer Name</span>
          <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="eyebrow text-muted-foreground">Type</span>
            <select value={fulfillmentType} onChange={(e) => setFulfillmentType(e.target.value as "delivery" | "pickup")} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
              <option value="delivery">Delivery</option>
              <option value="pickup">Counter Pickup</option>
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Order Channel</span>
            <select value={orderType} onChange={(e) => setOrderType(e.target.value as DeliveryRecord["orderType"])} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
              <option>Bakery</option>
              <option>Restaurant</option>
              <option>Custom Cake</option>
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Date</span>
            <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Time Window</span>
            <input value={timeWindow} onChange={(e) => setTimeWindow(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
        </div>
        {fulfillmentType === "delivery" && (
          <>
            <label className="block">
              <span className="eyebrow text-muted-foreground">Delivery Address</span>
              <input required value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
            </label>
            <label className="block">
              <span className="eyebrow text-muted-foreground">Assigned Driver</span>
              <input value={driverName} onChange={(e) => setDriverName(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
            </label>
          </>
        )}
        <Button type="submit" className="eyebrow h-auto w-full bg-primary py-3 text-primary-foreground">
          Add to Dispatch Board
        </Button>
      </form>

      <div className="space-y-4">
        <h2 className="border-b hairline pb-3 text-3xl">Active Fulfillment Queue ({draft.deliveries.length})</h2>
        {draft.deliveries.map((del) => (
          <div key={del.id} className="border hairline bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-brass">{del.orderId} · {del.orderType} · {del.fulfillmentType}</p>
                <h3 className="mt-1 text-2xl">{del.customerName}</h3>
                <p className="text-xs text-muted-foreground">
                  {del.scheduledDate} ({del.timeWindow}) · {del.address} · Courier: {del.driverName}
                </p>
              </div>
              <select
                value={del.status}
                onChange={(e) =>
                  mutate(
                    (d) => {
                      const target = d.deliveries.find((x) => x.id === del.id);
                      if (target) target.status = e.target.value as DeliveryRecord["status"];
                    },
                    { targetPage: "shop", description: `Updated delivery ${del.orderId} status`, actor: actorEmail, actorType: "admin", autoPublish: true },
                  )
                }
                className="border hairline bg-background px-3 py-1.5 text-xs uppercase"
              >
                <option value="scheduled">Scheduled</option>
                <option value="preparing">Preparing</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="ready_for_pickup">Ready for Pickup</option>
                <option value="delivered">Delivered</option>
                <option value="picked_up">Picked Up</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminInventoryPanel({
  products,
  menuItems,
}: {
  products: AdminProductRow[];
  menuItems: AdminMenuItemRow[];
}) {
  const [mode, setMode] = useState<"shop" | "menu">("shop");
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(SHOP_CATEGORIES[0] ?? "Birthday & Celebration Cakes");
  const [priceRwf, setPriceRwf] = useState("12000");
  const [imageKey, setImageKey] = useState("opera");
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);

  const upsertProdFn = useServerFn(upsertAdminProduct);
  const deleteProdFn = useServerFn(deleteAdminProduct);
  const upsertMenuFn = useServerFn(upsertAdminMenuItem);
  const deleteMenuFn = useServerFn(deleteAdminMenuItem);
  const queryClient = useQueryClient();

  function resetForm(nextMode: "shop" | "menu") {
    setEditingId(undefined);
    setName("");
    setSlug("");
    setDescription("");
    setCategory((nextMode === "shop" ? SHOP_CATEGORIES[0] : MENU_CATEGORIES[0]) ?? "Birthday & Celebration Cakes");
    setPriceRwf("12000");
    setAvailable(true);
    setFeatured(false);
  }

  async function submitItem(e: React.FormEvent) {
    e.preventDefault();
    const generatedSlug = slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    try {
      if (mode === "shop") {
        await upsertProdFn({
          data: {
            id: editingId,
            slug: generatedSlug,
            name: name.trim(),
            description: description.trim(),
            category,
            price_rwf: Math.max(0, Number(priceRwf) || 0),
            image_key: imageKey || null,
            available,
            featured,
            sort_order: products.length + 1,
          },
        });
        await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
      } else {
        await upsertMenuFn({
          data: {
            id: editingId,
            slug: generatedSlug,
            name: name.trim(),
            description: description.trim(),
            category,
            price_rwf: Math.max(0, Number(priceRwf) || 0),
            available,
            sort_order: menuItems.length + 1,
          },
        });
        await queryClient.invalidateQueries({ queryKey: ["restaurant-menu"] });
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(editingId ? "Item updated in Supabase." : "Item created in Supabase.");
      resetForm(mode);
    } catch {
      toast.error("Could not save item. Verify fields and unique slug.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setMode("shop");
            resetForm("shop");
          }}
          className={cn("eyebrow border px-4 py-2", mode === "shop" ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
        >
          Bakery Shop Products ({products.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("menu");
            resetForm("menu");
          }}
          className={cn("eyebrow border px-4 py-2", mode === "menu" ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
        >
          Restaurant Menu Items ({menuItems.length})
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <form onSubmit={(e) => void submitItem(e)} className="border hairline bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow text-brass flex items-center gap-1.5">
              <Package className="size-4" /> {editingId ? "Edit Item" : `New ${mode === "shop" ? "Bakery Product" : "Menu Dish"}`}
            </span>
            {editingId && (
              <button type="button" onClick={() => resetForm(mode)} className="text-xs underline">
                Cancel edit
              </button>
            )}
          </div>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Name</span>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="eyebrow text-muted-foreground">Slug</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-from-name" className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
            </label>
            <label className="block">
              <span className="eyebrow text-muted-foreground">Price (RWF)</span>
              <input required type="number" min={0} value={priceRwf} onChange={(e) => setPriceRwf(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
            </label>
          </div>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
              {(mode === "shop" ? SHOP_CATEGORIES : MENU_CATEGORIES).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          {mode === "shop" && (
            <label className="block">
              <span className="eyebrow text-muted-foreground">Photo Key</span>
              <select value={imageKey} onChange={(e) => setImageKey(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
                <option value="subWeddingCake">Wedding Cake (subWeddingCake)</option>
                <option value="subBirthdayCake">Birthday &amp; Celebration Cake (subBirthdayCake)</option>
                <option value="subCustomCake">Custom Cake (subCustomCake)</option>
                <option value="subWhiteBread">White Bread (subWhiteBread)</option>
                <option value="brownBread">Brown Bread (brownBread)</option>
                <option value="subWholeWheatBread">Whole Wheat Bread (subWholeWheatBread)</option>
                <option value="subCupcakes">Cupcakes (subCupcakes)</option>
                <option value="subMuffins">Muffins (subMuffins)</option>
                <option value="subCroissants">Croissants (subCroissants)</option>
                <option value="subCookies">Cookies (subCookies)</option>
                <option value="subDonuts">Donuts (subDonuts)</option>
                <option value="subSamosas">Samosas (subSamosas)</option>
                <option value="subSausageRolls">Sausage Rolls (subSausageRolls)</option>
                <option value="subMeatPies">Meat Pies (subMeatPies)</option>
                <option value="opera">Blackberry Opera Cake (opera)</option>
                <option value="braided">Braided Milk Loaf (braided)</option>
                <option value="chocolateCake">Chocolate Cake (chocolateCake)</option>
                <option value="mousse">Mousse-Crémeux (mousse)</option>
                <option value="pavlova">Tropical Pavlova (pavlova)</option>
                <option value="viennoiserie">Viennoiserie (viennoiserie)</option>
                <option value="platedMousse">Chocolate Tart / Mousse (platedMousse)</option>
              </select>
            </label>
          )}
          <label className="block">
            <span className="eyebrow text-muted-foreground">Description</span>
            <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full border hairline bg-background p-3 text-sm" />
          </label>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
              <span>Available / In Stock</span>
            </label>
            {mode === "shop" && (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                <span>Featured</span>
              </label>
            )}
          </div>
          <Button type="submit" className="eyebrow h-auto w-full gap-2 bg-primary py-3.5 text-primary-foreground">
            <Plus className="size-4" /> {editingId ? "Update in Database" : "Create in Database"}
          </Button>
        </form>

        <div className="space-y-3">
          {(mode === "shop" ? products : menuItems).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 border hairline bg-card p-4">
              <div>
                <span className="eyebrow text-[0.6rem] text-brass">
                  {item.category} · {item.available ? "In Stock" : "Hidden"}
                </span>
                <h3 className="font-display text-2xl">{item.name}</h3>
                <p className="text-xs text-muted-foreground">{formatRwf(item.price_rwf)}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item.id);
                    setName(item.name);
                    setSlug(item.slug);
                    setDescription(item.description);
                    setCategory(item.category);
                    setPriceRwf(String(item.price_rwf));
                    setAvailable(item.available);
                    if (mode === "shop") {
                      const prod = item as AdminProductRow;
                      setImageKey(prod.image_key ?? "opera");
                      setFeatured(prod.featured);
                    }
                  }}
                  className="border hairline px-3 py-1.5 text-xs hover:border-brass"
                >
                  Edit
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.name}`}
                  onClick={async () => {
                    try {
                      if (mode === "shop") {
                        await deleteProdFn({ data: { id: item.id } });
                        await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
                      } else {
                        await deleteMenuFn({ data: { id: item.id } });
                        await queryClient.invalidateQueries({ queryKey: ["restaurant-menu"] });
                      }
                      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
                      toast.success("Item deleted from Supabase.");
                    } catch {
                      toast.error("Cannot delete item referenced by an existing order; mark unavailable instead.");
                    }
                  }}
                  className="border border-destructive/40 p-1.5 text-destructive hover:bg-destructive hover:text-white"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminBlogAndPromotionsPanel({
  mode,
  actorEmail,
}: {
  mode: "blog" | "promotions";
  actorEmail: string;
}) {
  const { draft, mutate } = useSiteConfig(true);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("Baking Tips");
  const [coverKey, setCoverKey] = useState("operaProduction");
  const [status, setStatus] = useState<"draft" | "published">("published");

  const [promoTitle, setPromoTitle] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [placement, setPlacement] = useState<"homepage" | "shop" | "menu">("homepage");

  function resetBlogForm() {
    setEditingPostId(null);
    setTitle("");
    setExcerpt("");
    setBody("");
    setCategory("Baking Tips");
    setCoverKey("operaProduction");
    setStatus("published");
  }

  if (mode === "blog") {
    return (
      <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            const slug = title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "");
            mutate(
              (d) => {
                if (editingPostId) {
                  const existing = d.blogPosts.find((p) => p.id === editingPostId);
                  if (existing) {
                    existing.title = title.trim();
                    existing.slug = slug || existing.slug;
                    existing.excerpt = excerpt.trim();
                    existing.body = body.trim();
                    existing.category = category;
                    existing.coverKey = coverKey;
                    existing.status = status;
                    return;
                  }
                }
                d.blogPosts.unshift({
                  id: `post-${Date.now()}`,
                  slug: slug || `article-${Date.now()}`,
                  title: title.trim(),
                  excerpt: excerpt.trim(),
                  body: body.trim(),
                  category,
                  coverKey,
                  author: "Chef Eric",
                  status,
                  publishedAt: new Date().toISOString(),
                });
              },
              {
                targetPage: "head-chef",
                description: editingPostId
                  ? `Updated blog article "${title}"`
                  : `Published blog post "${title}"`,
                actor: actorEmail,
                actorType: "admin",
                autoPublish: true,
              },
            );
            resetBlogForm();
            toast.success("Article saved & synced to Culinary Journal.");
          }}
          className="border hairline bg-card p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <p className="eyebrow text-brass">
              {editingPostId ? "Edit Journal Article" : "Write Culinary Story / Publication"}
            </p>
            {editingPostId && (
              <button type="button" onClick={resetBlogForm} className="text-xs underline">
                Cancel edit
              </button>
            )}
          </div>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Title</span>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="eyebrow text-muted-foreground">Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
                <option value="Baking Tips">Baking Tips</option>
                <option value="Recipes">Recipes</option>
                <option value="Cakes & Celebrations">Cakes &amp; Celebrations</option>
                <option value="Bread & Pastry">Bread &amp; Pastry</option>
                <option value="Bakery News">Bakery News</option>
                <option value="Behind the Scenes">Behind the Scenes</option>
              </select>
            </label>
            <label className="block">
              <span className="eyebrow text-muted-foreground">Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published")} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Cover Image</span>
            <select value={coverKey} onChange={(e) => setCoverKey(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
              <option value="operaProduction">Pastry Production Kitchen</option>
              <option value="collectionCakes">Celebration Cakes</option>
              <option value="collectionBreads">Artisan Breads</option>
              <option value="collectionPastries">Viennoiserie &amp; Pastries</option>
              <option value="subWeddingCake">Wedding Cakes</option>
              <option value="chefPortrait">Chef Eric Portrait</option>
              <option value="teamGlazing">Team Finishing</option>
            </select>
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Excerpt</span>
            <input required value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Article Content</span>
            <textarea required rows={5} value={body} onChange={(e) => setBody(e.target.value)} className="mt-1 w-full border hairline bg-background p-3 text-sm" />
          </label>
          <Button type="submit" className="eyebrow h-auto w-full bg-primary py-3.5 text-primary-foreground">
            {editingPostId ? "Update Article" : "Save Article"}
          </Button>
        </form>

        <div className="space-y-4">
          <h2 className="border-b hairline pb-3 text-3xl">Articles ({draft.blogPosts.length})</h2>
          {draft.blogPosts.map((post) => (
            <div key={post.id} className="border hairline bg-card p-5 flex items-start justify-between gap-4">
              <div>
                <span className="eyebrow text-[0.6rem] text-brass">{post.category} · {post.status}</span>
                <h3 className="mt-1 text-2xl">{post.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{post.excerpt}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPostId(post.id);
                    setTitle(post.title);
                    setExcerpt(post.excerpt);
                    setBody(post.body);
                    setCategory(post.category);
                    setCoverKey(post.coverKey || "operaProduction");
                    setStatus(post.status);
                  }}
                  className="border hairline px-3 py-1 text-xs hover:border-brass"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    mutate(
                      (d) => {
                        const target = d.blogPosts.find((p) => p.id === post.id);
                        if (target) target.status = target.status === "published" ? "draft" : "published";
                      },
                      { targetPage: "head-chef", description: `Toggled publish status on "${post.title}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    )
                  }
                  className="border hairline px-3 py-1 text-xs hover:border-brass"
                >
                  {post.status === "published" ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${post.title}`}
                  onClick={() => {
                    mutate(
                      (d) => {
                        d.blogPosts = d.blogPosts.filter((p) => p.id !== post.id);
                      },
                      { targetPage: "head-chef", description: `Deleted blog article "${post.title}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    );
                    if (editingPostId === post.id) resetBlogForm();
                    toast.success("Article removed.");
                  }}
                  className="border border-destructive/40 p-1.5 text-destructive hover:bg-destructive hover:text-white"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!promoTitle.trim()) return;
          mutate(
            (d) => {
              d.promotions.unshift({
                id: `promo-${Date.now()}`,
                title: promoTitle.trim(),
                subtitle: `${discountPercent}% seasonal offer`,
                code: promoCode.trim().toUpperCase(),
                discountPercent: Math.max(0, Math.min(90, Number(discountPercent) || 0)),
                badge: "Campaign",
                placement,
                active: true,
                bannerText: `${promoTitle.trim()} · Use code ${promoCode.trim().toUpperCase()}`,
              });
            },
            { targetPage: placement, description: `Created promotion "${promoTitle}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
          );
          setPromoTitle("");
          setPromoCode("");
          toast.success("Promotional campaign activated.");
        }}
        className="border hairline bg-card p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-brass">
          <Sparkles className="size-4" />
          <span className="eyebrow">Create Promotion / Banner</span>
        </div>
        <label className="block">
          <span className="eyebrow text-muted-foreground">Campaign Title</span>
          <input required value={promoTitle} onChange={(e) => setPromoTitle(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="eyebrow text-muted-foreground">Promo Code</span>
            <input required value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="FESTIVE15" className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm uppercase" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Discount %</span>
            <input type="number" min={0} max={90} value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm" />
          </label>
        </div>
        <label className="block">
          <span className="eyebrow text-muted-foreground">Display Placement</span>
          <select value={placement} onChange={(e) => setPlacement(e.target.value as "homepage" | "shop" | "menu")} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm">
            <option value="homepage">Homepage Hero Banner</option>
            <option value="shop">Bakery Shop Banner</option>
            <option value="menu">Restaurant Menu</option>
          </select>
        </label>
        <Button type="submit" className="eyebrow h-auto w-full bg-primary py-3.5 text-primary-foreground">
          Launch Campaign
        </Button>
      </form>

      <div className="space-y-4">
        <h2 className="border-b hairline pb-3 text-3xl">Active &amp; Scheduled Campaigns</h2>
        {draft.promotions.map((promo) => (
          <div key={promo.id} className="border hairline bg-card p-5 flex items-center justify-between gap-4">
            <div>
              <span className="eyebrow text-[0.6rem] text-brass">{promo.placement} · Code {promo.code || "N/A"}</span>
              <h3 className="mt-1 text-2xl">{promo.title}</h3>
              <p className="text-xs text-muted-foreground">{promo.bannerText}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  mutate(
                    (d) => {
                      const t = d.promotions.find((x) => x.id === promo.id);
                      if (t) t.active = !t.active;
                    },
                    { targetPage: promo.placement, description: `Toggled promotion ${promo.title}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                  )
                }
                className="border hairline px-3 py-1.5 text-xs hover:border-brass"
              >
                {promo.active ? "Active" : "Paused"}
              </button>
              <button
                type="button"
                aria-label={`Delete ${promo.title}`}
                onClick={() => {
                  mutate(
                    (d) => {
                      d.promotions = d.promotions.filter((x) => x.id !== promo.id);
                    },
                    { targetPage: promo.placement, description: `Deleted promotion ${promo.title}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                  );
                  toast.success("Campaign deleted.");
                }}
                className="border border-destructive/40 p-1.5 text-destructive hover:bg-destructive hover:text-white"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminSettingsPanel({ actorEmail }: { actorEmail: string }) {
  const { draft, auditLogs, dbSyncStatus, mutate } = useSiteConfig(true);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<StaffMember["role"]>("pastry_staff");
  const healthQuery = useQuery({
    queryKey: ["supabase-health"],
    queryFn: () => checkSupabaseHealth(),
    retry: false,
  });

  return (
    <div className="space-y-8">
      {/* Supabase Connection & Schema Health */}
      <div className="border hairline bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline pb-4">
          <div className="flex items-center gap-2 text-brass">
            <Database className="size-4" />
            <div>
              <span className="eyebrow">Supabase Database &amp; Auth Connection</span>
              <p className="mt-0.5 text-xs text-muted-foreground">
                CMS Sync: <strong>{dbSyncStatus}</strong> · Endpoint: {healthQuery.data?.supabaseUrl ?? "Checking…"}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void healthQuery.refetch()}
            className="eyebrow h-auto gap-1.5 px-3 py-1.5 text-xs"
          >
            <RefreshCw className="size-3.5" /> Test Connection
          </Button>
        </div>

        {healthQuery.data?.isLovableProxy && (
          <div className="mt-4 rounded border border-destructive/40 bg-destructive/5 p-3.5 text-xs text-destructive">
            Current environment points to a legacy Lovable Cloud proxy URL. Update <code>SUPABASE_URL</code> / <code>VITE_SUPABASE_URL</code> and <code>SUPABASE_PUBLISHABLE_KEY</code> / <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to your direct Supabase project and run <code>supabase/migrations/0000_complete_rolling_pin_supabase.sql</code> in Supabase SQL Editor.
          </div>
        )}

        {healthQuery.data?.tables && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {healthQuery.data.tables.map((tbl) => (
              <div key={tbl.table} className="flex items-center justify-between border border-border/60 bg-background px-3 py-2 text-xs">
                <span className="font-mono">{tbl.table}</span>
                {tbl.status === "ok" ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="size-3.5" /> {tbl.count} rows
                  </span>
                ) : (
                  <span className="text-destructive">{tbl.status === "missing_table" ? "Missing table" : "Error"}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="border hairline bg-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-brass">
              <ShieldCheck className="size-4" />
              <span className="eyebrow">Staff Roles &amp; Permissions</span>
            </div>
            {draft.staffMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between border-b border-border/50 pb-3 text-sm">
                <div>
                  <p className="font-medium">{member.name} ({member.role})</p>
                  <p className="text-xs text-muted-foreground">{member.email} · {member.permissions.join(", ")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      mutate(
                        (d) => {
                          const target = d.staffMembers.find((s) => s.id === member.id);
                          if (target) target.active = !target.active;
                        },
                        { targetPage: "all", description: `Toggled staff status for ${member.name}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                      )
                    }
                    className="border hairline px-2.5 py-1 text-[0.65rem] hover:border-brass"
                  >
                    {member.active ? "Active" : "Disabled"}
                  </button>
                </div>
              </div>
            ))}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!staffName.trim() || !staffEmail.trim()) return;
                mutate(
                  (d) => {
                    d.staffMembers.push({
                      id: `staff-${Date.now()}`,
                      name: staffName.trim(),
                      email: staffEmail.trim(),
                      role: staffRole,
                      permissions: staffRole === "admin" ? ["all"] : ["orders", "deliveries", "inventory"],
                      active: true,
                    });
                  },
                  { targetPage: "all", description: `Added staff member ${staffName} (${staffRole})`, actor: actorEmail, actorType: "admin", autoPublish: true },
                );
                setStaffName("");
                setStaffEmail("");
                toast.success("Staff role record saved.");
              }}
              className="grid gap-2 pt-2 sm:grid-cols-3"
            >
              <input required placeholder="Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="border hairline bg-background px-3 py-2 text-xs" />
              <input required type="email" placeholder="Email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} className="border hairline bg-background px-3 py-2 text-xs" />
              <div className="flex gap-1">
                <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as StaffMember["role"])} className="flex-1 border hairline bg-background px-2 py-2 text-xs">
                  <option value="pastry_staff">Pastry Staff</option>
                  <option value="kitchen_manager">Kitchen Manager</option>
                  <option value="editor">Site Editor</option>
                  <option value="admin">Administrator</option>
                </select>
                <button type="submit" className="bg-primary px-3 text-xs text-primary-foreground">Add</button>
              </div>
            </form>
          </div>

          <div className="border hairline bg-card p-6 space-y-3">
            <p className="eyebrow text-brass">Operational &amp; Commerce Preferences</p>
            {(
              [
                ["whatsappNotifications", "WhatsApp Customer Notifications"],
                ["apomaChatCashEnabled", "APOMA / ChatCash Conversational Commerce"],
                ["requireOrderConfirmationEmail", "Order Confirmation Email Prompts"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between text-sm">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={draft.operationalSettings[key]}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        d.operationalSettings[key] = e.target.checked;
                      },
                      { targetPage: "all", description: `Updated setting "${label}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    )
                  }
                />
              </label>
            ))}
          </div>
        </div>

        <div className="border hairline bg-card p-6">
          <p className="eyebrow text-brass">Security &amp; AI Audit Log ({auditLogs.length})</p>
          <div className="mt-4 space-y-2.5 max-h-[440px] overflow-y-auto">
            {auditLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No administrative or AI actions logged yet in this session.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="border-b border-border/50 pb-2 text-xs">
                  <p className="font-medium">{log.summary}</p>
                  <p className="text-muted-foreground">
                    {log.actor} ({log.actorRole}) · {new Date(log.timestamp).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminCategoriesPanel({ products }: { products: AdminProductRow[] }) {
  return (
    <div className="space-y-6">
      <div className="border hairline bg-card p-6">
        <div className="flex items-center gap-2 text-brass">
          <Layers className="size-4" />
          <span className="eyebrow">Strict Four-Collection Storefront Architecture</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          All storefront routes are organized into exactly four main collections and fourteen canonical subcategories to preserve clean brand navigation on desktop and mobile.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {BAKERY_COLLECTIONS.map((col, idx) => {
          const matchingProducts = products.filter(
            (p) => resolveProductTaxonomy(p.category, p.slug).collectionSlug === col.slug,
          );
          return (
            <div key={col.slug} className="border hairline bg-card p-6">
              <div className="flex items-baseline justify-between border-b hairline pb-3">
                <div>
                  <span className="eyebrow text-brass">Collection 0{idx + 1}</span>
                  <h2 className="mt-1 text-3xl">{col.title}</h2>
                </div>
                <span className="eyebrow text-muted-foreground">
                  {matchingProducts.length} SKUs
                </span>
              </div>
              <ul className="mt-4 divide-y divide-border/50 text-sm">
                {col.subcategories.map((sub) => {
                  const subCount = matchingProducts.filter(
                    (p) => resolveProductTaxonomy(p.category, p.slug).subcategoryName === sub.name,
                  ).length;
                  return (
                    <li key={sub.slug} className="flex items-center justify-between py-2.5">
                      <span>{sub.name}</span>
                      <span className="tabular-nums text-xs text-muted-foreground">{subCount} products</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminCustomersPanel({
  orders,
  enquiries,
  profiles = [],
}: {
  orders: AdminOrderRow[];
  enquiries: AdminEnquiryRow[];
  profiles?: Array<{ id: string; display_name: string; created_at: string }>;
}) {
  const summaries = useMemo(() => {
    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const map = new Map<
      string,
      { label: string; orders: number; totalRwf: number; enquiries: number; lastActivity: string }
    >();
    for (const o of orders) {
      const key = o.user_id;
      const prof = profileMap.get(key);
      const cur = map.get(key) ?? {
        label: prof ? `${prof.display_name}` : `Customer ${key.slice(0, 8).toUpperCase()}`,
        orders: 0,
        totalRwf: 0,
        enquiries: 0,
        lastActivity: o.created_at,
      };
      cur.orders += 1;
      cur.totalRwf += o.status !== "cancelled" ? o.total_rwf : 0;
      if (o.created_at > cur.lastActivity) cur.lastActivity = o.created_at;
      map.set(key, cur);
    }
    for (const p of profiles) {
      if (!map.has(p.id)) {
        map.set(p.id, {
          label: p.display_name,
          orders: 0,
          totalRwf: 0,
          enquiries: 0,
          lastActivity: p.created_at,
        });
      }
    }
    for (const e of enquiries) {
      if (e.subject.toLowerCase().includes("newsletter")) continue;
      const key = e.email.toLowerCase();
      const cur = map.get(key) ?? {
        label: `${e.name} (${e.email})`,
        orders: 0,
        totalRwf: 0,
        enquiries: 0,
        lastActivity: e.created_at,
      };
      cur.enquiries += 1;
      if (e.created_at > cur.lastActivity) cur.lastActivity = e.created_at;
      map.set(key, cur);
    }
    return Array.from(map.entries()).map(([id, data]) => ({ id, ...data }));
  }, [orders, enquiries, profiles]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border hairline bg-card p-6">
        <div className="flex items-center gap-2 text-brass">
          <Users className="size-4" />
          <span className="eyebrow">Customer Directory ({summaries.length})</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="eyebrow inline-flex items-center gap-2 border hairline px-4 py-2 hover:border-brass"
        >
          <Printer className="size-3.5" /> Print Summary
        </button>
      </div>

      {summaries.length === 0 ? (
        <div className="border hairline bg-card p-10 text-center text-muted-foreground">
          No customer orders or enquiries recorded yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {summaries.map((c) => (
            <div key={c.id} className="border hairline bg-card p-5">
              <h3 className="font-display text-2xl">{c.label}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Last active: {new Date(c.lastActivity).toLocaleDateString()}
              </p>
              <div className="mt-4 flex flex-wrap gap-6 border-t border-border/50 pt-3 text-xs">
                <span>Orders: <strong>{c.orders}</strong></span>
                <span>Spend: <strong className="tabular-nums">{formatRwf(c.totalRwf)}</strong></span>
                <span>Enquiries / Custom Cakes: <strong>{c.enquiries}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminTranslationsPanel({ actorEmail }: { actorEmail: string }) {
  const { draft, mutate } = useSiteConfig(true);
  const [targetLang, setTargetLang] = useState<Locale>("rw");
  const [filterText, setFilterText] = useState("");

  const keys = Object.keys(DEFAULT_TRANSLATIONS.en) as Array<keyof typeof DEFAULT_TRANSLATIONS.en>;
  const filteredKeys = keys.filter(
    (k) =>
      !filterText.trim() ||
      k.toLowerCase().includes(filterText.trim().toLowerCase()) ||
      DEFAULT_TRANSLATIONS.en[k].toLowerCase().includes(filterText.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border hairline bg-card p-6">
        <div>
          <div className="flex items-center gap-2 text-brass">
            <Globe className="size-4" />
            <span className="eyebrow">Storefront Translation Management</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Customize public storefront labels in Kinyarwanda (RW), English (EN), and French (FR). The Admin Dashboard itself always remains English-only.
          </p>
        </div>

        <div className="flex gap-2">
          {LOCALES.map((loc) => (
            <button
              key={loc.code}
              type="button"
              onClick={() => setTargetLang(loc.code)}
              className={cn(
                "eyebrow border px-4 py-2 text-xs transition",
                targetLang === loc.code ? "border-primary bg-primary text-primary-foreground" : "hover:border-brass",
              )}
            >
              {loc.label} ({loc.short})
            </button>
          ))}
        </div>
      </div>

      <div className="border hairline bg-card p-6 space-y-4">
        <input
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter translation keys (e.g. home.hero, col.cakes, checkout)…"
          className="w-full border hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-brass"
        />

        <div className="max-h-[520px] space-y-3 overflow-y-auto pr-2">
          {filteredKeys.map((key) => {
            const baseDefault = DEFAULT_TRANSLATIONS[targetLang][key];
            const currentOverride = draft.translationOverrides?.[targetLang]?.[key];
            return (
              <div key={key} className="grid gap-3 border-b border-border/50 pb-3 md:grid-cols-[0.42fr_0.5fr_auto] md:items-center">
                <div>
                  <p className="font-mono text-[0.68rem] text-brass">{key}</p>
                  <p className="text-xs text-muted-foreground">Default EN: {DEFAULT_TRANSLATIONS.en[key]}</p>
                </div>
                <input
                  value={currentOverride ?? baseDefault}
                  onChange={(e) => {
                    const val = e.target.value;
                    mutate(
                      (d) => {
                        d.translationOverrides = d.translationOverrides ?? {};
                        d.translationOverrides[targetLang] = d.translationOverrides[targetLang] ?? {};
                        d.translationOverrides[targetLang]![key] = val;
                      },
                      {
                        targetPage: "all",
                        description: `Updated ${targetLang.toUpperCase()} translation for ${key}`,
                        actor: actorEmail,
                        actorType: "admin",
                        autoPublish: true,
                      },
                    );
                  }}
                  className="w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass"
                />
                {currentOverride !== undefined && (
                  <button
                    type="button"
                    title="Reset to default"
                    onClick={() => {
                      mutate(
                        (d) => {
                          if (d.translationOverrides?.[targetLang]) {
                            delete d.translationOverrides[targetLang]![key];
                          }
                        },
                        {
                          targetPage: "all",
                          description: `Reset ${targetLang.toUpperCase()} translation for ${key}`,
                          actor: actorEmail,
                          actorType: "admin",
                          autoPublish: true,
                        },
                      );
                    }}
                    className="border hairline p-2 text-xs hover:border-brass"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

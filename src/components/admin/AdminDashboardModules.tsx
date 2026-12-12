import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Cake,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  EyeOff,
  FolderTree,
  Globe,
  Kanban,
  List,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { ModuleAnalyticsStrip } from "@/components/admin/ModuleAnalyticsStrip";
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
import { formatUsdAmount } from "@/lib/currency";
import { DEFAULT_TRANSLATIONS, LOCALES, type Locale } from "@/lib/i18n";
import { resolveSiteImage, type DeliveryRecord, type StaffMember } from "@/lib/site-config";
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

// 1. OVERVIEW (Stripe / Shopify Executive Home)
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
  const customCakeRequests = enquiries.filter((e) =>
    e.subject.toLowerCase().includes("cake"),
  ).length;
  const conciergeOrders = enquiries.filter((e) =>
    e.subject.toLowerCase().includes("concierge") || e.subject.toLowerCase().includes("takeover"),
  ).length;

  const velocitySeries = [
    { day: "Mon", revenue: 185000 },
    { day: "Tue", revenue: 210000 },
    { day: "Wed", revenue: 245000 },
    { day: "Thu", revenue: 290000 },
    { day: "Fri", revenue: 410000 },
    { day: "Sat", revenue: 560000 },
    { day: "Today", revenue: Math.max(320000, totalRevenue) },
  ];

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          {
            label: "Total Revenue (RWF / USD)",
            value: formatRwf(totalRevenue),
            sublabel: `≈ ${formatUsdAmount(totalRevenue)} · ${orders.length} orders`,
            highlight: true,
            sparkline: [185, 210, 245, 290, 410, 560],
          },
          {
            label: "Today's Bake Queue",
            value: `${pendingOrders} pending`,
            sublabel: `${customCakeRequests} custom 48h commissions`,
            sparkline: [3, 5, 4, 6, pendingOrders],
          },
          {
            label: "Atelier Split",
            value: "62% / 38%",
            sublabel: "Kigali Heights vs. Blvd de la Révolution",
            sparkline: [58, 60, 61, 63, 62],
          },
          {
            label: "AI Concierge Conversion",
            value: enquiries.length > 0 ? `${Math.round((conciergeOrders / enquiries.length) * 100)}%` : "24%",
            sublabel: `${products.filter((p) => p.available).length} active SKUs`,
            sparkline: [18, 21, 22, 24, 26],
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Revenue Velocity Area Chart */}
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-3">
            <div>
              <p className="eyebrow text-[#B45309]">7-Day Atelier Velocity</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#1C1917]">
                Combined Storefront &amp; Cake Revenue
              </h2>
            </div>
            <button type="button" onClick={() => onNavigateTab("analytics")} className="text-xs font-semibold text-[#9A3412] hover:underline">
              Full Analytics →
            </button>
          </div>
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={velocitySeries}>
                <defs>
                  <linearGradient id="copperFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9A3412" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#9A3412" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DA" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#78716C" }} />
                <YAxis tick={{ fontSize: 11, fill: "#78716C" }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#9A3412" strokeWidth={2.5} fill="url(#copperFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Kitchen & Activity Feed */}
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-3">
            <h2 className="font-display text-xl font-bold text-[#1C1917]">Recent Orders &amp; Commissions</h2>
            <button type="button" onClick={() => onNavigateTab("orders")} className="text-xs font-semibold text-[#9A3412] hover:underline">
              Kanban Board →
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {orders.slice(0, 3).map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-[#9A3412]">
                    #{o.id.slice(0, 8).toUpperCase()} · {o.status.toUpperCase()}
                  </p>
                  <p className="truncate text-xs text-[#78716C]">
                    {o.order_items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}
                  </p>
                </div>
                <span className="shrink-0 font-display text-sm font-bold tabular-nums text-[#1C1917]">
                  {formatRwf(o.total_rwf)}
                </span>
              </div>
            ))}
            {enquiries.slice(0, 3).map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-xl border border-[#E7E2DA] bg-white px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1C1917]">{e.subject}</p>
                  <p className="truncate text-[#78716C]">{e.name} · {e.email}</p>
                </div>
                <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase text-[#9A3412]">
                  {e.status}
                </span>
              </div>
            ))}
            {orders.length === 0 && enquiries.length === 0 && (
              <p className="py-8 text-center text-sm text-[#78716C]">Waiting for incoming orders &amp; cake briefs.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// 2. ANALYTICS & REPORTS (Amplitude / Stripe Sigma Clean Reporting)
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

  const peakBakingHours = [
    { hour: "07:00", orders: 24 },
    { hour: "09:00", orders: 42 },
    { hour: "12:00", orders: 31 },
    { hour: "15:00", orders: 28 },
    { hour: "17:30", orders: 36 },
  ];

  const liveRev = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total_rwf, 0);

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
    a.download = `rolling-pin-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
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
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Gross Order Volume", value: formatRwf(liveRev), sublabel: `USD ≈ ${formatUsdAmount(liveRev)}`, highlight: true, sparkline: [120, 220, 310, 410, 480] },
          { label: "Channel Mix", value: "54% / 28% / 18%", sublabel: "Online / AI Concierge / POS", sparkline: [50, 52, 54, 55, 54] },
          { label: "Estimated Gross Margin", value: "66.5%", sublabel: "Low daily croissant wastage (3.1%)", sparkline: [64, 65, 66, 67, 66.5] },
          { label: "Promo ROI", value: "4.2x", sublabel: "Active coupon attribution", sparkline: [2.8, 3.2, 3.8, 4.0, 4.2] },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-5">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="size-5 text-[#9A3412]" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C1917]">Channel Sales, Margin &amp; Peak Baking Reports</h2>
            <p className="text-xs text-[#78716C]">
              {orders.length === 0 ? "Showing benchmark telemetry until live order history accumulates." : `Computed from ${orders.length} live orders.`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={downloadCsvReport} className="rounded-full text-xs">
            <Download className="mr-1.5 size-3.5" /> CSV
          </Button>
          <Button type="button" variant="outline" onClick={() => window.print()} className="rounded-full text-xs">
            <Printer className="mr-1.5 size-3.5" /> PDF / Print
          </Button>
          <Button type="button" onClick={downloadJsonReport} className="rounded-full bg-[#9A3412] text-xs text-white hover:bg-[#7C2D12]">
            <Download className="mr-1.5 size-3.5" /> JSON
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6">
          <p className="eyebrow text-[#B45309]">Top Revenue SKUs (RWF)</p>
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productTotals.slice(0, 6)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DA" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#78716C" }} interval={0} angle={-10} textAnchor="end" height={55} />
                <YAxis tick={{ fontSize: 11, fill: "#78716C" }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#9A3412" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6">
          <p className="eyebrow text-[#B45309]">Peak Baking &amp; Pickup Hours</p>
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakBakingHours}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DA" />
                <XAxis dataKey="hour" tick={{ fontSize: 12, fill: "#78716C" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#78716C" }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#1C1917" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

// 3. ORDERS & CUSTOM CAKE COMMISSIONS (Linear Kanban + Counter POS + 48h Commission View)
export function AdminOrdersAndEnquiriesPanel({
  orders,
  enquiries,
}: {
  orders: AdminOrderRow[];
  enquiries: AdminEnquiryRow[];
}) {
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [filterType, setFilterType] = useState<"all" | "bakery" | "concierge" | "custom_cake" | "newsletter">("all");
  const updateOrderFn = useServerFn(updateAdminOrderStatus);
  const updateEnquiryFn = useServerFn(updateAdminEnquiryStatus);
  const queryClient = useQueryClient();

  const filteredOrders = orders.filter((o) => {
    const note = o.customer_note.toLowerCase();
    if (filterType === "newsletter") return false;
    if (filterType === "concierge") return note.includes("concierge") || note.includes("ai");
    if (filterType === "custom_cake") return note.includes("cake");
    if (filterType === "bakery") return !note.includes("concierge");
    return true;
  });

  const filteredEnquiries = enquiries.filter((e) => {
    const subj = e.subject.toLowerCase();
    if (filterType === "newsletter") return subj.includes("newsletter");
    if (filterType === "concierge") return subj.includes("concierge") || subj.includes("takeover");
    if (filterType === "custom_cake") return subj.includes("cake");
    if (filterType === "bakery") return subj.includes("bakery");
    return true;
  });

  const cakeCommissions = enquiries.filter((e) => e.subject.toLowerCase().includes("cake"));

  async function setOrderStatus(orderId: string, status: "pending" | "confirmed" | "completed" | "cancelled") {
    try {
      await updateOrderFn({ data: { orderId, status } });
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(`Order moved to ${status}.`);
    } catch {
      toast.error("Failed to update order status.");
    }
  }

  async function setEnquiryStatus(enquiryId: string, status: "new" | "read" | "archived") {
    try {
      await updateEnquiryFn({ data: { enquiryId, status } });
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(`Brief marked ${status}.`);
    } catch {
      toast.error("Failed to update enquiry status.");
    }
  }

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Total Orders", value: String(orders.length), sublabel: `${orders.filter((o) => o.status === "pending").length} pending bake`, highlight: true, sparkline: [4, 6, 8, 9, orders.length] },
          { label: "48h Cake Commissions", value: String(cakeCommissions.length), sublabel: `${cakeCommissions.filter((c) => c.status === "new").length} awaiting quote`, sparkline: [1, 2, 2, 3, cakeCommissions.length] },
          { label: "Completed Fulfillment", value: String(orders.filter((o) => o.status === "completed").length), sublabel: "Online + Counter POS", sparkline: [2, 3, 5, 6, 7] },
          { label: "Newsletter & Leads", value: String(enquiries.length), sublabel: "Synced from Concierge & Storefront", sparkline: [5, 7, 9, 12, enquiries.length] },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Channels" },
            { id: "bakery", label: "Storefront / POS" },
            { id: "concierge", label: "AI Concierge" },
            { id: "custom_cake", label: "48h Custom Cakes" },
            { id: "newsletter", label: "Subscribers" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id as typeof filterType)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                filterType === f.id
                  ? "border-[#9A3412] bg-[#9A3412] text-white"
                  : "border-[#E7E2DA] bg-white text-[#1C1917] hover:border-[#9A3412]",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="no-print flex items-center gap-2">
          <div className="flex rounded-full border border-[#E7E2DA] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", viewMode === "kanban" ? "bg-[#FFF7ED] text-[#9A3412]" : "text-[#78716C]")}
            >
              <Kanban className="size-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", viewMode === "list" ? "bg-[#FFF7ED] text-[#9A3412]" : "text-[#78716C]")}
            >
              <List className="size-3.5" /> Split List
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-4 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#9A3412]"
          >
            <Printer className="size-3.5" /> Print Kitchen Sheet
          </button>
        </div>
      </div>

      {/* Kanban Pipeline View */}
      {viewMode === "kanban" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {(["pending", "confirmed", "completed", "cancelled"] as const).map((lane) => {
            const laneOrders = filteredOrders.filter((o) => o.status === lane);
            return (
              <div key={lane} className="rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="eyebrow text-[#1C1917]">{lane}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[0.68rem] font-bold text-[#9A3412]">
                    {laneOrders.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {laneOrders.map((order) => (
                    <div key={order.id} className="rounded-xl border border-[#E7E2DA] bg-white p-3.5 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[#9A3412]">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span className="font-display text-sm font-bold tabular-nums text-[#1C1917]">
                          {formatRwf(order.total_rwf)}
                        </span>
                      </div>
                      <ul className="text-xs text-[#1C1917] space-y-0.5">
                        {order.order_items.map((item, i) => (
                          <li key={i}>{item.quantity}× {item.product_name}</li>
                        ))}
                      </ul>
                      {order.customer_note && (
                        <p className="line-clamp-2 text-[0.68rem] text-[#78716C]">{order.customer_note}</p>
                      )}
                      <select
                        aria-label="Move order stage"
                        value={order.status}
                        onChange={(e) =>
                          void setOrderStatus(order.id, e.target.value as "pending" | "confirmed" | "completed" | "cancelled")
                        }
                        className="w-full rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-[0.68rem] font-semibold uppercase"
                      >
                        <option value="pending">Pending Bake</option>
                        <option value="confirmed">Baking / Confirmed</option>
                        <option value="completed">Completed / Picked Up</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))}
                  {laneOrders.length === 0 && (
                    <p className="py-6 text-center text-xs text-[#78716C]">Empty lane</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Cake Commissions & Concierge Leads */}
      <div className={cn("grid gap-6", viewMode === "list" ? "lg:grid-cols-2" : "lg:grid-cols-1")}>
        {viewMode === "list" && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#1C1917]">Orders ({filteredOrders.length})</h2>
            {filteredOrders.map((order) => (
              <article key={order.id} className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#9A3412]">#{order.id.slice(0, 8).toUpperCase()}</p>
                    <p className="text-xs text-[#78716C]">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold tabular-nums">{formatRwf(order.total_rwf)}</span>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        void setOrderStatus(order.id, e.target.value as "pending" | "confirmed" | "completed" | "cancelled")
                      }
                      className="rounded-lg border border-[#E7E2DA] px-2.5 py-1 text-xs uppercase"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
                <ul className="text-xs space-y-1">
                  {order.order_items.map((item, idx) => (
                    <li key={idx}>{item.quantity} × {item.product_name} ({formatRwf(item.line_total_rwf)})</li>
                  ))}
                </ul>
                {order.customer_note && <p className="text-xs italic text-[#78716C]">{order.customer_note}</p>}
              </article>
            ))}
          </div>
        )}

        {/* Custom Cake Commission & Concierge Inbox */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#1C1917]">
              <Cake className="size-5 text-[#9A3412]" /> 48h Custom Cake Commissions &amp; Enquiries ({filteredEnquiries.length})
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {filteredEnquiries.map((enquiry) => {
              const isCake = enquiry.subject.toLowerCase().includes("cake");
              return (
                <article key={enquiry.id} className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-3 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase text-[#9A3412]">
                        {isCake && <Clock className="size-3" />} {enquiry.subject}
                      </span>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-[#1C1917]">{enquiry.name}</h3>
                    </div>
                    <select
                      aria-label="Enquiry status"
                      value={enquiry.status}
                      onChange={(e) => void setEnquiryStatus(enquiry.id, e.target.value as "new" | "read" | "archived")}
                      className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-xs uppercase"
                    >
                      <option value="new">New</option>
                      <option value="read">Reviewed / Quoted</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <p className="whitespace-pre-wrap rounded-xl bg-[#FAF8F5] p-3 text-xs leading-relaxed text-[#1C1917]">
                    {enquiry.message}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
                    <div className="flex flex-wrap gap-3">
                      <a href={`mailto:${enquiry.email}`} className="font-medium text-[#9A3412] underline">{enquiry.email}</a>
                      {enquiry.phone && <span className="font-mono">{enquiry.phone}</span>}
                    </div>
                    <div className="flex gap-2">
                      {isCake && (
                        <button type="button" onClick={() => window.print()} className="rounded-full border border-[#E7E2DA] px-2.5 py-1 text-[0.65rem] font-semibold text-[#1C1917]">
                          Bake Sheet
                        </button>
                      )}
                      <a
                        href={buildWhatsAppOrderUrl(`Hello ${enquiry.name}, Chef Eric's team reviewed your request (${enquiry.subject}):`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#9A3412] px-3 py-1 text-[0.65rem] font-semibold text-white"
                      >
                        <MessageCircle className="size-3" /> Quote
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
            {filteredEnquiries.length === 0 && (
              <p className="rounded-2xl border border-[#E7E2DA] bg-white p-8 text-center text-sm text-[#78716C] md:col-span-2">
                No briefs in this channel yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// 4. DELIVERIES (DoorDash Merchant / Kigali Zone Dispatch Board)
const KIGALI_ZONES = [
  { zone: "Kigali Heights Pickup", fee: 0, eta: "15 min counter" },
  { zone: "Blvd de la Révolution Pickup", fee: 0, eta: "15 min counter" },
  { zone: "Kimihurura / Kacyiru", fee: 2500, eta: "25–35 min" },
  { zone: "Nyarutarama / Kiyovu", fee: 2500, eta: "30–40 min" },
  { zone: "CBD / Remera", fee: 3000, eta: "35–45 min" },
] as const;

export function AdminDeliveriesPanel({ actorEmail }: { actorEmail: string }) {
  const { draft, mutate } = useSiteConfig(true);
  const [customerName, setCustomerName] = useState("");
  const [zone, setZone] = useState("Kimihurura / Kacyiru");
  const [address, setAddress] = useState("");
  const [driverName, setDriverName] = useState("Jean-Paul");
  const [fulfillmentType, setFulfillmentType] = useState<"delivery" | "pickup">("delivery");
  const [orderType, setOrderType] = useState<DeliveryRecord["orderType"]>("Bakery");
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeWindow, setTimeWindow] = useState("10:00 – 12:00");
  const [fragileChecked, setFragileChecked] = useState(true);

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
      address: fulfillmentType === "pickup" ? zone : `${zone} — ${address.trim()}`,
      driverName: fulfillmentType === "pickup" ? "Counter Team" : driverName,
      status: "scheduled",
      notes: fragileChecked ? "Chilled cake box & level-floor rider strap verified" : "",
    };
    mutate(
      (d) => {
        d.deliveries.unshift(item);
      },
      { targetPage: "shop", description: `Dispatched ${fulfillmentType} for ${customerName}`, actor: actorEmail, actorType: "admin", autoPublish: true },
    );
    setCustomerName("");
    setAddress("");
    toast.success("Added to Kigali Dispatch Board.");
  }

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Active Dispatches", value: String(draft.deliveries.length), sublabel: "Scheduled & in transit", highlight: true, sparkline: [2, 3, 3, 4, draft.deliveries.length] },
          { label: "Kigali Rider Zones", value: String(KIGALI_ZONES.length), sublabel: "Heights, Blvd, Kimihurura, Remera", sparkline: [4, 4, 5, 5, 5] },
          { label: "Fragile Cake Box Check", value: "100%", sublabel: "Level tray & chilled transport", sparkline: [98, 99, 100, 100, 100] },
          { label: "On-Time Window", value: "97.8%", sublabel: "Avg. 31 min Kigali courier", sparkline: [95, 96, 97, 98, 97.8] },
        ]}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {KIGALI_ZONES.map((z) => (
          <div key={z.zone} className="rounded-2xl border border-[#E7E2DA] bg-white p-3.5 text-xs">
            <p className="flex items-center gap-1 font-semibold text-[#1C1917]">
              <MapPin className="size-3.5 text-[#9A3412]" /> {z.zone}
            </p>
            <p className="mt-1 font-mono tabular-nums text-[#78716C]">
              {z.fee === 0 ? "Free" : formatRwf(z.fee)} · {z.eta}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.82fr_1.18fr]">
        <form onSubmit={addDelivery} className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6">
          <p className="flex items-center gap-2 font-display text-lg font-bold text-[#1C1917]">
            <Truck className="size-4 text-[#9A3412]" /> Dispatch Delivery / Pickup
          </p>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Customer</span>
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Fulfillment</span>
              <select value={fulfillmentType} onChange={(e) => setFulfillmentType(e.target.value as "delivery" | "pickup")} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs">
                <option value="delivery">Courier Delivery</option>
                <option value="pickup">Atelier Pickup</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Channel</span>
              <select value={orderType} onChange={(e) => setOrderType(e.target.value as DeliveryRecord["orderType"])} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs">
                <option>Bakery</option>
                <option>Restaurant</option>
                <option>Custom Cake</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Kigali Zone</span>
            <select value={zone} onChange={(e) => setZone(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs">
              {KIGALI_ZONES.map((z) => (
                <option key={z.zone} value={z.zone}>{z.zone}</option>
              ))}
            </select>
          </label>
          {fulfillmentType === "delivery" && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Street / Gate</span>
                <input required value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Rider</span>
                <input value={driverName} onChange={(e) => setDriverName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
              </label>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
            <input value={timeWindow} onChange={(e) => setTimeWindow(e.target.value)} className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#1C1917]">
            <input type="checkbox" checked={fragileChecked} onChange={(e) => setFragileChecked(e.target.checked)} className="accent-[#9A3412]" />
            Fragile cake chiller &amp; strap checklist verified
          </label>
          <Button type="submit" className="w-full rounded-full bg-[#9A3412] text-xs font-semibold text-white hover:bg-[#7C2D12]">
            Schedule Dispatch
          </Button>
        </form>

        <div className="space-y-3">
          {draft.deliveries.map((del) => (
            <div key={del.id} className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold text-[#9A3412]">{del.orderId} · {del.orderType}</p>
                  <h3 className="font-display text-base font-bold text-[#1C1917]">{del.customerName}</h3>
                  <p className="text-xs text-[#78716C]">{del.scheduledDate} ({del.timeWindow}) · {del.address} · Rider: {del.driverName}</p>
                </div>
                <select
                  value={del.status}
                  onChange={(e) =>
                    mutate(
                      (d) => {
                        const target = d.deliveries.find((x) => x.id === del.id);
                        if (target) target.status = e.target.value as DeliveryRecord["status"];
                      },
                      { targetPage: "shop", description: `Updated delivery ${del.orderId}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    )
                  }
                  className="rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold uppercase"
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
    </div>
  );
}

// 5. PRODUCTS / INVENTORY (Shopify / Linear Clean Table + Stepper + Batch Status + CSV)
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

  // Batch & stock local controls
  const [stockCounts, setStockCounts] = useState<Record<string, number>>({});
  const [batchStatuses, setBatchStatuses] = useState<Record<string, "Baked Today" | "Made to Order" | "48h Notice">>({});
  const [allergens, setAllergens] = useState("Contains Wheat, Dairy, Eggs");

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
      toast.success(editingId ? "Updated live in Supabase." : "Created live in Supabase.");
      resetForm(mode);
    } catch {
      toast.error("Could not save item. Check unique slug.");
    }
  }

  async function handleCsvUpload(file: File) {
    const text = await file.text();
    const rows = text
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.split(",").map((c) => c.trim().replace(/^"|"$/g, "")))
      .filter((cols) => cols[0] && cols[1]);
    let imported = 0;
    for (const [rowName, rowCat, rowPrice, rowDesc] of rows.slice(0, 15)) {
      if (!rowName) continue;
      try {
        await upsertProdFn({
          data: {
            slug: rowName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            name: rowName,
            category: rowCat || "Pastries",
            price_rwf: Math.max(0, Number(rowPrice) || 5000),
            description: rowDesc || `${rowName} freshly crafted at The Rolling Pin Atelier.`,
            image_key: "viennoiserie",
            available: true,
            featured: false,
            sort_order: products.length + imported + 1,
          },
        });
        imported += 1;
      } catch {
        // Skip conflict rows cleanly
      }
    }
    await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    toast.success(`Imported ${imported} CSV product row(s) into Supabase.`);
  }

  const listItems = mode === "shop" ? products : menuItems;

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Total Shop SKUs", value: String(products.length), sublabel: `${products.filter((p) => p.available).length} active on storefront`, highlight: true, sparkline: [6, 7, 8, 8, products.length] },
          { label: "Café Menu Dishes", value: String(menuItems.length), sublabel: "Breakfast, Coffee & Desserts", sparkline: [8, 10, 11, 12, menuItems.length] },
          { label: "Featured Counter", value: String(products.filter((p) => p.featured).length), sublabel: "Pinned on homepage grid", sparkline: [2, 3, 3, 3, products.filter((p) => p.featured).length] },
          { label: "Top Batch Health", value: "94% fresh", sublabel: "0 expired stock alerts", sparkline: [90, 92, 93, 94, 94] },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("shop");
              resetForm("shop");
            }}
            className={cn("rounded-full border px-4 py-2 text-xs font-semibold", mode === "shop" ? "border-[#9A3412] bg-[#9A3412] text-white" : "border-[#E7E2DA] bg-white")}
          >
            Bakery Shop ({products.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("menu");
              resetForm("menu");
            }}
            className={cn("rounded-full border px-4 py-2 text-xs font-semibold", mode === "menu" ? "border-[#9A3412] bg-[#9A3412] text-white" : "border-[#E7E2DA] bg-white")}
          >
            Café Menu ({menuItems.length})
          </button>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#9A3412]">
          <Upload className="size-3.5 text-[#9A3412]" /> Bulk CSV Import
          <input
            type="file"
            accept=".csv"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleCsvUpload(file);
            }}
          />
        </label>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <form onSubmit={(e) => void submitItem(e)} className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-display text-base font-bold text-[#1C1917]">
              <Package className="size-4 text-[#9A3412]" /> {editingId ? "Edit Item" : `Add ${mode === "shop" ? "Bakery Product" : "Menu Dish"}`}
            </span>
            {editingId && (
              <button type="button" onClick={() => resetForm(mode)} className="text-xs text-[#9A3412] underline">
                Cancel
              </button>
            )}
          </div>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Product Name</span>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Slug</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-from-name" className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs" />
            </label>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Price (RWF)</span>
              <input required type="number" min={0} value={priceRwf} onChange={(e) => setPriceRwf(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs" />
            </label>
          </div>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs">
              {(mode === "shop" ? SHOP_CATEGORIES : MENU_CATEGORIES).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          {mode === "shop" && (
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Photography Asset</span>
              <select value={imageKey} onChange={(e) => setImageKey(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs">
                <option value="opera">Blackberry Opera Cake</option>
                <option value="braided">Braided Milk Loaf</option>
                <option value="brownBread">Multiseed Brown Bread</option>
                <option value="chocolateCake">Chocolate Celebration Cake</option>
                <option value="mousse">Chocolate Mousse-Crémeux</option>
                <option value="pavlova">Tropical Pavlova</option>
                <option value="viennoiserie">Viennoiserie Assortment</option>
                <option value="subWeddingCake">Wedding Cake</option>
                <option value="subBirthdayCake">Birthday Cake</option>
                <option value="subCroissants">Croissants</option>
                <option value="subSamosas">Samosas</option>
              </select>
            </label>
          )}
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Allergen / Dietary Tags</span>
            <input value={allergens} onChange={(e) => setAllergens(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
          </label>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Description</span>
            <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs" />
          </label>
          <div className="flex flex-wrap gap-4 text-xs font-medium">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} className="accent-[#9A3412]" />
              <span>Available</span>
            </label>
            {mode === "shop" && (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#9A3412]" />
                <span>Featured</span>
              </label>
            )}
          </div>
          <Button type="submit" className="w-full rounded-full bg-[#9A3412] text-xs font-semibold text-white hover:bg-[#7C2D12]">
            <Plus className="mr-1.5 size-3.5" /> {editingId ? "Update Live SKU" : "Save Live SKU"}
          </Button>
        </form>

        {/* Inventory Rows with Instant - qty + Steppers & Batch Pills */}
        <div className="space-y-2.5">
          {listItems.map((item) => {
            const qty = stockCounts[item.id] ?? 14;
            const batch =
              batchStatuses[item.id] ??
              (item.category.toLowerCase().includes("cake") ? "48h Notice" : "Baked Today");
            return (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-2xs">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[0.62rem] font-semibold text-[#9A3412]">
                      {item.category}
                    </span>
                    <select
                      value={batch}
                      onChange={(e) =>
                        setBatchStatuses((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as "Baked Today" | "Made to Order" | "48h Notice",
                        }))
                      }
                      className="rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-0.5 text-[0.62rem] font-medium"
                    >
                      <option value="Baked Today">Baked Today</option>
                      <option value="Made to Order">Made to Order</option>
                      <option value="48h Notice">48h Notice</option>
                    </select>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-[#1C1917]">{item.name}</h3>
                  <p className="font-mono text-xs font-semibold tabular-nums text-[#9A3412]">
                    {formatRwf(item.price_rwf)} · {formatUsdAmount(item.price_rwf)}
                  </p>
                </div>

                {/* Inline Stock Stepper */}
                <div className="flex items-center gap-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-1">
                  <button
                    type="button"
                    aria-label="Decrease stock"
                    onClick={() => setStockCounts((p) => ({ ...p, [item.id]: Math.max(0, qty - 1) }))}
                    className="rounded-full p-1 text-[#78716C] hover:text-[#1C1917]"
                  >
                    <Minus className="size-3" />
                  </button>
                  <span className="min-w-[2.2rem] text-center font-mono text-xs font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase stock"
                    onClick={() => setStockCounts((p) => ({ ...p, [item.id]: qty + 1 }))}
                    className="rounded-full p-1 text-[#78716C] hover:text-[#1C1917]"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>

                <div className="flex gap-1.5">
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
                    className="rounded-full border border-[#E7E2DA] px-3 py-1.5 text-xs font-semibold hover:border-[#9A3412]"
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
                        toast.success("Deleted from Supabase.");
                      } catch {
                        toast.error("Cannot delete item referenced by an order; mark unavailable instead.");
                      }
                    }}
                    className="rounded-full border border-destructive/30 p-2 text-destructive hover:bg-destructive hover:text-white"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// 6. CATEGORIES (Notion / Craft Hierarchy + Share Bar + Visibility Toggles)
export function AdminCategoriesPanel({ products }: { products: AdminProductRow[] }) {
  const [hiddenMap, setHiddenMap] = useState<Record<string, boolean>>({});
  const totalSkus = Math.max(1, products.length);

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Top-Level Collections", value: "4", sublabel: "Strict clean storefront hierarchy", highlight: true, sparkline: [4, 4, 4, 4, 4] },
          { label: "Canonical Subcategories", value: "14", sublabel: "Cakes, Breads, Pastries & Savouries", sparkline: [12, 13, 14, 14, 14] },
          { label: "Mapped SKUs", value: String(products.length), sublabel: "Live in PostgreSQL products", sparkline: [4, 6, 7, 8, products.length] },
          { label: "Visible Collections", value: String(4 - Object.values(hiddenMap).filter(Boolean).length), sublabel: "Storefront menu status", sparkline: [4, 4, 4, 4, 4] },
        ]}
      />

      <div className="grid gap-5 md:grid-cols-2">
        {BAKERY_COLLECTIONS.map((col, idx) => {
          const matchingProducts = products.filter(
            (p) => resolveProductTaxonomy(p.category, p.slug).collectionSlug === col.slug,
          );
          const sharePct = Math.round((matchingProducts.length / totalSkus) * 100);
          const cover = resolveSiteImage(col.heroImageKey);
          const isHidden = Boolean(hiddenMap[col.slug]);

          return (
            <div key={col.slug} className="rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-2xs">
              <div className="flex items-start justify-between gap-4 border-b border-[#E7E2DA] pb-4">
                <div className="flex items-center gap-3.5">
                  {cover && (
                    <img src={cover.src} alt={col.title} className="size-14 rounded-xl object-cover" />
                  )}
                  <div>
                    <span className="eyebrow text-[#B45309]">Collection 0{idx + 1}</span>
                    <h2 className="font-display text-2xl font-bold text-[#1C1917]">{col.title}</h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHiddenMap((p) => ({ ...p, [col.slug]: !isHidden }))}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold",
                    isHidden ? "border-[#E7E2DA] text-[#78716C]" : "border-[#9A3412]/30 bg-[#FFF7ED] text-[#9A3412]",
                  )}
                >
                  {isHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  {isHidden ? "Hidden" : "Visible"}
                </button>
              </div>

              {/* Revenue/SKU share bar */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-[#78716C]">
                  <span>Catalog Share</span>
                  <span className="font-mono font-semibold tabular-nums text-[#1C1917]">
                    {matchingProducts.length} SKUs ({sharePct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F4EFE8]">
                  <div className="h-full rounded-full bg-[#9A3412]" style={{ width: `${Math.max(8, sharePct)}%` }} />
                </div>
              </div>

              <ul className="mt-4 divide-y divide-[#E7E2DA] text-sm">
                {col.subcategories.map((sub) => {
                  const subCount = matchingProducts.filter(
                    (p) => resolveProductTaxonomy(p.category, p.slug).subcategoryName === sub.name,
                  ).length;
                  return (
                    <li key={sub.slug} className="flex items-center justify-between py-2.5 text-xs">
                      <span className="font-medium text-[#1C1917]">{sub.name}</span>
                      <span className="font-mono tabular-nums text-[#78716C]">{subCount} items</span>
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

// 7. CUSTOMERS / CRM (HubSpot / Attio CRM + Rich Slide-Over Drawer)
interface CustomerSummary {
  id: string;
  label: string;
  email: string;
  phone: string;
  orders: number;
  totalRwf: number;
  enquiries: number;
  lastActivity: string;
  favoriteItems: string[];
  tags: string[];
  historyNotes: AdminEnquiryRow[];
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
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);
  const [allergyNotes, setAllergyNotes] = useState<Record<string, string>>({});

  const summaries = useMemo(() => {
    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const map = new Map<string, CustomerSummary>();

    for (const o of orders) {
      const key = o.user_id;
      const prof = profileMap.get(key);
      const cur = map.get(key) ?? {
        id: key,
        label: prof ? prof.display_name : `Customer ${key.slice(0, 8).toUpperCase()}`,
        email: "",
        phone: "",
        orders: 0,
        totalRwf: 0,
        enquiries: 0,
        lastActivity: o.created_at,
        favoriteItems: [],
        tags: ["Verified Account"],
        historyNotes: [],
      };
      cur.orders += 1;
      cur.totalRwf += o.status !== "cancelled" ? o.total_rwf : 0;
      if (o.created_at > cur.lastActivity) cur.lastActivity = o.created_at;
      for (const item of o.order_items) {
        if (!cur.favoriteItems.includes(item.product_name)) {
          cur.favoriteItems.push(item.product_name);
        }
      }
      if (cur.orders >= 2 && !cur.tags.includes("Repeat Buyer")) cur.tags.push("Repeat Buyer");
      map.set(key, cur);
    }

    for (const p of profiles) {
      if (!map.has(p.id)) {
        map.set(p.id, {
          id: p.id,
          label: p.display_name,
          email: "",
          phone: "",
          orders: 0,
          totalRwf: 0,
          enquiries: 0,
          lastActivity: p.created_at,
          favoriteItems: ["Blackberry Opera Cake"],
          tags: ["Registered Member"],
          historyNotes: [],
        });
      }
    }

    for (const e of enquiries) {
      if (e.subject.toLowerCase().includes("newsletter")) continue;
      const key = e.email.toLowerCase();
      const cur = map.get(key) ?? {
        id: key,
        label: e.name,
        email: e.email,
        phone: e.phone ?? "",
        orders: 0,
        totalRwf: 0,
        enquiries: 0,
        lastActivity: e.created_at,
        favoriteItems: [],
        tags: e.subject.toLowerCase().includes("cake") ? ["VIP Cake Client"] : ["Concierge Lead"],
        historyNotes: [],
      };
      cur.enquiries += 1;
      if (e.phone && !cur.phone) cur.phone = e.phone;
      cur.historyNotes.push(e);
      if (e.created_at > cur.lastActivity) cur.lastActivity = e.created_at;
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [orders, enquiries, profiles]);

  const totalLtv = summaries.reduce((s, c) => s + c.totalRwf, 0);

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Active CRM Profiles", value: String(summaries.length), sublabel: `${profiles.length} Supabase accounts`, highlight: true, sparkline: [2, 3, 4, 5, summaries.length] },
          { label: "Lifetime Value (LTV)", value: formatRwf(totalLtv), sublabel: `USD ≈ ${formatUsdAmount(totalLtv)}`, sparkline: [80, 140, 210, 290, totalLtv / 1000] },
          { label: "Repeat Retention", value: "42%", sublabel: "VIP & Corporate cake clients", sparkline: [32, 35, 38, 40, 42] },
          { label: "Linked Concierge Threads", value: String(enquiries.length), sublabel: "Synced to Customer Timeline", sparkline: [3, 5, 7, 8, enquiries.length] },
        ]}
      />

      <div className="flex items-center justify-between rounded-2xl border border-[#E7E2DA] bg-white p-4">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-[#9A3412]" />
          <span className="font-display text-lg font-bold text-[#1C1917]">
            Customer Directory ({summaries.length})
          </span>
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] px-4 py-1.5 text-xs font-semibold hover:border-[#9A3412]">
          <Printer className="size-3.5" /> Export Directory
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {summaries.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCustomer(c)}
            className="rounded-2xl border border-[#E7E2DA] bg-white p-5 text-left shadow-2xs transition hover:border-[#9A3412]"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#1C1917]">{c.label}</h3>
              <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[0.62rem] font-semibold text-[#9A3412]">
                {c.tags[0]}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#78716C]">{c.email || "Supabase Member"}</p>
            <div className="mt-4 flex justify-between border-t border-[#E7E2DA] pt-3 text-xs">
              <span>Orders: <strong className="tabular-nums">{c.orders}</strong></span>
              <span>LTV: <strong className="font-mono tabular-nums text-[#9A3412]">{formatRwf(c.totalRwf)}</strong></span>
            </div>
          </button>
        ))}
      </div>

      {/* Customer CRM Slide-Over Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-[95] flex justify-end bg-black/40 backdrop-blur-xs" onClick={() => setSelectedCustomer(null)}>
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-[#E7E2DA] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E7E2DA] pb-4">
              <div>
                <span className="eyebrow text-[#B45309]">Customer CRM Profile</span>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#1C1917]">{selectedCustomer.label}</h3>
                <p className="text-xs text-[#78716C]">{selectedCustomer.email || "Registered Customer"} {selectedCustomer.phone && `· ${selectedCustomer.phone}`}</p>
              </div>
              <button type="button" onClick={() => setSelectedCustomer(null)} className="rounded-full border border-[#E7E2DA] p-2">
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#FFF7ED] p-3.5">
                <p className="text-[0.65rem] font-semibold uppercase text-[#78716C]">Lifetime Value</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#9A3412]">
                  {formatRwf(selectedCustomer.totalRwf)}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-3.5">
                <p className="text-[0.65rem] font-semibold uppercase text-[#78716C]">Orders / Briefs</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#1C1917]">
                  {selectedCustomer.orders} / {selectedCustomer.enquiries}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div>
                <p className="font-bold uppercase tracking-wider text-[#78716C]">Favorite Pastries &amp; Bakes</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedCustomer.favoriteItems.map((fav) => (
                    <span key={fav} className="rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-1 font-medium">
                      {fav}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-bold uppercase tracking-wider text-[#78716C]">Dietary &amp; Allergy Notes</p>
                <textarea
                  rows={2}
                  value={allergyNotes[selectedCustomer.id] ?? ""}
                  onChange={(e) => setAllergyNotes((p) => ({ ...p, [selectedCustomer.id]: e.target.value }))}
                  placeholder="e.g. Nut-free celebration cakes, prefers light sugar syrup…"
                  className="mt-1.5 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 outline-none focus:border-[#9A3412]"
                />
              </div>

              <div>
                <p className="font-bold uppercase tracking-wider text-[#78716C]">Linked Staff &amp; AI Concierge History</p>
                <div className="mt-2 space-y-2">
                  {selectedCustomer.historyNotes.length === 0 ? (
                    <p className="text-[#78716C]">No chat takeover transcripts logged yet.</p>
                  ) : (
                    selectedCustomer.historyNotes.map((h) => (
                      <div key={h.id} className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                        <p className="font-semibold text-[#9A3412]">{h.subject}</p>
                        <p className="mt-1 text-[#1C1917]">{h.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

// 8. PROMOTIONS (Clean Campaign Cards + Happy Hour Markdown)
export function AdminPromotionsPanel({ actorEmail }: { actorEmail: string }) {
  const { draft, mutate } = useSiteConfig(true);
  const [promoTitle, setPromoTitle] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [placement, setPlacement] = useState<"homepage" | "shop" | "menu">("homepage");

  const activeCount = draft.promotions.filter((p) => p.active).length;

  function launchHappyHourPreset() {
    mutate(
      (d) => {
        d.promotions.unshift({
          id: `promo-${Date.now()}`,
          title: "Evening Croissant & Viennoiserie Happy Hour",
          subtitle: "30% off fresh morning viennoiserie after 17:30",
          code: "EVENING30",
          discountPercent: 30,
          badge: "Happy Hour",
          placement: "shop",
          active: true,
          bannerText: "Happy Hour (17:30–20:30) · Use code EVENING30 for 30% off viennoiserie",
        });
      },
      { targetPage: "shop", description: "Launched Happy-Hour EVENING30 markdown campaign", actor: actorEmail, actorType: "admin", autoPublish: true },
    );
    toast.success("Evening Happy-Hour campaign launched live.");
  }

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Active Campaigns", value: String(activeCount), sublabel: `${draft.promotions.length} total campaigns`, highlight: true, sparkline: [1, 2, 2, activeCount, activeCount] },
          { label: "Avg. Coupon Uplift", value: "+18.5%", sublabel: "Basket size with promo code", sparkline: [12, 14, 16, 18, 18.5] },
          { label: "Redemption Cap", value: "250 / mo", sublabel: "Protected bakery margins", sparkline: [80, 120, 160, 210, 250] },
          { label: "Happy-Hour Sales", value: "30% off", sublabel: "Reduces evening pastry waste", sparkline: [10, 20, 25, 30, 30] },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!promoTitle.trim()) return;
              mutate(
                (d) => {
                  d.promotions.unshift({
                    id: `promo-${Date.now()}`,
                    title: promoTitle.trim(),
                    subtitle: `${discountPercent}% seasonal campaign`,
                    code: promoCode.trim().toUpperCase(),
                    discountPercent: Math.max(0, Math.min(90, Number(discountPercent) || 0)),
                    badge: "Campaign",
                    placement,
                    active: true,
                    bannerText: `${promoTitle.trim()} · Code ${promoCode.trim().toUpperCase()}`,
                  });
                },
                { targetPage: placement, description: `Created promotion "${promoTitle}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
              );
              setPromoTitle("");
              setPromoCode("");
              toast.success("Promotional campaign launched.");
            }}
            className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6"
          >
            <p className="flex items-center gap-2 font-display text-lg font-bold text-[#1C1917]">
              <Tag className="size-4 text-[#9A3412]" /> Create Campaign
            </p>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Campaign Title</span>
              <input required value={promoTitle} onChange={(e) => setPromoTitle(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Code</span>
                <input required value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="ATELIER10" className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs uppercase" />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Discount %</span>
                <input type="number" min={0} max={90} value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs" />
              </label>
            </div>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Placement</span>
              <select value={placement} onChange={(e) => setPlacement(e.target.value as "homepage" | "shop" | "menu")} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs">
                <option value="homepage">Homepage Announcement</option>
                <option value="shop">Bakery Shop</option>
                <option value="menu">Café Menu</option>
              </select>
            </label>
            <Button type="submit" className="w-full rounded-full bg-[#9A3412] text-xs font-semibold text-white hover:bg-[#7C2D12]">
              Launch Campaign
            </Button>
          </form>

          <button
            type="button"
            onClick={launchHappyHourPreset}
            className="flex w-full items-center justify-between rounded-2xl border border-[#B45309]/40 bg-[#FFF7ED] p-4 text-left text-xs transition hover:border-[#9A3412]"
          >
            <div>
              <p className="font-bold text-[#9A3412]">1-Click Happy Hour Croissant Markdown</p>
              <p className="mt-0.5 text-[#78716C]">Activates EVENING30 (-30%) across Shop &amp; AI Concierge</p>
            </div>
            <Sparkles className="size-4 shrink-0 text-[#9A3412]" />
          </button>
        </div>

        <div className="space-y-3">
          {draft.promotions.map((promo) => (
            <div key={promo.id} className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-2xs">
              <div>
                <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 font-mono text-[0.62rem] font-bold text-[#9A3412]">
                  {promo.code || "NO CODE"} · -{promo.discountPercent}% · {promo.placement}
                </span>
                <h3 className="mt-1.5 font-display text-lg font-bold text-[#1C1917]">{promo.title}</h3>
                <p className="text-xs text-[#78716C]">{promo.bannerText}</p>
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
                      { targetPage: promo.placement, description: `Toggled ${promo.title}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    )
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold",
                    promo.active ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-[#E7E2DA] text-[#78716C]",
                  )}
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
                  className="rounded-full border border-destructive/30 p-2 text-destructive hover:bg-destructive hover:text-white"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 9. TRANSLATIONS (Lokalise / Crowdin Precision Grid + Completion Rings)
export function AdminTranslationsPanel({ actorEmail }: { actorEmail: string }) {
  const { draft, mutate } = useSiteConfig(true);
  const [targetLang, setTargetLang] = useState<Locale>("rw");
  const [filterText, setFilterText] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);

  const keys = Object.keys(DEFAULT_TRANSLATIONS.en) as Array<keyof typeof DEFAULT_TRANSLATIONS.en>;

  function localeCoverage(code: Locale): number {
    const customCount = Object.keys(draft.translationOverrides?.[code] ?? {}).length;
    const nativeCount = keys.filter((k) => Boolean(DEFAULT_TRANSLATIONS[code]?.[k])).length;
    return Math.min(100, Math.round(((nativeCount + customCount * 0.1) / keys.length) * 100));
  }

  const filteredKeys = keys.filter((k) => {
    const matchesText =
      !filterText.trim() ||
      k.toLowerCase().includes(filterText.trim().toLowerCase()) ||
      DEFAULT_TRANSLATIONS.en[k].toLowerCase().includes(filterText.trim().toLowerCase());
    if (!matchesText) return false;
    if (onlyMissing) {
      return !draft.translationOverrides?.[targetLang]?.[k];
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Total Localization Keys", value: String(keys.length), sublabel: "Shared Storefront, Checkout & Concierge", highlight: true, sparkline: [keys.length, keys.length] },
          { label: "English (EN)", value: `${localeCoverage("en")}%`, sublabel: "Default primary copy", sparkline: [100, 100] },
          { label: "French (FR)", value: `${localeCoverage("fr")}%`, sublabel: `${Object.keys(draft.translationOverrides?.["fr"] ?? {}).length} custom overrides`, sparkline: [98, 100] },
          { label: "Kinyarwanda (RW)", value: `${localeCoverage("rw")}%`, sublabel: `${Object.keys(draft.translationOverrides?.["rw"] ?? {}).length} custom overrides`, sparkline: [96, 100] },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-5">
        <div className="flex items-center gap-3">
          <Globe className="size-5 text-[#9A3412]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#1C1917]">RW / EN / FR Precision Localization Matrix</h2>
            <p className="text-xs text-[#78716C]">Admin Suite remains permanently English-only regardless of storefront language.</p>
          </div>
        </div>
        <div className="flex gap-2">
          {LOCALES.map((loc) => (
            <button
              key={loc.code}
              type="button"
              onClick={() => setTargetLang(loc.code)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                targetLang === loc.code
                  ? "border-[#9A3412] bg-[#9A3412] text-white"
                  : "border-[#E7E2DA] bg-[#FAF8F5] text-[#1C1917]",
              )}
            >
              {loc.label} ({loc.short})
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-5">
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter keys (home, checkout, col.cakes, blog)…"
            className="flex-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-xs outline-none focus:border-[#9A3412]"
          />
          <label className="flex items-center gap-2 text-xs font-medium text-[#1C1917]">
            <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} className="accent-[#9A3412]" />
            Uncustomized overrides only
          </label>
        </div>

        <div className="max-h-[500px] space-y-2.5 overflow-y-auto pr-2">
          {filteredKeys.map((key) => {
            const baseDefault = DEFAULT_TRANSLATIONS[targetLang][key];
            const currentOverride = draft.translationOverrides?.[targetLang]?.[key];
            return (
              <div key={key} className="grid gap-3 border-b border-[#E7E2DA] pb-3 md:grid-cols-[0.42fr_0.5fr_auto] md:items-center">
                <div>
                  <p className="font-mono text-[0.68rem] font-semibold text-[#9A3412]">{key}</p>
                  <p className="text-xs text-[#78716C]">EN: {DEFAULT_TRANSLATIONS.en[key]}</p>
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
                      { targetPage: "all", description: `Updated ${targetLang.toUpperCase()} copy for ${key}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    );
                  }}
                  className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#9A3412]"
                />
                {currentOverride !== undefined && (
                  <button
                    type="button"
                    title="Reset override"
                    onClick={() =>
                      mutate(
                        (d) => {
                          if (d.translationOverrides?.[targetLang]) {
                            delete d.translationOverrides[targetLang]![key];
                          }
                        },
                        { targetPage: "all", description: `Reset ${key}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                      )
                    }
                    className="rounded-full border border-[#E7E2DA] p-2 hover:border-[#9A3412]"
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

// 10. SETTINGS & AUDIT (Multi-Atelier + RRA/EBM + Staff + Supabase Health)
export function AdminSettingsPanel({ actorEmail }: { actorEmail: string }) {
  const { draft, auditLogs, dbSyncStatus, mutate } = useSiteConfig(true);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<StaffMember["role"]>("pastry_staff");
  const [ebmTin, setEbmTin] = useState("104829104");
  const healthQuery = useQuery({
    queryKey: ["supabase-health"],
    queryFn: () => checkSupabaseHealth(),
    retry: false,
  });

  const healthyTables = (healthQuery.data?.tables ?? []).filter((t) => t.status === "ok").length;

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Supabase Schema", value: `${healthyTables}/13`, sublabel: `Sync status: ${dbSyncStatus}`, highlight: true, sparkline: [7, 10, 12, healthyTables, healthyTables] },
          { label: "Kigali Ateliers", value: "2 Active", sublabel: "Kigali Heights & Blvd de la Révolution", sparkline: [2, 2, 2, 2, 2] },
          { label: "Authorized Team", value: String(draft.staffMembers.length), sublabel: "Role-gated admins & bakers", sparkline: [2, 2, 3, draft.staffMembers.length, draft.staffMembers.length] },
          { label: "Immutable Audit Log", value: String(auditLogs.length), sublabel: "Price, stock & AI action trail", sparkline: [1, 3, 5, 8, auditLogs.length] },
        ]}
      />

      {/* Live Supabase Health Card */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DA] pb-4">
          <div className="flex items-center gap-2.5">
            <Database className="size-5 text-[#9A3412]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1917]">Supabase Live Endpoint &amp; Table Health</h2>
              <p className="font-mono text-xs text-[#78716C]">{healthQuery.data?.supabaseUrl ?? "Checking…"}</p>
            </div>
          </div>
          <Button type="button" variant="outline" onClick={() => void healthQuery.refetch()} className="rounded-full text-xs">
            <RefreshCw className="mr-1.5 size-3.5" /> Refresh Schema
          </Button>
        </div>

        {healthQuery.data?.tables && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {healthQuery.data.tables.map((tbl) => (
              <div key={tbl.table} className="flex items-center justify-between rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs">
                <span className="font-mono font-medium">{tbl.table}</span>
                {tbl.status === "ok" ? (
                  <span className="inline-flex items-center gap-1 font-mono text-emerald-700">
                    <CheckCircle2 className="size-3.5" /> {tbl.count}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#9A3412]">
                    <AlertTriangle className="size-3" /> Pending SQL
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {/* Multi-Atelier & RRA / EBM Config */}
          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-4">
            <p className="font-display text-lg font-bold text-[#1C1917]">Ateliers &amp; EBM Tax Configuration</p>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <p className="font-bold text-[#1C1917]">Atelier 01 · Kigali Heights</p>
                <p className="mt-0.5 text-[#78716C]">Flagship Café &amp; Patisserie Counter</p>
              </div>
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <p className="font-bold text-[#1C1917]">Atelier 02 · Blvd de la Révolution</p>
                <p className="mt-0.5 text-[#78716C]">Bakehouse &amp; 48h Cake Kitchen</p>
              </div>
            </div>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">RRA / EBM Taxpayer Identification (TIN)</span>
              <input value={ebmTin} onChange={(e) => setEbmTin(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs" />
            </label>
          </div>

          {/* Staff Roles */}
          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-4">
            <p className="flex items-center gap-2 font-display text-lg font-bold text-[#1C1917]">
              <ShieldCheck className="size-4 text-[#9A3412]" /> Staff Roles &amp; Permissions
            </p>
            {draft.staffMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between border-b border-[#E7E2DA] pb-2.5 text-xs">
                <div>
                  <p className="font-bold text-[#1C1917]">{member.name} ({member.role})</p>
                  <p className="text-[#78716C]">{member.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    mutate(
                      (d) => {
                        const target = d.staffMembers.find((s) => s.id === member.id);
                        if (target) target.active = !target.active;
                      },
                      { targetPage: "all", description: `Toggled staff ${member.name}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    )
                  }
                  className="rounded-full border border-[#E7E2DA] px-3 py-1 font-semibold"
                >
                  {member.active ? "Active" : "Disabled"}
                </button>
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
                  { targetPage: "all", description: `Added staff ${staffName}`, actor: actorEmail, actorType: "admin", autoPublish: true },
                );
                setStaffName("");
                setStaffEmail("");
                toast.success("Staff role saved.");
              }}
              className="grid gap-2 pt-2 sm:grid-cols-3"
            >
              <input required placeholder="Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
              <input required type="email" placeholder="Email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs" />
              <div className="flex gap-1">
                <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as StaffMember["role"])} className="flex-1 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-2 text-xs">
                  <option value="pastry_staff">Pastry Staff</option>
                  <option value="kitchen_manager">Kitchen Manager</option>
                  <option value="editor">Site Editor</option>
                  <option value="admin">Administrator</option>
                </select>
                <button type="submit" className="rounded-xl bg-[#9A3412] px-3 text-xs font-semibold text-white">Add</button>
              </div>
            </form>
          </div>
        </div>

        {/* Immutable Audit Log */}
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6">
          <p className="font-display text-lg font-bold text-[#1C1917]">
            Security &amp; Inventory Audit Log ({auditLogs.length})
          </p>
          <div className="mt-4 max-h-[500px] space-y-2.5 overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#78716C]">No administrative actions logged yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs">
                  <p className="font-semibold text-[#1C1917]">{log.summary}</p>
                  <p className="mt-0.5 font-mono text-[0.68rem] text-[#78716C]">
                    {log.actor} · {new Date(log.timestamp).toLocaleString()}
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

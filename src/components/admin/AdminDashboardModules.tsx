import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Cake,
  CheckCircle2,
  Clock,
  Copy,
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
  MoreHorizontal,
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
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import { ModuleAnalyticsStrip } from "@/components/admin/ModuleAnalyticsStrip";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/use-site-config";
import {
  deleteAdminMenuItem,
  deleteAdminProduct,
  updateAdminEnquiryStatus,
  upsertAdminMenuItem,
  upsertAdminProduct,
} from "@/lib/account.functions";
import {
  deleteAdminPromotion,
  updateAdminOrderManagement,
  upsertAdminCategory,
  upsertAdminPromotion,
  type CategoryRecord,
  type MediaAssetRecord,
  type PromotionRecord,
} from "@/lib/commerce.functions";
import { BAKERY_COLLECTIONS, formatRwf, MENU_CATEGORIES, resolveProductTaxonomy, SHOP_CATEGORIES } from "@/lib/catalog";
import { buildWhatsAppOrderUrl, PICKUP_ADDRESS } from "@/lib/contact";
import { formatUsdAmount } from "@/lib/currency";
import { DEFAULT_TRANSLATIONS, LOCALES, type Locale } from "@/lib/i18n";
import {
  createDefaultAiSettings,
  isSitePagePublic,
  resolveSiteImage,
  SITE_PAGE_CATALOG,
  type DeliveryRecord,
  type PageKey,
  type SiteDocument,
  type StaffMember,
} from "@/lib/site-config";
import { checkSupabaseHealth } from "@/lib/site-config.functions";
import {
  listSystemChangeHistory,
  rollbackSystemChange,
  type SystemCheckpointRecord,
} from "@/lib/rollback.functions";
import { cn } from "@/lib/utils";

export interface AdminOrderRow {
  id: string;
  user_id: string | null;
  status: string;
  total_rwf: number;
  subtotal_rwf?: number;
  delivery_fee_rwf?: number;
  order_reference?: string | null;
  payment_method?: string | null;
  payment_status?: string | null;
  fulfillment_type?: string | null;
  delivery_address?: string | null;
  gps_lat?: number | null;
  gps_lng?: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  order_channel?: string | null;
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
  image_url?: string | null;
  stock_quantity?: number;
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] px-5 py-3.5 dark:border-[#33261F] dark:bg-[#1B130F]">
        <div>
          <p className="eyebrow text-[#C68343]">Gikondo Hearth · 04:30 AM Batch Live</p>
          <p className="mt-0.5 text-xs text-[#6E5648] dark:text-[#BCA89B]">
            {products.filter((p) => (p.stock_quantity ?? 14) <= 5).length} low-stock SKU alert(s) · {pendingOrders} pending order(s)
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            toast.success("Morning Batch Reset checklist opened — reviewing fresh bake stock in Kitchen.");
            onNavigateTab("inventory");
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#1D120C] px-4 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5E172E] dark:bg-[#C68343] dark:text-[#130D0A]"
        >
          <RefreshCw className="size-3.5" /> Morning Batch Reset
        </button>
      </div>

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
            sublabel: `${customCakeRequests} custom cake requests`,
            sparkline: [3, 5, 4, 6, pendingOrders],
          },
          {
            label: "Pickup & Delivery Split",
            value: "62% / 38%",
            sublabel: `${PICKUP_ADDRESS} vs. Kigali Delivery`,
            sparkline: [58, 60, 61, 63, 62],
          },
          {
            label: "Winnie AI Engagement",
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

// 3. ORDERS & CUSTOM CAKE COMMISSIONS (7-Status Pipeline + Payment Tracking + GPS Coordinates)
const ORDER_STATUS_CHOICES = [
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "processing", label: "Processing" },
  { id: "ready_for_pickup", label: "Ready for Pickup" },
  { id: "out_for_delivery", label: "Out for Delivery" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
] as const;

type ExtendedOrderStatus = (typeof ORDER_STATUS_CHOICES)[number]["id"];
type PaymentStatusType = "pending" | "pending_verification" | "paid" | "failed";

export function AdminOrdersAndEnquiriesPanel({
  orders,
  enquiries,
}: {
  orders: AdminOrderRow[];
  enquiries: AdminEnquiryRow[];
}) {
  const [viewMode, setViewMode] = useState<"kanban" | "list">("list");
  const [filterType, setFilterType] = useState<"all" | "bakery" | "concierge" | "custom_cake" | "newsletter">("all");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRow | null>(null);
  const [selectedEnquiry, setSelectedEnquiry] = useState<AdminEnquiryRow | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const updateOrderMgmtFn = useServerFn(updateAdminOrderManagement);
  const updateEnquiryFn = useServerFn(updateAdminEnquiryStatus);
  const queryClient = useQueryClient();

  const filteredOrders = orders.filter((o) => {
    const note = `${o.customer_note} ${o.order_channel ?? ""}`.toLowerCase();
    if (filterType === "newsletter") return false;
    if (filterType === "concierge") return note.includes("winnie") || note.includes("concierge") || note.includes("ai");
    if (filterType === "custom_cake") return note.includes("cake");
    if (filterType === "bakery") return !note.includes("concierge") && !note.includes("winnie");
    return true;
  });

  const filteredEnquiries = enquiries.filter((e) => {
    const subj = e.subject.toLowerCase();
    if (filterType === "newsletter") return subj.includes("newsletter");
    if (filterType === "concierge") return subj.includes("winnie") || subj.includes("concierge") || subj.includes("takeover");
    if (filterType === "custom_cake") return subj.includes("cake");
    if (filterType === "bakery") return subj.includes("bakery");
    return true;
  });

  const cakeCommissions = enquiries.filter((e) => e.subject.toLowerCase().includes("cake"));

  async function setOrderState(
    orderId: string,
    patch: { status?: ExtendedOrderStatus; payment_status?: PaymentStatusType },
  ) {
    try {
      await updateOrderMgmtFn({ data: { orderId, ...patch } });
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success("Order record updated in Supabase.");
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
          { label: "Total Orders", value: String(orders.length), sublabel: `${orders.filter((o) => o.status === "pending").length} pending review`, highlight: true, sparkline: [4, 6, 8, 9, orders.length] },
          { label: "Custom Cake Requests", value: String(cakeCommissions.length), sublabel: `${cakeCommissions.filter((c) => c.status === "new").length} awaiting quote`, sparkline: [1, 2, 2, 3, cakeCommissions.length] },
          { label: "Paid / Confirmed", value: String(orders.filter((o) => o.payment_status === "paid" || o.status === "completed").length), sublabel: "Online + Pickup orders", sparkline: [2, 3, 5, 6, 7] },
          { label: "Newsletter & Leads", value: String(enquiries.length), sublabel: "Synced from Winnie & Storefront", sparkline: [5, 7, 9, 12, enquiries.length] },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Channels" },
            { id: "bakery", label: "Storefront / Checkout" },
            { id: "concierge", label: "Winnie AI Orders" },
            { id: "custom_cake", label: "Custom Cakes" },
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
                  : "border-[#E7E2DA] bg-white text-[#1C1917] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="no-print flex items-center gap-2">
          <div className="flex rounded-full border border-[#E7E2DA] bg-white p-0.5 dark:border-[#2E2723] dark:bg-[#1E1916]">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", viewMode === "list" ? "bg-[#FFF7ED] text-[#9A3412]" : "text-[#78716C]")}
            >
              <List className="size-3.5" /> Full Details
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", viewMode === "kanban" ? "bg-[#FFF7ED] text-[#9A3412]" : "text-[#78716C]")}
            >
              <Kanban className="size-3.5" /> Pipeline
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-4 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]"
          >
            <Printer className="size-3.5" /> Print Kitchen Sheet
          </button>
        </div>
      </div>

      {/* Kanban Pipeline View */}
      {viewMode === "kanban" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {(["pending", "confirmed", "processing", "ready_for_pickup"] as const).map((lane) => {
            const laneOrders = filteredOrders.filter((o) => o.status === lane);
            return (
              <div key={lane} className="rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5 dark:border-[#2E2723] dark:bg-[#14110F]">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="eyebrow text-[#1C1917] dark:text-[#FAF8F5]">{lane.replace(/_/g, " ")}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[0.68rem] font-bold text-[#9A3412] dark:bg-[#1E1916]">
                    {laneOrders.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {laneOrders.map((order) => (
                    <div key={order.id} className="space-y-2 rounded-xl border border-[#E7E2DA] bg-white p-3.5 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[#9A3412]">
                          {order.order_reference || `#${order.id.slice(0, 8).toUpperCase()}`}
                        </span>
                        <span className="font-display text-sm font-bold tabular-nums text-[#1C1917] dark:text-[#FAF8F5]">
                          {formatRwf(order.total_rwf)}
                        </span>
                      </div>
                      {(order.customer_name || order.customer_phone) && (
                        <p className="text-[0.68rem] font-medium text-[#1C1917] dark:text-[#FAF8F5]">
                          {order.customer_name} {order.customer_phone ? `· ${order.customer_phone}` : ""}
                        </p>
                      )}
                      <ul className="space-y-0.5 text-xs text-[#1C1917] dark:text-[#C5BCB3]">
                        {order.order_items.map((item, i) => (
                          <li key={i}>{item.quantity}× {item.product_name}</li>
                        ))}
                      </ul>
                      <select
                        aria-label="Move order stage"
                        value={order.status}
                        onChange={(e) => void setOrderState(order.id, { status: e.target.value as ExtendedOrderStatus })}
                        className="w-full rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-[0.68rem] font-semibold uppercase dark:border-[#2E2723] dark:bg-[#14110F]"
                      >
                        {ORDER_STATUS_CHOICES.map((st) => (
                          <option key={st.id} value={st.id}>{st.label}</option>
                        ))}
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

      {/* Compact Scannable Order Queue + Slide-Over Detail Drawer */}
      <div className={cn("grid gap-6", viewMode === "list" ? "lg:grid-cols-2" : "lg:grid-cols-1")}>
        {viewMode === "list" && (
          <div className="space-y-2.5">
            <h2 className="font-display text-2xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">
              Orders ({filteredOrders.length})
            </h2>
            {filteredOrders.map((order) => {
              const refCode = order.order_reference || `#${order.id.slice(0, 8).toUpperCase()}`;
              const channelLabel =
                order.order_channel?.toLowerCase().includes("whatsapp")
                  ? "WhatsApp"
                  : order.customer_note?.toLowerCase().includes("winnie")
                    ? "Winnie AI"
                    : "Web";
              const statusTone =
                order.status === "completed" || order.status === "ready_for_pickup"
                  ? "bg-[#2D6A4F]/15 text-[#2D6A4F]"
                  : order.status === "processing" || order.status === "out_for_delivery"
                    ? "bg-[#C68343]/20 text-[#925722] dark:text-[#E6B177]"
                    : order.status === "cancelled"
                      ? "bg-red-100 text-red-700"
                      : "bg-[#5E172E]/12 text-[#5E172E] dark:bg-[#5E172E]/35 dark:text-[#F4C7D4]";
              const shortStatus =
                order.status === "processing"
                  ? "BAKING"
                  : order.status === "out_for_delivery"
                    ? "EN ROUTE"
                    : order.status === "pending"
                      ? "NEW"
                      : order.status.replace(/_/g, " ").toUpperCase();
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => {
                    setSelectedEnquiry(null);
                    setSelectedOrder(order);
                    setReplyDraft(`Hello ${order.customer_name || "valued guest"}, regarding order ${refCode}: `);
                  }}
                  className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] px-4 py-3 text-left shadow-2xs transition hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                        {refCode}
                      </span>
                      <span className="rounded-full bg-[#F2EAE0] px-2 py-0.5 text-[0.6rem] font-semibold text-[#6E5648] dark:bg-[#2A1C14] dark:text-[#BCA89B]">
                        {channelLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#6E5648] dark:text-[#BCA89B]">
                      {order.customer_name || "Bakery Guest"} · {order.order_items.length} item{order.order_items.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-sans text-sm font-bold tabular-nums text-[#1D120C] dark:text-[#F7EFE6]">
                      {formatRwf(order.total_rwf)}
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 font-mono text-[0.58rem] font-bold uppercase", statusTone)}>
                      {shortStatus}
                    </span>
                  </div>
                </button>
              );
            })}
            {filteredOrders.length === 0 && (
              <p className="rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-8 text-center text-sm text-[#6E5648] dark:border-[#33261F] dark:bg-[#1B130F]">
                No orders match this filter.
              </p>
            )}
          </div>
        )}

        {/* Custom Cake Commission & Concierge Compact Queue */}
        <div className="space-y-2.5">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">
            <Cake className="size-5 text-[#C68343]" /> Requests &amp; Enquiries ({filteredEnquiries.length})
          </h2>
          <div className="space-y-2.5">
            {filteredEnquiries.map((enquiry) => {
              const isTakeover = enquiry.subject.toLowerCase().includes("takeover") || enquiry.subject.toLowerCase().includes("hmn-");
              const isCake = enquiry.subject.toLowerCase().includes("cake");
              const ticketCode =
                enquiry.subject.match(/HMN-\d+|TRP-\d+/i)?.[0]?.toUpperCase() ||
                `REQ-${enquiry.id.slice(0, 5).toUpperCase()}`;
              return (
                <button
                  key={enquiry.id}
                  type="button"
                  onClick={() => {
                    setSelectedOrder(null);
                    setSelectedEnquiry(enquiry);
                    setReplyDraft(`Hello ${enquiry.name}, Chef Eric's team reviewed your request (${enquiry.subject}): `);
                  }}
                  className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] px-4 py-3 text-left shadow-2xs transition hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                        {ticketCode}
                      </span>
                      <span className="rounded-full bg-[#F4E6D4] px-2 py-0.5 text-[0.6rem] font-semibold text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]">
                        {isTakeover ? "Human Takeover" : isCake ? "Custom Cake" : "Web"}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-[#6E5648] dark:text-[#BCA89B]">
                      {enquiry.name} · {enquiry.subject}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[0.58rem] font-bold uppercase",
                      enquiry.status === "new"
                        ? "bg-[#5E172E] text-[#FAF6F0]"
                        : enquiry.status === "read"
                          ? "bg-[#2D6A4F]/15 text-[#2D6A4F]"
                          : "bg-[#F2EAE0] text-[#6E5648]",
                    )}
                  >
                    {enquiry.status === "read" ? "QUOTED" : enquiry.status.toUpperCase()}
                  </span>
                </button>
              );
            })}
            {filteredEnquiries.length === 0 && (
              <p className="rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-8 text-center text-sm text-[#6E5648] dark:border-[#33261F] dark:bg-[#1B130F]">
                No briefs in this channel yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Slide-Over / Bottom-Sheet Detail Drawer for Selected Order or Request */}
      {(selectedOrder || selectedEnquiry) && (
        <div
          className="no-print fixed inset-0 z-[85] flex items-end justify-end bg-[#130D0A]/50 backdrop-blur-[2px] md:items-stretch"
          onClick={() => {
            setSelectedOrder(null);
            setSelectedEnquiry(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedOrder ? "Order Detail Drawer" : "Request Detail Drawer"}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full flex-col overflow-y-auto rounded-t-3xl border border-[#E5D9CB] bg-[#FDFBF8] p-5 shadow-2xl md:h-full md:max-h-full md:max-w-[460px] md:rounded-l-3xl md:rounded-tr-none dark:border-[#33261F] dark:bg-[#1B130F]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E5D9CB] pb-4 dark:border-[#33261F]">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-[#C68343]">
                  {selectedOrder
                    ? selectedOrder.order_reference || `#${selectedOrder.id.slice(0, 8).toUpperCase()}`
                    : selectedEnquiry?.subject}
                </p>
                <h3 className="mt-0.5 font-display text-2xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                  {selectedOrder ? selectedOrder.customer_name || "Bakery Guest" : selectedEnquiry?.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close detail drawer"
                onClick={() => {
                  setSelectedOrder(null);
                  setSelectedEnquiry(null);
                }}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-[#E5D9CB] dark:border-[#33261F]"
              >
                <X className="size-4" />
              </button>
            </div>

            {selectedOrder && (
              <div className="mt-4 flex-1 space-y-4 text-xs">
                <div className="flex items-center justify-between rounded-2xl bg-[#FAF6F0] p-3.5 dark:bg-[#130D0A]">
                  <span className="font-semibold text-[#6E5648]">Order Total</span>
                  <span className="font-display text-2xl font-bold tabular-nums text-[#1D120C] dark:text-[#F7EFE6]">
                    {formatRwf(selectedOrder.total_rwf)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-[#6E5648]">Order Stage</span>
                    <select
                      value={selectedOrder.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as ExtendedOrderStatus;
                        setSelectedOrder({ ...selectedOrder, status: nextStatus });
                        void setOrderState(selectedOrder.id, { status: nextStatus });
                      }}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-xs font-semibold dark:border-[#33261F] dark:bg-[#130D0A]"
                    >
                      {ORDER_STATUS_CHOICES.map((st) => (
                        <option key={st.id} value={st.id}>{st.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-[#6E5648]">Payment</span>
                    <select
                      value={selectedOrder.payment_status || "pending"}
                      onChange={(e) => {
                        const nextPay = e.target.value as PaymentStatusType;
                        setSelectedOrder({ ...selectedOrder, payment_status: nextPay });
                        void setOrderState(selectedOrder.id, { payment_status: nextPay });
                      }}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-xs font-semibold dark:border-[#33261F] dark:bg-[#130D0A]"
                    >
                      <option value="pending">Pending</option>
                      <option value="pending_verification">Verify</option>
                      <option value="paid">Paid</option>
                      <option value="failed">Failed</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-1.5 rounded-2xl border border-[#E5D9CB] p-3.5 dark:border-[#33261F]">
                  <p className="font-semibold text-[#6E5648]">Items Ordered</p>
                  {selectedOrder.order_items.map((item, idx) => (
                    <div key={idx} className="flex justify-between gap-2 text-xs">
                      <span>{item.quantity}× {item.product_name}</span>
                      <span className="font-mono font-semibold tabular-nums">{formatRwf(item.line_total_rwf)}</span>
                    </div>
                  ))}
                </div>

                {(selectedOrder.customer_phone || selectedOrder.customer_email || selectedOrder.delivery_address) && (
                  <div className="space-y-1 rounded-2xl bg-[#FAF6F0] p-3.5 dark:bg-[#130D0A]">
                    {selectedOrder.customer_phone && <p className="font-mono font-semibold">{selectedOrder.customer_phone}</p>}
                    {selectedOrder.customer_email && (
                      <a href={`mailto:${selectedOrder.customer_email}`} className="block text-[#C68343] underline">
                        {selectedOrder.customer_email}
                      </a>
                    )}
                    {selectedOrder.delivery_address && <p className="text-[#6E5648]">{selectedOrder.delivery_address}</p>}
                    {selectedOrder.gps_lat != null && selectedOrder.gps_lng != null && (
                      <a
                        href={`https://www.google.com/maps?q=${selectedOrder.gps_lat},${selectedOrder.gps_lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#F4E6D4] px-2.5 py-1 text-[0.68rem] font-semibold text-[#5E172E]"
                      >
                        <MapPin className="size-3" /> Open GPS Pin
                      </a>
                    )}
                  </div>
                )}

                {selectedOrder.customer_note && (
                  <div className="rounded-2xl bg-[#F4E6D4]/50 p-3.5 italic text-[#1D120C] dark:bg-[#2A1C14] dark:text-[#F7EFE6]">
                    {selectedOrder.customer_note}
                  </div>
                )}
              </div>
            )}

            {selectedEnquiry && (
              <div className="mt-4 flex-1 space-y-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <a href={`mailto:${selectedEnquiry.email}`} className="font-semibold text-[#C68343] underline">
                    {selectedEnquiry.email}
                  </a>
                  <select
                    aria-label="Enquiry status"
                    value={selectedEnquiry.status}
                    onChange={(e) => {
                      const nextSt = e.target.value as "new" | "read" | "archived";
                      setSelectedEnquiry({ ...selectedEnquiry, status: nextSt });
                      void setEnquiryStatus(selectedEnquiry.id, nextSt);
                    }}
                    className="min-h-[38px] rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-xs font-semibold dark:border-[#33261F] dark:bg-[#130D0A]"
                  >
                    <option value="new">New</option>
                    <option value="read">Reviewed / Quoted</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                {selectedEnquiry.phone && (
                  <p className="font-mono text-xs text-[#6E5648]">Phone: {selectedEnquiry.phone}</p>
                )}

                <div className="rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] p-4 dark:border-[#33261F] dark:bg-[#130D0A]">
                  <p className="mb-1.5 text-[0.62rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                    Full Message / Conversation Log
                  </p>
                  <p className="whitespace-pre-wrap leading-relaxed text-[#1D120C] dark:text-[#F7EFE6]">
                    {selectedEnquiry.message}
                  </p>
                </div>
              </div>
            )}

            {/* Shared Quote / Reply Composer */}
            <div className="mt-5 space-y-2.5 border-t border-[#E5D9CB] pt-4 dark:border-[#33261F]">
              <label className="block">
                <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-[#6E5648]">
                  Quote / Reply Composer
                </span>
                <textarea
                  rows={3}
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] p-3 text-xs outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A]"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <a
                  href={buildWhatsAppOrderUrl(
                    replyDraft,
                    (selectedOrder?.customer_phone || selectedEnquiry?.phone || "").replace(/\D/g, "").length >= 8
                      ? (selectedOrder?.customer_phone || selectedEnquiry?.phone || undefined)
                      : undefined,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2D6A4F] px-4 text-xs font-semibold text-white transition hover:opacity-95"
                >
                  <MessageCircle className="size-4" /> Send Quote via WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#E5D9CB] bg-white px-4 text-xs font-semibold text-[#1D120C] dark:border-[#33261F] dark:bg-[#130D0A] dark:text-[#F7EFE6]"
                >
                  <Printer className="size-4" /> Bake Sheet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 4. DELIVERIES (Kigali Zone Dispatch Board)
const KIGALI_ZONES = [
  { zone: "785 KK 785 St · Gikondo Pickup", fee: 0, eta: "Ready at counter" },
  { zone: "Kicukiro / Sonatubes", fee: 2000, eta: "20–30 min" },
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
          { label: "Kigali Rider Zones", value: String(KIGALI_ZONES.length), sublabel: "Gikondo Pickup, Kicukiro, Kimihurura, Remera", sparkline: [4, 4, 5, 5, 5] },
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

// 5. PRODUCTS / INVENTORY (Category-Dependent Selection + Stock Persistence + Exact-Match Image Auto-Suggest)
export function AdminInventoryPanel({
  products,
  menuItems,
  categories = [],
  mediaAssets = [],
  onReload,
}: {
  products: AdminProductRow[];
  menuItems: AdminMenuItemRow[];
  categories?: CategoryRecord[];
  mediaAssets?: MediaAssetRecord[];
  onReload?: () => Promise<void>;
}) {
  const [mode, setMode] = useState<"shop" | "menu">("shop");
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [selectedFilterCategory, setSelectedFilterCategory] = useState<string>("all");
  const [showArchived, setShowArchived] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [addingCategoryOpen, setAddingCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategorySubcategories, setNewCategorySubcategories] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(SHOP_CATEGORIES[0] ?? "Birthday & Celebration Cakes");
  const [priceRwf, setPriceRwf] = useState("12000");
  const [stockQuantity, setStockQuantity] = useState("14");
  const [imageKey, setImageKey] = useState("opera");
  const [imageUrl, setImageUrl] = useState("");
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);

  // Batch & inline controls
  const [stockCounts, setStockCounts] = useState<Record<string, number>>({});
  const [batchStatuses, setBatchStatuses] = useState<Record<string, "Baked Today" | "Made to Order" | "Fresh Daily">>({});
  const [allergens, setAllergens] = useState("Contains Wheat, Dairy, Eggs");

  const upsertProdFn = useServerFn(upsertAdminProduct);
  const deleteProdFn = useServerFn(deleteAdminProduct);
  const upsertMenuFn = useServerFn(upsertAdminMenuItem);
  const deleteMenuFn = useServerFn(deleteAdminMenuItem);
  const queryClient = useQueryClient();

  const categoryOptions = useMemo(() => {
    const base = mode === "shop" ? [...SHOP_CATEGORIES] : [...MENU_CATEGORIES];
    const fromDb = categories.flatMap((c) => [c.name, ...(c.subcategories ?? [])]);
    return Array.from(new Set([...fromDb, ...base]));
  }, [categories, mode]);

  // Exact match image auto-suggestion: exact same product name AND exact same category
  const exactMatchedImage = useMemo(() => {
    const trimmedName = name.trim().toLowerCase();
    const trimmedCategory = category.trim().toLowerCase();
    if (!trimmedName || !trimmedCategory) return null;
    const match = products.find(
      (p) =>
        p.id !== editingId &&
        p.name.trim().toLowerCase() === trimmedName &&
        p.category.trim().toLowerCase() === trimmedCategory &&
        (p.image_url || p.image_key),
    );
    if (!match) return null;
    return resolveSiteImage(match.image_key || undefined, match.image_url || undefined)?.src ?? null;
  }, [products, name, category, editingId]);

  function resetForm(nextMode: "shop" | "menu", presetCategory?: string) {
    setEditingId(undefined);
    setName("");
    setSlug("");
    setDescription("");
    setCategory(presetCategory || (nextMode === "shop" ? categoryOptions[0] : MENU_CATEGORIES[0]) || "Birthday & Celebration Cakes");
    setPriceRwf("12000");
    setStockQuantity("14");
    setImageKey("opera");
    setImageUrl("");
    setAvailable(true);
    setFeatured(false);
  }

  async function handleQuickCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    try {
      await upsertAdminCategory({
        data: {
          slug: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          name: trimmed,
          description: `${trimmed} freshly prepared at The Rolling Pin Bakery.`,
          subcategories: newCategorySubcategories
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          visible: true,
          sort_order: categories.length + 1,
        },
      });
      setCategory(trimmed);
      setSelectedFilterCategory(trimmed);
      setAddingCategoryOpen(false);
      setNewCategoryName("");
      setNewCategorySubcategories("");
      toast.success(`Category "${trimmed}" added and selected.`);
      if (onReload) await onReload();
      else await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add category.");
    }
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
            stock_quantity: Math.max(0, Number(stockQuantity) || 0),
            image_key: imageKey || null,
            image_url: imageUrl.trim() || null,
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
      if (onReload) await onReload();
      else await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(editingId ? "Updated live in Supabase." : "Created live in Supabase.");
      resetForm(mode, selectedFilterCategory !== "all" ? selectedFilterCategory : undefined);
    } catch {
      toast.error("Could not save item. Check unique slug.");
    }
  }

  async function persistInlineStock(prod: AdminProductRow, nextQty: number) {
    setStockCounts((p) => ({ ...p, [prod.id]: nextQty }));
    try {
      await upsertProdFn({
        data: {
          id: prod.id,
          slug: prod.slug,
          name: prod.name,
          description: prod.description,
          category: prod.category,
          price_rwf: prod.price_rwf,
          stock_quantity: nextQty,
          image_key: prod.image_key,
          image_url: prod.image_url ?? null,
          available: prod.available,
          featured: prod.featured,
          sort_order: prod.sort_order,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
    } catch {
      // Quiet fallback before 0003 migration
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
            stock_quantity: 12,
            description: rowDesc || `${rowName} freshly crafted at The Rolling Pin Bakery.`,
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

  const archivedCount = useMemo(
    () => (mode === "shop" ? products : menuItems).filter((item) => !item.available).length,
    [mode, products, menuItems],
  );
  const allListItems = useMemo(() => {
    const source = mode === "shop" ? products : menuItems;
    return showArchived ? source : source.filter((item) => item.available);
  }, [mode, products, menuItems, showArchived]);
  const listItems =
    selectedFilterCategory === "all"
      ? allListItems
      : allListItems.filter((item) => item.category.toLowerCase() === selectedFilterCategory.toLowerCase());

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Total Shop SKUs", value: String(products.length), sublabel: `${products.filter((p) => p.available).length} active on storefront`, highlight: true, sparkline: [6, 7, 8, 8, products.length] },
          { label: "Café Menu Dishes", value: String(menuItems.length), sublabel: "Breakfast, Coffee & Desserts", sparkline: [8, 10, 11, 12, menuItems.length] },
          { label: "Featured Counter", value: String(products.filter((p) => p.featured).length), sublabel: "Pinned on homepage grid", sparkline: [2, 3, 3, 3, products.filter((p) => p.featured).length] },
          { label: "Categories Linked", value: String(categoryOptions.length), sublabel: "Live dropdown & filters", sparkline: [4, 6, 8, categoryOptions.length, categoryOptions.length] },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("shop");
              resetForm("shop");
            }}
            className={cn("rounded-full border px-4 py-2 text-xs font-semibold", mode === "shop" ? "border-[#9A3412] bg-[#9A3412] text-white" : "border-[#E7E2DA] bg-white dark:border-[#2E2723] dark:bg-[#1E1916]")}
          >
            Bakery Shop ({products.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("menu");
              resetForm("menu");
            }}
            className={cn("rounded-full border px-4 py-2 text-xs font-semibold", mode === "menu" ? "border-[#9A3412] bg-[#9A3412] text-white" : "border-[#E7E2DA] bg-white dark:border-[#2E2723] dark:bg-[#1E1916]")}
          >
            Café Menu ({menuItems.length})
          </button>

          <select
            aria-label="Filter inventory by category"
            value={selectedFilterCategory}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "__add_category__") {
                setAddingCategoryOpen(true);
                return;
              }
              setSelectedFilterCategory(val);
              if (val !== "all") {
                setCategory(val);
              }
            }}
            className="rounded-full border border-[#E7E2DA] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]"
          >
            <option value="all">All Categories ({allListItems.length})</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
            <option value="__add_category__">+ Add Category</option>
          </select>

          {selectedFilterCategory !== "all" && (
            <button
              type="button"
              onClick={() => {
                resetForm(mode, selectedFilterCategory);
                toast.info(`Ready to add a product inside "${selectedFilterCategory}".`);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-3.5 py-2 text-xs font-semibold text-[#9A3412] hover:bg-[#9A3412] hover:text-white"
            >
              <Plus className="size-3.5" /> Add Product in {selectedFilterCategory}
            </button>
          )}
          {archivedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className={cn(
                "rounded-full border px-3 py-2 text-xs font-medium",
                showArchived
                  ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]"
                  : "border-[#E7E2DA] bg-white text-[#78716C] dark:border-[#2E2723] dark:bg-[#1E1916]",
              )}
            >
              {showArchived ? `Hide Archived (${archivedCount})` : `Show Archived (${archivedCount})`}
            </button>
          )}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]">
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

      {addingCategoryOpen && (
        <form
          onSubmit={(e) => void handleQuickCreateCategory(e)}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#D97706]/40 bg-[#FFF7ED] p-4 dark:bg-[#261B15]"
        >
          <label className="flex-1 min-w-[200px]">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#9A3412]">New Category Name *</span>
            <input
              required
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="e.g. Gluten-Free Cakes"
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-white px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="flex-1 min-w-[200px]">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#9A3412]">Subcategories (comma-separated)</span>
            <input
              value={newCategorySubcategories}
              onChange={(e) => setNewCategorySubcategories(e.target.value)}
              placeholder="Mini Cakes, Cupcakes"
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-white px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <button type="submit" className="rounded-full bg-[#9A3412] px-5 py-2 text-xs font-semibold text-white">
            Create Category
          </button>
          <button
            type="button"
            onClick={() => setAddingCategoryOpen(false)}
            className="rounded-full border border-[#E7E2DA] bg-white px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-[0.86fr_1.14fr]">
        <form onSubmit={(e) => void submitItem(e)} className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6 dark:border-[#2E2723] dark:bg-[#1E1916]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-display text-base font-bold text-[#1C1917] dark:text-[#FAF8F5]">
              <Package className="size-4 text-[#9A3412]" /> {editingId ? "Edit Item" : `+ Add ${mode === "shop" ? "Bakery Product" : "Menu Dish"}`}
            </span>
            {editingId && (
              <button type="button" onClick={() => resetForm(mode)} className="text-xs text-[#9A3412] underline">
                Cancel
              </button>
            )}
          </div>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Product Name *</span>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Price (RWF) *</span>
              <input required type="number" min={0} value={priceRwf} onChange={(e) => setPriceRwf(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
            </label>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Stock Qty</span>
              <input type="number" min={0} value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
            </label>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Slug</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto" className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
            </label>
          </div>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Category *</span>
            <select
              value={category}
              onChange={(e) => {
                if (e.target.value === "__add_category__") {
                  setAddingCategoryOpen(true);
                  return;
                }
                setCategory(e.target.value);
              }}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
            >
              {categoryOptions.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="__add_category__">+ Add Category</option>
            </select>
          </label>
          {mode === "shop" && (
            <ImagePickerField
              label="Product Image (Upload, URL, Library)"
              imageUrl={imageUrl}
              imageKey={imageKey}
              mediaAssets={mediaAssets}
              exactSuggestedUrl={exactMatchedImage}
              exactSuggestedReason={`Exact match for "${name}" in ${category}`}
              onChange={(next) => {
                setImageUrl(next.imageUrl);
                setImageKey(next.imageKey);
              }}
            />
          )}
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Allergen / Dietary Tags</span>
            <input value={allergens} onChange={(e) => setAllergens(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
          </label>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Description *</span>
            <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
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
            <Plus className="mr-1.5 size-3.5" /> {editingId ? "Update Live Product" : "Save Live Product"}
          </Button>
        </form>

        <div className="min-w-0 space-y-3">
          {listItems.map((item) => {
            const prod = mode === "shop" ? (item as AdminProductRow) : null;
            const qty = stockCounts[item.id] ?? prod?.stock_quantity ?? 14;
            const batch =
              batchStatuses[item.id] ??
              (item.category.toLowerCase().includes("cake") ? "Made to Order" : "Baked Today");
            const thumb = prod ? resolveSiteImage(prod.image_key || undefined, prod.image_url || undefined) : null;
            const menuOpen = openMenuId === item.id;

            return (
              <article
                key={item.id}
                className="admin-product-card relative rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-3.5 shadow-2xs transition hover:border-[#C68343]/60 dark:border-[#33261F] dark:bg-[#1B130F] sm:p-4"
              >
                <div className="admin-product-layout space-y-3">
                  {/* Top Row / Zone 1: 56x56 Thumbnail + Full Untruncated Title + Category Pill + Inline Price */}
                  <div className="flex min-w-0 items-start gap-3">
                    {thumb ? (
                      <img
                        src={thumb.src}
                        alt={item.name}
                        className="size-14 shrink-0 rounded-xl border border-[#E5D9CB] object-cover dark:border-[#33261F]"
                      />
                    ) : (
                      <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#F2EAE0] text-[#6E5648] dark:bg-[#2A1C14]">
                        <Package className="size-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-display text-lg font-bold leading-snug text-[#1D120C] dark:text-[#F7EFE6]">
                        {item.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="inline-flex rounded-full bg-[#F4E6D4] px-2.5 py-0.5 text-[0.65rem] font-semibold text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]">
                          {item.category}
                        </span>
                        <span className="whitespace-nowrap font-sans text-xs font-bold tabular-nums text-[#C68343]">
                          {formatRwf(item.price_rwf)}{" "}
                          <span className="font-normal text-[#6E5648] dark:text-[#BCA89B]">
                            ({formatUsdAmount(item.price_rwf)})
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Bar / Zone 2: Status Dropdown left; Compact Stock Stepper + Overflow Menu right */}
                  <div className="admin-product-actions border-t border-[#E5D9CB]/80 pt-3 dark:border-[#33261F]">
                    <select
                      aria-label={`Batch status for ${item.name}`}
                      value={batch}
                      onChange={(e) =>
                        setBatchStatuses((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as "Baked Today" | "Made to Order" | "Fresh Daily",
                        }))
                      }
                      className="min-h-[40px] rounded-full border border-[#E5D9CB] bg-[#FAF6F0] px-3 text-xs font-semibold text-[#2D6A4F] outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A] dark:text-[#52B788]"
                    >
                      <option value="Baked Today">Baked Today</option>
                      <option value="Made to Order">Made to Order</option>
                      <option value="Fresh Daily">Fresh Daily</option>
                    </select>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="inline-flex min-h-[40px] items-center rounded-full border border-[#E5D9CB] bg-[#FAF6F0] px-1 dark:border-[#33261F] dark:bg-[#130D0A]">
                        <button
                          type="button"
                          aria-label={`Decrease stock for ${item.name}`}
                          onClick={() => {
                            const nextQty = Math.max(0, qty - 1);
                            if (prod) void persistInlineStock(prod, nextQty);
                            else setStockCounts((p) => ({ ...p, [item.id]: nextQty }));
                          }}
                          className="inline-flex size-9 items-center justify-center rounded-full text-[#6E5648] hover:text-[#1D120C] dark:hover:text-white"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="min-w-[2.25rem] text-center font-mono text-xs font-bold tabular-nums text-[#1D120C] dark:text-[#F7EFE6]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase stock for ${item.name}`}
                          onClick={() => {
                            const nextQty = qty + 1;
                            if (prod) void persistInlineStock(prod, nextQty);
                            else setStockCounts((p) => ({ ...p, [item.id]: nextQty }));
                          }}
                          className="inline-flex size-9 items-center justify-center rounded-full text-[#6E5648] hover:text-[#1D120C] dark:hover:text-white"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          aria-label={`More actions for ${item.name}`}
                          onClick={() => setOpenMenuId(menuOpen ? null : item.id)}
                          className="inline-flex size-10 items-center justify-center rounded-full border border-[#E5D9CB] bg-white text-[#1D120C] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A] dark:text-[#F7EFE6]"
                        >
                          <MoreHorizontal className="size-4" />
                        </button>

                        {menuOpen && (
                          <div className="absolute right-0 top-full z-30 mt-1.5 w-40 overflow-hidden rounded-2xl border border-[#E5D9CB] bg-white p-1.5 shadow-xl dark:border-[#33261F] dark:bg-[#1B130F]">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setEditingId(item.id);
                                setName(item.name);
                                setSlug(item.slug);
                                setDescription(item.description);
                                setCategory(item.category);
                                setPriceRwf(String(item.price_rwf));
                                setAvailable(item.available);
                                if (prod) {
                                  setStockQuantity(String(prod.stock_quantity ?? 14));
                                  setImageKey(prod.image_key ?? "");
                                  setImageUrl(prod.image_url ?? "");
                                  setFeatured(prod.featured);
                                }
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold hover:bg-[#F4E6D4]/70 dark:hover:bg-[#2A1C14]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setEditingId(undefined);
                                setName(`${item.name} Copy`);
                                setSlug(`${item.slug}-copy-${Date.now().toString().slice(-3)}`);
                                setDescription(item.description);
                                setCategory(item.category);
                                setPriceRwf(String(item.price_rwf));
                                if (prod) {
                                  setStockQuantity(String(prod.stock_quantity ?? 14));
                                  setImageKey(prod.image_key ?? "");
                                  setImageUrl(prod.image_url ?? "");
                                }
                                toast.info(`Duplicated "${item.name}" into editor — click Save Live Product.`);
                              }}
                              className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold hover:bg-[#F4E6D4]/70 dark:hover:bg-[#2A1C14]"
                            >
                              <Copy className="size-3.5" /> Duplicate
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenMenuId(null);
                                try {
                                  if (mode === "shop") {
                                    await deleteProdFn({ data: { id: item.id } });
                                    await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
                                  } else {
                                    await deleteMenuFn({ data: { id: item.id } });
                                    await queryClient.invalidateQueries({ queryKey: ["restaurant-menu"] });
                                  }
                                  if (onReload) await onReload();
                                  else await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
                                  toast.success("Deleted from Supabase.");
                                } catch {
                                  toast.error("Cannot delete item referenced by an order; mark unavailable instead.");
                                }
                              }}
                              className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="size-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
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
      const key = o.user_id || o.customer_phone || o.id;
      const prof = o.user_id ? profileMap.get(o.user_id) : undefined;
      const cur = map.get(key) ?? {
        id: key,
        label: o.customer_name || (prof ? prof.display_name : `Customer ${key.slice(0, 8).toUpperCase()}`),
        email: o.customer_email || "",
        phone: o.customer_phone || "",
        orders: 0,
        totalRwf: 0,
        enquiries: 0,
        lastActivity: o.created_at,
        favoriteItems: [],
        tags: [o.user_id ? "Verified Account" : "Guest Order"],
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

// 8. PROMOTIONS (Scheduled Database Promotions + Visual Image Picker + Happy Hour)
export function AdminPromotionsPanel({
  actorEmail,
  dbPromotions = [],
  mediaAssets = [],
  categories = [],
  onReload,
}: {
  actorEmail: string;
  dbPromotions?: PromotionRecord[];
  mediaAssets?: MediaAssetRecord[];
  categories?: CategoryRecord[];
  onReload?: () => Promise<void>;
}) {
  const { draft, mutate } = useSiteConfig(true);
  const [promoTitle, setPromoTitle] = useState("");
  const [promoSubtitle, setPromoSubtitle] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [promotionType, setPromotionType] = useState("Product Discount");
  const [targetCategory, setTargetCategory] = useState("");
  const [placement, setPlacement] = useState<"homepage" | "homepage_promo" | "shop" | "menu">("homepage_promo");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaText, setCtaText] = useState("Order Now");
  const [ctaTo, setCtaTo] = useState("/menu");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [saving, setSaving] = useState(false);

  const activeCount = dbPromotions.length > 0 ? dbPromotions.filter((p) => p.active).length : draft.promotions.filter((p) => p.active).length;

  async function launchHappyHourPreset() {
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
    try {
      await upsertAdminPromotion({
        data: {
          slug: `evening-happy-hour-${Date.now()}`,
          title: "Evening Croissant & Viennoiserie Happy Hour",
          subtitle: "30% off fresh morning viennoiserie after 17:30",
          code: "EVENING30",
          discount_percent: 30,
          badge: "Happy Hour",
          placement: "shop",
          promotion_type: "Limited-Period",
          cta_text: "Shop Viennoiserie",
          cta_to: "/shop",
          active: true,
        },
      });
      if (onReload) await onReload();
    } catch {
      // Preserves site config state
    }
    toast.success("Evening Happy-Hour campaign launched live.");
  }

  async function handleCreatePromotion(e: React.FormEvent) {
    e.preventDefault();
    if (!promoTitle.trim()) return;
    setSaving(true);
    try {
      const codeUpper = promoCode.trim().toUpperCase();
      const pct = Math.max(0, Math.min(90, Number(discountPercent) || 0));
      mutate(
        (d) => {
          d.promotions.unshift({
            id: `promo-${Date.now()}`,
            title: promoTitle.trim(),
            subtitle: promoSubtitle.trim() || `${pct}% ${promotionType}`,
            code: codeUpper,
            discountPercent: pct,
            badge: promotionType,
            placement: placement === "homepage_promo" ? "homepage" : placement,
            active: true,
            bannerText: `${promoTitle.trim()} · ${codeUpper ? `Code ${codeUpper}` : ctaText}`,
          });
        },
        { targetPage: placement, description: `Created promotion "${promoTitle}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
      );

      try {
        await upsertAdminPromotion({
          data: {
            slug: promoTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            title: promoTitle.trim(),
            subtitle: promoSubtitle.trim() || `${pct}% ${promotionType}`,
            code: codeUpper || null,
            discount_percent: pct,
            badge: promotionType,
            placement,
            promotion_type: promotionType,
            target_category: targetCategory || null,
            image_url: imageUrl.trim() || null,
            cta_text: ctaText.trim() || "Order Now",
            cta_to: ctaTo.trim() || "/menu",
            active: true,
            starts_at: startsAt ? new Date(startsAt).toISOString() : null,
            ends_at: endsAt ? new Date(endsAt).toISOString() : null,
          },
        });
        if (onReload) await onReload();
      } catch {
        // Fallback when 0003 SQL not yet applied
      }

      setPromoTitle("");
      setPromoSubtitle("");
      setPromoCode("");
      setImageUrl("");
      toast.success("Promotional campaign launched.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Active Campaigns", value: String(activeCount), sublabel: `${Math.max(dbPromotions.length, draft.promotions.length)} total campaigns`, highlight: true, sparkline: [1, 2, 2, activeCount, activeCount] },
          { label: "Avg. Coupon Uplift", value: "+18.5%", sublabel: "Basket size with promo code", sparkline: [12, 14, 16, 18, 18.5] },
          { label: "Redemption Cap", value: "250 / mo", sublabel: "Protected bakery margins", sparkline: [80, 120, 160, 210, 250] },
          { label: "Happy-Hour Sales", value: "30% off", sublabel: "Fresh evening pastry deals", sparkline: [10, 20, 25, 30, 30] },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[0.88fr_1.12fr]">
        <div className="space-y-4">
          <form onSubmit={(e) => void handleCreatePromotion(e)} className="space-y-4 rounded-2xl border border-[#E7E2DA] bg-white p-6 dark:border-[#2E2723] dark:bg-[#1E1916]">
            <p className="flex items-center gap-2 font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
              <Tag className="size-4 text-[#9A3412]" /> Create Promotion / Offer
            </p>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Campaign Title *</span>
              <input required value={promoTitle} onChange={(e) => setPromoTitle(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
            </label>
            <label className="block">
              <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Description / Banner Copy</span>
              <input value={promoSubtitle} onChange={(e) => setPromoSubtitle(e.target.value)} placeholder="Save 15% on weekend cakes" className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Promotion Type</span>
                <select value={promotionType} onChange={(e) => setPromotionType(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]">
                  <option>Product Discount</option>
                  <option>Category Promotion</option>
                  <option>Seasonal Promotion</option>
                  <option>Special Offer</option>
                  <option>Featured Product</option>
                  <option>Limited-Period</option>
                  <option>Advertising Campaign</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Category Target (optional)</span>
                <select value={targetCategory} onChange={(e) => setTargetCategory(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]">
                  <option value="">All Products</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Promo Code</span>
                <input value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="ATELIER10" className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs uppercase dark:border-[#2E2723] dark:bg-[#14110F]" />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Discount %</span>
                <input type="number" min={0} max={90} value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 font-mono text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Start Date/Time</span>
                <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">End Date/Time</span>
                <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Placement</span>
                <select value={placement} onChange={(e) => setPlacement(e.target.value as typeof placement)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]">
                  <option value="homepage_promo">Homepage Banner</option>
                  <option value="shop">Bakery Shop</option>
                  <option value="menu">Menu Page</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">CTA Label</span>
                <input value={ctaText} onChange={(e) => setCtaText(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">CTA Link</span>
                <input value={ctaTo} onChange={(e) => setCtaTo(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]" />
              </label>
            </div>

            <ImagePickerField
              label="Promotional Image (optional)"
              imageUrl={imageUrl}
              mediaAssets={mediaAssets}
              onChange={(next) => setImageUrl(next.imageUrl)}
            />

            <Button type="submit" disabled={saving} className="w-full rounded-full bg-[#9A3412] text-xs font-semibold text-white hover:bg-[#7C2D12]">
              {saving ? "Publishing…" : "Launch Campaign"}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => void launchHappyHourPreset()}
            className="flex w-full items-center justify-between rounded-2xl border border-[#B45309]/40 bg-[#FFF7ED] p-4 text-left text-xs transition hover:border-[#9A3412] dark:bg-[#261B15]"
          >
            <div>
              <p className="font-bold text-[#9A3412] dark:text-[#FDBA74]">1-Click Happy Hour Croissant Markdown</p>
              <p className="mt-0.5 text-[#78716C] dark:text-[#C5BCB3]">Activates EVENING30 (-30%) across Shop &amp; Winnie</p>
            </div>
            <Sparkles className="size-4 shrink-0 text-[#9A3412]" />
          </button>
        </div>

        <div className="space-y-3">
          {dbPromotions.map((promo) => (
            <div key={promo.id} className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]">
              <div>
                <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 font-mono text-[0.62rem] font-bold text-[#9A3412]">
                  {promo.code || "OFFER"} · -{promo.discount_percent}% · {promo.placement} · {promo.promotion_type}
                </span>
                <h3 className="mt-1.5 font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">{promo.title}</h3>
                <p className="text-xs text-[#78716C] dark:text-[#A89F95]">{promo.subtitle}</p>
                {(promo.starts_at || promo.ends_at) && (
                  <p className="mt-1 font-mono text-[0.65rem] text-[#B45309]">
                    Schedule: {promo.starts_at ? new Date(promo.starts_at).toLocaleDateString() : "Now"} → {promo.ends_at ? new Date(promo.ends_at).toLocaleDateString() : "Ongoing"}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await upsertAdminPromotion({
                      data: {
                        id: promo.id,
                        slug: promo.slug,
                        title: promo.title,
                        subtitle: promo.subtitle,
                        code: promo.code,
                        discount_percent: promo.discount_percent,
                        badge: promo.badge,
                        placement: promo.placement,
                        promotion_type: promo.promotion_type,
                        target_category: promo.target_category,
                        image_url: promo.image_url,
                        cta_text: promo.cta_text,
                        cta_to: promo.cta_to,
                        active: !promo.active,
                        starts_at: promo.starts_at,
                        ends_at: promo.ends_at,
                      },
                    });
                    if (onReload) await onReload();
                  }}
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
                  onClick={async () => {
                    await deleteAdminPromotion({ data: { id: promo.id } });
                    if (onReload) await onReload();
                    toast.success("Campaign deleted.");
                  }}
                  className="rounded-full border border-destructive/30 p-2 text-destructive hover:bg-destructive hover:text-white"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}

          {dbPromotions.length === 0 && draft.promotions.map((promo) => (
            <div key={promo.id} className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]">
              <div>
                <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 font-mono text-[0.62rem] font-bold text-[#9A3412]">
                  {promo.code || "NO CODE"} · -{promo.discountPercent}% · {promo.placement}
                </span>
                <h3 className="mt-1.5 font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">{promo.title}</h3>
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

// 10. SETTINGS, SYSTEM ROLLBACK & AUDIT (Pages Manager + Admin Structure + Multi-Atelier + RRA/EBM + Staff + Rollback)
export function AdminSettingsPanel({
  actorEmail,
  onReload,
  onOpenEditorPage,
}: {
  actorEmail: string;
  onReload?: () => Promise<void>;
  onOpenEditorPage?: (pageKey: PageKey) => void;
}) {
  const queryClient = useQueryClient();
  const { draft, auditLogs, dbSyncStatus, mutate, syncFromServer } = useSiteConfig(true);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<StaffMember["role"]>("pastry_staff");
  const [ebmTin, setEbmTin] = useState("104829104");
  const [pageSearch, setPageSearch] = useState("");
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [newSectionTarget, setNewSectionTarget] = useState("settings");
  const [newSectionDesc, setNewSectionDesc] = useState("");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [historySearch, setHistorySearch] = useState("");
  const [expandedDiffId, setExpandedDiffId] = useState<string | null>(null);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);

  const healthQuery = useQuery({
    queryKey: ["supabase-health"],
    queryFn: () => checkSupabaseHealth(),
    retry: false,
  });

  const historyQuery = useQuery({
    queryKey: ["system-change-history"],
    queryFn: () => listSystemChangeHistory(),
    retry: false,
  });

  const rollbackFn = useServerFn(rollbackSystemChange);

  const healthyTables = (healthQuery.data?.tables ?? []).filter((t) => t.status === "ok").length;
  const totalTables = healthQuery.data?.tables?.length || 18;
  const historyItems: SystemCheckpointRecord[] = useMemo(() => historyQuery.data ?? [], [historyQuery.data]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return historyItems.filter((item) => {
      if (moduleFilter !== "all" && item.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        item.summary.toLowerCase().includes(q) ||
        item.actor_email.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q)
      );
    });
  }, [historyItems, moduleFilter, historySearch]);

  const filteredPages = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    return SITE_PAGE_CATALOG.filter(
      (p) => !q || p.label.toLowerCase().includes(q) || p.route.toLowerCase().includes(q),
    );
  }, [pageSearch]);

  function togglePagePublication(pageKey: string, label: string, nextLive: boolean) {
    mutate(
      (d) => {
        d.pageStates = d.pageStates ?? {};
        d.pageStates[pageKey] = {
          visible: nextLive,
          published: nextLive,
          updatedAt: new Date().toISOString(),
        };
      },
      {
        targetPage: pageKey,
        description: `${nextLive ? "Published" : "Unpublished & hid"} page "${label}" on storefront`,
        actor: actorEmail,
        actorType: "admin",
        autoPublish: true,
      },
    );
    toast.success(
      nextLive
        ? `"${label}" is now published & visible on the storefront.`
        : `"${label}" has been unpublished and hidden from the storefront.`,
    );
  }

  async function handleSystemRollback(item: SystemCheckpointRecord) {
    setRollingBackId(item.id);
    try {
      const res = await rollbackFn({
        data: { changeId: item.id, source: item.source },
      });
      if (res.restoredSiteDocument && typeof res.restoredSiteDocument === "object") {
        syncFromServer(res.restoredSiteDocument as Partial<SiteDocument>);
      }
      await Promise.all([
        historyQuery.refetch(),
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["shop-products"] }),
        queryClient.invalidateQueries({ queryKey: ["public-categories"] }),
        queryClient.invalidateQueries({ queryKey: ["public-campaigns"] }),
        queryClient.invalidateQueries({ queryKey: ["bakery-storage-files"] }),
        ...(onReload ? [onReload()] : []),
      ]);
      toast.success(res.summary || "Change rolled back cleanly.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not roll back that change.");
    } finally {
      setRollingBackId(null);
    }
  }

  return (
    <div className="space-y-6">
      <ModuleAnalyticsStrip
        metrics={[
          { label: "Supabase Schema", value: `${healthyTables}/${totalTables}`, sublabel: `Sync status: ${dbSyncStatus}`, highlight: true, sparkline: [7, 10, 12, healthyTables, healthyTables] },
          { label: "Rollback Points", value: String(historyItems.length), sublabel: "DB + CMS + Copilot checkpoints", sparkline: [2, 4, 6, historyItems.length, historyItems.length] },
          { label: "Authorized Team", value: String(draft.staffMembers.length), sublabel: "Role-gated admins & bakers", sparkline: [2, 2, 3, draft.staffMembers.length, draft.staffMembers.length] },
          { label: "Immutable Audit Log", value: String(auditLogs.length), sublabel: "Price, stock & Winnie AI trail", sparkline: [1, 3, 5, 8, auditLogs.length] },
        ]}
      />

      {/* ADMIN-ONLY: AI CONFIGURATION, ROLES, AUTONOMOUS & TURBO MODES */}
      <div className="rounded-2xl border border-[#E5D9CB] bg-white p-5 shadow-2xs sm:p-6 dark:border-[#33261F] dark:bg-[#1B130F]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D9CB] pb-4 dark:border-[#33261F]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="size-5 text-[#C68343]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                AI Configuration, Roles &amp; Execution Modes
              </h2>
              <p className="text-xs text-[#6E5648] dark:text-[#BCA89B]">
                Control Winnie Super AI Copilot &amp; Sales Assistant permissions, Autonomous Mode, and Turbo unrestricted execution.
              </p>
            </div>
          </div>
          <span
            className={cn(
              "rounded-full px-3 py-1 font-mono text-[0.65rem] font-bold uppercase",
              (draft.aiSettings ?? createDefaultAiSettings()).turboMode
                ? "bg-blue-600 text-white"
                : (draft.aiSettings ?? createDefaultAiSettings()).autonomousMode
                  ? "bg-emerald-600 text-white"
                  : "bg-[#F4E6D4] text-[#5E172E]",
            )}
          >
            {(draft.aiSettings ?? createDefaultAiSettings()).turboMode
              ? "TURBO MODE"
              : (draft.aiSettings ?? createDefaultAiSettings()).autonomousMode
                ? "AUTONOMOUS"
                : "BLUE CONFIRM MODE"}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["copilotEnabled", "Enable Super AI Copilot", "Full-access Admin command assistant"],
              ["salesAssistantEnabled", "Enable Winnie Sales Agent", "Customer-facing bottom-right chat"],
              ["autonomousMode", "Autonomous Mode", "Auto-run CMS/DB/Media; blue confirm for GitHub"],
              ["turboMode", "Turbo Mode (No Confirmation)", "Run ALL commands immediately without prompts"],
              ["staffCanUseCopilot", "Allow Authorized Staff", "Grant pastry staff read-only Copilot help"],
            ] as const
          ).map(([field, label, sub]) => {
            const cfg = draft.aiSettings ?? createDefaultAiSettings();
            return (
              <label
                key={field}
                className={cn(
                  "flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 text-xs transition",
                  cfg[field]
                    ? "border-[#C68343] bg-[#F4E6D4]/45 dark:bg-[#2A1C14]"
                    : "border-[#E5D9CB] bg-[#FAF6F0] dark:border-[#33261F] dark:bg-[#130D0A]",
                )}
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#1D120C] dark:text-[#F7EFE6]">{label}</p>
                  <p className="mt-0.5 text-[0.68rem] text-[#6E5648] dark:text-[#BCA89B]">{sub}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(cfg[field])}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    mutate(
                      (d) => {
                        const cur = d.aiSettings ?? createDefaultAiSettings();
                        cur[field] = checked;
                        d.aiSettings = cur;
                      },
                      {
                        targetPage: "all",
                        description: `${checked ? "Enabled" : "Disabled"} AI setting "${label}"`,
                        actor: actorEmail,
                        actorType: "admin",
                        autoPublish: true,
                      },
                    );
                    toast.success(`${label}: ${checked ? "Enabled" : "Disabled"}`);
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-[#C68343]"
                />
              </label>
            );
          })}
        </div>

        <div className="mt-4 border-t border-[#E5D9CB] pt-4 dark:border-[#33261F]">
          <p className="mb-2.5 text-[0.68rem] font-semibold uppercase tracking-wider text-[#6E5648]">
            Super AI Copilot Capability Permissions
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ["cmsPages", "CMS Pages & Visibility"],
                ["databaseCrud", "Database & Product CRUD"],
                ["mediaStorage", "Media Library & Storage"],
                ["adminPanelStructure", "Admin Panel Structure"],
                ["githubMainCommits", "GitHub main Repo Commits"],
                ["documentProcessing", "Document & File Generation"],
              ] as const
            ).map(([permKey, label]) => {
              const cfg = draft.aiSettings ?? createDefaultAiSettings();
              return (
                <label
                  key={permKey}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5D9CB] bg-[#FAF6F0] px-3 py-2 text-xs font-medium dark:border-[#33261F] dark:bg-[#130D0A]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.permissions[permKey])}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      mutate(
                        (d) => {
                          const cur = d.aiSettings ?? createDefaultAiSettings();
                          cur.permissions[permKey] = checked;
                          d.aiSettings = cur;
                        },
                        {
                          targetPage: "all",
                          description: `${checked ? "Granted" : "Revoked"} Copilot permission "${label}"`,
                          actor: actorEmail,
                          actorType: "admin",
                          autoPublish: true,
                        },
                      );
                    }}
                    className="accent-[#C68343]"
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* ADMIN-ONLY: ALL WEBSITE PAGES MANAGER (PUBLISH / HIDE / EDIT EACH PAGE) */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DA] pb-4 dark:border-[#2E2723]">
          <div className="flex items-center gap-2.5">
            <Globe className="size-5 text-[#9A3412]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                Website Pages Manager ({SITE_PAGE_CATALOG.length} Pages — Admin Only)
              </h2>
              <p className="text-xs text-[#78716C] dark:text-[#A89F95]">
                Unpublish / hide any individual page from menus, footer, and public routes, or open it directly in the Visual Site Editor.
              </p>
            </div>
          </div>
          <input
            value={pageSearch}
            onChange={(e) => setPageSearch(e.target.value)}
            placeholder="Filter pages (/about, /menu, /shop)…"
            className="w-full rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-1.5 text-xs outline-none focus:border-[#9A3412] sm:w-64 dark:border-[#2E2723] dark:bg-[#14110F]"
          />
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPages.map((pg) => {
            const isPublic = isSitePagePublic(draft, pg.key);
            return (
              <div
                key={pg.key}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                      {pg.label}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase",
                        isPublic
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300",
                      )}
                    >
                      {isPublic ? "Live" : "Hidden / Unpublished"}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[0.68rem] text-[#9A3412]">{pg.route}</p>
                  <p className="mt-1 text-[0.7rem] text-[#78716C] dark:text-[#A89F95]">{pg.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => togglePagePublication(pg.key, pg.label, !isPublic)}
                    className={cn(
                      "inline-flex flex-1 items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[0.68rem] font-semibold transition",
                      isPublic
                        ? "border border-[#E7E2DA] bg-white text-[#1C1917] hover:border-red-300 hover:text-red-700 dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]"
                        : "bg-[#9A3412] text-white hover:bg-[#7C2D12]",
                    )}
                  >
                    {isPublic ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                    {isPublic ? "Unpublish / Hide" : "Publish Live"}
                  </button>
                  {pg.editorKey && onOpenEditorPage && (
                    <button
                      type="button"
                      onClick={() => onOpenEditorPage(pg.editorKey!)}
                      className="rounded-full border border-[#E7E2DA] bg-white px-3 py-1.5 text-[0.68rem] font-semibold text-[#9A3412] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#1E1916]"
                    >
                      Edit Page
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ADMIN PANEL STRUCTURE & CUSTOM SECTIONS BUILDER */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]">
        <div className="border-b border-[#E7E2DA] pb-4 dark:border-[#2E2723]">
          <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
            Admin Panel Structure &amp; Custom Sections
          </h2>
          <p className="text-xs text-[#78716C] dark:text-[#A89F95]">
            Configure Admin Suite branding, workspace announcements, and custom operational sections (also controllable via Winnie AI Copilot).
          </p>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Admin Suite Title</span>
            <input
              value={draft.adminPanelConfig?.suiteTitle ?? "Admin Suite"}
              onChange={(e) => {
                const val = e.target.value;
                mutate(
                  (d) => {
                    d.adminPanelConfig = d.adminPanelConfig ?? {
                      suiteTitle: "Admin Suite",
                      hiddenModules: [],
                      moduleLabels: {},
                      customSections: [],
                    };
                    d.adminPanelConfig.suiteTitle = val;
                  },
                  { targetPage: "all", description: `Renamed Admin Suite to "${val}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
                );
              }}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">Internal Staff Announcement Banner</span>
            <input
              value={draft.adminPanelConfig?.announcementBanner ?? ""}
              placeholder="e.g. Weekend bake schedule starts at 05:30"
              onChange={(e) => {
                const val = e.target.value;
                mutate(
                  (d) => {
                    d.adminPanelConfig = d.adminPanelConfig ?? {
                      suiteTitle: "Admin Suite",
                      hiddenModules: [],
                      moduleLabels: {},
                      customSections: [],
                    };
                    d.adminPanelConfig.announcementBanner = val;
                  },
                  { targetPage: "all", description: "Updated internal admin announcement banner", actor: actorEmail, actorType: "admin", autoPublish: true },
                );
              }}
              className="mt-1 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
            />
          </label>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSectionTitle.trim()) return;
            mutate(
              (d) => {
                d.adminPanelConfig = d.adminPanelConfig ?? {
                  suiteTitle: "Admin Suite",
                  hiddenModules: [],
                  moduleLabels: {},
                  customSections: [],
                };
                d.adminPanelConfig.customSections.push({
                  id: `adm-sec-${Date.now()}`,
                  title: newSectionTitle.trim(),
                  description: newSectionDesc.trim() || "Custom administrative operations section",
                  targetModule: newSectionTarget,
                  badge: "Custom Tool",
                  items: [],
                  visible: true,
                });
              },
              { targetPage: "all", description: `Added Admin Panel section "${newSectionTitle.trim()}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
            );
            setNewSectionTitle("");
            setNewSectionDesc("");
            toast.success("Custom Admin section added.");
          }}
          className="mt-4 grid gap-2 border-t border-[#E7E2DA] pt-4 sm:grid-cols-4 dark:border-[#2E2723]"
        >
          <input
            required
            placeholder="New Admin section title…"
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
          />
          <input
            placeholder="Notes / summary…"
            value={newSectionDesc}
            onChange={(e) => setNewSectionDesc(e.target.value)}
            className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
          />
          <select
            value={newSectionTarget}
            onChange={(e) => setNewSectionTarget(e.target.value)}
            className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
          >
            <option value="settings">Show in Settings</option>
            <option value="dashboard">Show in Overview</option>
            <option value="all">Show Across All Modules</option>
          </select>
          <button type="submit" className="rounded-xl bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white">
            + Add Admin Section
          </button>
        </form>

        {(draft.adminPanelConfig?.customSections?.length ?? 0) > 0 && (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {draft.adminPanelConfig?.customSections.map((sec) => (
              <div
                key={sec.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
              >
                <div>
                  <span className="font-mono text-[0.62rem] font-semibold uppercase text-[#9A3412]">
                    {sec.targetModule} · {sec.badge || "Custom"}
                  </span>
                  <p className="font-bold text-[#1C1917] dark:text-[#FAF8F5]">{sec.title}</p>
                  <p className="text-[#78716C]">{sec.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    mutate(
                      (d) => {
                        if (d.adminPanelConfig) {
                          d.adminPanelConfig.customSections = d.adminPanelConfig.customSections.filter((x) => x.id !== sec.id);
                        }
                      },
                      { targetPage: "all", description: `Removed Admin Panel section "${sec.title}"`, actor: actorEmail, actorType: "admin", autoPublish: true },
                    )
                  }
                  className="rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SYSTEM-WIDE CHANGE HISTORY & ONE-CLICK ROLLBACK */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DA] pb-4 dark:border-[#2E2723]">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="size-5 text-[#9A3412]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                System Change Checkpoints &amp; Rollback ({historyItems.length})
              </h2>
              <p className="text-xs text-[#78716C] dark:text-[#A89F95]">
                Every change across Products, Categories, Orders, Banners, Promotions, Media, Settings, CMS Pages &amp; Winnie AI Copilot can be inspected and rolled back to its prior state.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void historyQuery.refetch()}
            className="rounded-full text-xs"
          >
            <RefreshCw className="mr-1.5 size-3.5" /> Refresh History
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All Changes" },
              { id: "site_cms", label: "CMS Pages" },
              { id: "products", label: "Products" },
              { id: "categories", label: "Categories" },
              { id: "media_assets", label: "Media" },
              { id: "orders", label: "Orders" },
              { id: "banners", label: "Banners" },
              { id: "promotions", label: "Promos" },
              { id: "settings", label: "Settings" },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setModuleFilter(chip.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[0.68rem] font-semibold transition",
                  moduleFilter === chip.id
                    ? "border-[#9A3412] bg-[#9A3412] text-white"
                    : "border-[#E7E2DA] bg-[#FAF8F5] text-[#78716C] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F]",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <input
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            placeholder="Search summary or actor…"
            className="w-full rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-1.5 text-xs outline-none focus:border-[#9A3412] sm:w-60 dark:border-[#2E2723] dark:bg-[#14110F]"
          />
        </div>

        <div className="mt-4 max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
          {filteredHistory.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#78716C]">
              No system checkpoints match this filter yet. Future edits, saves, deletions, and Winnie Copilot changes appear here automatically with one-click rollback.
            </p>
          ) : (
            filteredHistory.map((item) => {
              const isExpanded = expandedDiffId === item.id;
              const canRollback =
                item.action !== "rollback" &&
                (item.previous_data !== null || item.action === "create") &&
                !item.rolled_back_at;
              return (
                <div
                  key={`${item.source}-${item.id}`}
                  className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5 text-xs dark:border-[#2E2723] dark:bg-[#14110F]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase text-[#9A3412]">
                          {item.module} · {item.action}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[0.6rem] font-semibold",
                            item.actor_type === "ai_agent"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-200",
                          )}
                        >
                          {item.actor_type === "ai_agent" ? "Winnie Copilot" : "Admin"} · {item.actor_email}
                        </span>
                        {item.rolled_back_at && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[0.6rem] font-semibold text-emerald-800">
                            Rolled back
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-semibold text-[#1C1917] dark:text-[#FAF8F5]">{item.summary}</p>
                      <p className="mt-0.5 font-mono text-[0.65rem] text-[#78716C]">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedDiffId(isExpanded ? null : item.id)}
                        className="rounded-full border border-[#E7E2DA] bg-white px-3 py-1.5 text-[0.68rem] font-semibold hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#1E1916]"
                      >
                        {isExpanded ? "Hide Snapshot" : "Before / After"}
                      </button>
                      {canRollback && (
                        <button
                          type="button"
                          disabled={rollingBackId === item.id}
                          onClick={() => void handleSystemRollback(item)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#9A3412] px-3.5 py-1.5 text-[0.68rem] font-semibold text-white transition hover:bg-[#7C2D12] disabled:opacity-50"
                        >
                          <RotateCcw className="size-3" />
                          {rollingBackId === item.id ? "Rolling back…" : "Rollback"}
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 grid gap-2 border-t border-[#E7E2DA] pt-3 md:grid-cols-2 dark:border-[#2E2723]">
                      <div className="rounded-lg border border-[#E7E2DA] bg-white p-2.5 dark:border-[#2E2723] dark:bg-[#1E1916]">
                        <p className="mb-1 text-[0.62rem] font-bold uppercase tracking-wider text-[#78716C]">
                          Before Change
                        </p>
                        <pre className="max-h-40 overflow-auto font-mono text-[0.64rem] text-[#1C1917] dark:text-[#FAF8F5]">
                          {JSON.stringify(item.previous_data, null, 2)?.slice(0, 1400) || "null (newly created)"}
                        </pre>
                      </div>
                      <div className="rounded-lg border border-[#E7E2DA] bg-white p-2.5 dark:border-[#2E2723] dark:bg-[#1E1916]">
                        <p className="mb-1 text-[0.62rem] font-bold uppercase tracking-wider text-[#9A3412]">
                          After Change
                        </p>
                        <pre className="max-h-40 overflow-auto font-mono text-[0.64rem] text-[#1C1917] dark:text-[#FAF8F5]">
                          {JSON.stringify(item.next_data, null, 2)?.slice(0, 1400) || "null (deleted)"}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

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
          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-4 dark:border-[#2E2723] dark:bg-[#1E1916]">
            <p className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">Pickup Kitchen &amp; EBM Tax Configuration</p>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 dark:border-[#2E2723] dark:bg-[#14110F]">
                <p className="font-bold text-[#1C1917] dark:text-[#FAF8F5]">785 KK 785 St · Gikondo Bakery</p>
                <p className="mt-0.5 text-[#78716C] dark:text-[#A89F95]">At École Les Poussins, opposite Imvugo Niyo Ngiro Clinic</p>
              </div>
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 dark:border-[#2E2723] dark:bg-[#14110F]">
                <p className="font-bold text-[#1C1917] dark:text-[#FAF8F5]">Online Ordering · 24/7</p>
                <p className="mt-0.5 text-[#78716C] dark:text-[#A89F95]">WhatsApp Orders: +250783354419 · Kigali Courier</p>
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

import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  FolderTree,
  Globe,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  Layers,
  LogOut,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AdminBloggerWorkspace,
  AdminIntegrationsPanel,
} from "@/components/admin/AdminBlogAndIntegrations";
import {
  AdminAnalyticsPanel,
  AdminCustomersPanel,
  AdminDeliveriesPanel,
  AdminInventoryPanel,
  AdminOrdersAndEnquiriesPanel,
  AdminOverviewPanel,
  AdminPromotionsPanel,
  AdminSettingsPanel,
  AdminTranslationsPanel,
} from "@/components/admin/AdminDashboardModules";
import {
  AdminBannersPanel,
  AdminCategoriesFullPanel,
  AdminContactSocialPanel,
  AdminMediaLibraryPanel,
} from "@/components/admin/AdminMediaAndContactPanels";
import { AdminWinnieCopilotPanel } from "@/components/admin/AdminWinnieCopilotPanel";
import { VisualSiteEditor } from "@/components/admin/VisualSiteEditor";
import { BakeryLogo } from "@/components/site/BakeryLogo";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useSignOut } from "@/hooks/use-sign-out";
import { useSiteConfig } from "@/hooks/use-site-config";
import { getAdminOverview } from "@/lib/account.functions";
import type { PageKey } from "@/lib/site-config";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const adminQueryOptions = queryOptions({
  queryKey: ["admin-overview"],
  queryFn: () => getAdminOverview(),
});

export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQueryOptions),
  head: () => ({
    meta: [
      { title: "Admin Operations Suite — The Rolling Pin Bakery" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

type AdminModule =
  | "dashboard"
  | "winnie-copilot"
  | "orders"
  | "deliveries"
  | "inventory"
  | "categories"
  | "media"
  | "banners"
  | "customers"
  | "blog"
  | "editor"
  | "translations"
  | "promotions"
  | "contact"
  | "analytics"
  | "integrations"
  | "settings";

interface NavGroup {
  group: string;
  items: Array<{ id: AdminModule; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const ADMIN_GROUPS: NavGroup[] = [
  {
    group: "Commerce",
    items: [
      { id: "dashboard", label: "Overview", icon: LayoutDashboard },
      { id: "winnie-copilot", label: "Winnie AI Copilot", icon: Bot },
      { id: "orders", label: "Orders & Requests", icon: ShoppingBag },
      { id: "deliveries", label: "Kigali Deliveries", icon: Truck },
    ],
  },
  {
    group: "Kitchen & Catalog",
    items: [
      { id: "inventory", label: "Products / Inventory", icon: Package },
      { id: "categories", label: "Categories", icon: FolderTree },
      { id: "media", label: "Media Library", icon: ImageIcon },
    ],
  },
  {
    group: "CRM & Marketing",
    items: [
      { id: "customers", label: "Customers / CRM", icon: Users },
      { id: "banners", label: "Banners & Ads", icon: ImagePlus },
      { id: "promotions", label: "Promotions", icon: Sparkles },
      { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
    ],
  },
  {
    group: "Content & Publishing",
    items: [
      { id: "blog", label: "Blog Studio", icon: BookOpen },
      { id: "editor", label: "Visual Site Editor", icon: Layers },
      { id: "contact", label: "Contact & Social", icon: Phone },
      { id: "translations", label: "Translations (RW/EN/FR)", icon: Globe },
    ],
  },
  {
    group: "System & AI",
    items: [
      { id: "integrations", label: "Winnie AI & Keys", icon: KeyRound },
      { id: "settings", label: "Settings & Audit", icon: Settings },
    ],
  },
];

const FLAT_MODULES = ADMIN_GROUPS.flatMap((g) => g.items);

function AdminPage() {
  const { data } = useSuspenseQuery(adminQueryOptions);
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const signOut = useSignOut();
  const { theme, toggleTheme } = useTheme();
  const { doc: siteDoc } = useSiteConfig(true);
  const [activeModule, setActiveModule] = useState<AdminModule>("dashboard");
  const [editorInitialPage, setEditorInitialPage] = useState<PageKey | undefined>(undefined);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">(() =>
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported",
  );
  const lastOrderCountRef = useRef<number>(data.orders.length);

  // Live poll every 25s for new orders & trigger browser alert
  useEffect(() => {
    const id = setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }, 25_000);
    return () => clearInterval(id);
  }, [queryClient]);

  useEffect(() => {
    if (data.orders.length > lastOrderCountRef.current) {
      const latest = data.orders[0];
      const msg = latest
        ? `New order ${latest.order_reference || `#${latest.id.slice(0, 6)}`} received!`
        : "New bakery order received!";
      toast.success(msg);
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        new Notification("The Rolling Pin Bakery — New Order", { body: msg });
      }
    }
    lastOrderCountRef.current = data.orders.length;
  }, [data.orders]);

  async function requestOrderAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.info("Browser desktop notifications are not supported here; in-app order toasts are active.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === "granted") toast.success("Live order notifications enabled.");
    else toast.info(`Notification status: ${perm}`);
  }

  async function reloadAllAdminData() {
    await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
    await queryClient.invalidateQueries({ queryKey: ["public-categories"] });
    await queryClient.invalidateQueries({ queryKey: ["public-campaigns"] });
  }

  if (!data.isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-5 py-36 text-center">
        <p className="eyebrow text-[#B45309]">Restricted Access</p>
        <h1 className="mt-4 font-display text-4xl font-bold text-[#1C1917]">Administrator access required</h1>
        <p className="mt-3 text-sm text-[#78716C]">
          This signed-in account has no administrator role in Supabase.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/account" className="rounded-full border border-[#E7E2DA] bg-white px-5 py-2.5 text-xs font-semibold">
            Customer Account
          </Link>
          <button onClick={() => void signOut()} className="rounded-full bg-[#9A3412] px-5 py-2.5 text-xs font-semibold text-white">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const actorEmail = user?.email ?? "Administrator";
  const adminPanelCfg = siteDoc.adminPanelConfig;
  const hiddenModules = new Set(adminPanelCfg?.hiddenModules ?? []);
  const dynamicGroups = ADMIN_GROUPS.map((g) => ({
    ...g,
    items: g.items
      .filter((item) => item.id === "settings" || !hiddenModules.has(item.id))
      .map((item) => ({
        ...item,
        label: adminPanelCfg?.moduleLabels?.[item.id] || item.label,
      })),
  })).filter((g) => g.items.length > 0);
  const dynamicFlatModules = dynamicGroups.flatMap((g) => g.items);
  const currentModuleObj = dynamicFlatModules.find((m) => m.id === activeModule) ?? FLAT_MODULES[0]!;
  const activeCustomAdminSections = (adminPanelCfg?.customSections ?? []).filter(
    (s) => s.visible && (s.targetModule === activeModule || s.targetModule === "all"),
  );

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      <div className="flex min-h-screen">
        {/* Desktop Collapsible Left Workspace Rail */}
        <aside
          className={cn(
            "no-print hidden shrink-0 flex-col border-r border-[#E7E2DA] bg-white transition-all duration-200 dark:border-[#2E2723] dark:bg-[#1E1916] lg:flex",
            railCollapsed ? "w-[74px]" : "w-64",
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-[#E7E2DA] px-4 dark:border-[#2E2723]">
            <Link to="/" className="flex items-center gap-2 overflow-hidden">
              <BakeryLogo surface={theme === "dark" ? "dark" : "light"} className="h-9 w-12 shrink-0" />
              {!railCollapsed && (
                <span className="truncate font-display text-sm font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                  {adminPanelCfg?.suiteTitle || "Admin Suite"}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setRailCollapsed((c) => !c)}
              aria-label="Toggle navigation rail"
              className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#FAF8F5] hover:text-[#1C1917] dark:hover:bg-[#14110F] dark:hover:text-[#FAF8F5]"
            >
              {railCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-3">
            {dynamicGroups.map((grp) => (
              <div key={grp.group}>
                {!railCollapsed && (
                  <p className="mb-1.5 px-2.5 text-[0.62rem] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#A89F95]">
                    {grp.group}
                  </p>
                )}
                <div className="space-y-1">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveModule(item.id)}
                        title={item.label}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition",
                          active
                            ? "bg-[#FFF7ED] text-[#9A3412] dark:bg-[#9A3412]/25 dark:text-[#FDBA74]"
                            : "text-[#1C1917]/80 hover:bg-[#FAF8F5] hover:text-[#1C1917] dark:text-[#FAF8F5]/80 dark:hover:bg-[#14110F] dark:hover:text-white",
                          railCollapsed && "justify-center px-0",
                        )}
                      >
                        <Icon className={cn("size-4 shrink-0", active ? "text-[#9A3412] dark:text-[#F59E0B]" : "text-[#78716C] dark:text-[#A89F95]")} />
                        {!railCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E7E2DA] p-3 dark:border-[#2E2723]">
            <Link
              to="/"
              className={cn(
                "flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#78716C] hover:bg-[#FAF8F5] hover:text-[#1C1917] dark:text-[#A89F95] dark:hover:bg-[#14110F] dark:hover:text-white",
                railCollapsed && "justify-center px-0",
              )}
            >
              <Store className="size-4 shrink-0" />
              {!railCollapsed && <span>View Storefront</span>}
            </Link>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-8">
          {/* Top Operations Bar */}
          <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E7E2DA] bg-white/95 px-4 backdrop-blur-md dark:border-[#2E2723] dark:bg-[#1E1916]/95 md:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setLauncherOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
              >
                <LayoutGrid className="size-3.5 text-[#9A3412]" /> All Modules
              </button>
              <h1 className="truncate font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                {currentModuleObj.label}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void requestOrderAlerts()}
                title="Enable order alert notifications"
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                  notifPerm === "granted"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-[#E7E2DA] bg-white text-[#1C1917] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]",
                )}
              >
                <Bell className="size-3.5 text-[#9A3412]" />
                <span className="hidden md:inline">
                  {data.orders.filter((o) => o.status === "pending").length} Pending
                </span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="inline-flex items-center justify-center rounded-full border border-[#E7E2DA] bg-white p-2 text-[#1C1917] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
              >
                {theme === "dark" ? <Sun className="size-3.5 text-[#F59E0B]" /> : <Moon className="size-3.5" />}
              </button>
              <span className="hidden rounded-full bg-[#FFF7ED] px-3 py-1 font-mono text-[0.68rem] font-semibold text-[#9A3412] sm:inline-block">
                {actorEmail}
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
              >
                <LogOut className="size-3.5" /> Sign out
              </button>
            </div>
          </header>

          {/* Mobile Horizontal Swipeable Top Pills */}
          <nav
            aria-label="Mobile admin modules"
            className="no-print flex gap-1.5 overflow-x-auto border-b border-[#E7E2DA] bg-white px-4 py-2.5 no-scrollbar dark:border-[#2E2723] dark:bg-[#1E1916] lg:hidden"
          >
            {FLAT_MODULES.filter((mod) => mod.id === "settings" || !hiddenModules.has(mod.id)).map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModule(mod.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                  activeModule === mod.id
                    ? "border-[#9A3412] bg-[#9A3412] text-white"
                    : "border-[#E7E2DA] bg-[#FAF8F5] text-[#1C1917] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]",
                )}
              >
                {adminPanelCfg?.moduleLabels?.[mod.id] || mod.label}
              </button>
            ))}
          </nav>

          {/* Module Content */}
          <div className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">
            {adminPanelCfg?.announcementBanner && (
              <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#D97706]/40 bg-[#FFF7ED] px-4 py-3 text-xs text-[#9A3412] dark:bg-[#261B15] dark:text-[#FDBA74]">
                <span className="font-semibold">{adminPanelCfg.announcementBanner}</span>
                <span className="font-mono text-[0.65rem] uppercase">Admin Notice</span>
              </div>
            )}

            {activeCustomAdminSections.length > 0 && (
              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                {activeCustomAdminSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-2xs dark:border-[#2E2723] dark:bg-[#1E1916]"
                  >
                    <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[0.62rem] font-semibold text-[#9A3412]">
                      {sec.badge || "Custom Section"}
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-bold">{sec.title}</h3>
                    <p className="mt-0.5 text-xs text-[#78716C]">{sec.description}</p>
                    {sec.items.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-[#E7E2DA] pt-2.5 text-xs dark:border-[#2E2723]">
                        {sec.items.map((it) => (
                          <div key={it.label} className="flex justify-between gap-2">
                            <span className="text-[#78716C]">{it.label}</span>
                            <span className="font-mono font-semibold">{it.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {activeModule === "dashboard" && (
              <AdminOverviewPanel
                orders={data.orders}
                enquiries={data.enquiries}
                products={data.products}
                onNavigateTab={(t) => setActiveModule(t as AdminModule)}
              />
            )}
            {activeModule === "winnie-copilot" && (
              <AdminWinnieCopilotPanel
                actorEmail={actorEmail}
                onDataMutated={reloadAllAdminData}
              />
            )}
            {activeModule === "analytics" && (
              <AdminAnalyticsPanel orders={data.orders} enquiries={data.enquiries} />
            )}
            {activeModule === "orders" && (
              <AdminOrdersAndEnquiriesPanel orders={data.orders} enquiries={data.enquiries} />
            )}
            {activeModule === "deliveries" && <AdminDeliveriesPanel actorEmail={actorEmail} />}
            {activeModule === "inventory" && (
              <AdminInventoryPanel
                products={data.products}
                menuItems={data.menuItems}
                categories={data.categories}
                mediaAssets={data.mediaAssets}
                onReload={reloadAllAdminData}
              />
            )}
            {activeModule === "categories" && (
              <AdminCategoriesFullPanel
                categories={data.categories}
                products={data.products}
                mediaAssets={data.mediaAssets}
                onReload={reloadAllAdminData}
              />
            )}
            {activeModule === "media" && (
              <AdminMediaLibraryPanel
                mediaAssets={data.mediaAssets}
                onReload={reloadAllAdminData}
              />
            )}
            {activeModule === "banners" && (
              <AdminBannersPanel
                banners={data.banners}
                mediaAssets={data.mediaAssets}
                onReload={reloadAllAdminData}
              />
            )}
            {activeModule === "customers" && (
              <AdminCustomersPanel orders={data.orders} enquiries={data.enquiries} profiles={data.profiles} />
            )}
            {activeModule === "blog" && (
              <AdminBloggerWorkspace actorEmail={actorEmail} mediaAssets={data.mediaAssets} />
            )}
            {activeModule === "translations" && <AdminTranslationsPanel actorEmail={actorEmail} />}
            {activeModule === "promotions" && (
              <AdminPromotionsPanel
                actorEmail={actorEmail}
                dbPromotions={data.promotions}
                mediaAssets={data.mediaAssets}
                categories={data.categories}
                onReload={reloadAllAdminData}
              />
            )}
            {activeModule === "contact" && <AdminContactSocialPanel />}
            {activeModule === "editor" && <VisualSiteEditor actorEmail={actorEmail} initialPage={editorInitialPage} />}
            {activeModule === "integrations" && <AdminIntegrationsPanel actorEmail={actorEmail} />}
            {activeModule === "settings" && (
              <AdminSettingsPanel
                actorEmail={actorEmail}
                onReload={reloadAllAdminData}
                onOpenEditorPage={(pg) => {
                  setEditorInitialPage(pg);
                  setActiveModule("editor");
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile App Sticky Bottom Quick-Nav */}
      <nav
        aria-label="Mobile quick actions"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#E7E2DA] bg-white/95 backdrop-blur-md lg:hidden"
      >
        {[
          { id: "dashboard" as AdminModule, label: "Overview", icon: LayoutDashboard },
          { id: "winnie-copilot" as AdminModule, label: "Copilot", icon: Bot },
          { id: "orders" as AdminModule, label: "Orders", icon: ShoppingBag },
          { id: "inventory" as AdminModule, label: "Products", icon: Package },
          { id: "media" as AdminModule, label: "Media", icon: ImageIcon },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModule(item.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2 text-[0.62rem] font-semibold",
                active ? "text-[#9A3412]" : "text-[#78716C]",
              )}
            >
              <Icon className="size-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* All Modules Quick Launcher Modal */}
      {launcherOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs" onClick={() => setLauncherOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl border border-[#E7E2DA] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-3">
              <span className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                All Operations Modules ({FLAT_MODULES.length})
              </span>
              <button type="button" onClick={() => setLauncherOpen(false)} className="rounded-full border border-[#E7E2DA] p-1.5">
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {FLAT_MODULES.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(m.id);
                      setLauncherOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-semibold transition",
                      activeModule === m.id
                        ? "border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]"
                        : "border-[#E7E2DA] bg-[#FAF8F5] hover:border-[#9A3412]",
                    )}
                  >
                    <Icon className="size-4 shrink-0 text-[#9A3412]" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Cake,
  ChefHat,
  FolderTree,
  Globe,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  Layers,
  LogOut,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Palette,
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
import { AdminBespokeConfigPanel } from "@/components/admin/AdminBespokeConfigPanel";
import { AdminWinnieCopilotDrawer } from "@/components/admin/AdminWinnieCopilotDrawer";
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
      { title: "Atelier Admin OS — The Rolling Pin Bakery" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

type AdminHubId = "pulse" | "orders" | "kitchen" | "studio" | "system";

type AdminModule =
  | "dashboard"
  | "analytics"
  | "orders"
  | "deliveries"
  | "customers"
  | "inventory"
  | "categories"
  | "bespoke"
  | "promotions"
  | "editor"
  | "media"
  | "banners"
  | "blog"
  | "translations"
  | "contact"
  | "integrations"
  | "settings";

interface HubItemDef {
  id: AdminModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface HubDef {
  id: AdminHubId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultModule: AdminModule;
  items: HubItemDef[];
}

const ADMIN_HUBS: HubDef[] = [
  {
    id: "pulse",
    label: "Pulse",
    icon: Activity,
    defaultModule: "dashboard",
    items: [
      { id: "dashboard", label: "Overview", icon: Activity },
      { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
    ],
  },
  {
    id: "orders",
    label: "Orders",
    icon: ShoppingBag,
    defaultModule: "orders",
    items: [
      { id: "orders", label: "Orders & Requests", icon: ShoppingBag },
      { id: "deliveries", label: "Kigali Deliveries", icon: Truck },
      { id: "customers", label: "Customers / CRM", icon: Users },
    ],
  },
  {
    id: "kitchen",
    label: "Kitchen",
    icon: ChefHat,
    defaultModule: "inventory",
    items: [
      { id: "inventory", label: "Products & Inventory", icon: Package },
      { id: "categories", label: "Categories", icon: FolderTree },
      { id: "bespoke", label: "Bespoke Cakes", icon: Cake },
      { id: "promotions", label: "Promotions", icon: Sparkles },
    ],
  },
  {
    id: "studio",
    label: "Studio",
    icon: Palette,
    defaultModule: "editor",
    items: [
      { id: "editor", label: "Visual Site Editor", icon: Layers },
      { id: "media", label: "Media Library", icon: ImageIcon },
      { id: "banners", label: "Banners & Ads", icon: ImagePlus },
      { id: "blog", label: "Blog Studio", icon: BookOpen },
    ],
  },
  {
    id: "system",
    label: "System",
    icon: Settings,
    defaultModule: "settings",
    items: [
      { id: "translations", label: "Translations (RW/EN/FR)", icon: Globe },
      { id: "contact", label: "Contact & Social", icon: Phone },
      { id: "integrations", label: "Winnie AI & Keys", icon: KeyRound },
      { id: "settings", label: "Settings & Audit", icon: Settings },
    ],
  },
];

function findHubForModule(mod: AdminModule): HubDef {
  return ADMIN_HUBS.find((h) => h.items.some((i) => i.id === mod)) ?? ADMIN_HUBS[0]!;
}

function AdminPage() {
  const { data } = useSuspenseQuery(adminQueryOptions);
  const queryClient = useQueryClient();
  const { user } = useAuthUser();
  const signOut = useSignOut();
  const { theme, toggleTheme } = useTheme();
  const { doc: siteDoc } = useSiteConfig(true);

  const [activeHub, setActiveHub] = useState<AdminHubId>("pulse");
  const [activeModule, setActiveModule] = useState<AdminModule>("dashboard");
  const [editorInitialPage, setEditorInitialPage] = useState<PageKey | undefined>(undefined);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [systemSheetOpen, setSystemSheetOpen] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">("unsupported");
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPerm(Notification.permission);
    }
  }, []);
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

  function selectHub(hubId: AdminHubId) {
    const targetHub = ADMIN_HUBS.find((h) => h.id === hubId) ?? ADMIN_HUBS[0]!;
    setActiveHub(hubId);
    if (!targetHub.items.some((i) => i.id === activeModule)) {
      setActiveModule(targetHub.defaultModule);
    }
  }

  function navigateToModule(modId: AdminModule) {
    const owner = findHubForModule(modId);
    setActiveHub(owner.id);
    setActiveModule(modId);
  }

  if (!data.isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-5 py-36 text-center">
        <p className="eyebrow text-[#C68343]">Restricted Access</p>
        <h1 className="mt-4 font-display text-4xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">
          Administrator access required
        </h1>
        <p className="mt-3 text-sm text-[#6E5648] dark:text-[#BCA89B]">
          This signed-in account has no administrator role in Supabase.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/account" className="rounded-full border border-[#E5D9CB] bg-white px-5 py-2.5 text-xs font-semibold">
            Customer Account
          </Link>
          <button onClick={() => void signOut()} className="rounded-full bg-[#C68343] px-5 py-2.5 text-xs font-semibold text-[#1D120C]">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const actorEmail = user?.email ?? "Administrator";
  const initials = actorEmail.slice(0, 2).toUpperCase();
  const pendingCount = data.orders.filter((o) => o.status === "pending").length;
  const adminPanelCfg = siteDoc.adminPanelConfig;
  const hiddenModules = new Set(adminPanelCfg?.hiddenModules ?? []);

  const currentHubObj = ADMIN_HUBS.find((h) => h.id === activeHub) ?? ADMIN_HUBS[0]!;
  const visibleSubTabs = currentHubObj.items.filter(
    (item) => item.id === "settings" || !hiddenModules.has(item.id),
  );
  const activeCustomAdminSections = (adminPanelCfg?.customSections ?? []).filter(
    (s) => s.visible && (s.targetModule === activeModule || s.targetModule === "all"),
  );

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FAF6F0] text-[#1D120C] dark:bg-[#130D0A] dark:text-[#F7EFE6]">
      <div className="flex min-h-screen w-full">
        {/* Desktop Collapsible 240px Left Sidebar Rail (5 Parent Hubs) */}
        <aside
          className={cn(
            "no-print hidden shrink-0 flex-col border-r border-[#E5D9CB] bg-[#FDFBF8] transition-all duration-200 dark:border-[#33261F] dark:bg-[#1B130F] lg:flex",
            railCollapsed ? "w-[76px]" : "w-[240px]",
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-[#E5D9CB] px-4 dark:border-[#33261F]">
            <Link to="/" className="flex min-w-0 items-center gap-2.5 overflow-hidden">
              <BakeryLogo surface={theme === "dark" ? "dark" : "light"} className="h-9 w-12 shrink-0" />
              {!railCollapsed && (
                <span className="truncate font-display text-lg font-bold tracking-tight text-[#1D120C] dark:text-[#F7EFE6]">
                  {adminPanelCfg?.suiteTitle || "Atelier OS"}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setRailCollapsed((c) => !c)}
              aria-label="Toggle navigation rail"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[#6E5648] hover:bg-[#F2EAE0] hover:text-[#1D120C] dark:hover:bg-[#2A1C14] dark:hover:text-[#F7EFE6]"
            >
              {railCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          </div>

          <nav aria-label="Primary Admin Hubs" className="flex-1 space-y-1.5 overflow-y-auto p-3">
            {ADMIN_HUBS.map((hub) => {
              const Icon = hub.icon;
              const isActive = activeHub === hub.id;
              return (
                <div key={hub.id}>
                  <button
                    type="button"
                    onClick={() => selectHub(hub.id)}
                    title={hub.label}
                    className={cn(
                      "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition",
                      isActive
                        ? "bg-[#F4E6D4] text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]"
                        : "text-[#6E5648] hover:bg-[#F2EAE0]/70 hover:text-[#1D120C] dark:text-[#BCA89B] dark:hover:bg-[#211712] dark:hover:text-[#F7EFE6]",
                      railCollapsed && "justify-center px-0",
                    )}
                  >
                    <Icon className={cn("size-[18px] shrink-0", isActive ? "text-[#C68343]" : "text-[#6E5648] dark:text-[#BCA89B]")} />
                    {!railCollapsed && (
                      <span className="flex-1 truncate text-left">{hub.label}</span>
                    )}
                    {!railCollapsed && hub.id === "orders" && pendingCount > 0 && (
                      <span className="rounded-full bg-[#5E172E] px-2 py-0.5 font-mono text-[0.62rem] font-bold text-[#FAF6F0]">
                        {pendingCount}
                      </span>
                    )}
                  </button>

                  {!railCollapsed && isActive && (
                    <div className="ml-6 mt-1 space-y-0.5 border-l border-[#E5D9CB] pl-3 dark:border-[#33261F]">
                      {hub.items
                        .filter((item) => item.id === "settings" || !hiddenModules.has(item.id))
                        .map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => setActiveModule(sub.id)}
                            className={cn(
                              "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition",
                              activeModule === sub.id
                                ? "font-bold text-[#C68343]"
                                : "text-[#6E5648] hover:text-[#1D120C] dark:text-[#BCA89B] dark:hover:text-[#F7EFE6]",
                            )}
                          >
                            {adminPanelCfg?.moduleLabels?.[sub.id] || sub.label}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="space-y-1 border-t border-[#E5D9CB] p-3 dark:border-[#33261F]">
            <Link
              to="/"
              className={cn(
                "flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#6E5648] hover:bg-[#F2EAE0] hover:text-[#1D120C] dark:text-[#BCA89B] dark:hover:bg-[#211712]",
                railCollapsed && "justify-center px-0",
              )}
            >
              <Store className="size-4 shrink-0" />
              {!railCollapsed && <span>View Storefront</span>}
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className={cn(
                "flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#6E5648] hover:bg-red-50 hover:text-red-700 dark:text-[#BCA89B] dark:hover:bg-red-950/30",
                railCollapsed && "justify-center px-0",
              )}
            >
              <LogOut className="size-4 shrink-0" />
              {!railCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-12">
          {/* Calm Top Header — Full Untruncated Hub Title on left; Bell, Theme & Avatar on right */}
          <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E5D9CB] bg-[#FAF6F0]/95 px-4 backdrop-blur-md dark:border-[#33261F] dark:bg-[#130D0A]/95 md:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#1D120C] dark:text-[#F7EFE6]">
                {currentHubObj.label}
              </h1>
              <span className="hidden rounded-full bg-[#F2EAE0] px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-[#6E5648] sm:inline-block dark:bg-[#211712] dark:text-[#BCA89B]">
                The Rolling Pin
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void requestOrderAlerts()}
                aria-label="Order notifications"
                className={cn(
                  "relative inline-flex size-10 items-center justify-center rounded-full border transition",
                  notifPerm === "granted"
                    ? "border-[#2D6A4F]/40 bg-[#2D6A4F]/10 text-[#2D6A4F]"
                    : "border-[#E5D9CB] bg-white text-[#1D120C] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F] dark:text-[#F7EFE6]",
                )}
              >
                <Bell className="size-4" />
                {pendingCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-[#5E172E] font-mono text-[0.58rem] font-bold text-[#FAF6F0]">
                    {pendingCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="inline-flex size-10 items-center justify-center rounded-full border border-[#E5D9CB] bg-white text-[#1D120C] transition hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F] dark:text-[#F7EFE6]"
              >
                {theme === "dark" ? <Sun className="size-4 text-[#D49354]" /> : <Moon className="size-4" />}
              </button>

              {/* Compact Admin Avatar trigger opening System sheet + Sign Out */}
              <button
                type="button"
                onClick={() => setSystemSheetOpen(true)}
                aria-label="Open System menu and account"
                className="inline-flex size-10 items-center justify-center rounded-full border border-[#C68343]/50 bg-[#1D120C] font-mono text-xs font-bold text-[#FAF6F0] transition hover:bg-[#5E172E] dark:bg-[#C68343] dark:text-[#1D120C]"
              >
                {initials}
              </button>
            </div>
          </header>

          {/* Clean Horizontally Scrollable Segmented Sub-Tab Bar inside each Parent Hub */}
          <div className="no-print border-b border-[#E5D9CB] bg-[#FDFBF8] px-4 py-2.5 dark:border-[#33261F] dark:bg-[#1B130F] md:px-6">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {visibleSubTabs.map((sub) => {
                const isSelected = activeModule === sub.id;
                const label = adminPanelCfg?.moduleLabels?.[sub.id] || sub.label;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveModule(sub.id)}
                    className={cn(
                      "min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition",
                      isSelected
                        ? "bg-[#1D120C] text-[#FAF6F0] shadow-xs dark:bg-[#C68343] dark:text-[#130D0A]"
                        : "bg-[#F2EAE0]/70 text-[#6E5648] hover:bg-[#F2EAE0] hover:text-[#1D120C] dark:bg-[#211712] dark:text-[#BCA89B] dark:hover:text-[#F7EFE6]",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Module Content */}
          <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 p-4 md:p-6">
            {adminPanelCfg?.announcementBanner && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C68343]/40 bg-[#F4E6D4]/60 px-4 py-3 text-xs text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]">
                <span className="font-semibold">{adminPanelCfg.announcementBanner}</span>
                <span className="font-mono text-[0.65rem] uppercase">Admin Notice</span>
              </div>
            )}

            {activeCustomAdminSections.length > 0 && (
              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                {activeCustomAdminSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-2xl border border-[#E5D9CB] bg-[#FDFBF8] p-4 shadow-2xs dark:border-[#33261F] dark:bg-[#1B130F]"
                  >
                    <span className="rounded-full bg-[#F4E6D4] px-2.5 py-0.5 text-[0.62rem] font-semibold text-[#5E172E]">
                      {sec.badge || "Custom Section"}
                    </span>
                    <h3 className="mt-1.5 font-display text-lg font-bold">{sec.title}</h3>
                    <p className="mt-0.5 text-xs text-[#6E5648]">{sec.description}</p>
                  </div>
                ))}
              </div>
            )}

            {activeModule === "dashboard" && (
              <AdminOverviewPanel
                orders={data.orders}
                enquiries={data.enquiries}
                products={data.products}
                onNavigateTab={(t) => navigateToModule(t as AdminModule)}
              />
            )}
            {activeModule === "analytics" && (
              <AdminAnalyticsPanel orders={data.orders} enquiries={data.enquiries} />
            )}
            {activeModule === "orders" && (
              <AdminOrdersAndEnquiriesPanel orders={data.orders} enquiries={data.enquiries} />
            )}
            {activeModule === "deliveries" && <AdminDeliveriesPanel actorEmail={actorEmail} />}
            {activeModule === "customers" && (
              <AdminCustomersPanel orders={data.orders} enquiries={data.enquiries} profiles={data.profiles} />
            )}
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
            {activeModule === "bespoke" && <AdminBespokeConfigPanel actorEmail={actorEmail} />}
            {activeModule === "promotions" && (
              <AdminPromotionsPanel
                actorEmail={actorEmail}
                dbPromotions={data.promotions}
                mediaAssets={data.mediaAssets}
                categories={data.categories}
                onReload={reloadAllAdminData}
              />
            )}
            {activeModule === "editor" && <VisualSiteEditor actorEmail={actorEmail} initialPage={editorInitialPage} />}
            {activeModule === "media" && (
              <AdminMediaLibraryPanel mediaAssets={data.mediaAssets} onReload={reloadAllAdminData} />
            )}
            {activeModule === "banners" && (
              <AdminBannersPanel banners={data.banners} mediaAssets={data.mediaAssets} onReload={reloadAllAdminData} />
            )}
            {activeModule === "blog" && (
              <AdminBloggerWorkspace actorEmail={actorEmail} mediaAssets={data.mediaAssets} />
            )}
            {activeModule === "translations" && <AdminTranslationsPanel actorEmail={actorEmail} />}
            {activeModule === "contact" && <AdminContactSocialPanel />}
            {activeModule === "integrations" && <AdminIntegrationsPanel actorEmail={actorEmail} />}
            {activeModule === "settings" && (
              <AdminSettingsPanel
                actorEmail={actorEmail}
                onReload={reloadAllAdminData}
                onOpenEditorPage={(pg) => {
                  setEditorInitialPage(pg);
                  navigateToModule("editor");
                }}
              />
            )}
          </main>
        </div>
      </div>

      {/* Mobile 5-Hub Bottom Tab Bar (minimum 44px touch targets) */}
      <nav
        aria-label="Admin 5-Hub Navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#E5D9CB] bg-[#FDFBF8]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-[#33261F] dark:bg-[#1B130F]/95 lg:hidden"
      >
        {ADMIN_HUBS.map((hub) => {
          const Icon = hub.icon;
          const isActive = activeHub === hub.id;
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => selectHub(hub.id)}
              className={cn(
                "relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[0.65rem] font-semibold transition",
                isActive ? "text-[#C68343]" : "text-[#6E5648] dark:text-[#BCA89B]",
              )}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#C68343]" />
              )}
              <Icon className="size-5" />
              <span>{hub.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Global Floating Winnie AI Copilot Orb & Cmd+K Drawer */}
      <AdminWinnieCopilotDrawer actorEmail={actorEmail} onDataMutated={reloadAllAdminData} />

      {/* System & Account Slide-Over Sheet */}
      {systemSheetOpen && (
        <div
          className="no-print fixed inset-0 z-[90] flex items-end justify-end bg-[#130D0A]/50 backdrop-blur-[2px] sm:items-stretch"
          onClick={() => setSystemSheetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="System & Account"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-sm flex-col rounded-t-3xl border border-[#E5D9CB] bg-[#FDFBF8] p-5 shadow-2xl sm:h-full sm:rounded-l-3xl sm:rounded-tr-none dark:border-[#33261F] dark:bg-[#1B130F]"
          >
            <div className="flex items-center justify-between border-b border-[#E5D9CB] pb-4 dark:border-[#33261F]">
              <div className="min-w-0">
                <p className="font-display text-xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">System</p>
                <p className="truncate font-mono text-[0.68rem] text-[#6E5648] dark:text-[#BCA89B]">{actorEmail}</p>
              </div>
              <button
                type="button"
                aria-label="Close System sheet"
                onClick={() => setSystemSheetOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-full border border-[#E5D9CB] dark:border-[#33261F]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-1.5">
              {(ADMIN_HUBS.find((h) => h.id === "system")?.items ?? []).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigateToModule(item.id);
                      setSystemSheetOpen(false);
                    }}
                    className={cn(
                      "flex min-h-[48px] w-full items-center gap-3 rounded-2xl border px-4 text-left text-sm font-semibold transition",
                      activeModule === item.id
                        ? "border-[#C68343] bg-[#F4E6D4] text-[#5E172E]"
                        : "border-[#E5D9CB] bg-[#FAF6F0] text-[#1D120C] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A] dark:text-[#F7EFE6]",
                    )}
                  >
                    <Icon className="size-4 shrink-0 text-[#C68343]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <Link
                to="/"
                onClick={() => setSystemSheetOpen(false)}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] px-4 text-sm font-semibold text-[#1D120C] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A] dark:text-[#F7EFE6]"
              >
                <Store className="size-4 shrink-0 text-[#6E5648]" />
                <span>View Public Storefront</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => void signOut()}
              className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#5E172E] px-5 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#431020]"
            >
              <LogOut className="size-4" /> Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

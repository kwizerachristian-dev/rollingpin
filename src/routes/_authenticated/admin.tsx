import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  FolderTree,
  Globe,
  LayoutDashboard,
  Layers,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  AdminAnalyticsPanel,
  AdminBlogAndPromotionsPanel,
  AdminCategoriesPanel,
  AdminCustomersPanel,
  AdminDeliveriesPanel,
  AdminInventoryPanel,
  AdminOrdersAndEnquiriesPanel,
  AdminOverviewPanel,
  AdminSettingsPanel,
  AdminTranslationsPanel,
} from "@/components/admin/AdminDashboardModules";
import { VisualSiteEditor } from "@/components/admin/VisualSiteEditor";
import { PageHero } from "@/components/site/PageHero";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useSignOut } from "@/hooks/use-sign-out";
import { getAdminOverview } from "@/lib/account.functions";
import { cn } from "@/lib/utils";

const adminQueryOptions = queryOptions({
  queryKey: ["admin-overview"],
  queryFn: () => getAdminOverview(),
});

export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQueryOptions),
  head: () => ({
    meta: [
      { title: "Administration — The Rolling Pin Bakery" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

type AdminModule =
  | "dashboard"
  | "analytics"
  | "orders"
  | "deliveries"
  | "inventory"
  | "categories"
  | "customers"
  | "blog"
  | "promotions"
  | "translations"
  | "editor"
  | "settings";

const ADMIN_TABS: Array<{ id: AdminModule; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "inventory", label: "Products / Inventory", icon: Package },
  { id: "categories", label: "Categories", icon: FolderTree },
  { id: "orders", label: "Orders & Cake Requests", icon: ShoppingBag },
  { id: "customers", label: "Customers", icon: Users },
  { id: "blog", label: "Blog Management", icon: BookOpen },
  { id: "translations", label: "Translations (RW/EN/FR)", icon: Globe },
  { id: "editor", label: "Website Content & Visual Editor", icon: Layers },
  { id: "deliveries", label: "Deliveries", icon: Truck },
  { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
  { id: "promotions", label: "Promotions", icon: Sparkles },
  { id: "settings", label: "Settings & Audit", icon: Settings },
];

function AdminPage() {
  const { data } = useSuspenseQuery(adminQueryOptions);
  const { user } = useAuthUser();
  const signOut = useSignOut();
  const [activeModule, setActiveModule] = useState<AdminModule>("dashboard");

  if (!data.isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-40 text-center">
        <p className="eyebrow text-brass">Restricted</p>
        <h1 className="mt-5 text-5xl">Administrator access is required.</h1>
        <p className="mt-5 text-muted-foreground">
          This signed-in account has no administrator role. Ask the site owner to assign access.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/account" className="eyebrow border hairline px-5 py-2.5">
            Customer Account
          </Link>
          <button onClick={() => void signOut()} className="eyebrow border-b border-brass">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const actorEmail = user?.email ?? "Administrator";

  return (
    <>
      <PageHero
        eyebrow="Administration · Verified Role Access"
        title={
          <>
            Rolling Pin <em className="text-brass">Operations.</em>
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span>Manage orders, deliveries, inventory, analytics, visual site editing, and AI checkpoints.</span>
          <button onClick={() => void signOut()} className="eyebrow border-b border-brass pb-0.5 text-brass">
            Sign out ({actorEmail})
          </button>
        </div>
      </PageHero>

      <section className="mx-auto max-w-7xl px-5 pb-28 md:px-10">
        {/* Module Selector */}
        <nav aria-label="Admin modules" className="mb-8 flex gap-2 overflow-x-auto border-b hairline pb-4 [scrollbar-width:thin]">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveModule(tab.id)}
                className={cn(
                  "eyebrow inline-flex shrink-0 items-center gap-2 border px-4 py-2.5 transition",
                  activeModule === tab.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:border-brass",
                )}
              >
                <Icon className="size-3.5" /> {tab.label}
              </button>
            );
          })}
        </nav>

        {activeModule === "dashboard" && (
          <AdminOverviewPanel
            orders={data.orders}
            enquiries={data.enquiries}
            products={data.products}
            onNavigateTab={(t) => setActiveModule(t as AdminModule)}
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
          <AdminInventoryPanel products={data.products} menuItems={data.menuItems} />
        )}

        {activeModule === "categories" && (
          <AdminCategoriesPanel products={data.products} />
        )}

        {activeModule === "customers" && (
          <AdminCustomersPanel orders={data.orders} enquiries={data.enquiries} profiles={data.profiles} />
        )}

        {activeModule === "blog" && (
          <AdminBlogAndPromotionsPanel mode="blog" actorEmail={actorEmail} />
        )}

        {activeModule === "translations" && (
          <AdminTranslationsPanel actorEmail={actorEmail} />
        )}

        {activeModule === "promotions" && (
          <AdminBlogAndPromotionsPanel mode="promotions" actorEmail={actorEmail} />
        )}

        {activeModule === "editor" && <VisualSiteEditor actorEmail={actorEmail} />}

        {activeModule === "settings" && <AdminSettingsPanel actorEmail={actorEmail} />}
      </section>
    </>
  );
}

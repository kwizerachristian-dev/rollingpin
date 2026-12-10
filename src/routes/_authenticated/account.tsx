import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Calendar, CheckCircle2, Clock, MapPin, PackageCheck, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/hooks/use-sign-out";
import { getMyAccount, updateMyProfile } from "@/lib/account.functions";
import { formatRwf } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const accountQueryOptions = queryOptions({
  queryKey: ["account"],
  queryFn: () => getMyAccount(),
});

export const Route = createFileRoute("/_authenticated/account")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQueryOptions),
  head: () => ({
    meta: [
      { title: "My Account — The Rolling Pin Bakery" },
      { name: "description", content: "Manage your customer profile, saved delivery details, orders, and reservations." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AccountPage,
});

const ORDER_STEPS = ["pending", "confirmed", "completed"] as const;

function AccountPage() {
  const { data } = useSuspenseQuery(accountQueryOptions);
  const [displayName, setDisplayName] = useState(data.profile?.display_name ?? "");
  const [phone, setPhone] = useState(data.delivery.phone);
  const [address, setAddress] = useState(data.delivery.address);
  const [neighborhood, setNeighborhood] = useState(data.delivery.neighborhood);
  const [deliveryNote, setDeliveryNote] = useState(data.delivery.deliveryNote);
  const [preferredFulfillment, setPreferredFulfillment] = useState<"delivery" | "pickup">(
    data.delivery.preferredFulfillment,
  );
  const [saving, setSaving] = useState(false);

  const updateProfile = useServerFn(updateMyProfile);
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const { t } = useI18n();

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        data: {
          displayName,
          phone,
          address,
          neighborhood,
          deliveryNote,
          preferredFulfillment,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success("Your profile and saved delivery information have been updated.");
    } catch {
      toast.error("Your profile could not be updated.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHero
        eyebrow={t("nav.account")}
        title={
          <>
            Hello, <em className="text-brass">{data.profile?.display_name ?? "Customer"}.</em>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-4">
          <span>{data.email}</span>
          {data.isAdmin && (
            <Link
              to="/admin"
              className="eyebrow inline-flex items-center gap-1.5 border border-brand bg-brand/10 px-3 py-1 text-brand transition hover:bg-brand hover:text-white"
            >
              <ShieldCheck className="size-3.5" /> Open Admin Dashboard
            </Link>
          )}
        </div>
      </PageHero>

      <section className="mx-auto max-w-7xl px-5 pb-28 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          {/* Profile & Saved Delivery Information */}
          <div className="space-y-6">
            <form onSubmit={(event) => void saveProfile(event)} className="border hairline bg-card p-6 md:p-8 space-y-5">
              <div>
                <p className="eyebrow text-brass">{t("account.overview")}</p>
                <h2 className="mt-1 text-3xl">{t("account.profile")}</h2>
              </div>

              <label className="block">
                <span className="eyebrow text-muted-foreground">Display Name</span>
                <input
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  className="mt-2 w-full border hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-brass"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-muted-foreground">Phone / WhatsApp</span>
                <input
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+250 7..."
                  className="mt-2 w-full border hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-brass"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Neighborhood</span>
                  <input
                    maxLength={120}
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="e.g. Kimihurura"
                    className="mt-2 w-full border hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-brass"
                  />
                </label>
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Preferred Fulfillment</span>
                  <select
                    value={preferredFulfillment}
                    onChange={(e) => setPreferredFulfillment(e.target.value as "delivery" | "pickup")}
                    className="mt-2 w-full border hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-brass"
                  >
                    <option value="delivery">Delivery</option>
                    <option value="pickup">Counter Pickup</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="eyebrow text-muted-foreground">Saved Street Address</span>
                <input
                  maxLength={240}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, house number, landmark"
                  className="mt-2 w-full border hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-brass"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-muted-foreground">Default Delivery Instructions</span>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  className="mt-2 w-full border hairline bg-background p-3 text-sm outline-none focus:border-brass"
                />
              </label>

              <Button disabled={saving} className="eyebrow h-auto w-full bg-primary py-3.5 text-white transition hover:bg-brand">
                {saving ? "Saving…" : "Save Profile & Address"}
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-4 border hairline bg-paper p-5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <MapPin className="size-4 text-brass" />
                <span>Saved details auto-fill your Shop & Takeaway checkouts.</span>
              </div>
              <button onClick={() => void signOut()} className="eyebrow border-b border-brass pb-0.5 hover:text-brass">
                Sign out
              </button>
            </div>
          </div>

          {/* Order Tracking & Reservation History */}
          <div className="space-y-12">
            <div>
              <div className="flex items-baseline justify-between border-b hairline pb-4">
                <div>
                  <p className="eyebrow text-brass">Tracking</p>
                  <h2 className="mt-1 text-4xl">Order History</h2>
                </div>
                <span className="eyebrow text-brass">{data.orders.length} orders</span>
              </div>

              {data.orders.length === 0 ? (
                <div className="border hairline bg-card p-12 text-center mt-6">
                  <PackageCheck className="mx-auto size-8 text-brass" />
                  <p className="mt-4 font-display text-3xl italic text-muted-foreground">
                    Your bakery and takeaway orders will appear here.
                  </p>
                  <Link to="/shop" className="eyebrow mt-6 inline-block bg-primary px-6 py-3 text-primary-foreground">
                    Browse Bakery Shop
                  </Link>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {data.orders.map((order) => {
                    const stepIdx = ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number]);
                    return (
                      <article key={order.id} className="border hairline bg-card p-6">
                        <div className="flex flex-wrap items-baseline justify-between gap-3">
                          <div>
                            <p className="eyebrow text-brass">
                              Order #{order.id.slice(0, 8).toUpperCase()} · {order.status}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(
                                new Date(order.created_at),
                              )}
                            </p>
                          </div>
                          <p className="font-display text-3xl">{formatRwf(order.total_rwf)}</p>
                        </div>

                        {order.status !== "cancelled" && (
                          <div className="mt-5 grid grid-cols-3 gap-2">
                            {ORDER_STEPS.map((step, i) => {
                              const done = stepIdx >= i;
                              return (
                                <div
                                  key={step}
                                  className={cn(
                                    "flex items-center gap-1.5 border-t-2 pt-2 text-[0.68rem] uppercase tracking-wider",
                                    done ? "border-brass text-foreground" : "border-border text-muted-foreground",
                                  )}
                                >
                                  {done ? <CheckCircle2 className="size-3.5 text-brass" /> : <Clock className="size-3.5" />}
                                  <span>{step}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <ul className="mt-5 space-y-2 border-t hairline pt-4">
                          {order.order_items.map((item, index) => (
                            <li key={`${order.id}-${index}`} className="flex justify-between gap-4 text-sm">
                              <span>
                                {item.quantity} × {item.product_name}
                              </span>
                              <span>{formatRwf(item.line_total_rwf)}</span>
                            </li>
                          ))}
                        </ul>
                        {order.customer_note && (
                          <p className="mt-4 border-t hairline pt-3 text-xs italic text-muted-foreground">
                            {order.customer_note}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between border-b hairline pb-4">
                <div>
                  <p className="eyebrow text-brass">Dining & Bespoke</p>
                  <h2 className="mt-1 text-4xl">Reservations & Custom Cakes</h2>
                </div>
                <span className="eyebrow text-brass">{data.reservations.length} requests</span>
              </div>

              {data.reservations.length === 0 ? (
                <div className="mt-6 border hairline bg-paper p-8 text-center">
                  <Calendar className="mx-auto size-6 text-brass" />
                  <p className="mt-3 text-sm text-muted-foreground">
                    Table reservations and custom cake briefs you submit while signed in appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {data.reservations.map((res) => (
                    <div key={res.id} className="border hairline bg-card p-5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="eyebrow text-brass">
                          {res.type === "custom_cake" ? "Custom Cake Brief" : "Table Reservation"} · #{res.id}
                        </span>
                        <span className="border border-brass/40 px-2.5 py-0.5 text-xs uppercase text-brass">
                          {res.status}
                        </span>
                      </div>
                      <p className="mt-2 font-display text-2xl">{res.details}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Preferred schedule: {res.date} · {res.time}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

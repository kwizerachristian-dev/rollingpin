import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/hooks/use-sign-out";
import { getMyAccount, updateMyProfile } from "@/lib/account.functions";
import { formatRwf } from "@/lib/catalog";

const accountQueryOptions = queryOptions({ queryKey: ["account"], queryFn: () => getMyAccount() });

export const Route = createFileRoute("/_authenticated/account")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQueryOptions),
  head: () => ({ meta: [{ title: "My Account — The Rolling Pin Bakery" }, { name: "description", content: "Manage your customer profile and review your Rolling Pin Bakery orders." }, { name: "robots", content: "noindex,nofollow" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { data } = useSuspenseQuery(accountQueryOptions);
  const [displayName, setDisplayName] = useState(data.profile?.display_name ?? "");
  const [saving, setSaving] = useState(false);
  const updateProfile = useServerFn(updateMyProfile);
  const queryClient = useQueryClient();
  const signOut = useSignOut();

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ data: { displayName } });
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success("Your profile has been updated.");
    } catch { toast.error("Your profile could not be updated."); }
    finally { setSaving(false); }
  }

  return <><PageHero eyebrow="Customer account" title={<>Hello, <em className="text-brass">{data.profile?.display_name ?? "Customer"}.</em></>}>{data.email}</PageHero><section className="mx-auto max-w-7xl px-5 pb-28 md:px-10"><div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr]"><div><form onSubmit={(event) => void saveProfile(event)} className="border hairline bg-card p-6"><h2 className="text-3xl">Your profile</h2><label className="mt-6 block"><span className="eyebrow text-muted-foreground">Display name</span><input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="mt-2 w-full border-b border-foreground/30 bg-transparent py-3 outline-none focus:border-brass" /></label><Button disabled={saving} className="eyebrow mt-6 bg-primary px-6 py-3 text-primary-foreground">{saving ? "Saving…" : "Save profile"}</Button></form><button onClick={() => void signOut()} className="eyebrow mt-6 border-b border-brass pb-1">Sign out</button></div><div><div className="flex items-baseline justify-between border-b hairline pb-5"><h2 className="text-4xl">Order history</h2><span className="eyebrow text-brass">{data.orders.length} orders</span></div>{data.orders.length === 0 ? <p className="py-16 text-center font-display text-3xl italic text-muted-foreground">Your bakery orders will appear here.</p> : <div className="space-y-5 mt-6">{data.orders.map((order) => <article key={order.id} className="border hairline bg-card p-6"><div className="flex flex-wrap items-baseline justify-between gap-3"><div><p className="eyebrow text-brass">{order.status}</p><p className="mt-2 text-sm text-muted-foreground">{new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(order.created_at))}</p></div><p className="font-display text-3xl">{formatRwf(order.total_rwf)}</p></div><ul className="mt-5 space-y-2">{order.order_items.map((item, index) => <li key={`${order.id}-${index}`} className="flex justify-between gap-4 text-sm"><span>{item.quantity} × {item.product_name}</span><span>{formatRwf(item.line_total_rwf)}</span></li>)}</ul>{order.customer_note && <p className="mt-5 border-t hairline pt-4 text-sm italic text-muted-foreground">Note: {order.customer_note}</p>}</article>)}</div>}</div></div></section></>;
}

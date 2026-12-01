import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { useSignOut } from "@/hooks/use-sign-out";
import { getAdminOverview } from "@/lib/account.functions";
import { formatRwf } from "@/lib/catalog";

const adminQueryOptions = queryOptions({ queryKey: ["admin-overview"], queryFn: () => getAdminOverview() });

export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQueryOptions),
  head: () => ({ meta: [{ title: "Administration — The Rolling Pin Bakery" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { data } = useSuspenseQuery(adminQueryOptions);
  const signOut = useSignOut();
  if (!data.isAdmin) return <div className="mx-auto max-w-2xl px-5 py-40 text-center"><p className="eyebrow text-brass">Restricted</p><h1 className="mt-5 text-5xl">Administrator access is required.</h1><p className="mt-5 text-muted-foreground">This signed-in account has no administrator role. Ask the site owner to assign access.</p><button onClick={() => void signOut()} className="eyebrow mt-8 border-b border-brass">Sign out</button></div>;

  return <><PageHero eyebrow="Administration" title={<>Bakery <em className="text-brass">overview.</em></>}>Recent customer orders and enquiries. Access is verified against your administrator role.</PageHero><section className="mx-auto max-w-7xl px-5 pb-28 md:px-10"><div className="grid grid-cols-2 gap-5"><div className="border hairline bg-card p-6"><p className="eyebrow text-muted-foreground">Orders</p><p className="mt-2 font-display text-6xl">{data.orderCount}</p></div><div className="border hairline bg-card p-6"><p className="eyebrow text-muted-foreground">Enquiries</p><p className="mt-2 font-display text-6xl">{data.enquiryCount}</p></div></div><div className="mt-12 grid gap-10 lg:grid-cols-2"><div><h2 className="border-b hairline pb-4 text-4xl">Recent orders</h2>{data.orders.length === 0 ? <p className="py-10 text-muted-foreground">No orders yet.</p> : <div className="mt-5 space-y-4">{data.orders.map((order) => <article key={order.id} className="border hairline p-5"><div className="flex justify-between gap-4"><div><p className="eyebrow text-brass">{order.status}</p><p className="mt-1 text-xs text-muted-foreground">{new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(order.created_at))}</p></div><p className="font-display text-2xl">{formatRwf(order.total_rwf)}</p></div><ul className="mt-4 text-sm">{order.order_items.map((item, index) => <li key={`${order.id}-${index}`}>{item.quantity} × {item.product_name}</li>)}</ul>{order.customer_note && <p className="mt-3 text-sm italic text-muted-foreground">{order.customer_note}</p>}</article>)}</div>}</div><div><h2 className="border-b hairline pb-4 text-4xl">Recent enquiries</h2>{data.enquiries.length === 0 ? <p className="py-10 text-muted-foreground">No enquiries yet.</p> : <div className="mt-5 space-y-4">{data.enquiries.map((enquiry) => <article key={enquiry.id} className="border hairline p-5"><p className="eyebrow text-brass">{enquiry.subject}</p><h3 className="mt-2 text-2xl">{enquiry.name}</h3><a href={`mailto:${enquiry.email}`} className="mt-1 inline-block text-sm underline decoration-brass">{enquiry.email}</a>{enquiry.phone && <a href={`tel:${enquiry.phone}`} className="ml-3 text-sm">{enquiry.phone}</a>}<p className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground">{enquiry.message}</p></article>)}</div>}</div></div><button onClick={() => void signOut()} className="eyebrow mt-10 border-b border-brass">Sign out</button></section></>;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { formatRwf } from "@/lib/catalog";
import { buildWhatsAppOrderUrl } from "@/lib/contact";
import { useI18n } from "@/lib/i18n";

interface LastOrderSummary {
  orderId: string;
  totalRwf: number;
  fulfillment: "delivery" | "pickup";
  address: string;
  preferredDate: string;
  paymentMethod: string;
  customerName: string;
  phone: string;
  email: string;
  items: Array<{ name: string; quantity: number; priceRwf: number; sizeLabel?: string }>;
}

export const Route = createFileRoute("/order-confirmation")({
  validateSearch: (search: Record<string, unknown>): { ref?: string | undefined } => ({
    ref: typeof search["ref"] === "string" ? search["ref"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Order Confirmation — The Rolling Pin Bakery" },
      { name: "description", content: "Order summary and next steps for your Rolling Pin Bakery order." },
    ],
  }),
  component: OrderConfirmationPage,
});

function OrderConfirmationPage() {
  const { ref } = Route.useSearch();
  const { t } = useI18n();
  const [summary, setSummary] = useState<LastOrderSummary | null>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("rolling-pin-last-order");
      if (raw) {
        setSummary(JSON.parse(raw) as LastOrderSummary);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const orderRef = ref || summary?.orderId || "Recorded in Account";

  return (
    <div className="bg-ivory text-[#281A17] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-28 md:px-10 md:pt-36">
        <BakeryBreadcrumbs items={[{ label: t("orderConf.title") }]} />

        <div className="rounded-lg border border-border bg-white p-8 shadow-sm dark:border-[#2E2723] dark:bg-[#1E1916] md:p-10">
          <CheckCircle2 className="mx-auto size-12 text-burgundy" />
          <div className="mt-4 text-center">
            <p className="eyebrow text-[#8c6313]">{t("orderConf.reference")} · {orderRef}</p>
            <h1 className="mt-2 font-display text-4xl text-[#281A17] sm:text-5xl">
              {t("orderConf.title")}
            </h1>
            <p className="mt-2 text-sm text-[#74645B]">{t("orderConf.subtitle")}</p>
          </div>

          <div className="mt-8 space-y-5 border-t border-border pt-6 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-cream p-4">
              <span className="font-semibold text-[#281A17]">{t("orderConf.paymentStatus")}</span>
              <span className="rounded bg-burgundy px-3 py-1 text-xs font-semibold text-white">
                {t("orderConf.pendingPayment")}
              </span>
            </div>

            {summary && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                      {t("checkout.customerInfo")}
                    </p>
                    <p className="mt-1 font-medium">{summary.customerName}</p>
                    <p className="text-xs text-[#74645B]">{summary.phone} · {summary.email}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#74645B]">
                      {t("checkout.deliveryInfo")}
                    </p>
                    <p className="mt-1 font-medium capitalize">{summary.fulfillment}</p>
                    <p className="text-xs text-[#74645B]">{summary.address} · {summary.preferredDate}</p>
                  </div>
                </div>

                <ul className="divide-y divide-border border-y border-border py-2">
                  {summary.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between py-2.5">
                      <span>{item.quantity}× {item.name}{item.sizeLabel ? ` (${item.sizeLabel})` : ""}</span>
                      <span className="tabular-nums font-medium">{formatRwf(item.priceRwf * item.quantity)}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex justify-between font-display text-2xl text-burgundy">
                  <span>{t("cart.total")}</span>
                  <span className="tabular-nums">{formatRwf(summary.totalRwf)}</span>
                </div>
              </>
            )}

            <div className="flex flex-wrap gap-3 pt-4">
              <a
                href={buildWhatsAppOrderUrl(`Hello! Following up on Order Reference ${orderRef}.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded bg-[#25D366] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                <MessageCircle className="size-4" /> {t("orderConf.contactBakery")}
              </a>
              <Link
                to="/account"
                className="inline-flex flex-1 items-center justify-center rounded bg-burgundy px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                {t("account.orders")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

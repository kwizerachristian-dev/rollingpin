import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Cake,
  Check,
  CheckCircle2,
  Headphones,
  MessageCircle,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import winnieLogo from "@/assets/winnie-logo.jpg";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { supabase } from "@/integrations/supabase/client";
import { upsertAdminProduct, verifyAdminRole } from "@/lib/account.functions";
import { processAiMessage, type AiProposedChange } from "@/lib/ai-agent-engine";
import { chatWithAiConcierge } from "@/lib/ai.functions";
import { enrichProducts } from "@/lib/catalog";
import { listMenuItems, listShopProducts, submitContactEnquiry } from "@/lib/catalog.functions";
import { upsertAdminCategory } from "@/lib/commerce.functions";
import { buildWhatsAppOrderUrl, PICKUP_ADDRESS } from "@/lib/contact";
import { useCurrency } from "@/lib/currency";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage, type PageKey } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type RichWidgetType = "cake_builder" | "order_stepper" | "in_chat_checkout";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  suggestedProductSlugs?: string[] | undefined;
  widget?: RichWidgetType | undefined;
  suggestedLinks?: Array<{ label: string; to: string }> | undefined;
  proposal?: AiProposedChange | undefined;
  dbProposal?: {
    summary: string;
    run: () => Promise<void>;
  } | undefined;
  proposalStatus?: "pending" | "applied_draft" | "published" | "cancelled" | undefined;
}

function nowStamp() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function cleanPlainText(raw: string): string {
  return raw
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .trim();
}

export function RollingPinAiAgent({
  editorContext,
}: {
  editorContext?: { selectedPage: PageKey; selectedSectionId?: string | undefined } | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [ctaIndex, setCtaIndex] = useState(0);

  // Custom cake inline builder state
  const [cakeSize, setCakeSize] = useState<"1 kg (8 guests)" | "2 kg (18 guests)" | "3 kg Two-Tier (30 guests)">("2 kg (18 guests)");
  const [cakeFlavor, setCakeFlavor] = useState("Blackberry & Dark Chocolate");
  const [cakeDate, setCakeDate] = useState(() => {
    const d = new Date(Date.now() + 24 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [cakeInscription, setCakeInscription] = useState("");
  const [cakeLocation, setCakeLocation] = useState(`Pickup · ${PICKUP_ADDRESS}`);

  // In-chat quick checkout state
  const [checkoutZone, setCheckoutZone] = useState(`Pickup · ${PICKUP_ADDRESS} (Free)`);
  const [checkoutPayment, setCheckoutPayment] = useState("MoMo Pay");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [chatReceiptRef, setChatReceiptRef] = useState<string | null>(null);

  const pathname = useLocation({ select: (l) => l.pathname });
  const { user } = useAuthUser();
  const cart = useCart();
  const queryClient = useQueryClient();
  const { currency, formatPrice } = useCurrency();
  const { lang, t } = useI18n();
  const verifyFn = useServerFn(verifyAdminRole);
  const liveAiFn = useServerFn(chatWithAiConcierge);
  const submitEnquiryFn = useServerFn(submitContactEnquiry);
  const { doc, checkpoints, rollback } = useSiteConfig(false);

  const ctaLines = useMemo(
    () => [t("winnie.cta1"), t("winnie.cta2"), t("winnie.cta3"), t("winnie.title")],
    [t],
  );

  useEffect(() => {
    if (open) return;
    const id = setInterval(() => {
      setCtaIndex((i) => (i + 1) % ctaLines.length);
    }, 3800);
    return () => clearInterval(id);
  }, [open, ctaLines.length]);

  const { data: adminCheck } = useQuery({
    queryKey: ["ai-admin-verify", user?.id ?? "anon"],
    queryFn: async () => {
      if (!user) return { isAdmin: false };
      try {
        return await verifyFn();
      } catch {
        return { isAdmin: false };
      }
    },
    staleTime: 30_000,
  });

  const { data: rawProducts = [] } = useQuery({
    queryKey: ["shop-products"],
    queryFn: () => listShopProducts(),
    enabled: open,
    staleTime: 60_000,
  });

  const { data: menuItems = [] } = useQuery({
    queryKey: ["ai-menu-items"],
    queryFn: () => listMenuItems(),
    enabled: open,
    staleTime: 120_000,
  });

  const enrichedProducts = useMemo(() => enrichProducts(rawProducts), [rawProducts]);
  const isAdmin = Boolean(adminCheck?.isAdmin);
  const actorName = user?.email ?? "Administrator";

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      text: t("winnie.greeting"),
      timestamp: nowStamp(),
      suggestedProductSlugs: ["blackberry-opera-cake", "braided-milk-loaf", "viennoiserie-selection"],
    },
  ]);

  // Keep welcome message localized when user switches EN/FR/RW before interacting
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0]?.id === "welcome"
        ? [{ ...prev[0], text: t("winnie.greeting") }]
        : prev,
    );
  }, [lang, t]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, thinking]);

  async function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || thinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      timestamp: nowStamp(),
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) setInput("");

    const lower = text.toLowerCase();
    const wantsCustomCake = /custom|wedding|birthday|tier|cake request|gateau/.test(lower);
    const wantsOrderTrack = /track|status|delivery|where is my order/.test(lower);
    const wantsCheckout = /checkout|pay|momo|airtel|bag/.test(lower);

    setThinking(true);
    try {
      // Admin Copilot real Supabase command parser (Add product / Add category)
      if (isAdmin) {
        const addProdMatch = text.match(/^(?:add|create)\s+product\s+([^,]+?)(?:\s+price\s+(\d+))?(?:\s+category\s+(.+))?$/i);
        if (addProdMatch) {
          const prodName = addProdMatch[1]!.trim();
          const prodPrice = Number(addProdMatch[2] || 12000);
          const prodCategory = (addProdMatch[3] || "Desserts").trim();
          setMessages((prev) => [
            ...prev,
            {
              id: `a-db-${Date.now()}`,
              role: "assistant",
              timestamp: nowStamp(),
              text: `I prepared a new product record for "${prodName}" (${prodPrice.toLocaleString()} RWF · ${prodCategory}). Confirm below to write it directly to Supabase.`,
              proposalStatus: "pending",
              dbProposal: {
                summary: `Create product "${prodName}" in "${prodCategory}" at ${prodPrice} RWF`,
                run: async () => {
                  await upsertAdminProduct({
                    data: {
                      slug: prodName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                      name: prodName,
                      description: `${prodName} freshly prepared at The Rolling Pin Bakery.`,
                      category: prodCategory,
                      price_rwf: prodPrice,
                      stock_quantity: 12,
                      image_key: "opera",
                      available: true,
                      featured: false,
                      sort_order: rawProducts.length + 1,
                    },
                  });
                  await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
                  await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
                },
              },
            },
          ]);
          return;
        }

        const addCatMatch = text.match(/^(?:add|create)\s+category\s+(.+)$/i);
        if (addCatMatch) {
          const catName = addCatMatch[1]!.trim();
          setMessages((prev) => [
            ...prev,
            {
              id: `a-cat-${Date.now()}`,
              role: "assistant",
              timestamp: nowStamp(),
              text: `Ready to add the "${catName}" category to your database and storefront filters. Confirm below to publish.`,
              proposalStatus: "pending",
              dbProposal: {
                summary: `Create storefront category "${catName}"`,
                run: async () => {
                  await upsertAdminCategory({
                    data: {
                      slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                      name: catName,
                      description: `${catName} baked fresh daily at The Rolling Pin Bakery.`,
                      subcategories: [],
                      visible: true,
                      sort_order: 10,
                    },
                  });
                  await queryClient.invalidateQueries({ queryKey: ["public-categories"] });
                  await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
                },
              },
            },
          ]);
          return;
        }
      }

      const isCmsEditCmd =
        isAdmin && /replace|update|change|add recipe|section|publish|rollback|restore/.test(lower);

      let liveResponse: { usedLiveModel: boolean; reply: string; matchedSlugs: string[] } | null = null;
      if (!isCmsEditCmd) {
        try {
          const sessionRes = user ? await supabase.auth.getSession() : null;
          const authToken = sessionRes?.data.session?.access_token;
          liveResponse = await liveAiFn({
            data: { message: text, locale: lang, currency, pathname, authToken },
          });
        } catch {
          liveResponse = null;
        }
      }

      const fallbackReply = processAiMessage({
        message: text,
        pathname,
        selectedPage: editorContext?.selectedPage,
        selectedSectionId: editorContext?.selectedSectionId,
        isAdmin,
        doc,
        checkpoints,
        shopProducts: rawProducts,
        menuItems,
        locale: lang,
      });

      const finalText =
        liveResponse?.usedLiveModel && liveResponse.reply
          ? liveResponse.reply
          : cleanPlainText(fallbackReply.text);

      const matchedSlugs =
        liveResponse?.matchedSlugs?.length
          ? liveResponse.matchedSlugs
          : enrichedProducts
              .filter(
                (p) =>
                  lower.includes(p.name.toLowerCase()) ||
                  lower.includes(p.collectionTitle.toLowerCase()) ||
                  /bread|loaf|cake|croissant|mousse|pastry|recommend|best|menu|gato|umugati/.test(lower),
              )
              .slice(0, 4)
              .map((p) => p.slug);

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: finalText,
          timestamp: nowStamp(),
          suggestedProductSlugs:
            !wantsCustomCake && !wantsCheckout && matchedSlugs.length > 0 ? matchedSlugs : undefined,
          widget: wantsCustomCake
            ? "cake_builder"
            : wantsCheckout
              ? "in_chat_checkout"
              : wantsOrderTrack
                ? "order_stepper"
                : undefined,
          suggestedLinks: fallbackReply.suggestedLinks,
          proposal: fallbackReply.proposal,
          proposalStatus: fallbackReply.proposal ? "pending" : undefined,
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  async function requestHumanTakeover() {
    const takeoverRef = `HMN-${Date.now().toString().slice(-5)}`;
    try {
      await submitEnquiryFn({
        data: {
          name: user?.email?.split("@")[0] || checkoutName || "Storefront Guest",
          email: user?.email || checkoutEmail || "guest@therollingpin.rw",
          phone: checkoutPhone || "",
          subject: `Human Team Takeover ${takeoverRef}`,
          message: `Customer requested live team assistance from page ${pathname}. Recent note: "${messages.at(-1)?.text ?? ""}"`,
          company: "",
        },
      });
      toast.success("Synced to Chef Eric's team inbox.");
      setMessages((prev) => [
        ...prev,
        {
          id: `hmn-${Date.now()}`,
          role: "assistant",
          timestamp: nowStamp(),
          text: `Your message (Ref ${takeoverRef}) has been routed to our bakery team at ${doc.business.address}. You can also message us directly on WhatsApp ${doc.business.whatsappPhone || "+250783354419"}.`,
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reach staff inbox.");
    }
  }

  async function submitInlineCustomCake() {
    const estimateRwf =
      cakeSize.startsWith("1 kg") ? 38000 : cakeSize.startsWith("2 kg") ? 65000 : 115000;
    try {
      await submitEnquiryFn({
        data: {
          name: user?.email?.split("@")[0] || checkoutName || "Winnie Cake Client",
          email: user?.email || checkoutEmail || "cake-guest@therollingpin.rw",
          phone: checkoutPhone || doc.business.whatsappPhone || "+250783354419",
          subject: "Custom Cake Request (Winnie Sales Assistant)",
          message: `Size: ${cakeSize} | Flavour: ${cakeFlavor} | Date: ${cakeDate} | Fulfillment: ${cakeLocation} | Inscription: ${cakeInscription || "None"} | Estimate: ${estimateRwf} RWF`,
          company: "",
        },
      });
      toast.success("Custom cake request submitted to our bakery team.");
      setMessages((prev) => [
        ...prev,
        {
          id: `cake-ok-${Date.now()}`,
          role: "assistant",
          timestamp: nowStamp(),
          text: `Your custom cake request for ${cakeDate} (${cakeSize}, ${cakeFlavor}) has been saved! Estimated ${formatPrice(estimateRwf)}. Our bakers will confirm shortly.`,
          widget: "order_stepper",
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit cake request.");
    }
  }

  async function submitInlineChatOrder() {
    if (cart.lines.length === 0) {
      toast.info("Your bag is empty — tap + Bag on any item first.");
      return;
    }
    const fee = checkoutZone.includes("Free") ? 0 : 2500;
    const total = cart.total + fee;
    const ref = `TRP-${Date.now().toString().slice(-6)}`;
    try {
      await submitEnquiryFn({
        data: {
          name: checkoutName.trim() || user?.email?.split("@")[0] || "Bakery Guest",
          email: checkoutEmail.trim() || user?.email || "guest@therollingpin.rw",
          phone: checkoutPhone.trim() || doc.business.whatsappPhone || "+250783354419",
          subject: `Winnie Order ${ref} (${checkoutPayment})`,
          message: `Zone: ${checkoutZone} | Payment: ${checkoutPayment} | Total: ${total} RWF | Items: ${cart.lines.map((l) => `${l.quantity}x ${l.name}`).join("; ")}`,
          company: "",
        },
      });
      cart.clear();
      setChatReceiptRef(ref);
      toast.success(`Order ${ref} saved! Continuing to WhatsApp.`);
      setMessages((prev) => [
        ...prev,
        {
          id: `ord-${Date.now()}`,
          role: "assistant",
          timestamp: nowStamp(),
          text: `Order ${ref} submitted (${checkoutZone} · ${checkoutPayment}). Total ${formatPrice(total)}.`,
          widget: "order_stepper",
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save order.");
    }
  }

  function applyProposal(msgId: string, publishNow: boolean) {
    const target = messages.find((m) => m.id === msgId);
    if (!target) return;
    if (target.dbProposal) {
      void target.dbProposal
        .run()
        .then(() => {
          setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, proposalStatus: "published" } : m)));
          toast.success("Database action executed by Winnie Admin Copilot.");
        })
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : "Could not execute database update.");
        });
      return;
    }
    if (!target.proposal) return;
    target.proposal.execute(publishNow, actorName);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, proposalStatus: publishNow ? "published" : "applied_draft" } : m,
      ),
    );
    toast.success(publishNow ? "Published live with checkpoint." : "Saved draft with checkpoint.");
  }

  function handleRollbackFromChat() {
    const latest = checkpoints[0];
    if (!latest) return;
    const ok = rollback(latest.id, "previous", actorName, true);
    if (ok) toast.success(`Rolled back: ${latest.description}`);
  }

  const cakeEstimateRwf =
    cakeSize.startsWith("1 kg") ? 38000 : cakeSize.startsWith("2 kg") ? 65000 : 115000;

  return (
    <div className="no-print fixed bottom-4 right-4 z-[70] sm:bottom-5 sm:right-5">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("winnie.title")}
          className="group flex items-center gap-2.5 rounded-full border border-[#E7E2DA] bg-white p-1.5 pr-4 text-[#1C1917] shadow-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9A3412] active:scale-[0.98] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]"
        >
          <span className="relative size-11 shrink-0 overflow-hidden rounded-full border border-[#E7E2DA] bg-white dark:border-[#2E2723]">
            <img src={winnieLogo} alt={t("winnie.title")} className="h-full w-full object-cover" />
            <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-white bg-[#25D366]" />
          </span>
          <div className="hidden text-left sm:block">
            <span className="block text-xs font-bold leading-none text-[#1C1917] dark:text-[#FAF8F5]">
              Winnie
            </span>
            <span className="mt-0.5 block max-w-[165px] truncate text-[0.68rem] font-medium text-[#9A3412] transition-opacity dark:text-[#FDBA74]">
              {ctaLines[ctaIndex]}
            </span>
          </div>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label={t("winnie.title")}
          className="flex h-[min(560px,calc(100dvh-5.25rem))] w-[min(390px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-[#E7E2DA] bg-white shadow-2xl dark:border-[#2E2723] dark:bg-[#111B21]"
        >
          {/* WhatsApp-Inspired Winnie Header */}
          <div className="flex shrink-0 items-center justify-between bg-[#590B0B] px-4 py-3 text-white dark:bg-[#202C33]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-white/25 bg-white">
                <img src={winnieLogo} alt={t("winnie.title")} className="h-full w-full object-cover" />
                <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[#590B0B] bg-[#25D366]" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-white">
                  {t("winnie.title")}
                </p>
                <p className="flex items-center gap-1 text-[0.66rem] text-white/80">
                  <span>{t("winnie.status")}</span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-white/15 px-1.5 py-0.5 font-semibold text-[#FDE68A]">
                      <ShieldCheck className="size-2.5" /> Copilot
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void requestHumanTakeover()}
                title="Connect to human bakery team"
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[0.65rem] font-semibold text-white hover:bg-white/25"
              >
                <Headphones className="size-3" /> Team
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Winnie"
                className="flex size-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* WhatsApp-Inspired Conversation Stream */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#EFEAE2] p-3.5 dark:bg-[#0B141A]"
          >
            {messages.map((msg) => {
              const cards = msg.suggestedProductSlugs
                ? enrichedProducts.filter((p) => msg.suggestedProductSlugs?.includes(p.slug))
                : [];

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-2",
                    msg.role === "user" ? "items-end" : "items-start",
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[0.84rem] leading-relaxed shadow-xs",
                      msg.role === "user"
                        ? "rounded-tr-xs bg-[#9A3412] text-white dark:bg-[#005C4B]"
                        : "rounded-tl-xs bg-white text-[#1C1917] dark:bg-[#202C33] dark:text-[#E9EDEF]",
                    )}
                  >
                    <p>{msg.text}</p>
                    <span
                      className={cn(
                        "mt-1 block text-right text-[0.6rem] tabular-nums",
                        msg.role === "user" ? "text-white/75" : "text-[#78716C] dark:text-[#8696A0]",
                      )}
                    >
                      {msg.timestamp}
                    </span>
                  </div>

                  {/* Product Recommendation Cards + Official WhatsApp Ordering */}
                  {cards.length > 0 && (
                    <div className="flex w-full gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {cards.map((p) => {
                        const img = resolveSiteImage(p.image_key, p.imageUrl);
                        return (
                          <div
                            key={p.id}
                            className="w-48 shrink-0 overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-xs dark:border-[#2E2723] dark:bg-[#202C33]"
                          >
                            {img && (
                              <div className="relative h-24 overflow-hidden bg-[#F4EFE8]">
                                <img src={img.src} alt={p.name} className="h-full w-full object-cover" />
                              </div>
                            )}
                            <div className="p-2.5">
                              <p className="truncate font-display text-xs font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                                {p.name}
                              </p>
                              <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#9A3412] dark:text-[#FDBA74]">
                                {formatPrice(p.price_rwf)}
                              </p>
                              <div className="mt-2 flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    cart.add(p, {
                                      orderType: p.customizable ? "custom_cake" : "bakery",
                                      isSupabaseBacked: p.isSupabaseBacked,
                                    });
                                    toast.success(`${p.name} added to bag.`);
                                  }}
                                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#9A3412] py-1.5 text-[0.65rem] font-semibold text-white"
                                >
                                  <Plus className="size-3" /> Bag
                                </button>
                                <a
                                  href={buildWhatsAppOrderUrl(
                                    `Hello ${doc.business.brandName}! I would like to order: ${p.name} (${p.price_rwf.toLocaleString()} RWF).`,
                                    doc.business.whatsappPhone,
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center justify-center gap-1 rounded-full bg-[#25D366] px-2.5 py-1.5 text-[0.65rem] font-semibold text-white"
                                >
                                  <MessageCircle className="size-3" /> WA
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Custom Cake Builder */}
                  {msg.widget === "cake_builder" && (
                    <div className="w-full space-y-2 rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs dark:border-[#2E2723] dark:bg-[#202C33]">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A3412] dark:text-[#FDBA74]">
                          <Cake className="size-3.5" /> Custom Cake Builder
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums">
                          {formatPrice(cakeEstimateRwf)}
                        </span>
                      </div>
                      <select
                        value={cakeSize}
                        onChange={(e) => setCakeSize(e.target.value as typeof cakeSize)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                      >
                        <option value="1 kg (8 guests)">1 kg (8 guests)</option>
                        <option value="2 kg (18 guests)">2 kg (18 guests)</option>
                        <option value="3 kg Two-Tier (30 guests)">3 kg Two-Tier (30 guests)</option>
                      </select>
                      <select
                        value={cakeFlavor}
                        onChange={(e) => setCakeFlavor(e.target.value)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                      >
                        <option value="Blackberry & Dark Chocolate">Blackberry &amp; Dark Chocolate</option>
                        <option value="70% Belgian Chocolate Ganache">70% Belgian Chocolate Ganache</option>
                        <option value="Vanilla & Rwandan Passionfruit">Vanilla &amp; Rwandan Passionfruit</option>
                      </select>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={cakeDate}
                          onChange={(e) => setCakeDate(e.target.value)}
                          className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                        />
                        <select
                          value={cakeLocation}
                          onChange={(e) => setCakeLocation(e.target.value)}
                          className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                        >
                          <option value={`Pickup · ${PICKUP_ADDRESS}`}>Gikondo Pickup</option>
                          <option value="Kigali Delivery">Kigali Delivery</option>
                        </select>
                      </div>
                      <input
                        value={cakeInscription}
                        onChange={(e) => setCakeInscription(e.target.value)}
                        placeholder="Inscription message (optional)…"
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                      />
                      <button
                        type="button"
                        onClick={() => void submitInlineCustomCake()}
                        className="w-full rounded-full bg-[#9A3412] py-2 text-xs font-semibold text-white hover:bg-[#7C2D12]"
                      >
                        Submit Custom Cake Request
                      </button>
                    </div>
                  )}

                  {/* In-Chat Checkout */}
                  {msg.widget === "in_chat_checkout" && (
                    <div className="w-full space-y-2 rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs dark:border-[#2E2723] dark:bg-[#202C33]">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                          <ShoppingBag className="size-3.5 text-[#9A3412]" /> Bag Checkout ({cart.count})
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#9A3412] dark:text-[#FDBA74]">
                          {formatPrice(cart.total + (checkoutZone.includes("Free") ? 0 : 2500))}
                        </span>
                      </div>
                      <input
                        value={checkoutName}
                        onChange={(e) => setCheckoutName(e.target.value)}
                        placeholder="Full name"
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                      />
                      <input
                        value={checkoutPhone}
                        onChange={(e) => setCheckoutPhone(e.target.value)}
                        placeholder="Phone / WhatsApp (+2507...)"
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                      />
                      <select
                        value={checkoutZone}
                        onChange={(e) => setCheckoutZone(e.target.value)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                      >
                        <option value={`Pickup · ${PICKUP_ADDRESS} (Free)`}>Pickup · {PICKUP_ADDRESS} (Free)</option>
                        <option value="Kigali Delivery (+2,500 RWF)">Kigali Delivery (+2,500 RWF)</option>
                      </select>
                      <select
                        value={checkoutPayment}
                        onChange={(e) => setCheckoutPayment(e.target.value)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs dark:border-[#2E2723] dark:bg-[#111B21]"
                      >
                        <option value="MoMo Pay">MoMo Pay</option>
                        <option value="MTN Mobile Money">MTN Mobile Money</option>
                        <option value="Airtel Money">Airtel Money</option>
                        <option value="Pay on Pickup">Pay on Pickup</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void submitInlineChatOrder()}
                        className="w-full rounded-full bg-[#9A3412] py-2 text-xs font-semibold text-white hover:bg-[#7C2D12]"
                      >
                        {t("checkout.pay")}
                      </button>
                      {chatReceiptRef && (
                        <p className="rounded-lg bg-[#FFF7ED] px-2.5 py-1.5 font-mono text-[0.65rem] text-[#9A3412]">
                          Saved Order Ref: {chatReceiptRef}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Order Status Stepper */}
                  {msg.widget === "order_stepper" && (
                    <div className="w-full rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs dark:border-[#2E2723] dark:bg-[#202C33]">
                      <p className="flex items-center gap-1.5 text-xs font-bold">
                        <Truck className="size-3.5 text-[#9A3412]" /> Live Order Tracker
                      </p>
                      <div className="mt-3 grid grid-cols-5 gap-1 text-center text-[0.58rem]">
                        {["Pending", "Confirmed", "Preparing", "Courier", "Completed"].map((step, i) => (
                          <div key={step} className="space-y-1">
                            <div
                              className={cn(
                                "mx-auto flex size-6 items-center justify-center rounded-full",
                                i <= 1 ? "bg-[#9A3412] text-white" : "bg-[#F4EFE8] text-[#78716C] dark:bg-[#111B21]",
                              )}
                            >
                              {i <= 1 ? <CheckCircle2 className="size-3.5" /> : <span>{i + 1}</span>}
                            </div>
                            <span className={cn("block font-medium", i <= 1 ? "text-[#9A3412]" : "text-[#78716C]")}>
                              {step}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Admin Copilot Action Confirmation */}
                  {(msg.proposal || msg.dbProposal) && isAdmin && (
                    <div className="w-full rounded-2xl border border-[#B45309]/40 bg-white p-3 text-xs dark:bg-[#202C33]">
                      <p className="font-semibold text-[#9A3412] dark:text-[#FDBA74]">
                        Winnie Admin Copilot {msg.proposal ? `· ${msg.proposal.targetPage}` : "· Database"}
                      </p>
                      <p className="mt-0.5 text-[#78716C] dark:text-[#C5BCB3]">
                        {msg.dbProposal?.summary || msg.proposal?.summary}
                      </p>
                      {msg.proposalStatus === "pending" ? (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() => applyProposal(msg.id, true)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#9A3412] py-1.5 font-semibold text-white"
                          >
                            <Check className="size-3" /> Confirm &amp; Execute
                          </button>
                          {msg.proposal && (
                            <button
                              type="button"
                              onClick={() => applyProposal(msg.id, false)}
                              className="rounded-full border border-[#E7E2DA] px-3 py-1.5 font-semibold"
                            >
                              Draft
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center justify-between text-[#78716C]">
                          <span>Executed &amp; saved</span>
                          {msg.proposal && (
                            <button type="button" onClick={handleRollbackFromChat} className="inline-flex items-center gap-1 text-[#9A3412] underline">
                              <RotateCcw className="size-3" /> Rollback
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {msg.suggestedLinks && msg.suggestedLinks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.suggestedLinks.map((lnk) => (
                        <Link
                          key={lnk.to}
                          to={lnk.to}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-[#E7E2DA] bg-white px-2.5 py-1 text-[0.68rem] font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] dark:border-[#2E2723] dark:bg-[#202C33] dark:text-[#FAF8F5]"
                        >
                          {lnk.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {thinking && (
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2 text-xs text-[#78716C] shadow-xs dark:bg-[#202C33] dark:text-[#C5BCB3]">
                <span className="size-2 animate-ping rounded-full bg-[#25D366]" /> Winnie is typing…
              </div>
            )}
          </div>

          {/* Quick Prompt Chips & WhatsApp Order Button */}
          <div className="flex shrink-0 items-center justify-between gap-2 overflow-x-auto border-t border-[#E7E2DA] bg-white px-3 py-2 no-scrollbar dark:border-[#2E2723] dark:bg-[#202C33]">
            <div className="flex gap-1.5">
              {[
                { label: "Menu", prompt: "What pastries and breads are fresh today?" },
                { label: "Custom Cake", prompt: "Help me order a custom celebration cake" },
                { label: "Location", prompt: "Where is your pickup location and WhatsApp?" },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => void sendMessage(chip.prompt)}
                  className="shrink-0 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-[0.68rem] font-medium text-[#1C1917] hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#111B21] dark:text-[#FAF8F5]"
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <a
              href={buildWhatsAppOrderUrl(
                `Hello ${doc.business.brandName}! I would like to place an order.`,
                doc.business.whatsappPhone,
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#25D366] px-2.5 py-1 text-[0.65rem] font-bold text-white"
            >
              <MessageCircle className="size-3" /> {t("nav.whatsappOrder")}
            </a>
          </div>

          {/* WhatsApp Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex shrink-0 items-center gap-2 border-t border-[#E7E2DA] bg-[#F0F2F5] p-2.5 dark:border-[#2E2723] dark:bg-[#202C33]"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isAdmin ? "Ask Winnie or give an admin command…" : t("winnie.placeholder")}
              className="flex-1 rounded-full border border-[#E7E2DA] bg-white px-4 py-2 text-xs text-[#1C1917] placeholder:text-[#78716C] outline-none focus:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#2A3942] dark:text-[#FAF8F5]"
            />
            <button
              type="submit"
              disabled={thinking}
              aria-label="Send message"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white transition hover:opacity-90 active:scale-[0.98]"
            >
              <Send className="size-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

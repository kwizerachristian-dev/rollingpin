import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Bot,
  Cake,
  Check,
  CheckCircle2,
  Headphones,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { verifyAdminRole } from "@/lib/account.functions";
import { processAiMessage, type AiProposedChange } from "@/lib/ai-agent-engine";
import { chatWithAiConcierge } from "@/lib/ai.functions";
import { enrichProducts } from "@/lib/catalog";
import { listMenuItems, listShopProducts, submitContactEnquiry } from "@/lib/catalog.functions";
import { useCurrency } from "@/lib/currency";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage, type PageKey } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type RichWidgetType = "cake_builder" | "order_stepper" | "in_chat_checkout";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestedProductSlugs?: string[] | undefined;
  widget?: RichWidgetType | undefined;
  suggestedLinks?: Array<{ label: string; to: string }> | undefined;
  proposal?: AiProposedChange | undefined;
  proposalStatus?: "pending" | "applied_draft" | "published" | "cancelled" | undefined;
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

  // Custom cake inline builder state
  const [cakeSize, setCakeSize] = useState<"1 kg (8 guests)" | "2 kg (18 guests)" | "3 kg Two-Tier (30 guests)">("2 kg (18 guests)");
  const [cakeFlavor, setCakeFlavor] = useState("Blackberry & Dark Chocolate");
  const [cakeDate, setCakeDate] = useState(() => {
    const d = new Date(Date.now() + 48 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [cakeInscription, setCakeInscription] = useState("");
  const [cakeAtelier, setCakeAtelier] = useState("Kigali Heights");

  // In-chat quick checkout state
  const [checkoutZone, setCheckoutZone] = useState("Kigali Heights Pickup (Free)");
  const [checkoutPayment, setCheckoutPayment] = useState("MTN Mobile Money");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [chatReceiptRef, setChatReceiptRef] = useState<string | null>(null);

  const pathname = useLocation({ select: (l) => l.pathname });
  const { user } = useAuthUser();
  const cart = useCart();
  const { currency, formatPrice } = useCurrency();
  const { lang } = useI18n();
  const verifyFn = useServerFn(verifyAdminRole);
  const liveAiFn = useServerFn(chatWithAiConcierge);
  const submitEnquiryFn = useServerFn(submitContactEnquiry);
  const { doc, checkpoints, rollback } = useSiteConfig(false);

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

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Bonjour and Murakaza neza to The Rolling Pin Atelier. Ask for today's warm croissants, artisan breads, 48h custom celebration cakes, or track an order.",
      suggestedProductSlugs: [
        "blackberry-opera-cake",
        "braided-milk-loaf",
        "viennoiserie-selection",
      ],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, thinking]);

  async function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || thinking) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) setInput("");

    const lower = text.toLowerCase();
    const wantsCustomCake = /custom|wedding|birthday|tier|48h|bespoke/.test(lower);
    const wantsOrderTrack = /track|status|delivery|where is my order/.test(lower);
    const wantsCheckout = /checkout|pay|momo|airtel|bag/.test(lower);

    setThinking(true);
    try {
      // Try live OpenRouter AI when configured on server, unless admin is executing local CMS commands
      const isCmsEditCmd =
        isAdmin &&
        /replace|update|change|add recipe|section|publish|rollback|restore/.test(lower);

      let liveResponse: { usedLiveModel: boolean; reply: string; matchedSlugs: string[] } | null = null;
      if (!isCmsEditCmd) {
        try {
          liveResponse = await liveAiFn({
            data: { message: text, locale: lang, currency, pathname },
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
                  /bread|loaf|cake|croissant|mousse|pastry|recommend|best|menu/.test(lower),
              )
              .slice(0, 4)
              .map((p) => p.slug);

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: finalText,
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
      };
      setMessages((prev) => [...prev, assistantMsg]);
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
          subject: `Human Baker Takeover ${takeoverRef}`,
          message: `Customer requested live pastry team assistance from page ${pathname}. Recent note: "${messages.at(-1)?.text ?? ""}"`,
          company: "",
        },
      });
      toast.success("Synced to Chef Eric's team inbox & CRM.");
      setMessages((prev) => [
        ...prev,
        {
          id: `hmn-${Date.now()}`,
          role: "assistant",
          text: `Your conversation (Ref ${takeoverRef}) has been routed to Chef Eric's counter team at Kigali Heights. We'll respond right away or reach you via +250 787 333 729.`,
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
          name: user?.email?.split("@")[0] || checkoutName || "Concierge Cake Client",
          email: user?.email || checkoutEmail || "cake-guest@therollingpin.rw",
          phone: checkoutPhone || "+250787333729",
          subject: `Custom Cake Request (AI Concierge)`,
          message: `Size: ${cakeSize} | Flavour: ${cakeFlavor} | Date: ${cakeDate} | Pickup/Delivery: ${cakeAtelier} | Inscription: ${cakeInscription || "None"} | Estimate: ${estimateRwf} RWF`,
          company: "",
        },
      });
      toast.success("48h custom cake brief sent to Chef Eric's bake queue.");
      setMessages((prev) => [
        ...prev,
        {
          id: `cake-ok-${Date.now()}`,
          role: "assistant",
          text: `Custom cake brief submitted for ${cakeDate} (${cakeSize}, ${cakeFlavor}) at ${cakeAtelier}. Estimate ${formatPrice(estimateRwf)}. Our pastry team will confirm shortly.`,
          widget: "order_stepper",
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit cake request.");
    }
  }

  async function submitInlineChatOrder() {
    if (cart.lines.length === 0) {
      toast.info("Your bag is empty — tap + Bag on any pastry card first.");
      return;
    }
    const fee = checkoutZone.includes("Free") ? 0 : 2500;
    const total = cart.total + fee;
    const ref = `TRP-${Date.now().toString().slice(-6)}`;
    try {
      await submitEnquiryFn({
        data: {
          name: checkoutName.trim() || user?.email?.split("@")[0] || "Atelier Guest",
          email: checkoutEmail.trim() || user?.email || "guest@therollingpin.rw",
          phone: checkoutPhone.trim() || "+250787333729",
          subject: `Concierge Order ${ref} (${checkoutPayment})`,
          message: `Zone: ${checkoutZone} | Payment: ${checkoutPayment} | Total: ${total} RWF | Items: ${cart.lines.map((l) => `${l.quantity}x ${l.name}`).join("; ")}`,
          company: "",
        },
      });
      cart.clear();
      setChatReceiptRef(ref);
      toast.success(`Order ${ref} placed successfully!`);
      setMessages((prev) => [
        ...prev,
        {
          id: `ord-${Date.now()}`,
          role: "assistant",
          text: `Order ${ref} received for ${checkoutZone} (${checkoutPayment}). Total ${formatPrice(total)}.`,
          widget: "order_stepper",
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete checkout.");
    }
  }

  function applyProposal(msgId: string, publishNow: boolean) {
    const target = messages.find((m) => m.id === msgId);
    if (!target?.proposal) return;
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
    <div className="no-print fixed bottom-4 left-4 z-[70] sm:bottom-5 sm:left-5">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Chef Eric's Pastry Concierge"
          className="group flex items-center gap-2.5 rounded-full border border-[#E7E2DA] bg-white px-4 py-2.5 text-[#1C1917] shadow-lg transition hover:border-[#9A3412] active:scale-[0.98]"
        >
          <span className="relative flex size-8 items-center justify-center rounded-full bg-[#9A3412] text-white">
            <Sparkles className="size-4 transition-transform group-hover:rotate-12" />
            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-emerald-500" />
          </span>
          <div className="text-left">
            <span className="block text-xs font-bold leading-none text-[#1C1917]">
              Pastry Concierge
            </span>
            <span className="mt-0.5 block text-[0.65rem] font-medium text-[#78716C]">
              Replies instantly · EN / FR / RW
            </span>
          </div>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="Chef Eric's Pastry Concierge"
          className="fixed inset-0 z-[90] flex flex-col overflow-hidden bg-white sm:static sm:inset-auto sm:h-[600px] sm:w-[410px] sm:max-w-[calc(100vw-2rem)] sm:rounded-3xl sm:border sm:border-[#E7E2DA] sm:shadow-2xl"
        >
          {/* Rich Concierge Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#E7E2DA] bg-[#FAF8F5] px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="relative flex size-10 items-center justify-center rounded-full bg-[#9A3412] font-display text-sm font-bold text-white">
                RP
                <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-emerald-500" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-[#1C1917]">
                  Chef Eric&apos;s Pastry Concierge
                </p>
                <p className="flex items-center gap-1.5 text-[0.68rem] text-[#78716C]">
                  <span>Replies instantly • EN / FR / RW</span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-[#9A3412]">
                      · <ShieldCheck className="size-3" /> Admin
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void requestHumanTakeover()}
                title="Request live baker / staff takeover"
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] bg-white px-2.5 py-1.5 text-[0.65rem] font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412]"
              >
                <Headphones className="size-3" /> Staff
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Pastry Concierge"
                className="flex size-8 items-center justify-center rounded-full border border-[#E7E2DA] bg-white text-[#78716C] hover:text-[#1C1917]"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Interactive Messages Stream */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-[#FAF8F5]/60 p-4">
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
                      "max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs",
                      msg.role === "user"
                        ? "rounded-br-sm bg-[#9A3412] text-white"
                        : "rounded-bl-sm border border-[#E7E2DA] bg-white text-[#1C1917]",
                    )}
                  >
                    <p>{msg.text}</p>
                  </div>

                  {/* Horizontal Swipeable Pastry & Cake Cards */}
                  {cards.length > 0 && (
                    <div className="flex w-full gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                      {cards.map((p) => {
                        const img = resolveSiteImage(p.image_key, p.imageUrl);
                        return (
                          <div
                            key={p.id}
                            className="w-48 shrink-0 overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-xs"
                          >
                            {img && (
                              <div className="relative h-24 overflow-hidden bg-[#F4EFE8]">
                                <img src={img.src} alt={p.name} className="h-full w-full object-cover" />
                                <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[0.58rem] font-semibold text-[#1C1917]">
                                  {p.collectionSlug === "cakes" ? "48h Preorder" : "Fresh Now"}
                                </span>
                              </div>
                            )}
                            <div className="p-2.5">
                              <p className="truncate font-display text-xs font-bold text-[#1C1917]">
                                {p.name}
                              </p>
                              <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#9A3412]">
                                {formatPrice(p.price_rwf)}
                              </p>
                              <div className="mt-2 flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    cart.add(p, {
                                      orderType: p.customizable ? "custom_cake" : "bakery",
                                      isSupabaseBacked: p.isSupabaseBacked,
                                    });
                                    toast.success(`${p.name} added to bag.`);
                                  }}
                                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#9A3412] py-1.5 text-[0.68rem] font-semibold text-white transition active:scale-[0.98]"
                                >
                                  <Plus className="size-3" /> Bag
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    cart.add(p, {
                                      orderType: p.customizable ? "custom_cake" : "bakery",
                                      isSupabaseBacked: p.isSupabaseBacked,
                                    });
                                    setMessages((prev) => [
                                      ...prev,
                                      {
                                        id: `chk-card-${Date.now()}`,
                                        role: "assistant",
                                        text: `${p.name} is in your bag. Choose your Kigali zone & payment below to place your order.`,
                                        widget: "in_chat_checkout",
                                      },
                                    ]);
                                  }}
                                  className="rounded-full border border-[#E7E2DA] px-2.5 py-1.5 text-[0.68rem] font-semibold text-[#1C1917] hover:border-[#9A3412]"
                                >
                                  Order
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Interactive Custom Cake Builder Card */}
                  {msg.widget === "cake_builder" && (
                    <div className="w-full rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A3412]">
                          <Cake className="size-3.5" /> Interactive 48h Cake Builder
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#1C1917]">
                          {formatPrice(cakeEstimateRwf)}
                        </span>
                      </div>
                      <select
                        value={cakeSize}
                        onChange={(e) => setCakeSize(e.target.value as typeof cakeSize)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-2 text-xs outline-none"
                      >
                        <option value="1 kg (8 guests)">1 kg (8 guests)</option>
                        <option value="2 kg (18 guests)">2 kg (18 guests)</option>
                        <option value="3 kg Two-Tier (30 guests)">3 kg Two-Tier (30 guests)</option>
                      </select>
                      <select
                        value={cakeFlavor}
                        onChange={(e) => setCakeFlavor(e.target.value)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-2 text-xs outline-none"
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
                          className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                        />
                        <select
                          value={cakeAtelier}
                          onChange={(e) => setCakeAtelier(e.target.value)}
                          className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                        >
                          <option value="Kigali Heights">Kigali Heights</option>
                          <option value="Blvd de la Révolution">Blvd Atelier</option>
                          <option value="Kigali Delivery">Kigali Delivery</option>
                        </select>
                      </div>
                      <input
                        value={cakeInscription}
                        onChange={(e) => setCakeInscription(e.target.value)}
                        placeholder="Cake plaque message (optional)…"
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void submitInlineCustomCake()}
                        className="w-full rounded-full bg-[#9A3412] py-2 text-xs font-semibold text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
                      >
                        Submit 48h Cake Commission
                      </button>
                    </div>
                  )}

                  {/* In-Chat Checkout Drawer */}
                  {msg.widget === "in_chat_checkout" && (
                    <div className="w-full rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                          <ShoppingBag className="size-3.5 text-[#9A3412]" /> Instant Bag Checkout ({cart.count})
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#9A3412]">
                          {formatPrice(cart.total + (checkoutZone.includes("Free") ? 0 : 2500))}
                        </span>
                      </div>
                      <input
                        value={checkoutName}
                        onChange={(e) => setCheckoutName(e.target.value)}
                        placeholder="Your name"
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          value={checkoutPhone}
                          onChange={(e) => setCheckoutPhone(e.target.value)}
                          placeholder="MoMo / WhatsApp"
                          className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="email"
                          value={checkoutEmail}
                          onChange={(e) => setCheckoutEmail(e.target.value)}
                          placeholder="Email"
                          className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <select
                        value={checkoutZone}
                        onChange={(e) => setCheckoutZone(e.target.value)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                      >
                        <option value="Kigali Heights Pickup (Free)">Kigali Heights Pickup (Free)</option>
                        <option value="Blvd de la Révolution Pickup (Free)">Blvd de la Révolution Pickup (Free)</option>
                        <option value="Kimihurura / Kacyiru (+2,500 RWF)">Kimihurura / Kacyiru Delivery</option>
                        <option value="Nyarutarama / Kiyovu (+2,500 RWF)">Nyarutarama / Kiyovu Delivery</option>
                      </select>
                      <select
                        value={checkoutPayment}
                        onChange={(e) => setCheckoutPayment(e.target.value)}
                        className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                      >
                        <option value="MTN Mobile Money">MTN Mobile Money</option>
                        <option value="Airtel Money">Airtel Money</option>
                        <option value="Visa / Mastercard">Visa / Mastercard</option>
                        <option value="Pay at Counter">Pay at Counter</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void submitInlineChatOrder()}
                        className="w-full rounded-full bg-[#9A3412] py-2 text-xs font-semibold text-white transition hover:bg-[#7C2D12]"
                      >
                        Place Order Now
                      </button>
                      {chatReceiptRef && (
                        <div className="flex items-center justify-between rounded-xl bg-[#FFF7ED] px-3 py-2 text-[0.68rem] text-[#9A3412]">
                          <span>Receipt: {chatReceiptRef}</span>
                          <button type="button" onClick={() => window.print()} className="font-semibold underline">
                            Print
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Order Status Stepper Bubble */}
                  {msg.widget === "order_stepper" && (
                    <div className="w-full rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                        <Truck className="size-3.5 text-[#9A3412]" /> Live Kitchen &amp; Dispatch Tracker
                      </p>
                      <div className="mt-3 grid grid-cols-5 gap-1 text-center text-[0.58rem]">
                        {["Placed", "Baking", "Packed", "Courier", "Delivered"].map((step, i) => (
                          <div key={step} className="space-y-1">
                            <div
                              className={cn(
                                "mx-auto flex size-6 items-center justify-center rounded-full",
                                i <= 1 ? "bg-[#9A3412] text-white" : "bg-[#F4EFE8] text-[#78716C]",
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

                  {/* Admin AI Change Proposal Actions */}
                  {msg.proposal && isAdmin && (
                    <div className="w-full rounded-2xl border border-[#B45309]/40 bg-white p-3 text-xs">
                      <p className="font-semibold text-[#9A3412]">Admin Action · {msg.proposal.targetPage}</p>
                      <p className="mt-0.5 text-[#78716C]">{msg.proposal.summary}</p>
                      {msg.proposalStatus === "pending" ? (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() => applyProposal(msg.id, true)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#9A3412] py-1.5 font-semibold text-white"
                          >
                            <Check className="size-3" /> Confirm &amp; Publish
                          </button>
                          <button
                            type="button"
                            onClick={() => applyProposal(msg.id, false)}
                            className="rounded-full border border-[#E7E2DA] px-3 py-1.5 font-semibold text-[#1C1917]"
                          >
                            Draft
                          </button>
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center justify-between text-[#78716C]">
                          <span>Saved with checkpoint</span>
                          <button type="button" onClick={handleRollbackFromChat} className="inline-flex items-center gap-1 text-[#9A3412] underline">
                            <RotateCcw className="size-3" /> Rollback
                          </button>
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
                          className="rounded-full border border-[#E7E2DA] bg-white px-2.5 py-1 text-[0.68rem] font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412]"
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
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E7E2DA] bg-white px-4 py-2.5 text-xs text-[#78716C]">
                <Bot className="size-3.5 animate-pulse text-[#9A3412]" /> Chef Eric&apos;s concierge is replying…
              </div>
            )}
          </div>

          {/* Quick Interactive Prompt Chips + Live Bag Bar */}
          <div className="flex shrink-0 items-center justify-between gap-2 overflow-x-auto border-t border-[#E7E2DA] bg-white px-3 py-2 no-scrollbar">
            <div className="flex gap-1.5">
              {[
                { label: "Fresh Croissants", prompt: "What pastries and breads are fresh today?" },
                { label: "Build 48h Cake", prompt: "Help me design a custom 48h celebration cake" },
                { label: "Track Order", prompt: "Where is my bakery order status?" },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => void sendMessage(chip.prompt)}
                  className="shrink-0 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-[0.68rem] font-medium text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412]"
                >
                  {chip.label}
                </button>
              ))}
            </div>
            {cart.count > 0 && (
              <button
                type="button"
                onClick={() => void sendMessage("Checkout my bag now")}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-[0.68rem] font-bold text-[#9A3412]"
              >
                <ShoppingBag className="size-3" /> {cart.count} · {formatPrice(cart.total)}
              </button>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex shrink-0 items-center gap-2 border-t border-[#E7E2DA] bg-white p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isAdmin
                  ? "Ask concierge or type an edit command…"
                  : "Ask about cakes, croissants, or delivery…"
              }
              className="flex-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-xs text-[#1C1917] placeholder:text-[#78716C] outline-none focus:border-[#9A3412]"
            />
            <button
              type="submit"
              disabled={thinking}
              aria-label="Send message"
              className="flex size-9 items-center justify-center rounded-full bg-[#9A3412] text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
            >
              <Send className="size-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

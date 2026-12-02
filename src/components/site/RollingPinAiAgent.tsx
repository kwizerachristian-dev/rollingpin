import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Check, RotateCcw, Send, ShieldCheck, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useSiteConfig } from "@/hooks/use-site-config";
import { verifyAdminRole } from "@/lib/account.functions";
import { processAiMessage, type AiProposedChange } from "@/lib/ai-agent-engine";
import { listMenuItems, listShopProducts } from "@/lib/catalog.functions";
import type { PageKey } from "@/lib/site-config";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestedLinks?: Array<{ label: string; to: string }> | undefined;
  proposal?: AiProposedChange | undefined;
  proposalStatus?: "pending" | "applied_draft" | "published" | "cancelled" | undefined;
}

export function RollingPinAiAgent({
  editorContext,
}: {
  editorContext?: { selectedPage: PageKey; selectedSectionId?: string | undefined } | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const pathname = useLocation({ select: (l) => l.pathname });
  const { user } = useAuthUser();
  const verifyFn = useServerFn(verifyAdminRole);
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

  const { data: shopProducts } = useQuery({
    queryKey: ["ai-shop-products"],
    queryFn: () => listShopProducts(),
    enabled: open,
    staleTime: 120_000,
  });

  const { data: menuItems } = useQuery({
    queryKey: ["ai-menu-items"],
    queryFn: () => listMenuItems(),
    enabled: open,
    staleTime: 120_000,
  });

  const isAdmin = Boolean(adminCheck?.isAdmin);
  const actorName = user?.email ?? "Administrator";

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hello! I'm The Rolling Pin assistant. Ask me about our bakery shop, custom cakes, restaurant menu, Chef Eric's recipes, or opening hours.",
      suggestedLinks: [
        { label: "Bakery Shop", to: "/shop" },
        { label: "Restaurant Menu", to: "/menu" },
      ],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text };
    const reply = processAiMessage({
      message: text,
      pathname,
      selectedPage: editorContext?.selectedPage,
      selectedSectionId: editorContext?.selectedSectionId,
      isAdmin,
      doc,
      checkpoints,
      shopProducts,
      menuItems,
    });

    const assistantMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      text: reply.text,
      suggestedLinks: reply.suggestedLinks,
      proposal: reply.proposal,
      proposalStatus: reply.proposal ? "pending" : undefined,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    if (!rawText) setInput("");
  }

  function confirmProposal(messageId: string, publishNow: boolean) {
    if (!isAdmin) {
      toast.error("Administrator verification required.");
      return;
    }
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId || !m.proposal) return m;
        m.proposal.execute(publishNow, `AI Agent (${actorName})`);
        toast.success(
          publishNow
            ? "Change applied, checkpoint created, and published live."
            : "Change saved to Visual Editor draft with checkpoint.",
        );
        return { ...m, proposalStatus: publishNow ? "published" : "applied_draft" };
      }),
    );
  }

  const quickPrompts = isAdmin
    ? [
        "Create a new homepage section featuring our seasonal creations",
        "Update the bakery contact number to +250 787 333 729",
        "Change the Master Book Gallery cover to chocolateCake",
      ]
    : [
        "Recommend a celebration cake",
        "Show me chocolate recipes",
        "What are your opening hours?",
      ];

  return (
    <div className="no-print fixed bottom-5 left-5 z-[70]">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Rolling Pin AI Assistant"
          className="group flex items-center gap-2.5 rounded-full border border-brass/60 bg-cocoa px-4 py-3 text-cocoa-foreground shadow-xl backdrop-blur-md transition hover:border-brass hover:bg-primary"
        >
          <Sparkles className="size-4 text-brass transition-transform group-hover:rotate-12" />
          <span className="eyebrow text-[0.65rem]">
            {isAdmin ? "Atelier AI · Admin" : "Bakery Assistant"}
          </span>
        </button>
      ) : (
        <section
          role="dialog"
          aria-label="The Rolling Pin AI Assistant"
          className="flex h-[min(560px,calc(100svh-40px))] w-[min(390px,calc(100vw-32px))] flex-col overflow-hidden border border-brass/50 bg-background shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200"
        >
          <header className="flex items-center justify-between border-b hairline bg-cocoa px-4 py-3 text-cocoa-foreground">
            <div className="flex items-center gap-2.5">
              <Bot className="size-5 text-brass" />
              <div>
                <p className="eyebrow text-[0.62rem] text-brass">
                  {isAdmin ? "Authorized Admin AI" : "The Rolling Pin AI"}
                </p>
                <p className="font-display text-lg leading-none">
                  {isAdmin ? "Site & Operations Copilot" : "Culinary & Order Guide"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <span title="Server-verified Admin Mode" className="text-brass">
                  <ShieldCheck className="size-4" />
                </span>
              )}
              <button
                type="button"
                aria-label="Close AI Assistant"
                onClick={() => setOpen(false)}
                className="p-1 text-cocoa-foreground/75 hover:text-brass"
              >
                <X className="size-4" />
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex flex-col",
                  m.role === "user" ? "items-end" : "items-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[88%] px-3.5 py-2.5 leading-relaxed",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border hairline bg-card text-card-foreground",
                  )}
                >
                  <p>{m.text}</p>
                </div>

                {m.suggestedLinks && m.suggestedLinks.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.suggestedLinks.map((link) => (
                      <Link
                        key={link.to + link.label}
                        to={link.to}
                        onClick={() => setOpen(false)}
                        className="border border-brass/50 bg-paper px-2.5 py-1 text-xs text-foreground transition hover:bg-brass hover:text-cocoa"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}

                {m.proposal && (
                  <div className="mt-2 w-full border border-brass/60 bg-paper p-3 text-xs space-y-2">
                    <p className="eyebrow text-[0.6rem] text-brass">
                      Proposed Change · {m.proposal.targetPage}
                    </p>
                    <p className="font-medium text-foreground">{m.proposal.summary}</p>
                    <div className="grid gap-1.5 border-y hairline py-2">
                      <p className="text-muted-foreground">
                        <strong className="text-foreground">Before:</strong> {m.proposal.beforePreview}
                      </p>
                      <p className="text-foreground">
                        <strong className="text-brass">After:</strong> {m.proposal.afterPreview}
                      </p>
                    </div>

                    {m.proposalStatus === "pending" ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => confirmProposal(m.id, true)}
                          className="inline-flex items-center gap-1 bg-primary px-2.5 py-1.5 text-[0.65rem] uppercase tracking-wider text-primary-foreground hover:bg-brass hover:text-cocoa"
                        >
                          <Check className="size-3" /> Apply & Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmProposal(m.id, false)}
                          className="border border-brass px-2.5 py-1.5 text-[0.65rem] uppercase tracking-wider text-brass hover:bg-brass hover:text-cocoa"
                        >
                          Save Draft
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMessages((prev) =>
                              prev.map((item) =>
                                item.id === m.id ? { ...item, proposalStatus: "cancelled" } : item,
                              ),
                            )
                          }
                          className="border hairline px-2.5 py-1.5 text-[0.65rem] uppercase tracking-wider text-muted-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="text-[0.68rem] italic text-brass">
                        Status: {m.proposalStatus === "published" ? "Applied & Published (Checkpoint saved)" : m.proposalStatus === "applied_draft" ? "Saved to Draft (Checkpoint saved)" : "Cancelled"}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick prompts & rollback bar */}
          <div className="border-t hairline bg-paper px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="shrink-0 border hairline bg-background px-2.5 py-1 text-[0.68rem] text-muted-foreground hover:border-brass hover:text-foreground"
                >
                  {prompt}
                </button>
              ))}
            </div>
            {isAdmin && checkpoints.length > 0 && (
              <div className="mt-1 flex items-center justify-between text-[0.68rem] text-muted-foreground">
                <span className="truncate">Last checkpoint: {checkpoints[0]?.description}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (checkpoints[0]) {
                      rollback(checkpoints[0].id, "previous", actorName, true);
                      toast.success("Rolled back latest checkpoint.");
                    }
                  }}
                  className="inline-flex shrink-0 items-center gap-1 text-brass hover:underline"
                >
                  <RotateCcw className="size-3" /> Undo
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t hairline bg-background p-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isAdmin ? "Instruct AI or ask about operations…" : "Ask about cakes, menu, recipes…"}
              className="flex-1 bg-transparent px-2 py-1.5 text-sm outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="inline-flex size-9 items-center justify-center bg-primary text-primary-foreground transition hover:bg-brass hover:text-cocoa"
            >
              <Send className="size-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

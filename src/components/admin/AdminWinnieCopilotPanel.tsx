import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  Download,
  FileText,
  ImagePlus,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import winnieLogo from "@/assets/winnie-logo.jpg";
import { useSiteConfig } from "@/hooks/use-site-config";
import { supabase } from "@/integrations/supabase/client";
import {
  confirmCopilotPlan,
  deleteCopilotThread,
  getAdminAiProviderConfigs,
  listCopilotThreads,
  saveCopilotThread,
  winnieAdminCopilotChat,
  type CopilotAttachedFile,
  type CopilotPendingPlan,
  type CopilotSiteMutation,
  type CopilotThreadMessage,
  type CopilotThreadRecord,
  type GeneratedCopilotFile,
} from "@/lib/ai.functions";
import { formatTokenCount } from "@/lib/ai-models";
import { saveAdminMediaAsset } from "@/lib/commerce.functions";
import { createDefaultAiSettings, type PageKey, type SiteDocument } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const LOCAL_THREADS_KEY = "rolling-pin-admin-copilot-threads-v1";
const ACTIVE_THREAD_KEY = "rolling-pin-admin-copilot-active-v1";

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function makeWelcomeMessage(): CopilotThreadMessage {
  return {
    id: `welcome-${Date.now()}`,
    role: "assistant",
    timestamp: nowTime(),
    text: "Hello! I am Winnie AI Copilot inside your Admin Workspace. You are already signed in as an Administrator — ask me for live order/inventory analytics or instruct me directly to create/edit/delete products, adjust stock or prices, update orders, launch promotions, or edit and publish website pages.",
  };
}

function createFreshThread(): CopilotThreadRecord {
  return {
    id: `local-${Date.now()}`,
    title: "New Copilot Session",
    messages: [makeWelcomeMessage()],
    updated_at: new Date().toISOString(),
  };
}

export function AdminWinnieCopilotPanel({
  actorEmail,
  onDataMutated,
  drawerMode = false,
  onCloseDrawer,
}: {
  actorEmail: string;
  onDataMutated?: () => Promise<void>;
  drawerMode?: boolean;
  onCloseDrawer?: () => void;
}) {
  const [historyOpen, setHistoryOpen] = useState(!drawerMode);
  const queryClient = useQueryClient();
  const { doc: siteDoc, mutate: mutateSite, syncFromServer } = useSiteConfig(true);
  const aiSettings = siteDoc.aiSettings ?? createDefaultAiSettings();
  const copilotChatFn = useServerFn(winnieAdminCopilotChat);
  const listThreadsFn = useServerFn(listCopilotThreads);
  const saveThreadFn = useServerFn(saveCopilotThread);
  const deleteThreadFn = useServerFn(deleteCopilotThread);
  const [attachedImages, setAttachedImages] = useState<Array<{ name: string; url: string }>>([]);
  const [attachedFiles, setAttachedFiles] = useState<CopilotAttachedFile[]>([]);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);

  const vaultQuery = useQuery({
    queryKey: ["admin-ai-vault"],
    queryFn: () => getAdminAiProviderConfigs(),
    staleTime: 30_000,
    retry: false,
  });
  const openRouterCfg = vaultQuery.data?.configs.find((c) => c.provider === "openrouter");
  const ledger = openRouterCfg?.tokenLedger;
  const tokensUsed = ledger?.totalTokens ?? 0;
  const tokenBudget = ledger?.tokenBudget ?? aiSettings.tokenBudget ?? 1_000_000;
  const tokensLeft = Math.max(0, tokenBudget - tokensUsed);

  const threadsQuery = useQuery({
    queryKey: ["admin-copilot-threads"],
    queryFn: () => listThreadsFn(),
    staleTime: 30_000,
  });

  const [threads, setThreads] = useState<CopilotThreadRecord[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(LOCAL_THREADS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CopilotThreadRecord[];
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // Ignore storage read error
      }
    }
    return [createFreshThread()];
  });

  const [activeId, setActiveId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(ACTIVE_THREAD_KEY) || "";
    }
    return "";
  });

  // Hydrate saved Supabase threads seamlessly once loaded
  useEffect(() => {
    const dbThreads = threadsQuery.data ?? [];
    if (dbThreads.length > 0) {
      setThreads(dbThreads);
      setActiveId((prev) => (prev && dbThreads.some((t) => t.id === prev) ? prev : dbThreads[0]!.id));
    } else if (!activeId && threads[0]) {
      setActiveId(threads[0].id);
    }
  }, [threadsQuery.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist locally on every thread change so zero context is ever lost
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(LOCAL_THREADS_KEY, JSON.stringify(threads.slice(0, 30)));
      if (activeId) window.localStorage.setItem(ACTIVE_THREAD_KEY, activeId);
    } catch {
      // Ignore storage write error
    }
  }, [threads, activeId]);

  const activeThread = threads.find((t) => t.id === activeId) ?? threads[0] ?? createFreshThread();
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [activeThread.messages.length, thinking]);

  function applySiteMutations(mutations: CopilotSiteMutation[]) {
    for (const m of mutations) {
      if (m.type === "update_site_page" && m.page) {
        const pg = m.page as PageKey;
        mutateSite(
          (doc) => {
            const list = doc.pages[pg];
            if (!list || list.length === 0) return;
            const target = list[0]!;
            if (m.heading) target.heading = m.heading;
            if (m.body) target.body = m.body;
            if (m.eyebrow) target.eyebrow = m.eyebrow;
          },
          {
            targetPage: pg,
            description: `Winnie Copilot updated ${pg} page`,
            actor: actorEmail,
            actorType: "ai_agent",
            autoPublish: true,
          },
        );
      } else if (m.type === "update_business_contact") {
        mutateSite(
          (doc) => {
            if (m.phone) {
              doc.business.phone = m.phone;
              doc.business.phoneDisplay = m.phone;
            }
            if (m.whatsappPhone) doc.business.whatsappPhone = m.whatsappPhone;
            if (m.email) doc.business.email = m.email;
            if (m.address) doc.business.address = m.address;
          },
          {
            targetPage: "contact",
            description: "Winnie Copilot updated business contact details",
            actor: actorEmail,
            actorType: "ai_agent",
            autoPublish: true,
          },
        );
      }
    }
  }

  async function persistThreadToDb(thread: CopilotThreadRecord) {
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(thread.id);
      const res = await saveThreadFn({
        data: {
          ...(isUuid ? { id: thread.id } : {}),
          title: thread.title,
          messages: thread.messages,
        },
      });
      if (res.id && !isUuid) {
        const newUuid = res.id;
        setThreads((prev) => prev.map((t) => (t.id === thread.id ? { ...t, id: newUuid } : t)));
        setActiveId(newUuid);
      }
    } catch {
      // LocalStorage preserves full history automatically even before 0005 SQL
    }
  }

  function downloadGeneratedFile(file: GeneratedCopilotFile) {
    const blob = new Blob([file.content], { type: file.mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleAttachFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      toast.error("Please select a file smaller than 6 MB.");
      return;
    }
    setUploadingAttachment(true);
    try {
      const isImage = file.type.startsWith("image/");
      const isTextLike =
        file.type.startsWith("text/") ||
        /\.(txt|md|csv|json|sql|xml|html|css|ts|tsx|js|jsx|yaml|yml|log)$/i.test(file.name);

      if (isImage) {
        let publicUrl = "";
        if (supabase) {
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
          const path = `uploads/${Date.now()}-${safeName}`;
          const { error: uploadErr } = await supabase.storage
            .from("bakery-media")
            .upload(path, file, { cacheControl: "3600", upsert: true });
          if (!uploadErr) {
            const { data } = supabase.storage.from("bakery-media").getPublicUrl(path);
            if (data?.publicUrl) publicUrl = data.publicUrl;
          }
        }
        if (!publicUrl) {
          publicUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("Could not read selected image."));
            reader.readAsDataURL(file);
          });
        }
        await saveAdminMediaAsset({
          data: {
            name: file.name,
            url: publicUrl,
            caption: file.name.replace(/\.[^.]+$/, ""),
            alt: file.name.replace(/\.[^.]+$/, ""),
            source: "copilot-upload",
          },
        }).catch(() => {});
        setAttachedImages((prev) => [...prev, { name: file.name, url: publicUrl }]);
        toast.success(`Attached image "${file.name}".`);
      } else {
        let textContent: string | undefined;
        if (isTextLike) {
          textContent = (await file.text()).slice(0, 35_000);
        }
        let uploadedUrl: string | undefined;
        if (supabase) {
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
          const path = `documents/${Date.now()}-${safeName}`;
          const { error: uploadErr } = await supabase.storage
            .from("bakery-media")
            .upload(path, file, { cacheControl: "3600", upsert: true });
          if (!uploadErr) {
            const { data } = supabase.storage.from("bakery-media").getPublicUrl(path);
            if (data?.publicUrl) uploadedUrl = data.publicUrl;
          }
        }
        setAttachedFiles((prev) => [
          ...prev,
          {
            name: file.name,
            mimeType: file.type || "application/octet-stream",
            size: file.size,
            textContent,
            url: uploadedUrl,
          },
        ]);
        toast.success(`Attached document "${file.name}" for Winnie Copilot.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "File upload failed.");
    } finally {
      setUploadingAttachment(false);
      e.target.value = "";
    }
  }

  async function sendInstruction(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || thinking) return;

    const currentImages = attachedImages;
    const currentFiles = attachedFiles;
    const attachmentLabels = [
      ...currentImages.map((a) => a.name),
      ...currentFiles.map((f) => f.name),
    ];
    const displayText = attachmentLabels.length
      ? `${text}\n[Attached: ${attachmentLabels.join(", ")}]`
      : text;

    const userMsg: CopilotThreadMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: displayText,
      timestamp: nowTime(),
    };
    const nextTitle =
      activeThread.title === "New Copilot Session"
        ? text.slice(0, 48)
        : activeThread.title;

    const updatedWithUser: CopilotThreadRecord = {
      ...activeThread,
      title: nextTitle,
      messages: [...activeThread.messages, userMsg],
      updated_at: new Date().toISOString(),
    };
    setThreads((prev) => prev.map((t) => (t.id === activeThread.id ? updatedWithUser : t)));
    if (!rawText) {
      setInput("");
      setAttachedImages([]);
      setAttachedFiles([]);
    }

    setThinking(true);
    try {
      const historyPayload = updatedWithUser.messages.slice(-14).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      const res = await copilotChatFn({
        data: {
          message: text,
          history: historyPayload,
          attachedImages: currentImages,
          attachedFiles: currentFiles,
        },
      });

      if (res.autoExecuted) {
        if (res.updatedSiteDocument && typeof res.updatedSiteDocument === "object") {
          syncFromServer(res.updatedSiteDocument as Partial<SiteDocument>);
        }
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
          queryClient.invalidateQueries({ queryKey: ["shop-products"] }),
          queryClient.invalidateQueries({ queryKey: ["public-categories"] }),
          queryClient.invalidateQueries({ queryKey: ["public-campaigns"] }),
          queryClient.invalidateQueries({ queryKey: ["bakery-storage-files"] }),
          queryClient.invalidateQueries({ queryKey: ["system-change-history"] }),
        ]);
        await onDataMutated?.();
        if (res.executedOps?.length) {
          toast.success(`Executed automatically (${res.executedOps.length} action(s)).`);
        }
      }

      if (res.tokenInfo) {
        void queryClient.invalidateQueries({ queryKey: ["admin-ai-vault"] });
      }
      if (res.aiError) {
        toast.warning(`Fallback active — ${res.aiError.slice(0, 140)}`);
      }

      const aiMsg: CopilotThreadMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: res.reply,
        timestamp: nowTime(),
        pendingPlan: res.pendingPlan as CopilotPendingPlan | undefined,
        planStatus: res.pendingPlan ? "pending" : undefined,
        executedOps: res.executedOps && res.executedOps.length > 0 ? res.executedOps : undefined,
        generatedFiles:
          res.generatedFiles && res.generatedFiles.length > 0 ? res.generatedFiles : undefined,
        tokenInfo: res.tokenInfo,
      };
      const finalThread: CopilotThreadRecord = {
        ...updatedWithUser,
        messages: [...updatedWithUser.messages, aiMsg],
        updated_at: new Date().toISOString(),
      };
      setThreads((prev) => prev.map((t) => (t.id === updatedWithUser.id ? finalThread : t)));
      void persistThreadToDb(finalThread);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Winnie Copilot could not complete that request.");
    } finally {
      setThinking(false);
    }
  }

  async function handleConfirmPlan(msg: CopilotThreadMessage) {
    if (!msg.pendingPlan || msg.planStatus !== "pending") return;
    setThinking(true);
    try {
      const res = await confirmCopilotPlan({ data: { actionsJson: msg.pendingPlan.actionsJson } });
      if (res.updatedSiteDocument && typeof res.updatedSiteDocument === "object") {
        syncFromServer(res.updatedSiteDocument as Partial<SiteDocument>);
      } else if (res.siteMutations.length > 0) {
        applySiteMutations(res.siteMutations);
      }

      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
      await queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      await queryClient.invalidateQueries({ queryKey: ["public-campaigns"] });
      await queryClient.invalidateQueries({ queryKey: ["bakery-storage-files"] });
      await queryClient.invalidateQueries({ queryKey: ["system-change-history"] });
      await onDataMutated?.();

      const updatedThread: CopilotThreadRecord = {
        ...activeThread,
        messages: activeThread.messages.map((m) =>
          m.id === msg.id
            ? {
                ...m,
                planStatus: "confirmed",
                executedOps: res.executedOps,
              }
            : m,
        ),
        updated_at: new Date().toISOString(),
      };
      setThreads((prev) => prev.map((t) => (t.id === activeThread.id ? updatedThread : t)));
      void persistThreadToDb(updatedThread);
      toast.success(`Confirmed & executed ${res.executedOps.length} operation(s).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Execution failed.");
    } finally {
      setThinking(false);
    }
  }

  function handleCancelPlan(msgId: string) {
    const updatedThread: CopilotThreadRecord = {
      ...activeThread,
      messages: activeThread.messages.map((m) =>
        m.id === msgId ? { ...m, planStatus: "cancelled" } : m,
      ),
      updated_at: new Date().toISOString(),
    };
    setThreads((prev) => prev.map((t) => (t.id === activeThread.id ? updatedThread : t)));
    void persistThreadToDb(updatedThread);
    toast.info("Task cancelled — no changes were applied.");
  }

  function startNewThread() {
    const fresh = createFreshThread();
    setThreads((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
  }

  async function removeThread(id: string) {
    const remaining = threads.filter((t) => t.id !== id);
    if (remaining.length === 0) {
      const fresh = createFreshThread();
      setThreads([fresh]);
      setActiveId(fresh.id);
    } else {
      setThreads(remaining);
      if (activeId === id) setActiveId(remaining[0]!.id);
    }
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id)) {
      await deleteThreadFn({ data: { id } }).catch(() => {});
    }
  }

  return (
    <div
      className={cn(
        "relative grid min-w-0 gap-4",
        drawerMode
          ? "h-full grid-cols-1"
          : historyOpen
            ? "lg:grid-cols-[280px_1fr]"
            : "grid-cols-1",
      )}
    >
      {/* Collapsible Saved Conversations History Drawer */}
      {historyOpen && (
        <aside
          className={cn(
            "flex flex-col rounded-2xl border border-[#E5D9CB] bg-white p-4 shadow-2xs dark:border-[#33261F] dark:bg-[#1B130F]",
            drawerMode
              ? "absolute inset-y-0 left-0 z-20 w-[280px] max-w-[85%] shadow-2xl"
              : "h-[calc(100vh-12rem)] min-h-[500px]",
          )}
        >
          <div className="flex items-center justify-between border-b border-[#E5D9CB] pb-3 dark:border-[#33261F]">
            <div>
              <p className="font-display text-base font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                Saved Conversations
              </p>
              <p className="text-[0.65rem] text-[#6E5648] dark:text-[#BCA89B]">
                {threads.length} thread{threads.length === 1 ? "" : "s"} in memory
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={startNewThread}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#C68343] px-3 py-1 text-xs font-semibold text-[#1D120C] hover:bg-[#ad6d32]"
              >
                <MessageSquarePlus className="size-3.5" /> New
              </button>
              {drawerMode && (
                <button
                  type="button"
                  aria-label="Hide conversation history"
                  onClick={() => setHistoryOpen(false)}
                  className="inline-flex size-8 items-center justify-center rounded-full border border-[#E5D9CB] text-[#6E5648] dark:border-[#33261F]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {threads.map((thread) => (
              <div
                key={thread.id}
                className={cn(
                  "group flex items-start justify-between gap-2 rounded-xl border p-3 transition",
                  thread.id === activeThread.id
                    ? "border-[#C68343] bg-[#F4E6D4]/70 dark:border-[#D49354]/60 dark:bg-[#2A1C14]"
                    : "border-[#E5D9CB] bg-[#FAF6F0] hover:border-[#C68343]/50 dark:border-[#33261F] dark:bg-[#130D0A]",
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(thread.id);
                    if (drawerMode) setHistoryOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-sans text-xs font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                    {thread.title}
                  </p>
                  <p className="mt-0.5 text-[0.65rem] text-[#6E5648] dark:text-[#BCA89B]">
                    {thread.messages.length} msgs · {new Date(thread.updated_at).toLocaleDateString()}
                  </p>
                </button>
                <button
                  type="button"
                  aria-label="Delete thread"
                  onClick={() => void removeThread(thread.id)}
                  className="rounded p-1.5 text-[#6E5648] opacity-70 hover:text-red-600 group-hover:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* Main Dedicated Admin Winnie Copilot Workspace */}
      <section
        className={cn(
          "flex min-w-0 flex-col overflow-hidden bg-white dark:bg-[#1B130F]",
          drawerMode
            ? "h-full"
            : "h-[calc(100vh-12rem)] min-h-[500px] rounded-2xl border border-[#E5D9CB] shadow-2xs dark:border-[#33261F]",
        )}
      >
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D9CB] bg-[#FAF6F0] px-4 py-3 dark:border-[#33261F] dark:bg-[#130D0A]">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={winnieLogo}
              alt="Winnie AI Copilot"
              className="size-9 shrink-0 rounded-full border border-[#C68343]/50 object-cover"
            />
            <div className="min-w-0">
              <h2 className="flex flex-wrap items-center gap-1.5 font-display text-lg font-bold leading-tight text-[#1D120C] dark:text-[#F7EFE6]">
                Winnie Super AI Copilot
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[0.58rem] font-bold uppercase",
                    aiSettings.turboMode
                      ? "bg-blue-600 text-white"
                      : aiSettings.autonomousMode
                        ? "bg-emerald-600 text-white"
                        : "bg-[#F4E6D4] text-[#5E172E] dark:bg-[#2A1C14] dark:text-[#E6B177]",
                  )}
                >
                  {aiSettings.turboMode ? (
                    <>
                      <Zap className="size-2.5" /> Turbo
                    </>
                  ) : aiSettings.autonomousMode ? (
                    "Autonomous"
                  ) : (
                    <>
                      <ShieldCheck className="size-2.5" /> Blue Confirm
                    </>
                  )}
                </span>
              </h2>
              <p className="truncate font-mono text-[0.62rem] text-[#6E5648] dark:text-[#BCA89B]">
                {formatTokenCount(tokensUsed)} used · {formatTokenCount(tokensLeft)} left · {aiSettings.copilotModel}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#E5D9CB] bg-white px-3 text-xs font-semibold text-[#1D120C] transition hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F] dark:text-[#F7EFE6]"
            >
              <span>{historyOpen ? "Hide History" : `History (${threads.length})`}</span>
            </button>
            <button
              type="button"
              onClick={startNewThread}
              title="Start new conversation"
              className="inline-flex size-9 items-center justify-center rounded-full border border-[#E5D9CB] bg-white text-[#1D120C] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F] dark:text-[#F7EFE6]"
            >
              <MessageSquarePlus className="size-4" />
            </button>
            {drawerMode && onCloseDrawer && (
              <button
                type="button"
                aria-label="Close Winnie AI Copilot"
                onClick={onCloseDrawer}
                className="inline-flex size-9 items-center justify-center rounded-full bg-[#1D120C] text-[#FAF6F0] transition hover:bg-[#5E172E] dark:bg-[#D49354] dark:text-[#130D0A]"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </header>

        {/* Message Stream */}
        <div
          ref={scrollRef}
          className="flex-1 space-y-4 overflow-y-auto bg-[#FAF8F5]/60 p-5 dark:bg-[#14110F]/60"
        >
          {activeThread.messages.map((msg) => (
            <div
              key={msg.id}
              className={cn("flex flex-col gap-1.5", msg.role === "user" ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs",
                  msg.role === "user"
                    ? "rounded-br-xs bg-[#9A3412] text-white"
                    : "rounded-bl-xs border border-[#E7E2DA] bg-white text-[#1C1917] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]",
                )}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>
                <span
                  className={cn(
                    "mt-1 block text-right text-[0.6rem] tabular-nums",
                    msg.role === "user" ? "text-white/75" : "text-[#78716C] dark:text-[#A89F95]",
                  )}
                >
                  {msg.timestamp}
                </span>
              </div>

              {msg.pendingPlan && (
                <div className="w-full max-w-[85%] rounded-2xl border border-blue-200 bg-white p-3.5 text-xs shadow-2xs dark:border-blue-900/60 dark:bg-[#1E1916]">
                  <ul className="list-disc space-y-1 pl-4 text-[#1C1917] dark:text-[#FAF8F5]">
                    {msg.pendingPlan.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {msg.planStatus === "pending" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={thinking}
                        onClick={() => void handleConfirmPlan(msg)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-blue-600 px-5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-3.5" />
                        {msg.pendingPlan.hasGitCommit ? "Confirm & Commit to main" : "Confirm"}
                      </button>
                      <button
                        type="button"
                        disabled={thinking}
                        onClick={() => handleCancelPlan(msg.id)}
                        className="rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-1.5 text-xs font-semibold text-[#78716C] hover:border-red-300 hover:text-red-700 dark:border-[#2E2723] dark:bg-[#14110F]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  {msg.planStatus === "cancelled" && (
                    <p className="mt-2 text-[0.68rem] font-semibold text-[#78716C]">
                      Cancelled — no changes applied.
                    </p>
                  )}
                </div>
              )}

              {msg.generatedFiles && msg.generatedFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {msg.generatedFiles.map((file) => (
                    <button
                      key={file.name}
                      type="button"
                      onClick={() => downloadGeneratedFile(file)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                    >
                      <Download className="size-3.5" /> {file.name}
                    </button>
                  ))}
                </div>
              )}

              {msg.tokenInfo && (
                <span className="px-1 font-mono text-[0.58rem] text-[#78716C]">
                  {msg.tokenInfo.totalTokens} tokens · slot #{msg.tokenInfo.usedSlot || "ENV"} ·{" "}
                  {msg.tokenInfo.model?.split("/")[1] || msg.tokenInfo.model}
                </span>
              )}

              {msg.executedOps && msg.executedOps.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.executedOps.map((op) => (
                    <span
                      key={op}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[0.68rem] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="size-3" /> {op}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {thinking && (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E7E2DA] bg-white px-4 py-2.5 text-xs text-[#78716C] dark:border-[#2E2723] dark:bg-[#1E1916]">
              <Sparkles className="size-3.5 animate-pulse text-[#9A3412]" /> Winnie Copilot is analyzing &amp; executing…
            </div>
          )}
        </div>

        {/* Quick Admin Prompt Chips */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-[#E7E2DA] bg-white px-4 py-2.5 no-scrollbar dark:border-[#2E2723] dark:bg-[#1E1916]">
          {[
            "Add Admin section Kitchen QA Checklist to settings",
            "Summarize live orders, revenue, and low-stock products",
            "Show all images on the About page and Media Library",
            "Set the stock of Croissant to 40",
            "Create a 10% weekend promotion code WEEKEND10",
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void sendInstruction(prompt)}
              className="shrink-0 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-1 text-[0.68rem] font-medium text-[#1C1917] transition hover:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Attached Image & Document Preview Bar */}
        {(attachedImages.length > 0 || attachedFiles.length > 0) && (
          <div className="flex flex-wrap gap-2 border-t border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 dark:border-[#2E2723] dark:bg-[#14110F]">
            {attachedImages.map((img) => (
              <div
                key={img.url}
                className="inline-flex items-center gap-2 rounded-full border border-[#E7E2DA] bg-white px-2.5 py-1 text-[0.68rem] dark:border-[#2E2723] dark:bg-[#1E1916]"
              >
                <img src={img.url} alt={img.name} className="size-5 rounded-full object-cover" />
                <span className="max-w-[140px] truncate font-medium">{img.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachedImages((prev) => prev.filter((x) => x.url !== img.url))}
                  className="text-[#78716C] hover:text-red-600"
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
            {attachedFiles.map((f) => (
              <div
                key={f.name}
                className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[0.68rem] text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200"
              >
                <FileText className="size-3.5" />
                <span className="max-w-[160px] truncate font-medium">{f.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachedFiles((prev) => prev.filter((x) => x.name !== f.name))}
                  className="hover:text-red-600"
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendInstruction();
          }}
          className="flex items-center gap-2 border-t border-[#E7E2DA] bg-white p-3.5 dark:border-[#2E2723] dark:bg-[#1E1916]"
        >
          <label
            title="Attach any image, CSV, JSON, SQL, TXT, Markdown, code, or document"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5 text-xs font-semibold text-[#1C1917] transition hover:border-blue-500 dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
          >
            <ImagePlus className="size-4 text-blue-600" />
            <span className="hidden sm:inline">{uploadingAttachment ? "Uploading…" : "File"}</span>
            <input
              type="file"
              accept="image/*,.txt,.md,.csv,.json,.sql,.xml,.html,.css,.ts,.tsx,.js,.jsx,.pdf,.doc,.docx"
              className="sr-only"
              onChange={(e) => void handleAttachFile(e)}
            />
          </label>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Instruct Winnie Copilot (e.g., 'Replace the About page hero image with this' or 'Delete image ... from media')…"
            className="flex-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2.5 text-xs text-[#1C1917] outline-none focus:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
          />
          <button
            type="submit"
            disabled={thinking || uploadingAttachment}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#9A3412] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#7C2D12] disabled:opacity-50"
          >
            <Send className="size-3.5" /> Run
          </button>
        </form>
      </section>
    </div>
  );
}

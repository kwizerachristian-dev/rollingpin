import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import winnieLogo from "@/assets/winnie-logo.jpg";
import { AdminWinnieCopilotPanel } from "@/components/admin/AdminWinnieCopilotPanel";

/**
 * Global floating Bakery-Gold Copilot Orb + Cmd+K Command & Chat Sheet for /admin.
 * Removes duplicate Copilot entries from navigation while staying 1 tap away everywhere.
 */
export function AdminWinnieCopilotDrawer({
  actorEmail,
  onDataMutated,
}: {
  actorEmail: string;
  onDataMutated?: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {/* Refined floating Bakery-Gold Copilot orb positioned cleanly above mobile bottom bar */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Winnie AI Copilot (Cmd+K)"
          className="no-print fixed bottom-20 right-4 z-50 inline-flex min-h-[52px] items-center gap-2 rounded-full border border-[#D99B56]/60 bg-[#1D120C] pl-2 pr-4 text-xs font-semibold text-[#FAF6F0] shadow-[0_12px_32px_rgba(29,18,12,0.34)] transition duration-200 hover:scale-[1.03] hover:bg-[#5E172E] active:scale-[0.98] lg:bottom-6 lg:right-6 dark:border-[#E6B177]/60 dark:bg-[#C68343] dark:text-[#1D120C]"
        >
          <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C68343]/70 bg-white">
            <img src={winnieLogo} alt="Winnie AI" className="h-full w-full object-cover" />
          </span>
          <span className="flex flex-col items-start leading-tight">
            <span className="flex items-center gap-1 font-sans text-xs font-bold">
              <Sparkles className="size-3 text-[#C68343] dark:text-[#1D120C]" /> Winnie AI
            </span>
            <span className="hidden font-mono text-[0.58rem] opacity-75 sm:inline">⌘K Command</span>
          </span>
        </button>
      )}

      {/* Half/Full-Screen Command & Chat Sheet */}
      {open && (
        <div
          className="no-print fixed inset-0 z-[85] flex items-end justify-end bg-[#130D0A]/50 backdrop-blur-[2px] md:items-stretch"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Winnie AI Copilot Command Sheet"
            onClick={(e) => e.stopPropagation()}
            className="flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#E5D9CB] bg-[#FAF6F0] shadow-2xl md:h-full md:max-w-[540px] md:rounded-l-3xl md:rounded-tr-none dark:border-[#33261F] dark:bg-[#130D0A]"
          >
            <AdminWinnieCopilotPanel
              actorEmail={actorEmail}
              drawerMode
              onCloseDrawer={() => setOpen(false)}
              {...(onDataMutated ? { onDataMutated } : {})}
            />
          </div>
        </div>
      )}
    </>
  );
}

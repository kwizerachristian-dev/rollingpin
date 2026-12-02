import { useCallback, useSyncExternalStore } from "react";
import {
  cloneSiteDocument,
  createDefaultSiteDocument,
  type AuditLogEntry,
  type PageKey,
  type PageSection,
  type SiteCheckpoint,
  type SiteDocument,
} from "@/lib/site-config";

const STORAGE_KEY = "rolling-pin-site-cms-v1";
const listeners = new Set<() => void>();

export interface SiteCmsStore {
  published: SiteDocument;
  draft: SiteDocument;
  checkpoints: SiteCheckpoint[];
  auditLogs: AuditLogEntry[];
  lastSavedAt: string | null;
  lastPublishedAt: string | null;
  hasUnpublishedChanges: boolean;
}

function createInitialStore(): SiteCmsStore {
  const base = createDefaultSiteDocument();
  return {
    published: cloneSiteDocument(base),
    draft: cloneSiteDocument(base),
    checkpoints: [],
    auditLogs: [],
    lastSavedAt: null,
    lastPublishedAt: null,
    hasUnpublishedChanges: false,
  };
}

let memoryStore: SiteCmsStore = createInitialStore();
let hydrated = false;

function hasStorage(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      typeof window.localStorage !== "undefined" &&
      typeof window.localStorage.getItem === "function" &&
      typeof window.localStorage.setItem === "function"
    );
  } catch {
    return false;
  }
}

function loadFromStorage(): SiteCmsStore {
  if (hydrated) return memoryStore;
  if (!hasStorage()) return memoryStore;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memoryStore;
    const parsed = JSON.parse(raw) as Partial<SiteCmsStore>;
    if (parsed && parsed.published && parsed.draft) {
      const defaults = createDefaultSiteDocument();
      memoryStore = {
        published: { ...defaults, ...parsed.published, pages: { ...defaults.pages, ...parsed.published.pages }, business: { ...defaults.business, ...parsed.published.business } },
        draft: { ...defaults, ...parsed.draft, pages: { ...defaults.pages, ...parsed.draft.pages }, business: { ...defaults.business, ...parsed.draft.business } },
        checkpoints: Array.isArray(parsed.checkpoints) ? parsed.checkpoints : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        lastSavedAt: parsed.lastSavedAt ?? null,
        lastPublishedAt: parsed.lastPublishedAt ?? null,
        hasUnpublishedChanges: Boolean(parsed.hasUnpublishedChanges),
      };
    }
  } catch {
    memoryStore = createInitialStore();
  }
  return memoryStore;
}

function persist(next: SiteCmsStore) {
  memoryStore = next;
  hydrated = true;
  if (hasStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Quota exceeded or private mode — keep in-memory store active.
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      hydrated = false;
      loadFromStorage();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const serverSnapshot = createInitialStore();

export interface MutationMeta {
  targetPage: string;
  targetSection?: string | undefined;
  description: string;
  actor: string;
  actorType: "admin" | "ai_agent";
  autoPublish?: boolean | undefined;
  confirmed?: boolean | undefined;
}

export function applySiteMutation(
  mutator: (draft: SiteDocument) => void,
  meta: MutationMeta,
): SiteCheckpoint {
  const current = loadFromStorage();
  const previousState = cloneSiteDocument(current.draft);
  const nextDraft = cloneSiteDocument(current.draft);
  mutator(nextDraft);
  const timestamp = new Date().toISOString();

  const checkpoint: SiteCheckpoint = {
    id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    actor: meta.actor,
    actorType: meta.actorType,
    targetPage: meta.targetPage,
    targetSection: meta.targetSection,
    description: meta.description,
    previousState,
    nextState: cloneSiteDocument(nextDraft),
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    actor: meta.actor,
    actorRole: meta.actorType === "ai_agent" ? "ai_agent" : "admin",
    action: meta.autoPublish ? "mutate_and_publish" : "mutate_draft",
    targetPage: meta.targetPage,
    targetSection: meta.targetSection,
    summary: meta.description,
    confirmed: meta.confirmed ?? true,
  };

  const nextPublished = meta.autoPublish ? cloneSiteDocument(nextDraft) : current.published;

  persist({
    published: nextPublished,
    draft: nextDraft,
    checkpoints: [checkpoint, ...current.checkpoints].slice(0, 40),
    auditLogs: [auditEntry, ...current.auditLogs].slice(0, 80),
    lastSavedAt: timestamp,
    lastPublishedAt: meta.autoPublish ? timestamp : current.lastPublishedAt,
    hasUnpublishedChanges: !meta.autoPublish,
  });

  return checkpoint;
}

export function publishSiteDraft(actor = "Administrator"): SiteCheckpoint {
  const current = loadFromStorage();
  const timestamp = new Date().toISOString();
  const checkpoint: SiteCheckpoint = {
    id: `chk-pub-${Date.now()}`,
    timestamp,
    actor,
    actorType: "admin",
    targetPage: "all",
    description: "Published visual editor draft to live public website",
    previousState: cloneSiteDocument(current.published),
    nextState: cloneSiteDocument(current.draft),
  };
  const auditEntry: AuditLogEntry = {
    id: `aud-pub-${Date.now()}`,
    timestamp,
    actor,
    actorRole: "admin",
    action: "publish_site",
    targetPage: "all",
    summary: "Published draft configuration to live website",
    confirmed: true,
  };
  persist({
    published: cloneSiteDocument(current.draft),
    draft: cloneSiteDocument(current.draft),
    checkpoints: [checkpoint, ...current.checkpoints].slice(0, 40),
    auditLogs: [auditEntry, ...current.auditLogs].slice(0, 80),
    lastSavedAt: timestamp,
    lastPublishedAt: timestamp,
    hasUnpublishedChanges: false,
  });
  return checkpoint;
}

export function rollbackSiteCheckpoint(checkpointId: string, mode: "previous" | "next" = "previous", actor = "Administrator", publishImmediately = true): boolean {
  const current = loadFromStorage();
  const target = current.checkpoints.find((item) => item.id === checkpointId);
  if (!target) return false;
  const restoredDoc = cloneSiteDocument(mode === "previous" ? target.previousState : target.nextState);
  const timestamp = new Date().toISOString();
  const rollbackCheckpoint: SiteCheckpoint = {
    id: `chk-rb-${Date.now()}`,
    timestamp,
    actor,
    actorType: "admin",
    targetPage: target.targetPage,
    targetSection: target.targetSection,
    description: `Rolled back "${target.description}" (${mode === "previous" ? "restored previous version" : "re-applied version"})`,
    previousState: cloneSiteDocument(current.draft),
    nextState: cloneSiteDocument(restoredDoc),
  };
  const auditEntry: AuditLogEntry = {
    id: `aud-rb-${Date.now()}`,
    timestamp,
    actor,
    actorRole: "admin",
    action: "rollback_checkpoint",
    targetPage: target.targetPage,
    targetSection: target.targetSection,
    summary: rollbackCheckpoint.description,
    confirmed: true,
  };
  persist({
    published: publishImmediately ? cloneSiteDocument(restoredDoc) : current.published,
    draft: restoredDoc,
    checkpoints: [rollbackCheckpoint, ...current.checkpoints].slice(0, 40),
    auditLogs: [auditEntry, ...current.auditLogs].slice(0, 80),
    lastSavedAt: timestamp,
    lastPublishedAt: publishImmediately ? timestamp : current.lastPublishedAt,
    hasUnpublishedChanges: !publishImmediately,
  });
  return true;
}

export function recordSiteAuditLog(entry: Omit<AuditLogEntry, "id" | "timestamp">) {
  const current = loadFromStorage();
  const timestamp = new Date().toISOString();
  persist({
    ...current,
    auditLogs: [
      { ...entry, id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp },
      ...current.auditLogs,
    ].slice(0, 80),
  });
}

export function useSiteConfig(useDraft = false) {
  const store = useSyncExternalStore(subscribe, loadFromStorage, () => serverSnapshot);
  const doc = useDraft ? store.draft : store.published;

  const getPageSections = useCallback(
    (page: PageKey): PageSection[] =>
      [...(doc.pages[page] ?? [])].sort((a, b) => a.order - b.order),
    [doc.pages],
  );

  const getSection = useCallback(
    (page: PageKey, sectionId: string): PageSection | undefined =>
      (doc.pages[page] ?? []).find((s) => s.id === sectionId),
    [doc.pages],
  );

  return {
    store,
    doc,
    published: store.published,
    draft: store.draft,
    checkpoints: store.checkpoints,
    auditLogs: store.auditLogs,
    hasUnpublishedChanges: store.hasUnpublishedChanges,
    lastSavedAt: store.lastSavedAt,
    lastPublishedAt: store.lastPublishedAt,
    getPageSections,
    getSection,
    mutate: applySiteMutation,
    publish: publishSiteDraft,
    rollback: rollbackSiteCheckpoint,
    recordAudit: recordSiteAuditLog,
  };
}

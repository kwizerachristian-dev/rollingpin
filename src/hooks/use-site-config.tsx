import { useCallback, useEffect, useState } from "react";
import {
  cloneSiteDocument,
  createDefaultSiteDocument,
  PAGE_LABELS,
  type AuditLogEntry,
  type PageKey,
  type PageSection,
  type SiteCheckpoint,
  type SiteDocument,
} from "@/lib/site-config";
import {
  getAdminSiteState,
  getPublicSiteConfig,
  recordAdminAuditLog,
  saveAdminSiteConfig,
} from "@/lib/site-config.functions";

const STORAGE_KEY = "rolling-pin-site-cms-v1";
const MAX_CHECKPOINTS = 35;

export interface SiteCmsStore {
  draft: SiteDocument;
  published: SiteDocument;
  checkpoints: SiteCheckpoint[];
  auditLogs: AuditLogEntry[];
  lastSavedAt: string;
  lastPublishedAt: string | null;
}

export type DbSyncStatus = "idle" | "syncing" | "synced" | "offline";

function createInitialStore(): SiteCmsStore {
  const base = createDefaultSiteDocument();
  const now = new Date().toISOString();
  return {
    draft: cloneSiteDocument(base),
    published: cloneSiteDocument(base),
    checkpoints: [],
    auditLogs: [],
    lastSavedAt: now,
    lastPublishedAt: now,
  };
}

let memoryStore: SiteCmsStore = createInitialStore();
let hydrated = false;
let remotePublicFetched = false;
let remoteAdminFetched = false;
let currentSyncStatus: DbSyncStatus = "idle";
let currentRemoteTablesReady: boolean | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function isRealBrowser(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.localStorage !== "undefined" &&
    typeof window.navigator !== "undefined" &&
    !window.navigator.userAgent.includes("jsdom")
  );
}

function mergeDocWithDefaults(partial?: Partial<SiteDocument> | null): SiteDocument {
  const base = createDefaultSiteDocument();
  if (!partial) return base;

  const mergedBiz = { ...base.business, ...(partial.business ?? {}) };
  const rawAddr = String(mergedBiz.address ?? "");
  const isLegacyAddr =
    !rawAddr.trim() ||
    /kigali heights|boulevard de la r|blvd|avenue de l['’]école/i.test(rawAddr);
  if (isLegacyAddr) {
    mergedBiz.address = base.business.address;
    mergedBiz.pickupLandmark = base.business.pickupLandmark;
    mergedBiz.googleMapsUrl = base.business.googleMapsUrl;
  }

  const rawLandmark = String(mergedBiz.pickupLandmark ?? "");
  if (/kigali heights|boulevard|avenue de l['’]école/i.test(rawLandmark) || !rawLandmark.trim()) {
    mergedBiz.pickupLandmark = base.business.pickupLandmark;
  }

  // Strip APOMA / legacy whatsapp handles if inherited from an earlier stored document
  if (Array.isArray(mergedBiz.paymentMethods)) {
    const cleanedMethods = mergedBiz.paymentMethods.filter((m) => !/apoma|chatcash/i.test(m));
    mergedBiz.paymentMethods = cleanedMethods.length > 0 ? cleanedMethods : base.business.paymentMethods;
  }
  mergedBiz.whatsappPhone = mergedBiz.whatsappPhone || base.business.whatsappPhone;
  if (!mergedBiz.whatsappUrl || mergedBiz.whatsappUrl.includes("250787333729")) {
    mergedBiz.whatsappUrl = base.business.whatsappUrl;
  }

  return {
    ...base,
    ...partial,
    business: mergedBiz,
    pages: { ...base.pages, ...(partial.pages ?? {}) },
    masterBook: { ...base.masterBook, ...(partial.masterBook ?? {}) },
    operationalSettings: { ...base.operationalSettings, ...(partial.operationalSettings ?? {}) },
  };
}

function loadFromStorage(): SiteCmsStore {
  if (hydrated) return memoryStore;
  if (typeof window === "undefined") return memoryStore;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memoryStore;
    const parsed = JSON.parse(raw) as Partial<SiteCmsStore>;
    const defaults = createInitialStore();
    memoryStore = {
      draft: mergeDocWithDefaults(parsed.draft),
      published: mergeDocWithDefaults(parsed.published),
      checkpoints: Array.isArray(parsed.checkpoints) ? parsed.checkpoints : defaults.checkpoints,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : defaults.auditLogs,
      lastSavedAt: parsed.lastSavedAt ?? defaults.lastSavedAt,
      lastPublishedAt: parsed.lastPublishedAt ?? defaults.lastPublishedAt,
    };
  } catch {
    memoryStore = createInitialStore();
  }
  return memoryStore;
}

function persistLocal(next: SiteCmsStore) {
  memoryStore = next;
  hydrated = true;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  notify();
}

async function syncStoreToSupabase(
  store: SiteCmsStore,
  checkpoint?: SiteCheckpoint,
) {
  if (!isRealBrowser()) return;
  currentSyncStatus = "syncing";
  notify();
  try {
    const res = await saveAdminSiteConfig({
      data: {
        draftJson: store.draft,
        publishedJson: store.published,
        publishedAt: store.lastPublishedAt,
        checkpoint: checkpoint
          ? {
              targetPage: checkpoint.targetPage,
              targetSection: checkpoint.targetSection,
              description: checkpoint.description,
              actorName: checkpoint.actor,
              actorType: checkpoint.actorType,
              previousState: checkpoint.previousState,
              nextState: checkpoint.nextState,
            }
          : undefined,
      },
    });
    currentRemoteTablesReady = res.synced;
    currentSyncStatus = res.synced ? "synced" : "offline";
  } catch {
    currentSyncStatus = "offline";
  }
  notify();
}

export async function hydrateSiteConfigFromSupabase(isAdminMode: boolean): Promise<void> {
  if (!isRealBrowser()) return;

  if (isAdminMode) {
    if (remoteAdminFetched) return;
    remoteAdminFetched = true;
    try {
      const adminState = await getAdminSiteState();
      currentRemoteTablesReady = adminState.tablesReady;
      if (adminState.tablesReady) {
        currentSyncStatus = "synced";
        const cur = loadFromStorage();
        if (adminState.draftJson || adminState.publishedJson) {
          persistLocal({
            ...cur,
            draft: adminState.draftJson ? mergeDocWithDefaults(adminState.draftJson) : cur.draft,
            published: adminState.publishedJson ? mergeDocWithDefaults(adminState.publishedJson) : cur.published,
            checkpoints:
              adminState.checkpoints.length > 0 ? adminState.checkpoints : cur.checkpoints,
            auditLogs:
              adminState.auditLogs.length > 0 ? adminState.auditLogs : cur.auditLogs,
            lastSavedAt: adminState.updatedAt ?? cur.lastSavedAt,
            lastPublishedAt: adminState.publishedAt ?? cur.lastPublishedAt,
          });
        } else {
          notify();
        }
      } else {
        currentSyncStatus = "offline";
        notify();
      }
    } catch {
      currentSyncStatus = "offline";
      notify();
    }
    return;
  }

  if (remotePublicFetched) return;
  remotePublicFetched = true;
  try {
    const pub = await getPublicSiteConfig();
    if (pub.dbConnected && pub.publishedDoc) {
      const cur = loadFromStorage();
      const mergedPub = mergeDocWithDefaults(pub.publishedDoc);
      persistLocal({
        ...cur,
        published: mergedPub,
        draft: cur.lastSavedAt <= (pub.publishedAt ?? "") ? cloneSiteDocument(mergedPub) : cur.draft,
        lastPublishedAt: pub.publishedAt ?? cur.lastPublishedAt,
      });
    }
  } catch {
    // Public SSR / fallback stays responsive
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      hydrated = false;
      loadFromStorage();
      notify();
    }
  });
}

export interface MutationMeta {
  targetPage: string;
  targetSection?: string | undefined;
  description: string;
  actor: string;
  actorType: "admin" | "ai_agent";
  autoPublish?: boolean | undefined;
}

export function applySiteMutation(
  mutator: (draft: SiteDocument) => void,
  meta: MutationMeta,
): SiteCheckpoint {
  const cur = loadFromStorage();
  const prevSnapshot = cloneSiteDocument(cur.draft);
  const nextDraft = cloneSiteDocument(cur.draft);
  mutator(nextDraft);

  const now = new Date().toISOString();
  const checkpoint: SiteCheckpoint = {
    id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    actor: meta.actor,
    actorType: meta.actorType,
    targetPage: meta.targetPage,
    targetSection: meta.targetSection,
    description: meta.description,
    previousState: prevSnapshot,
    nextState: cloneSiteDocument(nextDraft),
  };

  const shouldPublish = Boolean(meta.autoPublish);
  const auditEntry: AuditLogEntry = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    actor: meta.actor,
    actorRole: meta.actorType === "ai_agent" ? "AI Agent (Admin Assisted)" : "Administrator",
    action: shouldPublish ? "edit_and_publish" : "edit_draft",
    targetPage: meta.targetPage,
    targetSection: meta.targetSection,
    summary: meta.description,
    confirmed: true,
  };

  const nextStore: SiteCmsStore = {
    draft: nextDraft,
    published: shouldPublish ? cloneSiteDocument(nextDraft) : cur.published,
    checkpoints: [checkpoint, ...cur.checkpoints].slice(0, MAX_CHECKPOINTS),
    auditLogs: [auditEntry, ...cur.auditLogs].slice(0, 60),
    lastSavedAt: now,
    lastPublishedAt: shouldPublish ? now : cur.lastPublishedAt,
  };

  persistLocal(nextStore);
  void syncStoreToSupabase(nextStore, checkpoint);
  if (isRealBrowser()) {
    void recordAdminAuditLog({
      data: {
        actorRole: auditEntry.actorRole,
        action: auditEntry.action,
        targetPage: meta.targetPage,
        targetSection: meta.targetSection,
        summary: meta.description,
        confirmed: true,
      },
    }).catch(() => {});
  }
  return checkpoint;
}

export function publishSiteDraft(actor = "Administrator"): SiteCheckpoint {
  const cur = loadFromStorage();
  const now = new Date().toISOString();
  const checkpoint: SiteCheckpoint = {
    id: `pub-${Date.now()}`,
    timestamp: now,
    actor,
    actorType: "admin",
    targetPage: "all",
    description: "Published staged website changes live",
    previousState: cloneSiteDocument(cur.published),
    nextState: cloneSiteDocument(cur.draft),
  };

  const auditEntry: AuditLogEntry = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    actor,
    actorRole: "Administrator",
    action: "publish_live",
    summary: "Published staged draft to live public website",
    confirmed: true,
  };

  const nextStore: SiteCmsStore = {
    ...cur,
    published: cloneSiteDocument(cur.draft),
    checkpoints: [checkpoint, ...cur.checkpoints].slice(0, MAX_CHECKPOINTS),
    auditLogs: [auditEntry, ...cur.auditLogs].slice(0, 60),
    lastPublishedAt: now,
  };

  persistLocal(nextStore);
  void syncStoreToSupabase(nextStore, checkpoint);
  return checkpoint;
}

export function publishSitePage(pageKey: PageKey, actor = "Administrator"): SiteCheckpoint {
  const cur = loadFromStorage();
  const now = new Date().toISOString();
  const nextPublished = cloneSiteDocument(cur.published);
  nextPublished.pages[pageKey] = JSON.parse(JSON.stringify(cur.draft.pages[pageKey] ?? [])) as PageSection[];

  const checkpoint: SiteCheckpoint = {
    id: `pub-${pageKey}-${Date.now()}`,
    timestamp: now,
    actor,
    actorType: "admin",
    targetPage: pageKey,
    description: `Published "${PAGE_LABELS[pageKey]}" page live`,
    previousState: cloneSiteDocument(cur.published),
    nextState: nextPublished,
  };

  const auditEntry: AuditLogEntry = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    actor,
    actorRole: "Administrator",
    action: "publish_page",
    targetPage: pageKey,
    summary: `Published "${PAGE_LABELS[pageKey]}" page changes to live website`,
    confirmed: true,
  };

  const nextStore: SiteCmsStore = {
    ...cur,
    published: nextPublished,
    checkpoints: [checkpoint, ...cur.checkpoints].slice(0, MAX_CHECKPOINTS),
    auditLogs: [auditEntry, ...cur.auditLogs].slice(0, 60),
    lastPublishedAt: now,
  };

  persistLocal(nextStore);
  void syncStoreToSupabase(nextStore, checkpoint);
  return checkpoint;
}

export function rollbackSiteCheckpoint(
  checkpointId: string,
  mode: "previous" | "next" = "previous",
  actor = "Administrator",
  publishImmediately = true,
): boolean {
  const cur = loadFromStorage();
  const target = cur.checkpoints.find((c) => c.id === checkpointId);
  if (!target) return false;

  const restored = cloneSiteDocument(mode === "previous" ? target.previousState : target.nextState);
  const now = new Date().toISOString();

  const rollbackCp: SiteCheckpoint = {
    id: `rb-${Date.now()}`,
    timestamp: now,
    actor,
    actorType: "admin",
    targetPage: target.targetPage,
    description: `Restored checkpoint (${mode === "previous" ? "Before" : "After"} "${target.description}")`,
    previousState: cloneSiteDocument(cur.draft),
    nextState: cloneSiteDocument(restored),
  };

  const auditEntry: AuditLogEntry = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    actor,
    actorRole: "Administrator",
    action: "rollback",
    targetPage: target.targetPage,
    summary: rollbackCp.description,
    confirmed: true,
  };

  const nextStore: SiteCmsStore = {
    draft: restored,
    published: publishImmediately ? cloneSiteDocument(restored) : cur.published,
    checkpoints: [rollbackCp, ...cur.checkpoints].slice(0, MAX_CHECKPOINTS),
    auditLogs: [auditEntry, ...cur.auditLogs].slice(0, 60),
    lastSavedAt: now,
    lastPublishedAt: publishImmediately ? now : cur.lastPublishedAt,
  };

  persistLocal(nextStore);
  void syncStoreToSupabase(nextStore, rollbackCp);
  return true;
}

export function recordSiteAuditLog(entry: Omit<AuditLogEntry, "id" | "timestamp">) {
  const cur = loadFromStorage();
  const nextEntry: AuditLogEntry = {
    ...entry,
    id: `audit-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  persistLocal({
    ...cur,
    auditLogs: [nextEntry, ...cur.auditLogs].slice(0, 60),
  });
  if (isRealBrowser()) {
    void recordAdminAuditLog({
      data: {
        actorRole: entry.actorRole,
        action: entry.action,
        targetPage: entry.targetPage,
        targetSection: entry.targetSection,
        summary: entry.summary,
        confirmed: entry.confirmed,
      },
    }).catch(() => {});
  }
}

export function useSiteConfig(useDraft = false) {
  const [, setTick] = useState(0);

  useEffect(() => {
    loadFromStorage();
    setTick((n) => n + 1);
    const listener = () => setTick((n) => n + 1);
    listeners.add(listener);
    void hydrateSiteConfigFromSupabase(useDraft);
    return () => {
      listeners.delete(listener);
    };
  }, [useDraft]);

  const store = loadFromStorage();
  const doc = useDraft ? store.draft : store.published;

  const getPageSections = useCallback(
    (page: PageKey) =>
      [...(doc.pages[page] ?? [])]
        .filter((s) => (useDraft ? true : s.visible))
        .sort((a, b) => a.order - b.order),
    [doc.pages, useDraft],
  );

  const hasUnpublishedChanges =
    JSON.stringify(store.draft) !== JSON.stringify(store.published);

  return {
    doc,
    draft: store.draft,
    published: store.published,
    checkpoints: store.checkpoints,
    auditLogs: store.auditLogs,
    lastSavedAt: store.lastSavedAt,
    lastPublishedAt: store.lastPublishedAt,
    hasUnpublishedChanges,
    dbSyncStatus: currentSyncStatus,
    remoteTablesReady: currentRemoteTablesReady,
    getPageSections,
    mutate: applySiteMutation,
    publish: publishSiteDraft,
    publishPage: publishSitePage,
    rollback: rollbackSiteCheckpoint,
    recordAudit: recordSiteAuditLog,
  };
}

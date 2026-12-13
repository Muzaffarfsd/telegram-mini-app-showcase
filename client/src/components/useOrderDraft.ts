import { useCallback, useEffect, useRef, useState } from 'react';
import { appTemplatesBase, availableFeaturesBase, storeCategories, subscriptionPlansBase, type StoreCategoryId } from './orderCatalog';
import { projectStories } from '../data/projectStories';

/** Drafts remain on this device until replaced, removed, or expired. */
export type OrderDraft = {
  step: number;
  templateId: string | null;
  storeCategory: StoreCategoryId | null;
  extras: string[];
  projectName: string;
  planId: string | null;
  annual: boolean;
  referenceProject?: string | null;
};

const STORAGE_KEY = 'web4tg:order-draft:v1';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const templateIds = new Set(appTemplatesBase.map((item) => item.id));
const storeCategoryIds = new Set<string>(storeCategories.map((item) => item.id));
const featureIds = new Set(availableFeaturesBase.filter((item) => !item.included).map((item) => item.id));
const planIds = new Set(subscriptionPlansBase.map((item) => item.id));

/** Use the same package and optional features on the order and profile screens. */
export function getOrderSelection(templateId: string | null, extras: string[]) {
  const template = appTemplatesBase.find((item) => item.id === templateId);
  const includedIds = new Set([
    ...availableFeaturesBase.filter((feature) => feature.included).map((feature) => feature.id),
    ...(template?.features || []),
  ]);
  const selectedExtras = availableFeaturesBase.filter((feature) => extras.includes(feature.id) && !includedIds.has(feature.id));
  const extraTotal = selectedExtras.reduce((sum, feature) => sum + feature.price, 0);
  return { template, includedIds, selectedExtras, extraTotal, total: (template?.estimatedPrice ?? 0) + extraTotal };
}

/** Development only. Support is billed separately. */
export function getDraftEstimate(draft: OrderDraft): number | null {
  const selection = getOrderSelection(draft.templateId, draft.extras);
  return selection.template ? selection.total : null;
}

function normalizeDraft(value: unknown): OrderDraft | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.templateId !== 'string' || !templateIds.has(raw.templateId)) return null;
  if (!Array.isArray(raw.extras) || typeof raw.projectName !== 'string' || typeof raw.annual !== 'boolean') return null;
  if (raw.planId !== null && (typeof raw.planId !== 'string' || !planIds.has(raw.planId))) return null;
  if (typeof raw.step !== 'number' || !Number.isInteger(raw.step) || raw.step < 1 || raw.step > 3) return null;
  const extras = Array.from(new Set(raw.extras.filter((id): id is string => typeof id === 'string' && featureIds.has(id))));
  return {
    step: raw.step,
    templateId: raw.templateId,
    // Older v1 drafts have no subcategory. Preserve them without inventing one.
    storeCategory: raw.templateId === 'ecommerce-basic' && typeof raw.storeCategory === 'string' && storeCategoryIds.has(raw.storeCategory) ? raw.storeCategory as StoreCategoryId : null,
    extras,
    projectName: raw.projectName.slice(0, 80),
    planId: raw.planId as string | null,
    annual: raw.annual,
    referenceProject: typeof raw.referenceProject === 'string' && Object.hasOwn(projectStories, raw.referenceProject) ? raw.referenceProject : null,
  };
}

function readDraft(cleanup: boolean): { draft: OrderDraft | null; available: boolean } {
  if (typeof window === 'undefined') return { draft: null, available: false };
  let saved: string | null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { draft: null, available: false };
  }
  if (!saved) return { draft: null, available: true };
  const invalid = () => {
    if (cleanup) {
      try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* Storage may be restricted. */ }
    }
    return { draft: null, available: true };
  };
  try {
    const record: unknown = JSON.parse(saved);
    if (!record || typeof record !== 'object') return invalid();
    const { version, savedAt, draft } = record as Record<string, unknown>;
    if (version !== 1 || typeof savedAt !== 'number' || !Number.isFinite(savedAt) || savedAt > Date.now() || Date.now() - savedAt > MAX_AGE) {
      return invalid();
    }
    const normalized = normalizeDraft(draft);
    return normalized ? { draft: normalized, available: true } : invalid();
  } catch {
    return invalid();
  }
}

/** Viewing the profile must not modify a draft or extend its lifetime. */
export function readSavedOrderDraft(): OrderDraft | null {
  return readDraft(false).draft;
}

export function useOrderDraft(current: OrderDraft) {
  const [ready, setReady] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<OrderDraft | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [saveGeneration, setSaveGeneration] = useState(0);
  const skipNextSave = useRef(false);

  useEffect(() => {
    const saved = readDraft(true);
    setPendingDraft(saved.draft);
    setStorageAvailable(saved.available);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || pendingDraft) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    const draft = normalizeDraft(current);
    if (!draft || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), draft }));
      setStorageAvailable(true);
    } catch {
      // The current order still works even if local storage is blocked or full.
      setStorageAvailable(false);
    }
  }, [ready, pendingDraft, saveGeneration, current.step, current.templateId, current.storeCategory, current.extras, current.projectName, current.planId, current.annual, current.referenceProject]);

  const restoreDraft = useCallback((apply: (draft: OrderDraft) => void, saved = pendingDraft) => {
    if (saved) {
      // Restoring is not an edit. Consume the skip even if this tab is already up to date.
      skipNextSave.current = true;
      apply(saved);
      setSaveGeneration((generation) => generation + 1);
    }
    setPendingDraft(null);
  }, [pendingDraft]);

  const startNew = useCallback((reset: () => void) => {
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // A blocked storage should not prevent the user starting over.
    }
    skipNextSave.current = true;
    reset();
    setPendingDraft(null);
    setSaveGeneration((generation) => generation + 1);
  }, []);

  return { ready, pendingDraft, storageAvailable, restoreDraft, startNew };
}

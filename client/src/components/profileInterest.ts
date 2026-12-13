import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { canonicalDemoShareId, demoShareIdFromStartParam, type DemoShareId } from '@shared/demoShare';
import { getViewedDemos } from '../lib/telegramStorage';
import { useFavoritesStore } from '../stores/favoritesStore';

const RECENT_KEY = 'web4tg:recent-project:v1';

function launchSelection(): DemoShareId | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const tg = new URLSearchParams(window.Telegram?.WebApp?.initData || '');
  const start = tg.get('start_param') || params.get('tgWebAppStartParam') || '';
  return demoShareIdFromStartParam(start)
    || (start.startsWith('home_') && canonicalDemoShareId(start.slice(5)))
    || canonicalDemoShareId(params.get('show') || '');
}

function storedSelection(): DemoShareId | null {
  try { return canonicalDemoShareId(localStorage.getItem(RECENT_KEY) || ''); }
  catch { return null; }
}

// Both tabs stay mounted. External selections reset the home category picker,
// while normal swipes on Home must keep its gallery mounted.
export const useHomeInterest = create(() => ({ recent: launchSelection() ?? storedSelection(), pickerKey: 0 }));

export function useRememberLaunch() {
  useEffect(() => {
    // A direct link can open either tab first. Save it only if the user hasn't moved on.
    const linked = launchSelection();
    if (linked && useHomeInterest.getState().recent === linked) selectProject(linked);
  }, []);
}

export function selectProject(id: string, fromHome = false) {
  const recent = canonicalDemoShareId(id);
  if (!recent) return;
  const state = useHomeInterest.getState();
  if (state.recent !== recent) {
    useHomeInterest.setState({ recent, pickerKey: state.pickerKey + (fromHome ? 0 : 1) });
  }
  // Persist only the public project ID. The in-memory choice also works in restricted webviews.
  try { localStorage.setItem(RECENT_KEY, recent); } catch { /* Session only. */ }
}

export function useProfileInterest(active: boolean) {
  const recent = useHomeInterest(state => state.recent);
  const saved = useFavoritesStore(state => state.favorites);
  const initialize = useFavoritesStore(state => state.initialize);
  const [favoriteError, setFavoriteError] = useState(false);
  const favorites = useMemo(() => Array.from(new Set(saved.map(canonicalDemoShareId)
    .filter((id): id is DemoShareId => id !== null))), [saved]);

  useEffect(() => {
    if (!active) return;
    void initialize();
    if (recent) return;
    // Older versions only recorded unique views, so multiple entries cannot tell us which was last.
    let cancelled = false;
    void getViewedDemos().then(ids => {
      if (!cancelled && !useHomeInterest.getState().recent && Array.isArray(ids)
          && ids.length === 1 && typeof ids[0] === 'string') selectProject(ids[0]);
    }).catch(() => { /* No legacy history available. */ });
    return () => { cancelled = true; };
  }, [active, initialize, recent]);

  function toggle(id: DemoShareId) {
    const project = canonicalDemoShareId(id);
    if (!project) return;
    setFavoriteError(false);
    // Share the actual saved list and its serialized writes with the Showcase tab.
    const store = useFavoritesStore.getState();
    const key = store.favorites.find(value => canonicalDemoShareId(value) === project) ?? project;
    const wasSaved = store.isFavorite(key);
    void store.toggle(key).then(result => setFavoriteError(result === wasSaved))
      .catch(() => setFavoriteError(true));
  }

  return { recent, favorites, select: selectProject, toggle, favoriteError };
}

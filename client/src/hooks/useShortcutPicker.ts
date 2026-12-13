import { useEffect } from 'react';
import { create } from 'zustand';
import type { DemoShareId } from '@shared/demoShare';

type HomeStatus = 'unknown' | 'missed' | 'added' | 'unsupported';
type ShortcutState = {
  target: DemoShareId | 'choose' | 'unavailable' | null;
  homeStatus: HomeStatus;
};

export const useShortcutPicker = create<ShortcutState>(() => ({ target: null, homeStatus: 'unknown' }));
export const openShortcuts = (id?: DemoShareId) => useShortcutPicker.setState({ target: id || 'choose' });
export const closeShortcuts = () => useShortcutPicker.setState({ target: null });
export const useHomeInstalled = () => useShortcutPicker(s => s.homeStatus === 'added');

function mobileTelegram() {
  const tg = window.Telegram?.WebApp;
  if (!tg || !/^(android|android_x|ios)$/.test(tg.platform || '')) return;
  if (typeof tg.addToHomeScreen !== 'function' || tg.isVersionAtLeast?.('8.0') === false) return;
  return tg;
}

// Run directly inside the tap. A status check must never delay the native prompt.
// Telegram only pins this bot. A demo URL cannot be passed to addToHomeScreen().
export function addStudioToHome() {
  const { homeStatus } = useShortcutPicker.getState();
  if (homeStatus === 'added') return;
  try {
    const tg = mobileTelegram();
    if (tg && homeStatus !== 'unsupported') {
      tg.addToHomeScreen();
      return;
    }
  } catch { /* A client can expose the SDK without supporting the request. */ }
  useShortcutPicker.setState({ target: 'unavailable' });
}

// One listener for the profile, preferences and sidebar. iOS may report only
// "unknown", even after the icon was added. Never infer success from a tap.
export function useHomeScreenStatus() {
  useEffect(() => {
    let active = true;
    let revision = 0;
    let disconnect: (() => void) | undefined;
    function connect() {
      const tg = mobileTelegram();
      if (!tg || disconnect) return;
      const added = () => {
        revision++;
        if (active) useShortcutPicker.setState({ homeStatus: 'added' });
      };
      const check = () => {
        if (!active || document.hidden) return;
        const request = ++revision;
        try {
          tg.checkHomeScreenStatus?.(homeStatus => {
            if (active && request === revision && homeStatus !== 'unknown') {
              useShortcutPicker.setState({ homeStatus });
            }
          });
        } catch { /* Status is optional. Leave the direct action available. */ }
      };
      tg.onEvent?.('homeScreenAdded', added);
      tg.onEvent?.('activated', check);
      document.addEventListener('visibilitychange', check);
      disconnect = () => {
        tg.offEvent?.('homeScreenAdded', added);
        tg.offEvent?.('activated', check);
        document.removeEventListener('visibilitychange', check);
      };
      check();
    }
    const sdk = document.getElementById('telegram-sdk');
    sdk?.addEventListener('load', connect);
    connect();
    return () => {
      active = false;
      sdk?.removeEventListener('load', connect);
      disconnect?.();
    };
  }, []);
}

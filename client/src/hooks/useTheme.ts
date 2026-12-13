import { useLayoutEffect } from 'react';
import { applyLightDestinationTelegramChrome } from '../lib/telegramChrome';

// Studio screens have a single appearance. Ignore saved preferences from older releases.
const studioTheme: { theme: 'light' | 'dark'; isDark: boolean; isLight: boolean } = {
  theme: 'light', isDark: false, isLight: true,
};

export function useTheme() {
  return studioTheme;
}

export function useStudioAppearance(isDemo: boolean) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    // The global light stylesheet overrides utility classes. Demos supply their own palette.
    root.classList.toggle('light', !isDemo);
    if (isDemo) {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = studioTheme.theme;
      applyLightDestinationTelegramChrome();
    }
  }, [isDemo]);
}

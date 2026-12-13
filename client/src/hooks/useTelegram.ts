import { useEffect, useState, useRef } from 'react';
import { ensureTelegramPolyfill } from '../lib/telegram';
import { canonicalDemoShareId, demoShareStartParam } from '@shared/demoShare';
import { repairLightBottomBar } from '../lib/telegramChrome';

// Telegram WebApp SDK types (complete as per official documentation + 2025 features)
interface SafeAreaInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

// MainButton interface
export interface TelegramButton {
  text: string;
  color: string;
  textColor: string;
  isVisible: boolean;
  isActive: boolean;
  isProgressVisible: boolean;
  setText: (text: string) => void;
  show: () => void;
  hide: () => void;
  enable: () => void;
  disable: () => void;
  showProgress: (leaveActive?: boolean) => void;
  hideProgress: () => void;
  onClick: (callback: () => void) => void;
  offClick: (callback: () => void) => void;
  setParams: (params: { text?: string; color?: string; text_color?: string; is_active?: boolean; is_visible?: boolean; position?: 'left' | 'right' | 'top' | 'bottom' }) => void;
}

interface TelegramWebApp {
  viewportStableHeight?: number;
  platform?: string;
  version?: string;
  bottomBarColor?: string;
  setBottomBarColor?: (color: string) => void;
  ready: () => void;
  expand: () => void;
  close: () => void;
  initData: string;
  colorScheme: 'light' | 'dark';
  themeParams: {
    bg_color?: string;
    text_color?: string;
    hint_color?: string;
    link_color?: string;
    button_color?: string;
    button_text_color?: string;
    secondary_bg_color?: string;
    header_bg_color?: string;
    section_bg_color?: string;
    section_header_text_color?: string;
    subtitle_text_color?: string;
    destructive_text_color?: string;
    accent_text_color?: string;
  };
  HapticFeedback: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy') => void;
    selectionChanged: () => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  };
  BackButton: {
    isVisible: boolean;
    show: () => void;
    hide: () => void;
    onClick: (callback: () => void) => void;
    offClick: (callback: () => void) => void;
  };
  
  // MainButton & SecondaryButton (Bot API 6.0+)
  MainButton: TelegramButton;
  SecondaryButton: TelegramButton;
  
  initDataUnsafe: {
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      language_code?: string;
      photo_url?: string;
    };
  };
  onEvent: (eventType: string, callback: (...args: any[]) => void) => void;
  offEvent: (eventType: string, callback: (...args: any[]) => void) => void;
  
  // 2025 Full-Screen Mode API
  requestFullscreen: () => void;
  exitFullscreen: () => void;
  isFullscreen: boolean;
  
  // 2025 Safe Area API
  safeAreaInset: SafeAreaInset;
  contentSafeAreaInset: SafeAreaInset;
  
  // 2025 Home Screen Shortcuts API
  addToHomeScreen: () => void;
  checkHomeScreenStatus: (callback: (status: 'unsupported' | 'unknown' | 'added' | 'missed') => void) => void;
  
  // Version checking
  isVersionAtLeast: (version: string) => boolean;
  
  // Swipe behavior control (Bot API 7.7+)
  disableVerticalSwipes: () => void;
  enableVerticalSwipes: () => void;
  
  // 2025 Share & Download API
  shareMessage: (msg_id: string, callback?: (success: boolean) => void) => void;
  downloadFile: (params: { url: string; file_name: string }, callback?: (success: boolean) => void) => void;
  
  // Open links
  openLink: (url: string, options?: { try_instant_view?: boolean; try_browser?: string }) => void;
  openTelegramLink: (url: string) => void;
  
  // Switch inline query
  switchInlineQuery: (query: string, choose_chat_types?: string[]) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: TelegramWebApp;
    };
  }
}

// Helper to apply Telegram theme colors to CSS custom properties
const applyTelegramTheme = (tg: TelegramWebApp) => {
  const root = document.documentElement;
  const isDark = tg.colorScheme === 'dark';
  
  // Neon accent colors for 2025 dark mode (adapt to light mode)
  root.style.setProperty('--tg-theme-accent', isDark ? '#00ffff' : '#0088cc'); // Cyan neon
  root.style.setProperty('--tg-theme-accent-2', isDark ? '#ff00ff' : '#cc0088'); // Magenta neon
  root.style.setProperty('--tg-theme-accent-3', isDark ? '#39ff14' : '#10B981'); // Neon green
  root.style.setProperty('--tg-theme-bg', tg.themeParams.bg_color || (isDark ? '#0A0A0A' : '#ffffff'));
  root.style.setProperty('--tg-theme-text', tg.themeParams.text_color || (isDark ? '#ffffff' : '#000000'));
  
  // Apply additional theme params if available
  if (tg.themeParams.button_color) {
    root.style.setProperty('--tg-theme-button', tg.themeParams.button_color);
  }
  if (tg.themeParams.section_bg_color) {
    root.style.setProperty('--tg-theme-section-bg', tg.themeParams.section_bg_color);
  }
};

// Several components use this hook at once. An unmount must not remove the
// shared body padding while another subscriber is still mounted.
let activeTelegramConsumers = 0;

const setStyleIfChanged = (style: CSSStyleDeclaration, property: string, value: string) => {
  if (style.getPropertyValue(property) !== value) style.setProperty(property, value);
};

const sameInset = (a: SafeAreaInset, b: SafeAreaInset) =>
  a.top === b.top && a.bottom === b.bottom && a.left === b.left && a.right === b.right;

// Helper to apply safe area padding dynamically (2025 API)
// Uses CSS variables for better performance and flexibility
const applySafeAreaPadding = (inset: SafeAreaInset) => {
  const root = document.documentElement;
  
  // Set CSS variables for safe area (can be used anywhere in CSS)
  setStyleIfChanged(root.style, '--tg-safe-area-top', `${inset.top}px`);
  setStyleIfChanged(root.style, '--tg-safe-area-bottom', `${inset.bottom}px`);
  setStyleIfChanged(root.style, '--tg-safe-area-left', `${inset.left}px`);
  setStyleIfChanged(root.style, '--tg-safe-area-right', `${inset.right}px`);
  
  // Apply to body for backwards compatibility
  const body = document.body;
  setStyleIfChanged(body.style, 'padding-top', `${inset.top}px`);
  setStyleIfChanged(body.style, 'padding-bottom', `${inset.bottom}px`);
  setStyleIfChanged(body.style, 'padding-left', `${inset.left}px`);
  setStyleIfChanged(body.style, 'padding-right', `${inset.right}px`);
};

// Helper to reset safe area padding on cleanup
const resetSafeAreaPadding = () => {
  const body = document.body;
  body.style.paddingTop = '';
  body.style.paddingBottom = '';
  body.style.paddingLeft = '';
  body.style.paddingRight = '';
  console.log('[2025 API] Reset safe area padding');
};

// Helper to apply viewport height CSS variables
const applyViewportVariables = (tg: TelegramWebApp) => {
  const root = document.documentElement;
  
  // @ts-ignore - These properties exist on TelegramWebApp
  const viewportHeight = tg.viewportHeight || window.innerHeight;
  // @ts-ignore
  const viewportStableHeight = tg.viewportStableHeight || window.innerHeight;
  
  setStyleIfChanged(root.style, '--tg-viewport-height', `${viewportHeight}px`);
  setStyleIfChanged(root.style, '--tg-viewport-stable-height', `${viewportStableHeight}px`);
  
  // Also set to CSS viewport units for better compatibility
  setStyleIfChanged(root.style, '--vh', `${viewportHeight * 0.01}px`);
};

// Helper to detect device performance (for adaptive quality)
const detectDevicePerformance = (tg: TelegramWebApp): 'low' | 'medium' | 'high' => {
  // @ts-ignore
  const platform = tg.platform || 'unknown';
  
  // Check if mobile
  const isMobile = /android|ios|iphone|ipad/i.test(platform);
  
  // Basic performance detection based on hardware concurrency
  const cores = navigator.hardwareConcurrency || 2;
  const memory = (navigator as any).deviceMemory || 4; // GB
  
  if (!isMobile) return 'high'; // Desktop is always high
  if (cores >= 8 && memory >= 6) return 'high';
  if (cores >= 4 && memory >= 4) return 'medium';
  return 'low';
};

export function useTelegram() {
  const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);
  const [user, setUser] = useState<any>(null);
  const [initData, setInitData] = useState<string>('');
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>('dark');
  const [themeParams, setThemeParams] = useState<TelegramWebApp['themeParams']>({});
  const [devicePerformance, setDevicePerformance] = useState<'low' | 'medium' | 'high'>('medium');
  
  // 2025 Features State
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [safeArea, setSafeArea] = useState<SafeAreaInset>({ top: 0, bottom: 0, left: 0, right: 0 });
  const [contentSafeArea, setContentSafeArea] = useState<SafeAreaInset>({ top: 0, bottom: 0, left: 0, right: 0 });
  const [homeScreenStatus, setHomeScreenStatus] = useState<'unsupported' | 'unknown' | 'added' | 'missed'>('unknown');

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      // CRITICAL: Apply polyfill FIRST before using any methods
      ensureTelegramPolyfill();
      
      const tg = window.Telegram.WebApp;
      activeTelegramConsumers += 1;
      setWebApp(tg);
      setUser(tg.initDataUnsafe.user || null);
      setInitData(tg.initData || '');
      setColorScheme(tg.colorScheme || 'dark');
      setThemeParams(tg.themeParams || {});
      
      // Apply theme on initial load
      applyTelegramTheme(tg);
      
      // CRITICAL: Apply viewport height CSS variables
      applyViewportVariables(tg);
      
      // CRITICAL: Detect device performance for adaptive quality
      const performance = detectDevicePerformance(tg);
      setDevicePerformance(performance);
      console.log('[Performance] Device class:', performance);
      
      // Initialize fullscreen state (2025)
      if (typeof tg.isFullscreen !== 'undefined') {
        setIsFullscreen(tg.isFullscreen);
      }
      
      // Initialize Safe Area Insets (2025) - CRITICAL for native UI compatibility
      if (tg.safeAreaInset) {
        setSafeArea({ ...tg.safeAreaInset });
        applySafeAreaPadding(tg.safeAreaInset);
      }
      
      // Initialize Content Safe Area Inset (2025)
      if (tg.contentSafeAreaInset) {
        setContentSafeArea({ ...tg.contentSafeAreaInset });
      }
      
      // Listen for theme changes and reapply CSS variables
      const handleThemeChange = () => {
        setColorScheme(tg.colorScheme || 'dark');
        setThemeParams(tg.themeParams || {});
        // Critical: reapply theme CSS variables on change
        applyTelegramTheme(tg);
      };
      
      // Listen for fullscreen changes (2025)
      const handleFullscreenChange = () => {
        if (typeof tg.isFullscreen !== 'undefined') {
          setIsFullscreen(tg.isFullscreen);
          console.log('[2025 API] Fullscreen:', tg.isFullscreen);
        }
      };
      
      // Listen for home screen status changes (2025)
      const handleHomeScreenAdded = () => {
        setHomeScreenStatus('added');
        console.log('[2025 API] Home Screen: Added');
      };
      
      // Listen for safe area changes (2025) - rotation, viewport resize, etc.
      const handleSafeAreaChanged = () => {
        if (tg.safeAreaInset) {
          const inset = tg.safeAreaInset;
          setSafeArea(previous => sameInset(previous, inset) ? previous : { ...inset });
          applySafeAreaPadding(tg.safeAreaInset);
          console.log('[2025 API] Safe Area Updated:', tg.safeAreaInset);
        }
        if (tg.contentSafeAreaInset) {
          const inset = tg.contentSafeAreaInset;
          setContentSafeArea(previous => sameInset(previous, inset) ? previous : { ...inset });
        }
      };
      
      // Listen for viewport changes (2025) - may also affect safe area
      const handleViewportChanged = () => {
        if (tg.safeAreaInset) {
          const inset = tg.safeAreaInset;
          setSafeArea(previous => sameInset(previous, inset) ? previous : { ...inset });
          applySafeAreaPadding(tg.safeAreaInset);
        }
        if (tg.contentSafeAreaInset) {
          const inset = tg.contentSafeAreaInset;
          setContentSafeArea(previous => sameInset(previous, inset) ? previous : { ...inset });
        }
        // Update viewport height variables on viewport change
        applyViewportVariables(tg);
        repairLightBottomBar(tg);
      };
      
      tg.onEvent('themeChanged', handleThemeChange);
      tg.onEvent('fullscreenChanged', handleFullscreenChange);
      tg.onEvent('homeScreenAdded', handleHomeScreenAdded);
      tg.onEvent('safeAreaChanged', handleSafeAreaChanged);
      tg.onEvent('viewportChanged', handleViewportChanged);
      
      // Note: ready() and expand() are already called in index.html for instant load
      // We don't call them again here to avoid duplicate postEvent calls
      
      // CRITICAL FIX: Disable vertical swipes to prevent app collapse on scroll (Bot API 7.7+)
      // This prevents Telegram from interpreting downward scroll as "close app" gesture
      if (typeof tg.isVersionAtLeast === 'function' && tg.isVersionAtLeast('7.7')) {
        if (typeof tg.disableVerticalSwipes === 'function') {
          tg.disableVerticalSwipes();
          console.log('[Telegram] Vertical swipes disabled - smooth scrolling enabled');
        }
      }
      
      return () => {
        // Cleanup event listeners
        tg.offEvent('themeChanged', handleThemeChange);
        tg.offEvent('fullscreenChanged', handleFullscreenChange);
        tg.offEvent('homeScreenAdded', handleHomeScreenAdded);
        tg.offEvent('safeAreaChanged', handleSafeAreaChanged);
        tg.offEvent('viewportChanged', handleViewportChanged);
        
        // Cleanup body padding to prevent stale styles
        activeTelegramConsumers -= 1;
        if (activeTelegramConsumers === 0) resetSafeAreaPadding();
      };
    }
  }, []);

  const hapticFeedback = {
    light: () => webApp?.HapticFeedback.impactOccurred('light'),
    medium: () => webApp?.HapticFeedback.impactOccurred('medium'),
    heavy: () => webApp?.HapticFeedback.impactOccurred('heavy'),
    selection: () => webApp?.HapticFeedback.selectionChanged(),
  };

  // 2025 Full-Screen Mode methods
  const fullscreen = {
    request: () => {
      if (webApp?.requestFullscreen) {
        webApp.requestFullscreen();
        console.log('[2025 API] Requesting fullscreen...');
      } else {
        console.warn('[2025 API] Full-screen mode not supported');
      }
    },
    exit: () => {
      if (webApp?.exitFullscreen) {
        webApp.exitFullscreen();
        console.log('[2025 API] Exiting fullscreen...');
      }
    },
    isActive: isFullscreen,
  };

  // 2025 Home Screen Shortcuts methods
  const homeScreen = {
    add: () => {
      if (webApp?.addToHomeScreen) {
        webApp.addToHomeScreen();
        console.log('[2025 API] Adding to home screen...');
      } else {
        console.warn('[2025 API] Home screen shortcuts not supported');
      }
    },
    checkStatus: () => {
      if (webApp?.checkHomeScreenStatus) {
        webApp.checkHomeScreenStatus((status) => {
          setHomeScreenStatus(status);
          console.log('[2025 API] Home screen status:', status);
        });
      }
    },
    status: homeScreenStatus,
  };

  // Track current handlers for cleanup - use refs to persist across renders
  const mainButtonHandlerRef = useRef<(() => void) | null>(null);
  const secondaryButtonHandlerRef = useRef<(() => void) | null>(null);

  // MainButton methods
  const mainButton = {
    show: (text: string, onClick: () => void, color?: string, textColor?: string) => {
      if (webApp?.MainButton) {
        // CRITICAL: Remove old handler before adding new one
        if (mainButtonHandlerRef.current) {
          webApp.MainButton.offClick(mainButtonHandlerRef.current);
        }
        
        webApp.MainButton.setText(text);
        if (color || textColor) {
          webApp.MainButton.setParams({ ...(color ? { color } : {}), ...(textColor ? { text_color: textColor } : {}) });
        }
        
        // Store and set new handler
        mainButtonHandlerRef.current = onClick;
        webApp.MainButton.onClick(onClick);
        webApp.MainButton.show();
        console.log('[TG API] MainButton shown:', text);
      }
    },
    hide: () => {
      if (webApp?.MainButton) {
        // Remove handler on hide
        if (mainButtonHandlerRef.current) {
          webApp.MainButton.offClick(mainButtonHandlerRef.current);
          mainButtonHandlerRef.current = null;
        }
        webApp.MainButton.hide();
        console.log('[TG API] MainButton hidden');
      }
    },
    setText: (text: string) => {
      if (webApp?.MainButton) {
        webApp.MainButton.setText(text);
      }
    },
    showProgress: () => {
      if (webApp?.MainButton) {
        webApp.MainButton.showProgress(true);
      }
    },
    hideProgress: () => {
      if (webApp?.MainButton) {
        webApp.MainButton.hideProgress();
      }
    },
    isAvailable: !!webApp?.MainButton,
  };

  // SecondaryButton methods
  const secondaryButton = {
    show: (text: string, onClick: () => void, color?: string, textColor?: string) => {
      if (webApp?.SecondaryButton) {
        // CRITICAL: Remove old handler before adding new one
        if (secondaryButtonHandlerRef.current) {
          webApp.SecondaryButton.offClick(secondaryButtonHandlerRef.current);
        }
        
        webApp.SecondaryButton.setText(text);
        if (color || textColor) {
          webApp.SecondaryButton.setParams({ ...(color ? { color } : {}), ...(textColor ? { text_color: textColor } : {}) });
        }
        
        // Store and set new handler
        secondaryButtonHandlerRef.current = onClick;
        webApp.SecondaryButton.onClick(onClick);
        webApp.SecondaryButton.show();
        console.log('[TG API] SecondaryButton shown:', text);
      }
    },
    hide: () => {
      if (webApp?.SecondaryButton) {
        // Remove handler on hide
        if (secondaryButtonHandlerRef.current) {
          webApp.SecondaryButton.offClick(secondaryButtonHandlerRef.current);
          secondaryButtonHandlerRef.current = null;
        }
        webApp.SecondaryButton.hide();
        console.log('[TG API] SecondaryButton hidden');
      }
    },
    isAvailable: !!webApp?.SecondaryButton,
  };

  // Share message (2025 API) - Native Telegram deep link sharing
  // referralCode: user's referral code to include in the deep link (e.g., "W4T123")
  // text: optional custom message text
  // Returns: { success: boolean, method: string } for toast notifications
  const shareApp = (text?: string, referralCode?: string, sharedDemoId?: string): { success: boolean; method: string } => {
    // Build the deep link URL with referral code
    // Format: https://t.me/w4tg_bot/w4tg?startapp=REFCODE
    const baseUrl = 'https://t.me/w4tg_bot/w4tg';
    const demoId = sharedDemoId ? canonicalDemoShareId(sharedDemoId) : null;
    const deepLink = demoId ? `${baseUrl}?startapp=${demoShareStartParam(demoId)}` : referralCode ? `${baseUrl}?startapp=${referralCode}` : baseUrl;
    
    const shareText = text || 'Создай своё Telegram приложение для бизнеса!';
    const fullMessage = referralCode && !demoId
      ? `${shareText}\n\nМой реферальный код: ${referralCode}\n${deepLink}`
      : `${shareText}\n${deepLink}`;
    
    // For t.me/share/url we need to encode the full message
    const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(deepLink)}&text=${encodeURIComponent(shareText + (referralCode && !demoId ? `\n\nМой реферальный код: ${referralCode}` : ''))}`;
    
    console.log('[TG API] Sharing:', { deepLink, referralCode, webAppAvailable: !!webApp });
    
    try {
      // Primary method: openTelegramLink - opens Telegram share dialog
      if (webApp?.openTelegramLink) {
        console.log('[TG API] Using openTelegramLink with:', telegramShareUrl);
        webApp.openTelegramLink(telegramShareUrl);
        hapticFeedback.medium();
        return { success: true, method: 'telegram' };
      }
      
      // Fallback: Direct navigation to Telegram share URL
      console.log('[TG API] Using window.location for Telegram share');
      window.location.href = telegramShareUrl;
      hapticFeedback.medium();
      return { success: true, method: 'redirect' };
    } catch (error) {
      console.error('[TG API] Share error:', error);
      
      // Ultimate fallback: open in new tab
      try {
        window.open(telegramShareUrl, '_blank');
        return { success: true, method: 'browser' };
      } catch (fallbackError) {
        console.error('[TG API] All share methods failed:', fallbackError);
        return { success: false, method: 'failed' };
      }
    }
  };

  // Invite friend with direct Telegram deep link (native method)
  // Opens Telegram directly with the app link including referral code
  const inviteFriend = (referralCode: string): { success: boolean; method: string } => {
    const deepLink = `https://t.me/w4tg_bot/w4tg?startapp=${referralCode}`;
    const shareText = `Присоединяйся к WEB4TG! Используй мой реферальный код: ${referralCode}`;
    const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(deepLink)}&text=${encodeURIComponent(shareText)}`;
    
    console.log('[TG API] Inviting friend:', { deepLink, referralCode });
    
    try {
      if (webApp?.openTelegramLink) {
        console.log('[TG API] Using openTelegramLink for invite');
        webApp.openTelegramLink(telegramShareUrl);
        hapticFeedback.medium();
        return { success: true, method: 'telegram' };
      }
      
      window.location.href = telegramShareUrl;
      hapticFeedback.medium();
      return { success: true, method: 'redirect' };
    } catch (error) {
      console.error('[TG API] Invite error:', error);
      try {
        window.open(telegramShareUrl, '_blank');
        return { success: true, method: 'browser' };
      } catch {
        return { success: false, method: 'failed' };
      }
    }
  };

  // Download file (2025 API)
  const downloadFile = (url: string, fileName: string) => {
    if (webApp?.downloadFile) {
      webApp.downloadFile({ url, file_name: fileName }, (success) => {
        if (success) {
          console.log('[TG API] File download started:', fileName);
          hapticFeedback.light();
        } else {
          console.warn('[TG API] File download failed');
        }
      });
    } else {
      // Browser fallback
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      console.log('[TG API] File download via browser:', fileName);
    }
  };

  const shareToStory = (mediaUrl: string, params?: {
    text?: string;
    widget_link?: { url: string; name?: string };
  }): { success: boolean; method: string } => {
    console.log('[TG API] shareToStory called:', { mediaUrl, params });

    try {
      if (webApp?.shareToStory) {
        webApp.shareToStory(mediaUrl, params);
        hapticFeedback.medium();
        return { success: true, method: 'native' };
      }

      console.warn('[TG API] shareToStory not available (requires Bot API 7.8+)');
      return { success: false, method: 'unsupported' };
    } catch (error) {
      console.error('[TG API] shareToStory error:', error);
      return { success: false, method: 'error' };
    }
  };

  const requestContact = (): Promise<{ success: boolean; contact?: any }> => {
    console.log('[TG API] requestContact called');

    return new Promise((resolve) => {
      try {
        if (webApp?.requestContact) {
          webApp.requestContact((sent: boolean, event?: any) => {
            if (sent) {
              hapticFeedback.light();
              console.log('[TG API] Contact shared successfully');
              resolve({
                success: true,
                contact: event?.responseUnsafe?.result || null,
              });
            } else {
              console.log('[TG API] Contact sharing declined');
              resolve({ success: false });
            }
          });
        } else {
          console.warn('[TG API] requestContact not available (requires Bot API 6.9+)');
          resolve({ success: false });
        }
      } catch (error) {
        console.error('[TG API] requestContact error:', error);
        resolve({ success: false });
      }
    });
  };

  // Open external link
  const openLink = (url: string, instantView?: boolean) => {
    if (webApp?.openLink) {
      webApp.openLink(url, { try_instant_view: instantView });
    } else {
      window.open(url, '_blank');
    }
  };

  // Open Telegram link
  const openTelegramLink = (url: string) => {
    if (webApp?.openTelegramLink) {
      webApp.openTelegramLink(url);
    } else {
      window.open(url, '_blank');
    }
  };

  return {
    webApp,
    user,
    initData,
    colorScheme,
    themeParams,
    hapticFeedback,
    isAvailable: !!webApp,
    isDark: colorScheme === 'dark',
    
    // 2025 Features
    fullscreen,
    homeScreen,
    safeArea,
    contentSafeArea,
    
    // Performance Optimization
    devicePerformance, // 'low' | 'medium' | 'high' for adaptive quality
    
    // MainButton & SecondaryButton
    mainButton,
    secondaryButton,
    
    // Share & Download
    shareApp,
    inviteFriend,
    shareToStory,
    requestContact,
    downloadFile,
    openLink,
    openTelegramLink,
  };
}

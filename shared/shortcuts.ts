import { demoShareStartParam, type DemoShareId } from './demoShare';

export type ShortcutId = 'web4tg' | DemoShareId;
export const shortcutNames: Record<ShortcutId, string> = {
  web4tg: 'WEB4TG',
  'furniture-studio': 'Sofas',
  'flower-store': 'FLORA',
  'takt-coffee': 'TAKT',
  'china-buyer': 'Yangben',
  'medical-center': 'Ближе',
  'lumi-studio': 'LUMI',
  'opt-market': 'Партия',
  'apple-store': 'Техника',
  'muraka-fashion': 'MURAKA',
  'women-fashion': 'MIRA',
  'jewelry-store': 'Украшения',
  'nike-sneakers': 'Кроссовки',
  'skincare-aura': 'Aura',
};

export function isShortcutId(value: string): value is ShortcutId {
  return Object.hasOwn(shortcutNames, value);
}

export const shortcutIcon = (id: ShortcutId, size: 180 | 192 | 512 = 180) => '/shortcut-icons/' + id + '/' + size + '.png?v=objects1';
export const shortcutPath = (id: ShortcutId) => '/launch/' + id + '/';

// A shortcut launches the named Telegram Mini App. Never forward the installation
// page's search string, referral data, session identifiers or signed Telegram data.
export function shortcutTarget(id: ShortcutId) {
  const start = id === 'web4tg' ? 'startapp' : 'startapp=' + demoShareStartParam(id);
  return {
    link: 'https://t.me/w4tg_bot/w4tg?' + start,
    protocol: 'tg://resolve?domain=w4tg_bot&appname=w4tg&' + start,
  };
}

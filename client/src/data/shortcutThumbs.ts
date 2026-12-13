import { shortcutIcon, type ShortcutId } from '@shared/shortcuts';

// The browser/OS still installs the original PNGs. The in-app picker shouldn't
// queue fourteen separate downloads before its first frame.
const thumbnails = import.meta.glob<string>('../assets/quick/icons/*.webp', {
  eager: true, import: 'default', query: '?inline',
});

export function shortcutThumb(id: ShortcutId) {
  return thumbnails['../assets/quick/icons/' + id + '.webp'] || shortcutIcon(id);
}

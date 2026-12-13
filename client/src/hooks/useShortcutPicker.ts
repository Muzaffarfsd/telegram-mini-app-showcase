import { create } from 'zustand';
import type { ShortcutId } from '@shared/shortcuts';

export const useShortcutPicker = create<{ target: ShortcutId | 'choose' | null }>(() => ({ target: null }));
export const openShortcuts = (id?: ShortcutId) => useShortcutPicker.setState({ target: id || 'choose' });
export const closeShortcuts = () => useShortcutPicker.setState({ target: null });

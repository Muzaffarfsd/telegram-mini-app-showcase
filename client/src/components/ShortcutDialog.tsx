import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, Check, ChevronLeft, Copy, Plus, X } from 'lucide-react';
import { shortcutIcon, shortcutNames, shortcutPath, type ShortcutId } from '@shared/shortcuts';
import { shortcutThumb } from '../data/shortcutThumbs';
import { useLanguage } from '../contexts/LanguageContext';
import { closeShortcuts, openShortcuts, useShortcutPicker } from '../hooks/useShortcutPicker';
import './ShortcutDialog.css';

export { openShortcuts };
const choices: Record<ShortcutId, [string, string]> = {
  web4tg: ['Главная', 'Studio'],
  'furniture-studio': ['Мебель', 'Furniture'],
  'flower-store': ['Цветы', 'Flowers'],
  'takt-coffee': ['Кофейня', 'Coffee'],
  'china-buyer': ['Баер', 'Sourcing'],
  'medical-center': ['Клиника', 'Clinic'],
  'lumi-studio': ['Красота', 'Beauty'],
  'opt-market': ['Оптом', 'Wholesale'],
  'apple-store': ['Техника', 'Tech'],
  'muraka-fashion': ['Одежда', 'Fashion'],
  'women-fashion': ['Женская мода', 'Womenswear'],
  'jewelry-store': ['Украшения', 'Jewelry'],
  'nike-sneakers': ['Кроссовки', 'Sneakers'],
  'skincare-aura': ['Косметика', 'Skincare'],
};

function Install({ id, ru }: { id: ShortcutId; ru: boolean }) {
  const tg = window.Telegram?.WebApp;
  const platform = tg?.platform || 'unknown';
  const native = id === 'web4tg' && /^(android|android_x|ios)$/.test(platform)
    && typeof tg?.addToHomeScreen === 'function' && tg.isVersionAtLeast?.('8.0');
  const [status, setStatus] = useState<'unsupported' | 'added' | 'unknown'>(native ? 'unknown' : 'unsupported');
  const [requested, setRequested] = useState(false);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const link = window.location.origin + shortcutPath(id) + '?setup=1&lang=' + (ru ? 'ru' : 'en');
  const android = platform.startsWith('android') || /Android/.test(navigator.userAgent);
  const ios = platform === 'ios' || /iPhone|iPad|iPod/.test(navigator.userAgent);
  const word = (a: string, b: string) => ru ? a : b;

  useEffect(() => {
    if (!native || !tg) return;
    let active = true;
    const added = () => { if (active) setStatus('added'); };
    const check = () => {
      if (document.hidden) return;
      try {
        tg.checkHomeScreenStatus?.(result => {
          if (!active) return;
          // 'unknown' means Telegram may support installation without reporting the result.
          if (result === 'added') added();
          if (result === 'unsupported') setStatus(current => current === 'added' ? current : 'unsupported');
        });
      } catch { /* Older clients may only support the request itself. */ }
    };
    tg.onEvent?.('homeScreenAdded', added);
    document.addEventListener('visibilitychange', check);
    check();
    return () => {
      active = false;
      tg.offEvent?.('homeScreenAdded', added);
      document.removeEventListener('visibilitychange', check);
    };
  }, [tg, native]);

  function requestNative() {
    try {
      // Telegram requires a recent user gesture. Never await a status check here.
      tg!.addToHomeScreen();
      setRequested(true);
    } catch { setStatus('unsupported'); }
  }

  function openBrowser(event: MouseEvent<HTMLAnchorElement>) {
    if (!tg || platform === 'unknown' || typeof tg.openLink !== 'function') return;
    try {
      tg.openLink(link, android ? { try_instant_view: false, try_browser: 'chrome' } : { try_instant_view: false });
      event.preventDefault();
    } catch { /* The regular anchor still works outside supported Telegram clients. */ }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopy('copied');
    } catch { setCopy('manual'); }
  }

  const name = shortcutNames[id];
  const browser = ios ? 'Safari' : android ? 'Chrome' : word('браузере', 'your browser');
  return <section className="sc-install">
    <img width="104" height="104" alt="" src={shortcutIcon(id, 512)}
      style={{ background: 'center / cover url("' + shortcutThumb(id) + '")' }}
      onError={event => { if (event.currentTarget.getAttribute('src') !== shortcutThumb(id)) event.currentTarget.src = shortcutThumb(id); }}/>
    <h2 id="sc-heading">{name}</h2>
    <p>{id === 'web4tg' ? word('Открывает главную страницу WEB4TG в Telegram.', 'Open the WEB4TG home page in Telegram.')
      : word('Открывает «' + name + '» в Telegram.', 'Open ' + name + ' directly in Telegram.')}</p>
    {status === 'added' && <div className="sc-done" role="status" data-testid="shortcut-added"><Check size={19}/>{word('WEB4TG уже на экране', 'WEB4TG is on your Home Screen')}</div>}
    {status === 'unknown' && <button type="button" className="sc-cta" data-testid="shortcut-native" onClick={requestNative}>
      <Plus size={19}/>{word('Добавить через Telegram', 'Add via Telegram')}
    </button>}
    {status !== 'unsupported' && <p className="sc-hint" role="status">{requested && status !== 'added'
      ? word('Подтвердите добавление. Если окно не появилось, воспользуйтесь браузером.', 'Confirm the request. If no prompt appeared, use your browser.')
      : word('Telegram ставит на значок фото бота. Чтобы сохранить значок выше, добавьте его через браузер.', 'Telegram uses the bot picture. To keep the icon above, add it from your browser.')}</p>}
    <a className={status === 'unsupported' ? 'sc-cta' : 'sc-cta sc-alt'} data-testid="shortcut-browser"
      href={link} target="_blank" rel="noopener noreferrer" onClick={openBrowser}>
      {status === 'unsupported' ? word('Добавить на экран', 'Add to Home Screen') : word('Сохранить этот значок', 'Add this icon')}
      <ArrowUpRight size={18}/>
    </a>
    <p className="sc-hint">{ios ? word('В Safari нажмите «Поделиться» → «На экран Домой».', 'In Safari, tap Share → Add to Home Screen.')
      : android ? word('В Chrome нажмите ⋮ → «Добавить на главный экран».', 'In Chrome, tap ⋮ → Add to Home screen.')
      : word('Откройте ссылку на телефоне в Safari или Chrome и подтвердите добавление.', 'Open this link on your phone in Safari or Chrome and confirm.')}</p>
    <button className="sc-copy" type="button" onClick={copyLink} aria-live="polite">
      {copy === 'copied' ? <><Check size={16}/>{word('Ссылка скопирована', 'Link copied')}</> :
        <><Copy size={16}/>{word('Скопировать ссылку', 'Copy setup link')}</>}
    </button>
    {copy === 'manual' && <input readOnly value={link} autoFocus onFocus={e => e.currentTarget.select()} aria-label={word('Откройте в ', 'Open in ') + browser}/>}
  </section>;
}

export function ShortcutDialog() {
  const target = useShortcutPicker(s => s.target);
  const ref = useRef<HTMLDialogElement>(null);
  const { language } = useLanguage();
  const ru = language === 'ru';
  const visible = target !== null;
  useEffect(() => {
    const node = ref.current;
    if (!visible || !node) return;
    if (node.showModal) node.showModal();
    else node.setAttribute('open', '');
    window.addEventListener('hashchange', closeShortcuts);
    return () => {
      window.removeEventListener('hashchange', closeShortcuts);
      node.close?.();
    };
  }, [visible]);

  if (!target) return null;
  return <dialog ref={ref} className="sc-dialog" aria-labelledby="sc-heading" data-testid="shortcut-picker"
    onCancel={closeShortcuts} onClick={e => { if (e.target === e.currentTarget) closeShortcuts(); }}>
    <div key={target} className={target === 'choose' ? 'sc-sheet sc-catalog' : 'sc-sheet'}>
      <header>
        {target === 'choose' ? <h2 id="sc-heading">{ru ? 'На главный экран' : 'Add to Home Screen'}</h2>
          : <button type="button" data-testid="shortcut-all" onClick={() => openShortcuts()}><ChevronLeft size={20}/>{ru ? 'Все приложения' : 'All apps'}</button>}
        <button type="button" className="sc-close" aria-label={ru ? 'Закрыть' : 'Close'} data-testid="shortcut-close" onClick={closeShortcuts}><X size={20}/></button>
      </header>
      {target === 'choose' ? <>
        <p>{ru ? 'Выберите, что открывать в Telegram по нажатию на значок.' : 'Choose what opens in Telegram when you tap the icon.'}</p>
        <div className="sc-grid">
          {(Object.keys(choices) as ShortcutId[]).map(id => <button type="button" key={id}
            data-testid={'shortcut-' + id} onClick={() => openShortcuts(id)}>
            <img width="50" height="50" src={shortcutThumb(id)} alt=""/>
            <span>{id === 'web4tg' ? shortcutNames[id] : choices[id][ru ? 0 : 1]}</span>
          </button>)}
        </div>
      </> : <Install id={target} ru={ru}/>}
    </div>
  </dialog>;
}

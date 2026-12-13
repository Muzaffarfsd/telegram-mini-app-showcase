import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, Check, ChevronLeft, Copy, X } from 'lucide-react';
import { shortcutIcon, shortcutNames, shortcutPath, shortcutTarget } from '@shared/shortcuts';
import type { DemoShareId } from '@shared/demoShare';
import { shortcutThumb } from '../data/shortcutThumbs';
import { useLanguage } from '../contexts/LanguageContext';
import { closeShortcuts, openShortcuts, useHomeScreenStatus, useShortcutPicker } from '../hooks/useShortcutPicker';
import './ShortcutDialog.css';

const choices: Record<DemoShareId, [string, string]> = {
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

function Install({ id, ru }: { id: DemoShareId; ru: boolean }) {
  const tg = window.Telegram?.WebApp;
  const platform = tg?.platform || 'unknown';
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const link = window.location.origin + shortcutPath(id) + '?setup=1&lang=' + (ru ? 'ru' : 'en');
  const android = platform.startsWith('android') || /Android/.test(navigator.userAgent);
  const ios = platform === 'ios' || /iPhone|iPad|iPod/.test(navigator.userAgent);
  const word = (a: string, b: string) => ru ? a : b;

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
    <p>{word('Ярлык откроет «' + name + '» в Telegram.', 'The shortcut opens ' + name + ' in Telegram.')}</p>
    <a className="sc-cta" data-testid="shortcut-browser"
      href={link} target="_blank" rel="noopener noreferrer" onClick={openBrowser}>
      {word('Открыть в браузере', 'Open in browser')}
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

function Unavailable({ ru }: { ru: boolean }) {
  const platform = window.Telegram?.WebApp?.platform || 'unknown';
  const browser = platform === 'unknown';
  const mobile = /^(ios|android|android_x)$/.test(platform);
  return <section className="sc-install">
    <p>{mobile ? (ru ? 'Эта версия Telegram не поддерживает добавление ярлыка. Обновите Telegram и попробуйте снова.'
      : 'This Telegram version cannot add shortcuts. Update Telegram and try again.')
      : (ru ? 'Откройте WEB4TG в Telegram на телефоне и нажмите «Добавить на экран» в профиле.'
        : 'Open WEB4TG in Telegram on your phone and tap “Add to Home Screen” in your profile.')}</p>
    {browser && <a className="sc-cta" data-testid="shortcut-telegram" href={shortcutTarget('web4tg').link}
      target="_blank" rel="noopener noreferrer">
      {ru ? 'Открыть в Telegram' : 'Open in Telegram'}<ArrowUpRight size={18}/>
    </a>}
  </section>;
}

export function ShortcutDialog() {
  useHomeScreenStatus();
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
  return <dialog ref={ref} className="sc-dialog" aria-labelledby="sc-heading" data-testid={target === 'unavailable' ? 'shortcut-unavailable' : 'shortcut-picker'}
    onCancel={closeShortcuts} onClick={e => { if (e.target === e.currentTarget) closeShortcuts(); }}>
    <div key={target} className={target === 'choose' ? 'sc-sheet sc-catalog' : 'sc-sheet'}>
      <header>
        {target === 'unavailable' ? <h2 id="sc-heading">WEB4TG</h2>
          : target === 'choose' ? <h2 id="sc-heading">{ru ? 'Бизнес-приложения' : 'Business apps'}</h2>
          : <button type="button" data-testid="shortcut-all" onClick={() => openShortcuts()}><ChevronLeft size={20}/>{ru ? 'Все приложения' : 'All apps'}</button>}
        <button type="button" className="sc-close" aria-label={ru ? 'Закрыть' : 'Close'} data-testid="shortcut-close" onClick={closeShortcuts}><X size={20}/></button>
      </header>
      {target === 'unavailable' ? <Unavailable ru={ru}/> : target === 'choose' ? <>
        <p>{ru ? 'Выберите приложение. Добавьте его значок на главный экран через браузер.' : 'Choose an app to add its icon to your Home Screen through your browser.'}</p>
        <div className="sc-grid">
          {(Object.keys(choices) as DemoShareId[]).map(id => <button type="button" key={id}
            data-testid={'shortcut-' + id} onClick={() => openShortcuts(id)}>
            <img width="50" height="50" src={shortcutThumb(id)} alt=""/>
            <span>{choices[id][ru ? 0 : 1]}</span>
          </button>)}
        </div>
      </> : <Install id={target} ru={ru}/>}
    </div>
  </dialog>;
}

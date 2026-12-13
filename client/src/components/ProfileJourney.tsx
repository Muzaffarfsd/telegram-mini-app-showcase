import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, ChevronRight, LayoutGrid, X } from 'lucide-react';
import { canonicalDemoShareId, type DemoShareId } from '@shared/demoShare';
import { shortcutThumb } from '../data/shortcutThumbs';
import { addStudioToHome, openShortcuts, useHomeInstalled } from '../hooks/useShortcutPicker';
import { useLanguage } from '../contexts/LanguageContext';
import { useHaptic } from '../hooks/useHaptic';
import { HomeProjectArt } from './HomeProjectArt';
import { basePrice, byId, groupedTour, openContact, otherContact } from './homeScenarios';
import { storeCategories } from './orderCatalog';
import { getOrderSelection, readSavedOrderDraft, type OrderDraft } from './useOrderDraft';
import { useProfileInterest } from './profileInterest';
import { requests, profileRequest, telegramRequest, profileEvent } from './profileSales';
import telegram from '../assets/telegram-logo.svg';
import './HomeDemo.css';
import './ProfileJourney.css';

export type JourneyProps = {
  onNavigate: (section: string) => void;
  onOpenDemo: (id: string) => void;
  active: boolean;
};

function Estimate({ draft, ru, resume }: { draft: OrderDraft; ru: boolean; resume: () => void }) {
  const { t } = useLanguage();
  const { template, total, selectedExtras } = getOrderSelection(draft.templateId, draft.extras);
  if (!template) return null;
  const category = storeCategories.find(s => s.id === draft.storeCategory);
  const title = category ? (ru ? category.fullRu : category.fullEn) : t(template.nameKey);
  const ref = canonicalDemoShareId(draft.referenceProject || '');
  const entry = ref ? byId(ref) : null;
  const amount = total.toLocaleString(ru ? 'ru-RU' : 'en-US') + ' ₽';
  const extraNames = selectedExtras.map(f => t(f.nameKey)).join(', ');
  const example = entry?.headline[ru ? 0 : 1];
  const steps = ru ? ['Направление', 'Функции', 'Итог'] : ['Business type', 'Features', 'Review'];
  const message = (ru ? 'Здравствуйте! Хочу обсудить расчёт приложения «' + title + '» на ' + amount + '.'
    : 'Hello! I’d like to discuss my estimate for ' + title + ' (' + amount + ').')
    + (example ? (ru ? '\nОриентир — ' : '\nReference — ') + example : '')
    + (extraNames ? (ru ? '\nДополнительно — ' : '\nExtras — ') + extraNames : '')
    + (ru ? '\nЧто входит в стоимость и сколько займёт разработка?' : '\nWhat is included and how long would it take?');
  return <section data-testid="profile-estimate">
    <div className="pj-hero pj-estimate" data-id={ref || ''}>
      <div className="pj-label"><Bookmark size={16}/>{ru ? 'Мой расчёт' : 'My estimate'}</div>
      <h2>{title}</h2>
      <div className="pj-amount">{amount}</div>
      {entry && <HomeProjectArt profile entry={entry} lang={ru ? 0 : 1} priority/>}
    </div>
    <h3>{ru ? 'Шаг ' + draft.step + ' из 3' : 'Step ' + draft.step + ' of 3'} · {steps[draft.step - 1]}</h3>
    <div className="pj-progress" aria-hidden="true">{steps.map((s, i) => <span key={s} data-selected={i < draft.step}/>)}</div>
    <p className="pj-note">{ru ? 'Ориентировочная стоимость разработки без поддержки.' : 'Estimated development cost, excluding support.'}</p>
    {extraNames && <p className="pj-note">{ru ? 'Дополнительно — ' : 'Extras — '}{extraNames}</p>}
    <button className="pj-cta" type="button" onClick={resume} data-testid="profile-resume">
      {ru ? 'Продолжить расчёт' : 'Continue estimate'} <ArrowRight size={19}/>
    </button>
    <a className="pj-sub" href={telegramRequest(message)} onClick={e => { profileEvent('contact_open', ref || undefined); openContact(e); }} target="_blank" rel="noopener noreferrer">
      <img src={telegram} width="19" height="19" alt=""/>{ru ? 'Обсудить с разработчиком' : 'Discuss with the developer'}
    </a>
  </section>;
}

type PanelProps = JourneyProps & { identity?: ReactNode; projects?: ReactNode };

export function ProfileJourney({ active, onNavigate, onOpenDemo, identity, projects }: PanelProps) {
  const { language, t } = useLanguage();
  const installed = useHomeInstalled();
  const ru = language === 'ru';
  const lang = ru ? 0 : 1;
  const haptic = useHaptic();
  const { recent, select, favorites, toggle, favoriteError } = useProfileInterest(active);
  const [picked, setPicked] = useState<Partial<Record<DemoShareId, number[]>>>({});
  const [draft, setDraft] = useState(readSavedOrderDraft);
  const [exploring, setExploring] = useState(false);
  const [sheet, setSheet] = useState<'all' | 'saved' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const counted = useRef(false);

  useEffect(() => {
    if (!active) {
      counted.current = false;
      if (!location.hash.startsWith('#/demos/')) setExploring(false);
      dialog.current?.close();
      return;
    }
    const refresh = () => setDraft(readSavedOrderDraft());
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [active]);
  useEffect(() => {
    if (active && !counted.current) {
      profileEvent('view', recent || undefined);
      counted.current = true;
    }
  }, [active, recent]);
  useEffect(() => {
    if (!sheet || !active) return;
    dialog.current?.showModal();
    const scroll = dialog.current?.querySelector('.hd-sheet');
    if (scroll) scroll.scrollTop = 0;
  }, [sheet, active]);

  const open = (id: DemoShareId) => {
    profileEvent('demo', id);
    onOpenDemo(id);
  };
  const choose = (id: DemoShareId) => {
    dialog.current?.close();
    haptic.light();
    select(id);
    setExploring(true);
    profileEvent('select', id);
    top.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  const resume = () => {
    profileEvent('resume', canonicalDemoShareId(draft?.referenceProject || '') || undefined);
    setExploring(false);
    onNavigate('constructor?resume=1');
  };
  const entry = recent && byId(recent);
  const saved = recent !== null && favorites.includes(recent);
  const selected = recent ? picked[recent] || [] : [];
  const labels = recent ? requests[recent].slice(ru ? 1 : 4, ru ? 4 : 7) : [];
  const hasEstimate = entry && basePrice(entry) && recent !== 'skincare-aura' && recent !== 'jewelry-store';
  const showDemo = exploring || (!draft && !projects);
  const hasProjects = Boolean(projects);
  const openPicker = <button className="pj-change" type="button" onClick={() => setSheet('all')} data-testid="profile-switch">
    {showDemo && recent ? (ru ? 'Сменить пример' : 'Change example') : (ru ? 'Все примеры' : 'All examples')} <ChevronDown size={16}/>
  </button>;

  return <div className="pj-main" ref={top}>
    <div className="pj-top">
      {identity || <h1>{ru ? 'Профиль' : 'Profile'}</h1>}
      {(entry || !showDemo) && openPicker}
    </div>

    {!showDemo && (projects || (draft && <Estimate draft={draft} ru={ru} resume={resume}/>))}
    {showDemo && (!entry || !recent ?
      <section className="pj-first" data-testid="profile-first">
        <div className="pj-trio" aria-hidden="true">
          {(['furniture-studio','muraka-fashion','china-buyer'] as const).map(id =>
            <HomeProjectArt profile key={id} entry={byId(id)} lang={lang} priority={id === 'muraka-fashion'}/>)}
        </div>
        <h2>{ru ? 'Какое приложение вам нужно?' : 'What kind of app do you need?'}</h2>
        <p>{ru ? 'Выберите пример для своего бизнеса и отметьте, что хотите взять из него.' : 'Pick an example for your business and choose the features you’d like.'}</p>
        <button type="button" className="pj-cta" onClick={() => setSheet('all')} data-testid="profile-directory">
          <LayoutGrid size={20}/>{ru ? 'Выбрать из ' + groupedTour.length + ' примеров' : 'Explore ' + groupedTour.length + ' examples'}
        </button>
      </section> :
      <section data-testid="profile-choice" data-project={recent}>
        <div className="pj-hero" data-id={recent}>
          <div className="pj-label">{ru ? 'Ваш выбор' : 'Your choice'}</div>
          <h2>{recent === 'china-buyer' && ru ? 'Байер из Китая' : entry.headline[lang]}</h2>
          <div className="pj-actions">
            <button type="button" className="pj-watch" onClick={() => open(recent)} data-testid="profile-demo">
              {ru ? 'Посмотреть' : 'Open app'} <ArrowUpRight size={16}/>
            </button>
            <button type="button" className="pj-save" data-testid="profile-save" aria-pressed={saved}
              aria-label={saved ? (ru ? 'Убрать из подборки' : 'Remove from saved') : (ru ? 'Сохранить в подборку' : 'Save example')}
              onClick={() => { toggle(recent); haptic.light(); if (!saved) profileEvent('save', recent); }}>
              <Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/>
            </button>
          </div>
          <button type="button" className="pj-preview" onClick={() => open(recent)} aria-label={(ru ? 'Открыть демо — ' : 'Open demo — ') + entry.headline[lang]}>
            <HomeProjectArt profile entry={entry} lang={lang} priority/>
          </button>
        </div>
        {favoriteError && <p role="status" className="pj-note">{ru ? 'Не удалось сохранить подборку на этом устройстве.' : 'Could not save your selection on this device.'}</p>}
        <h3 id="pj-prompt">{ru ? 'Что взять из примера?' : 'Which features do you like?'}</h3>
        <div className="pj-options" role="group" aria-labelledby="pj-prompt">
          {labels.map((label, index) => {
            const checked = selected.includes(index);
            return <button key={index} type="button" aria-pressed={checked} data-testid="profile-feature" onClick={() => {
              haptic.light();
              setPicked(prev => ({ ...prev, [recent]: checked ? selected.filter(n => n !== index) : [...selected, index] }));
            }}>
              {label}<span>{checked && <Check size={15} strokeWidth={2.6}/>}</span>
            </button>;
          })}
        </div>
        <a className="pj-cta" data-testid="profile-discuss"
          href={profileRequest(recent, ru, labels.filter((_, n) => selected.includes(n)))}
          onClick={e => { profileEvent('contact_open', recent, selected.length); openContact(e); }} target="_blank" rel="noopener noreferrer">
          <img src={telegram} width="22" height="22" alt=""/>{ru ? 'Обсудить проект' : 'Discuss a project'}
        </a>
        {hasEstimate ? <button className="pj-sub" type="button" data-testid="profile-calculate" onClick={() => {
          profileEvent('estimate', recent);
          setExploring(false);
          onNavigate('constructor?project=' + recent);
        }}>{ru ? 'Рассчитать стоимость' : 'Estimate cost'} <ArrowRight size={16}/></button>
        : <p className="pj-hint" aria-live="polite">{selected.length
          ? (ru ? 'Добавим ваш выбор в сообщение в Telegram.' : 'Your choices will appear in the Telegram message.')
          : (ru ? 'Можно спросить о цене, не выбирая функции.' : 'Ask about pricing even without choosing features.')}</p>}
      </section>)}
    {!showDemo && recent && entry && (hasProjects || recent !== draft?.referenceProject) && (
      <button className="pj-shortcut" type="button" onClick={() => setExploring(true)} data-testid="profile-recent">
        <HomeProjectArt profile entry={entry} lang={lang}/>
        <span>{entry.headline[lang]}<small>{ru ? 'Вернуться к примеру' : 'Return to this example'}</small></span><ChevronRight size={18}/>
      </button>
    )}
    {showDemo && !entry &&
      <a className="pj-sub" href={otherContact(lang)} target="_blank" rel="noopener noreferrer" onClick={e => { profileEvent('contact_open'); openContact(e); }}>
        {ru ? 'У меня другая идея' : 'I have a different idea'} <ArrowUpRight size={17}/>
      </a>}
    {showDemo && hasProjects && <button className="pj-sub" type="button" onClick={() => setExploring(false)}>{ru ? 'Вернуться к проектам' : 'Back to projects'}</button>}
    {draft && (hasProjects || showDemo) && <button type="button" className="pj-shortcut" onClick={resume}>
      <span>{ru ? 'Продолжить расчёт' : 'Resume estimate'}</span><ChevronRight size={18}/>
    </button>}
    {favorites.length > 0 && <button type="button" className="pj-shortcut" data-testid="profile-saved" onClick={() => setSheet('saved')}>
      <Bookmark size={18}/><span>{ru ? 'Моя подборка' : 'Saved examples'} · {favorites.length}</span><ChevronRight size={18}/>
    </button>}
    <button type="button" className="pj-shortcut" data-testid="profile-shortcuts" data-installed={installed}
      onClick={addStudioToHome} disabled={installed}>
      <span className="pj-app-icons" aria-hidden="true">
        <img src={shortcutThumb('web4tg')} width="36" height="36" alt="" />
      </span>
      <span aria-live="polite">{installed ? (ru ? 'WEB4TG уже на экране' : 'WEB4TG is on your Home Screen') : t('profilePage.addToHomeScreen')}
        <small>{ru ? 'WEB4TG через Telegram' : 'WEB4TG via Telegram'}</small>
      </span>
      {installed ? <Check size={18}/> : <ArrowUpRight size={18}/>}
    </button>
    <button type="button" className="pj-shortcut" data-testid="profile-business-shortcuts" aria-haspopup="dialog" onClick={() => openShortcuts()}>
      <span className="pj-app-icons" aria-hidden="true">
        <img src={shortcutThumb(recent === 'takt-coffee' ? 'flower-store' : 'takt-coffee')} width="36" height="36" alt="" />
        <img src={shortcutThumb(recent || 'furniture-studio')} width="36" height="36" alt="" />
      </span>
      <span>{ru ? 'Бизнес-приложения' : 'Business apps'}<small>{ru ? 'Ярлыки через браузер' : 'Shortcuts via browser'}</small></span>
      <ChevronRight size={18}/>
    </button>
    <dialog ref={dialog} className="hd-dialog pj-picker" aria-labelledby="pj-picker-title" onClose={() => setSheet(null)}
      onClick={e => { if (e.currentTarget === e.target) e.currentTarget.close(); }}>
      <div className="hd-sheet">
        <header><h2 id="pj-picker-title">{sheet === 'saved' ? (ru ? 'Моя подборка' : 'Saved examples') : (ru ? 'Выберите свой бизнес' : 'Choose your business')}</h2>
          <button type="button" aria-label={ru ? 'Закрыть' : 'Close'} onClick={() => dialog.current?.close()}><X size={20}/></button></header>
        <div className="hd-tiles">
          {sheet && (sheet === 'saved' ? favorites : groupedTour).map(id =>
            <button type="button" key={id} data-choice={id} aria-pressed={recent === id} onClick={() => choose(id)}>
              <HomeProjectArt profile compact entry={byId(id)} lang={lang}/><span>{byId(id).tab[lang]}</span>
            </button>)}
          {sheet === 'all' && <a href={otherContact(lang)} onClick={e => { profileEvent('contact_open'); openContact(e); }} target="_blank" rel="noopener noreferrer">
            {ru ? 'У меня другой бизнес' : 'My business is different'} <ArrowUpRight size={17}/>
          </a>}
        </div>
      </div>
    </dialog>
  </div>;
}

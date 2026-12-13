import { useRef, useState, type PointerEvent } from 'react';
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, LayoutGrid, X } from 'lucide-react';
import type { DemoShareId } from '@shared/demoShare';
import { useHaptic } from '../hooks/useHaptic';
import { hintRoute } from '../lib/routeModules';
import { HomeProjectArt } from './HomeProjectArt';
import {
  byId, contactFor, groupFor, groupedTour, groups, openContact, otherContact, tour,
  type Scenario, type Group,
} from './homeScenarios';
import telegram from '../assets/telegram-logo.svg';
import './HomeDemo.css';

type Props = {
  entry: Scenario;
  picked: boolean;
  lang: 0 | 1;
  select: (id: DemoShareId) => void;
  openDemo: (id: DemoShareId) => void;
};

type Gesture = { id: number; x: number; y: number; time: number; moved: boolean };
const shortNames: Partial<Record<DemoShareId, [string,string]>> = {
  'women-fashion': ['Женское', 'Women'],
  'nike-sneakers': ['Обувь', 'Shoes'],
  'jewelry-store': ['Украшения', 'Jewelry'],
  'china-buyer': ['Байер из Китая', 'China sourcing'],
  'opt-market': ['Оптовый магазин', 'Wholesale store'],
  'lumi-studio': ['Салон красоты', 'Beauty salon'],
};

function Gallery({ entry, lang, order, select, openDemo }: Pick<Props, 'entry' | 'lang' | 'select' | 'openDemo'> & {
  order: readonly DemoShareId[];
}) {
  const ru = lang === 0;
  const index = order.indexOf(entry.id);
  const at = (offset: number) => order[(index + offset + order.length) % order.length];
  const gesture = useRef<Gesture | null>(null);
  const ignoreClick = useRef(false);
  const activeSlide = useRef<HTMLButtonElement>(null);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    ignoreClick.current = false;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp, moved: false };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!g.moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) <= Math.abs(e.clientY - g.y)) return;
      g.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.setAttribute('data-dragging', '');
    }
    const slide = Math.min(1, Math.max(-1, dx / (e.currentTarget.clientWidth * .5)));
    e.currentTarget.style.setProperty('--shift', String(slide));
  }
  function end(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    ignoreClick.current = cancel || g.moved || Math.hypot(dx, dy) > 10;
    e.currentTarget.removeAttribute('data-dragging');
    e.currentTarget.style.removeProperty('--shift');
    const enough = Math.abs(dx) > 38 || (Math.abs(dx) > 17 && e.timeStamp - g.time < 210);
    if (!cancel && enough && Math.abs(dx) > Math.abs(dy) * 1.15) select(at(dx > 0 ? -1 : 1));
  }

  return <div className="hd-show" role="group" aria-label={ru ? 'Приложения' : 'Apps'}
    onKeyDown={e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const moveFocus = activeSlide.current === document.activeElement;
      select(at(e.key === 'ArrowLeft' ? -1 : 1));
      if (moveFocus) requestAnimationFrame(() => activeSlide.current?.focus({ preventScroll: true }));
    }}>
    <div className="hd-reel" onPointerDown={down} onPointerMove={move}
      onPointerCancel={e => end(e, true)} onPointerUp={e => end(e)}
      onClickCapture={e => {
        if (ignoreClick.current && e.detail) { e.stopPropagation(); ignoreClick.current = false; }
      }}>
      {[-2, -1, 0, 1, 2].map(offset => {
        const project = byId(at(offset));
        const active = offset === 0;
        const hidden = Math.abs(offset) === 2;
        return <button key={project.id} ref={active ? activeSlide : null} type="button" className="hd-slide" data-layout-transform=""
          data-slot={offset} data-app={project.id} tabIndex={active ? 0 : -1}
          aria-hidden={!active} data-testid={active ? 'home-open-demo' : undefined}
          aria-label={(ru ? 'Открыть приложение — ' : 'Open app — ') + project.headline[lang]}
          onPointerEnter={e => {
            if (active && e.pointerType === 'mouse') hintRoute('/demos/' + project.id + '/app');
          }}
          disabled={hidden}
          onClick={() => active ? openDemo(project.id) : select(project.id)}>
          <HomeProjectArt entry={project} lang={lang} priority={active} compact={hidden} />
        </button>;
      })}
    </div>
    <div className="hd-caption">
      <button className="hd-turn" type="button" aria-label={ru ? 'Предыдущий проект' : 'Previous project'}
        onClick={() => select(at(-1))}><ChevronLeft size={19}/></button>
      <div aria-live="polite" aria-atomic="true">
        <h2>{entry.headline[lang]}</h2>
        <p>{entry.intro[lang]}</p>
      </div>
      <button className="hd-turn" type="button" aria-label={ru ? 'Следующий проект' : 'Next project'}
        onClick={() => select(at(1))}><ChevronRight size={19}/></button>
    </div>
  </div>;
}

export default function HomeDemo({ entry, picked, lang, select, openDemo }: Props) {
  const ru = lang === 0;
  const haptic = useHaptic();
  const directory = useRef<HTMLDialogElement>(null);
  const [browsing, setBrowsing] = useState(picked);
  const [directoryUsed, setDirectoryUsed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const active = groupFor(entry.id);
  const order = browsing ? groupedTour : tour;
  const choose = (id: DemoShareId) => {
    if (id !== entry.id) haptic.light();
    select(id);
  };
  const filter = (group: Group) => {
    const same = browsing && group === active;
    setBrowsing(true);
    setExpanded(group.ids.length > 1 && (!same || !expanded));
    choose(group === active ? entry.id : group.ids[0]);
  };
  const estimate = () => {
    haptic.light();
    const target = document.getElementById('home-estimate');
    target?.focus({ preventScroll: true });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
    target?.scrollIntoView({ block: 'start', behavior: still ? 'instant' : 'smooth' });
  };
  const contact = picked ? contactFor(entry, lang) : 'https://t.me/web4tgs?text=' + encodeURIComponent(ru
    ? 'Здравствуйте! Хочу приложение для своего бизнеса в Telegram. Давайте обсудим возможности, сроки и стоимость.'
    : 'Hello! I’d like a Telegram app for my business. Can we discuss features, budget and timing?');

  return <section className="hd-hero" aria-labelledby="studio-home-title" data-testid="home-exhibit"
    data-project={entry.id} data-expanded={expanded && active.ids.length > 1 ? active.id : undefined}>
    <header className="hd-intro">
      <h1 id="studio-home-title">{ru ? 'Ваш бизнес' : 'Your business'} <span>{ru ? 'в Telegram.' : 'on Telegram.'}</span></h1>
      <p>{ru ? 'Разработка приложений под ваш бренд.' : 'Custom apps built for your brand.'}</p>
    </header>
    <div className="hd-chooser">
      <div className="hd-groups" role="group" aria-label={ru ? 'Сфера бизнеса' : 'Business type'}>
        <button type="button" onClick={() => { haptic.light(); setDirectoryUsed(true); directory.current?.showModal(); }}
          data-testid="home-directory" aria-haspopup="dialog" className="hd-all" data-current={!browsing}>
          <LayoutGrid size={15}/>{ru ? 'Все' : 'All'} {tour.length}
        </button>
        {groups.map(group =>
          <button type="button" key={group.id} data-group={group.id} onClick={() => filter(group)}
            aria-expanded={group.ids.length > 1 ? expanded && group === active : undefined}
            aria-pressed={browsing && group === active}>{group.name[lang]}</button>
        )}
      </div>
      {expanded && active.ids.length > 1 &&
        <div className="hd-shortcuts" role="group" aria-label={active.name[lang]}>
          {active.ids.map(id =>
            <button type="button" key={id} onClick={() => choose(id)} aria-pressed={entry.id === id}>
              {(shortNames[id] || byId(id).tab)[lang]}
            </button>
          )}
        </div>}
    </div>

    <Gallery entry={entry} lang={lang} order={order} select={id => {
      if (groupFor(id) !== active) setExpanded(false);
      choose(id);
    }} openDemo={openDemo} />

    <div className="hd-actions">
      <button type="button" className="hd-try" data-testid="home-try-app" onClick={() => openDemo(entry.id)}>
        {ru ? 'Попробовать' : 'Try the app'} <ArrowUpRight size={17} />
      </button>
      <a className="hd-contact" href={contact} onClick={openContact} target="_blank" rel="noopener noreferrer">
        <img src={telegram} width={21} height={21} alt=""/>{ru ? 'Обсудить проект' : 'Discuss a project'}
      </a>
      <button type="button" className="studio-text hd-cost" onClick={estimate}>
        {ru ? 'Стоимость разработки' : 'Development cost'} <ArrowDown size={15}/>
      </button>
    </div>

    <dialog ref={directory} className="hd-dialog" aria-labelledby="hd-directory-title"
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="hd-sheet">
        <header><h2 id="hd-directory-title">{ru ? 'Выберите свой бизнес' : 'Choose your business'}</h2>
          <button type="button" aria-label={ru ? 'Закрыть' : 'Close'} onClick={() => directory.current?.close()}><X size={20}/></button>
        </header>
        <div className="hd-tiles">
          {directoryUsed && groupedTour.map(id =>
            <button type="button" key={id} data-choice={id} aria-pressed={picked && id === entry.id} onClick={() => {
              directory.current?.close();
              choose(id);
              setExpanded(false);
              setBrowsing(true);
            }}>
              <HomeProjectArt entry={byId(id)} lang={lang} compact />
              <span>{byId(id).tab[lang]}</span>
            </button>
          )}
          <a href={otherContact(lang)} onClick={openContact} target="_blank" rel="noopener noreferrer">
            {ru ? 'У меня другой бизнес' : 'My business is different'} <ArrowUpRight size={18}/>
          </a>
        </div>
      </div>
    </dialog>
  </section>;
}

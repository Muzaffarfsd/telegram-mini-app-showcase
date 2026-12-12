import { useRef, type PointerEvent } from 'react';
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useHaptic } from '../hooks/useHaptic';
import { hintRoute } from '../lib/routeModules';
import { showcaseActions } from '../data/showcaseActions';
import { contactFor, openContact, scenarios } from './homeScenarios';
import './HomeDemo.css';

type Props = {
  index: number;
  lang: 0 | 1;
  select: (next: number) => void;
  openDemo: (id: string) => void;
  navigate: (section: string) => void;
};

export default function HomeDemo({ index, lang, select, openDemo, navigate }: Props) {
  const ru = lang === 0;
  const entry = scenarios[index];
  const haptic = useHaptic();
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const action = showcaseActions[entry.id][lang];
  function choose(i: number) {
    if (i === index) return;
    haptic.light();
    select((i + scenarios.length) % scenarios.length);
  }
  function pointerDown(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    dragged.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pointerUp(e: PointerEvent<HTMLButtonElement>) {
    const origin = start.current;
    if (!origin || origin.id !== e.pointerId) return;
    start.current = null;
    const dx = e.clientX - origin.x, dy = e.clientY - origin.y;
    dragged.current = Math.hypot(dx, dy) > 10;
    if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.2) choose(index + (dx > 0 ? -1 : 1));
  }
  const estimate = () => {
    haptic.light();
    const target = document.getElementById('home-estimate');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion') ? 'instant' : 'smooth'});
  };

  return <section className="studio-editorial" aria-labelledby="studio-home-title" data-testid="home-exhibit" data-project={entry.id}>
    <div className="studio-byline">
      <button type="button" onClick={()=>navigate('projects')}>{ru ? 'Все проекты' : 'All projects'} <ArrowUpRight size={15}/></button>
      <a href={contactFor(entry,lang)} onClick={openContact} target="_blank" rel="noopener noreferrer">{ru ? 'Обсудить' : 'Get in touch'} <ArrowUpRight size={15}/></a>
    </div>
    <div className="studio-intro" aria-live="polite">
      <h1 id="studio-home-title"><span>{entry.headline[lang]}</span> <span>{ru ? 'в Telegram.' : 'on Telegram.'}</span></h1>
      <p className="studio-intro-copy">{entry.intro[lang]}</p>
    </div>
    <div className="studio-picks" role="group" aria-label={ru ? 'Направление бизнеса' : 'Business type'}>
      {scenarios.map((item, i) => <button type="button" key={item.id} aria-pressed={i===index} onClick={()=>choose(i)}>{item.tab[lang]}</button>)}
    </div>
    <div className="studio-stage">
      <button type="button" className="studio-turn" aria-label={ru?'Предыдущий проект':'Previous project'} onClick={()=>choose(index-1)}><ChevronLeft size={19}/></button>
      <button type="button" className="studio-art" data-testid="home-open-demo" aria-label={action}
        onPointerDown={pointerDown} onPointerUp={pointerUp} onPointerCancel={()=>{start.current=null;dragged.current=true}}
        onPointerEnter={e=>{if(e.pointerType==='mouse')hintRoute('/demos/'+entry.id+'/app')}}
        onClick={e=>{if (e.detail && dragged.current) {dragged.current=false;return} openDemo(entry.id)}}>
        <span key={entry.id} className="studio-scene">
          <img className="studio-phone" src={lang && entry.coverEn ? entry.coverEn : entry.cover} width="612" height="816" alt="" draggable="false" fetchPriority="high"/>
          {entry.id==='takt-coffee' && <img className="studio-cup" src="/takt-coffee/editorial/cherry-mocha-640.webp" alt="" width="640" height="988" draggable="false" onError={e=>{e.currentTarget.hidden=true}}/>}
        </span>
      </button>
      <button type="button" className="studio-turn" aria-label={ru?'Следующий проект':'Next project'} onClick={()=>choose(index+1)}><ChevronRight size={19}/></button>
    </div>
    <div className="studio-actions">
      <button type="button" className="studio-primary" onClick={()=>openDemo(entry.id)} data-testid="home-try-app">{action} <ArrowUpRight size={20}/></button>
      <button type="button" className="studio-text" onClick={estimate}>{ru?'Стоимость разработки':'Development cost'} <ArrowDown size={16}/></button>
    </div>
  </section>;
}

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, RotateCcw } from 'lucide-react';
import { useHaptic } from '../hooks/useHaptic';
import { basePrice, byId, contactFor, groupFor, openContact, tour, type Scenario } from './homeScenarios';
import { showcaseActions } from '../data/showcaseActions';
import { HomeProjectArt } from './HomeProjectArt';
import type { DemoShareId } from '@shared/demoShare';
import telegram from '../assets/telegram-logo.svg';
import './HomeStory.css';

type Props = {
  entry: Scenario;
  lang: 0 | 1;
  navigate: (section: string) => void;
  openDemo: (id: DemoShareId) => void;
};

function Sample({entry, lang}: Pick<Props, 'entry' | 'lang'>) {
  const ru = lang === 0;
  const [choice, setChoice] = useState(entry.id === 'muraka-fashion' ? 1 : 0);
  const [staff, setStaff] = useState(false);
  const [done, setDone] = useState(false);
  const haptic = useHaptic();
  const booking = entry.tariff === 'services';
  const request = !entry.prices.length;
  const sum = (entry.prices[choice] ?? entry.prices[0])?.toLocaleString(ru ? 'ru-RU' : 'en-US');
  const total = request ? (ru ? 'По запросу' : 'On request') : entry.currency === '$' ? '$' + sum
    : sum + ' ' + (entry.currency === 'сом' && !ru ? 'KGS' : entry.currency);
  const title = request ? (ru ? 'Одна заявка.' : 'One request.') : booking
    ? (ru ? 'Одна запись.' : 'One booking.') : (ru ? 'Один заказ.' : 'One order.');
  const newLabel = request ? (ru ? 'Новая заявка' : 'New request') : booking
    ? (ru ? 'Новая запись' : 'New booking') : (ru ? 'Новый заказ' : 'New order');
  const label = request ? (ru ? 'Стоимость' : 'Cost') : entry.id === 'flower-store'
    ? (ru ? 'Примерно' : 'Estimate') : (ru ? 'Итого' : 'Total');
  const role = (value: boolean) => { if (staff !== value) {setStaff(value);haptic.light();} };
  const select = (i: number) => { if (i !== choice) { setChoice(i);setDone(false);haptic.light(); } };
  const progress = () => {
    haptic.light();
    if (done) {setDone(false);setStaff(false);return}
    if (staff) setDone(true);
    setStaff(!staff);
  };
  return <section className="sh-sample" data-testid="home-story-content" aria-labelledby="sample-title">
    <div className="sh-sample-intro">
      <span className="sh-kicker">{entry.headline[lang]} · {ru ? 'Попробуйте сами' : 'Try it out'}</span>
      <h2 id="sample-title">{title} <span>{ru?'Два экрана.':'Two screens.'}</span></h2>
      <p>{entry.benefit[lang]}</p>
    </div>
    <div className="sh-receipt">
      <div className="sh-roles" role="group" aria-label={ru?'Чей экран показать':'Select a view'}>
        <button type="button" aria-pressed={!staff} onClick={()=>role(false)}>{ru?'Клиент':'Customer'}</button>
        <button type="button" aria-pressed={staff} onClick={()=>role(true)}>{entry.merchant[lang]}</button>
      </div>
      <div className="sh-example">
        <div className="sh-product">
          <div className="sh-product-image"><img src={entry.productImage} alt="" fetchPriority="low" loading="lazy" decoding="async" /></div>
          <div><h3>{entry.item[lang]}</h3><p>{entry.detail[lang]}</p></div>
        </div>
        <div aria-live="polite">
          {staff ? <div className="sh-summary"><span>{entry.field[lang]}</span><b>{entry.options[choice][lang]}</b></div> :
          <div className="sh-options" role="group" aria-label={entry.field[lang]}>
            <span>{entry.field[lang]}</span>
            <div>{entry.options.map((opt,i)=><button type="button" key={opt[0]} aria-pressed={choice===i} onClick={()=>select(i)}>{opt[lang]}</button>)}</div>
          </div>}
          <div className="sh-sum"><span>{done?<><Check size={18}/>{entry.status[lang]}</>:staff ? newLabel : label}</span><strong>{total}</strong></div>
        </div>
        {done ? <div className="sh-result">
          <a className="studio-primary" href={contactFor(entry, lang)} onClick={openContact}
            data-testid="home-example-contact" target="_blank" rel="noopener noreferrer">
            <img src={telegram} width={20} height={20} alt="" />
            {ru ? 'Хочу такое приложение' : 'I want an app like this'}
          </a>
          <button type="button" aria-label={ru ? 'Повторить пример' : 'Restart example'} onClick={progress}>
            <RotateCcw size={18} />
          </button>
        </div> : <button type="button" className="studio-primary" data-testid="home-example-next" onClick={progress}>
          {staff ? entry.action[lang] :
            ru ? 'Что увидит ' + entry.merchant[0].toLowerCase() + '?' : 'View as ' + entry.merchant[1].toLowerCase()}
          <ArrowRight size={18}/>
        </button>}
        <small>{done ? (ru ? 'Откроется черновик в Telegram' : 'Opens a draft in Telegram') :
          (ru ? 'Пример без отправки и оплаты' : 'Preview only. No payment or submission.')}</small>
      </div>
    </div>
  </section>;
}

export default function HomeStory({ entry, lang, openDemo, navigate }: Props) {
  const ru = lang === 0;
  const rail = useRef<HTMLDivElement>(null);
  const [nearRail, setNearRail] = useState(false);
  useEffect(() => {
    const node = rail.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setNearRail(true);
      return;
    }
    const observer = new IntersectionObserver(([hit]) => {
      if (hit.isIntersecting) {
        setNearRail(true);
        observer.disconnect();
      }
    }, { rootMargin: '240px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const price = basePrice(entry);
  const referenceOnly = entry.id === 'skincare-aura' || entry.id === 'jewelry-store';
  const contact = contactFor(entry,lang);
  const related = Array.from(new Set<DemoShareId>([...groupFor(entry.id).ids, ...tour]))
    .filter(id => id !== entry.id).slice(0, 4);
  const faq = ru ? [
    ['Что нужно для старта?', 'Расскажите о бизнесе и о том, что должен сделать клиент в приложении. Можно начать с понравившегося проекта. Товары, фотографии и материалы обсудим вместе.'],
    ['Как проходит разработка?', 'Сначала согласуем сценарии, стоимость и сроки. Затем покажем дизайн, соберём приложение и проверим путь клиента вместе с вами. После приёмки подготовим запуск в Telegram.'],
    ['Что будет после запуска?', 'Поддержку можно выбрать отдельно. Обсудим размещение, обновления, резервные копии и изменения, которые понадобятся вашей команде.']
  ] : [
    ['What do we need to start?', 'Tell us about your business and what customers should be able to do. Start with a project you like. We can discuss products, photos and other materials together.'],
    ['How does development work?', 'We agree on the key flows, price and timeline. Then we show you the design, build the app and test it together. After your review, we prepare the Telegram launch.'],
    ['What happens after launch?', 'Support is optional. We can discuss hosting, updates, backups and any further changes you need.']
  ];
  return <div className="sh-story">
    <Sample entry={entry} lang={lang}/>
    <section className="sh-estimate" tabIndex={-1} id="home-estimate" aria-labelledby="estimate-title">
      <div>
        <span className="sh-kicker">{ru?'Разработка приложения':'App development'} · {entry.tab[lang]}</span>
        <h2 id="estimate-title">{price ? (ru?'от ':'From ') + price.toLocaleString(ru?'ru-RU':'en-US') + ' ₽' : (ru?'Рассчитаем под ваш бизнес':'Custom estimate')}</h2>
        <p>{entry.scope[lang]}{referenceOnly && (ru
          ? ' Точную стоимость вашего магазина обсудим в Telegram.'
          : ' Ask for an estimate for your store on Telegram.')}</p>
      </div>
      <div className="sh-price-actions">
        {price && !referenceOnly && <button type="button" className="studio-primary" data-testid="home-start-order" onClick={()=>navigate('constructor?project='+entry.id)}>{ru?'Рассчитать проект':'Get an estimate'} <ArrowRight size={18}/></button>}
        <a className={price && !referenceOnly ? 'studio-text sh-telegram' : 'studio-primary'} href={contact} onClick={openContact} target="_blank" rel="noopener noreferrer"><img src={telegram} width={20} height={20} alt=""/>{ru?'Обсудить в Telegram':'Discuss on Telegram'}</a>
      </div>
    </section>
    <section className="sh-related" aria-labelledby="more-title">
      <div className="sh-row"><h2 id="more-title">{ru?'Ещё проекты':'More projects'}</h2><button className="studio-text" onClick={()=>navigate('projects')} type="button">{ru?'Все':'All'} {tour.length} <ArrowUpRight size={17}/></button></div>
      <div ref={rail} className="sh-rail">{related.map(id=><button type="button" key={id} onClick={()=>openDemo(id)}>
        <span className="sh-other-art"><HomeProjectArt entry={byId(id)} lang={lang} small compact={!nearRail} /></span>
        <strong>{byId(id).headline[lang]}</strong><span>{showcaseActions[id][lang]} <ArrowUpRight size={14}/></span>
      </button>)}</div>
    </section>
    <section className="sh-faq" aria-labelledby="home-questions">
      <div><h2 id="home-questions">{ru?'Перед стартом':'Before we start'}</h2>
        <button type="button" className="studio-text" onClick={()=>navigate('about')}>{ru?'О студии WEB4TG':'About WEB4TG'} <ArrowUpRight size={16}/></button>
      </div>
      <div>{faq.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={18}/></summary><p>{a}</p></details>)}</div>
    </section>
    <a className="sh-final" href={contact} onClick={openContact} target="_blank" rel="noopener noreferrer">
      <span>{ru?'Обсудить проект':'Discuss your project'}</span><ArrowUpRight size={27}/>
    </a>
  </div>;
}

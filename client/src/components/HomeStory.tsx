import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, RotateCcw } from 'lucide-react';
import { useHaptic } from '../hooks/useHaptic';
import { basePrice, contactFor, openContact, type Scenario } from './homeScenarios';
import { showcaseActions } from '../data/showcaseActions';
import { demoShareEntries, type DemoShareId } from '@shared/demoShare';
import telegram from '../assets/telegram-logo.svg';
import './HomeStory.css';

type Props = {
  entry: Scenario;
  lang: 0 | 1;
  navigate: (section: string) => void;
  openDemo: (id: string) => void;
};

const art = import.meta.glob<string>(['../assets/showcase-art/*.webp','!../assets/showcase-art/*.preview.webp'], { eager:true, import:'default', query:'?no-inline' });
const related: Record<string, DemoShareId[]> = {
  'takt-coffee': ['flower-store', 'nike-sneakers', 'lumi-studio', 'apple-store'],
  'muraka-fashion': ['women-fashion', 'nike-sneakers', 'apple-store', 'flower-store'],
  'lumi-studio': ['medical-center', 'skincare-aura', 'flower-store', 'jewelry-store'],
  'opt-market': ['china-buyer', 'apple-store', 'takt-coffee', 'muraka-fashion'],
};

function Sample({entry, lang}: Pick<Props, 'entry' | 'lang'>) {
  const ru = lang === 0;
  const [choice, setChoice] = useState(entry.id === 'muraka-fashion' ? 1 : 0);
  const [staff, setStaff] = useState(false);
  const [done, setDone] = useState(false);
  const haptic = useHaptic();
  const booking = entry.id === 'lumi-studio';
  const sum = (entry.prices[choice] ?? entry.prices[0]).toLocaleString(ru?'ru-RU':'en-US');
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
      <span className="sh-kicker">{ru?'Попробуйте на примере':'Try an example'}</span>
      <h2 id="sample-title">{booking ? (ru?'Одна запись.':'One booking.') : (ru?'Один заказ.':'One order.')} <span>{ru?'Два экрана.':'Two screens.'}</span></h2>
      <p>{entry.benefit[lang]}</p>
    </div>
    <div className="sh-receipt">
      <div className="sh-roles" role="group" aria-label={ru?'Чей экран показать':'Select a view'}>
        <button type="button" aria-pressed={!staff} onClick={()=>role(false)}>{ru?'Клиент':'Customer'}</button>
        <button type="button" aria-pressed={staff} onClick={()=>role(true)}>{entry.merchant[lang]}</button>
      </div>
      <div className="sh-example">
        <div className="sh-product">
          <div className="sh-product-image"><img src={entry.productImage} alt="" loading="lazy" decoding="async" /></div>
          <div><h3>{entry.item[lang]}</h3><p>{entry.detail[lang]}</p></div>
        </div>
        <div aria-live="polite">
          {staff ? <div className="sh-summary"><span>{entry.field[lang]}</span><b>{entry.options[choice][lang]}</b></div> :
          <div className="sh-options" role="group" aria-label={entry.field[lang]}>
            <span>{entry.field[lang]}</span>
            <div>{entry.options.map((opt,i)=><button type="button" key={opt[0]} aria-pressed={choice===i} onClick={()=>select(i)}>{opt[lang]}</button>)}</div>
          </div>}
          <div className="sh-sum"><span>{done?<><Check size={18}/>{entry.status[lang]}</>:staff?(booking?(ru?'Новая запись':'New booking'):(ru?'Новый заказ':'New order')):(ru?'Итого':'Total')}</span><strong>{sum} {entry.currency==='сом'&&!ru?'KGS':entry.currency}</strong></div>
        </div>
        <button type="button" className="studio-primary" data-testid="home-example-next" onClick={progress}>
          {done ? (ru?'Повторить пример':'Restart example') : staff ? entry.action[lang] :
            ru ? 'Что увидит ' + entry.merchant[0].toLowerCase() + '?' : 'View as ' + entry.merchant[1].toLowerCase()}
          {done?<RotateCcw size={17}/>:<ArrowRight size={18}/>}
        </button>
        <small>{ru?'Пример без отправки и оплаты':'Preview only. No data sent or payments made.'}</small>
      </div>
    </div>
  </section>;
}

export default function HomeStory({ entry, lang, openDemo, navigate }: Props) {
  const ru = lang === 0;
  const price = basePrice(entry);
  const contact = contactFor(entry,lang);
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
        <p>{entry.scope[lang]}</p>
      </div>
      <div className="sh-price-actions">
        {price && <button type="button" className="studio-primary" data-testid="home-start-order" onClick={()=>navigate('constructor?project='+entry.id)}>{ru?'Рассчитать проект':'Get an estimate'} <ArrowRight size={18}/></button>}
        <a className={price?'studio-text':'studio-primary'} href={contact} onClick={openContact} target="_blank" rel="noopener noreferrer"><img src={telegram} width={20} height={20} alt=""/>{ru?'Обсудить в Telegram':'Discuss on Telegram'}</a>
      </div>
    </section>
    <section className="sh-related" aria-labelledby="more-title">
      <div className="sh-row"><h2 id="more-title">{ru?'Ещё проекты':'More projects'}</h2><button className="studio-text" onClick={()=>navigate('projects')} type="button">{ru?'Все':'All'} {Object.keys(demoShareEntries).length} <ArrowUpRight size={17}/></button></div>
      <div className="sh-rail">{related[entry.id].map(id=><button type="button" key={id} onClick={()=>openDemo(id)}>
        <span className="sh-other-art"><img alt="" width="612" height="816" loading="lazy" decoding="async" src={art['../assets/showcase-art/'+id+'.webp']} /></span>
        <strong>{demoShareEntries[id][ru?'ru':'en']}</strong><span>{showcaseActions[id][lang]} <ArrowUpRight size={14}/></span>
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

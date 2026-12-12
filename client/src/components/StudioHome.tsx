import { useState } from 'react';
import { demoShareIdFromStartParam, canonicalDemoShareId, type DemoShareId } from '@shared/demoShare';
import { useLanguage } from '../contexts/LanguageContext';
import { useViewedDemos } from '../hooks/useTelegramStorage';
import './StudioHome.css';
import HomeDemo from './HomeDemo';
import HomeStory from './HomeStory';
import { byId, tour } from './homeScenarios';

interface Props {
  onNavigate: (section: string) => void;
  onOpenDemo: (id: string) => void;
}

// Preserve the context of a shared project after the visitor closes its live demo.
function initialChoice() {
  const params = new URLSearchParams(location.search);
  const tg = new URLSearchParams(window.Telegram?.WebApp?.initData || '');
  const start = tg.get('start_param') || params.get('tgWebAppStartParam') || '';
  const linked = demoShareIdFromStartParam(start)
    || canonicalDemoShareId(start.startsWith('home_') ? start.slice(5) : params.get('show') || '');
  return { id: linked || tour[0], picked: !!linked };
}

export default function StudioHome({ onNavigate, onOpenDemo }: Props) {
  const { language } = useLanguage();
  const { markAsViewed } = useViewedDemos();
  const lang = language === 'ru' ? 0 : 1;
  const [choice, setChoice] = useState(initialChoice);
  const selected = byId(choice.id);

  const select = (id: DemoShareId) => setChoice({ id, picked: true });
  const openDemo = (id: DemoShareId) => {
    select(id);
    markAsViewed(id);
    onOpenDemo(id);
  };
  return <main className="studio-home" data-testid="home-page">
    <div className="studio-home__inner">
      <HomeDemo entry={selected} picked={choice.picked} lang={lang} select={select} openDemo={openDemo} />
      <HomeStory key={selected.id} entry={selected} lang={lang} openDemo={openDemo} navigate={onNavigate} />
    </div>
  </main>;
}

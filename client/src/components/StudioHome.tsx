import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useViewedDemos } from '../hooks/useTelegramStorage';
import './StudioHome.css';
import HomeDemo from './HomeDemo';
import HomeStory from './HomeStory';
import { scenarios } from './homeScenarios';

interface Props { onNavigate: (section: string) => void; onOpenDemo: (id: string) => void }

export default function StudioHome({ onNavigate, onOpenDemo }: Props) {
  const { language } = useLanguage();
  const { markAsViewed } = useViewedDemos();
  const lang = language === 'ru' ? 0 : 1;
  const [index, setIndex] = useState(0);
  const selected = scenarios[index];

  const openDemo = (id: string) => {
    markAsViewed(id);
    onOpenDemo(id);
  };
  return <main className="studio-home" data-testid="home-page">
    <div className="studio-home__inner">
      <HomeDemo index={index} lang={lang} select={setIndex} openDemo={openDemo} navigate={onNavigate} />
      <HomeStory key={selected.id} entry={selected} lang={lang} openDemo={openDemo} navigate={onNavigate} />
    </div>
  </main>;
}

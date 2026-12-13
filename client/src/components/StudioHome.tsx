import type { DemoShareId } from '@shared/demoShare';
import { selectProject, useHomeInterest } from './profileInterest';
import { useLanguage } from '../contexts/LanguageContext';
import { addViewedDemo } from '../lib/telegramStorage';
import './StudioHome.css';
import HomeDemo from './HomeDemo';
import HomeStory from './HomeStory';
import { byId, tour } from './homeScenarios';

interface Props {
  onNavigate: (section: string) => void;
  onOpenDemo: (id: string) => void;
}

export default function StudioHome({ onNavigate, onOpenDemo }: Props) {
  const { language } = useLanguage();
  const lang = language === 'ru' ? 0 : 1;
  const { recent, pickerKey } = useHomeInterest();
  const selected = byId(recent ?? tour[0]);

  const select = (id: DemoShareId) => selectProject(id, true);
  const openDemo = (id: DemoShareId) => {
    select(id);
    void addViewedDemo(id).catch(() => { /* History is optional in restricted webviews. */ });
    onOpenDemo(id);
  };
  return <main className="studio-home" data-testid="home-page">
    <div className="studio-home__inner">
      <HomeDemo key={pickerKey} entry={selected} picked={!!recent} lang={lang} select={select} openDemo={openDemo} />
      <HomeStory key={selected.id} entry={selected} lang={lang} openDemo={openDemo} navigate={onNavigate} />
    </div>
  </main>;
}

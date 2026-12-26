import { useEffect } from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import { useRoutePath, navigate } from './lib/router';
import { useProgress } from './lib/useProgress';
import { HomePage } from './pages/HomePage';
import { Onboarding } from './pages/Onboarding';
import { LearnPage } from './pages/LearnPage';
import { LessonPage } from './pages/LessonPage';
import { PracticeSessionPage } from './pages/PracticeSessionPage';
import { LabPage } from './pages/LabPage';
import { VoicePage } from './pages/VoicePage';
import { ReorderGamePage } from './pages/ReorderGamePage';
import { ListeningGamePage } from './pages/ListeningGamePage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { StudioPage } from './pages/StudioPage';
import { StoryReaderPage } from './pages/StoryReaderPage';
import { TavernPage } from './pages/TavernPage';
import { VoiceLabPage } from './pages/VoiceLabPage';
import { ThemePage } from './pages/ThemePage';
import { BottomNav } from './components/BottomNav';

type NavKey = 'home' | 'learn' | 'tavern' | 'lab' | 'voice' | 'me';

function activeFor(first: string): NavKey {
  if (first === 'courses' || first === 'lesson' || first === 'practice' || first === 'play') return 'learn';
  if (first === 'lab') return 'lab';
  if (first === 'tavern') return 'tavern';
  if (first === 'voice' || first === 'voice-lab') return 'voice';
  if (first === 'me' || first === 'settings' || first === 'studio' || first === 'theme') return 'me';
  return 'home';
}

function NotFound() {
  return (
    <div className="not-found page-pad page-enter">
      <div className="not-found-mark"><Compass size={34} /></div><span className="not-found-code">404</span>
      <h1>这条走廊，好像走错了。</h1><p>页面不存在。回到故事大厅，304 的门还开着。</p>
      <button className="btn btn-primary btn-wide" onClick={() => navigate('/home')}><ArrowLeft size={17} /> 回到故事大厅</button>
    </div>
  );
}

export default function App() {
  const path = useRoutePath();
  const { state } = useProgress();
  const pathname = path.split('?')[0];
  const parts = pathname.split('/').filter(Boolean);
  const first = parts[0] ?? 'home';

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); }, [pathname]);

  if (!state.profile.onboarded) return <Onboarding />;

  if (first === 'story' && parts[1]) {
    return <div className="app-frame story-frame"><StoryReaderPage chapterId={parts[1]} /></div>;
  }

  let page = <HomePage />;
  let immersive = false;

  if (first === 'home' || first === '') page = <HomePage />;
  else if (first === 'courses') page = <LearnPage mode="courses" />;
  else if (first === 'practice') {
    if (!parts[1]) page = <LearnPage mode="practice" />;
    else if (parts[1] === 'set' && parts[2]) { page = <PracticeSessionPage sessionId={parts[2]} />; immersive = true; }
    else if (parts[1] === 'daily' || parts[1] === 'mistakes') { page = <PracticeSessionPage sessionId={parts[1]} />; immersive = true; }
    else page = <NotFound />;
  }
  else if (first === 'lesson' && parts[1]) { page = <LessonPage lessonId={parts[1]} />; immersive = true; }
  else if (first === 'tavern') page = <TavernPage />;
  else if (first === 'lab') page = <LabPage />;
  else if (first === 'voice-lab') page = <VoiceLabPage />;
  else if (first === 'voice') page = <VoicePage />;
  else if (first === 'play') {
    if (parts[1] === 'reorder') { page = <ReorderGamePage />; immersive = true; }
    else if (parts[1] === 'listen') { page = <ListeningGamePage />; immersive = true; }
    else page = <NotFound />;
    immersive = true;
  }
  else if (first === 'me') page = <ProfilePage />;
  else if (first === 'settings') page = <SettingsPage />;
  else if (first === 'theme') page = <ThemePage />;
  else if (first === 'studio') page = <StudioPage />;
  else page = <NotFound />;

  return (
    <div className={`app-frame ${immersive ? 'is-immersive' : ''}`}>
      <div className="route-view" key={pathname}>{page}</div>
      {!immersive && first !== 'lesson' ? <BottomNav active={activeFor(first)} /> : null}
    </div>
  );
}
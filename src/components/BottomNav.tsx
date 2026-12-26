import { AudioLines, BookOpenText, GlassWater, GraduationCap, ScanText, UserRound } from 'lucide-react';
import type { CSSProperties, ComponentType } from 'react';

type NavKey = 'home' | 'learn' | 'tavern' | 'lab' | 'voice' | 'me';
const ITEMS: { key: NavKey; label: string; path: string; icon: ComponentType<{ size?: number; strokeWidth?: number }> }[] = [
  { key: 'home', label: '故事', path: '/home', icon: BookOpenText },
  { key: 'learn', label: '特训', path: '/courses', icon: GraduationCap },
  { key: 'tavern', label: '酒馆', path: '/tavern', icon: GlassWater },
  { key: 'lab', label: '拆句', path: '/lab', icon: ScanText },
  { key: 'voice', label: '对戏', path: '/voice', icon: AudioLines },
  { key: 'me', label: '我的', path: '/me', icon: UserRound },
];

export function BottomNav({ active }: { active: NavKey }) {
  const activeIndex = Math.max(0, ITEMS.findIndex((item) => item.key === active));
  return (
    <nav className="bottom-nav" aria-label="主导航">
      <span className="nav-glider" aria-hidden="true" style={{ '--nav-index': activeIndex } as CSSProperties} />
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = item.key === active;
        return (
          <a key={item.key} href={`#${item.path}`} className={`nav-item ${isActive ? 'active' : ''}`} aria-current={isActive ? 'page' : undefined} onClick={(event) => { if (isActive) { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}>
            <span className="nav-icon"><Icon size={21} strokeWidth={isActive ? 2.6 : 2.1} /></span>
            <span className="nav-label">{item.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
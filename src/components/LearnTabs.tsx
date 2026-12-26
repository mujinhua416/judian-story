import { BookOpen, Swords } from 'lucide-react';

export function LearnTabs({ active }: { active: 'courses' | 'practice' }) {
  return (
    <div className="learn-tabs" role="tablist" aria-label="特训分区">
      <a href="#/courses" className={`learn-tab ${active === 'courses' ? 'active' : ''}`} role="tab" aria-selected={active === 'courses'}><BookOpen size={17} /> 系统课程</a>
      <a href="#/practice" className={`learn-tab ${active === 'practice' ? 'active' : ''}`} role="tab" aria-selected={active === 'practice'}><Swords size={17} /> 实战场</a>
    </div>
  );
}

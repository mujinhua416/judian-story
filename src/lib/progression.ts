import type { ProgressState } from '../types';

const LEVELS = [
  { min: 0, title: '英语社新人' },
  { min: 80, title: '台词学徒' },
  { min: 220, title: '拆句侦探' },
  { min: 460, title: '语法玩家' },
  { min: 820, title: '从句猎手' },
  { min: 1300, title: '舞台新星' },
  { min: 1900, title: '社团王牌' },
  { min: 2700, title: '表达达人' },
  { min: 3700, title: '长句王者' },
  { min: 5000, title: '句点大师' },
];

export interface LevelInfo {
  level: number; title: string; min: number; next: number | null; current: number; need: number; percent: number;
}

export function getLevelInfo(xp: number): LevelInfo {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i += 1) if (xp >= LEVELS[i].min) index = i;
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const nextMin = next?.min ?? null;
  const need = nextMin === null ? 0 : nextMin - current.min;
  const into = xp - current.min;
  const percent = nextMin === null ? 100 : Math.max(0, Math.min(100, Math.round((into / need) * 100)));
  return { level: index + 1, title: current.title, min: current.min, next: nextMin, current: into, need, percent };
}

export const XP_RULES = [
  { label: '答对一道新题', xp: '+10 XP' },
  { label: '复习答对 / 重读已拆句子', xp: '+2 XP' },
  { label: '首次拆解一个新句子', xp: '+8 XP' },
  { label: '完成一章故事（首次）', xp: '+20 XP' },
  { label: '完成一课系统课（首次）', xp: '+18 XP' },
  { label: '跟读突破 60 / 85 分', xp: '+15 / +25 XP' },
  { label: '前两局课间游戏', xp: '按答对题数结算' },
  { label: '完成今日排练清单', xp: '宝箱 +30 XP' },
];

export interface Achievement {
  id: string; title: string; description: string; icon: 'sparkles' | 'book' | 'mic' | 'flame' | 'target' | 'trophy' | 'heart' | 'star';
  earned: boolean; current: number; target: number;
}

function countCorrect(state: ProgressState): number {
  return Object.values(state.solved).filter((item) => item.correct).length;
}

export function getAchievements(state: ProgressState): Achievement[] {
  const correct = countCorrect(state);
  const bestVoice = state.voiceHistory.reduce((best, item) => Math.max(best, item.score), 0);
  const stories = state.story.completedChapters.length;
  const endings = state.story.endingsSeen.length;
  const items: Omit<Achievement, 'earned'>[] = [
    { id: 'first-story', title: '故事开始了', description: '读完序章，推开 304 的门', icon: 'book', current: Math.min(stories, 1), target: 1 },
    { id: 'first-sentence', title: '拆句新手', description: '在拆句台完成第一次拆解', icon: 'sparkles', current: Math.min(state.sentencesAnalyzed, 1), target: 1 },
    { id: 'brave', title: '敢开口的人', description: '完成一次对戏跟读', icon: 'mic', current: Math.min(state.voiceSessions, 1), target: 1 },
    { id: 'voice-star', title: '发音闪光', description: '跟读拿到 85 分以上', icon: 'star', current: Math.min(bestVoice, 85), target: 85 },
    { id: 'ten-correct', title: '十题斩', description: '累计答对 10 道不同的题', icon: 'target', current: Math.min(correct, 10), target: 10 },
    { id: 'streak-3', title: '三日不断更', description: '连续 3 天来英语社排练', icon: 'flame', current: Math.min(state.streak, 3), target: 3 },
    { id: 'lesson-3', title: '特训优等生', description: '完成 3 节系统课', icon: 'heart', current: Math.min(state.completedLessons.length, 3), target: 3 },
    { id: 'season-one', title: '第一季完结', description: '解锁三线结局，完成 English Night', icon: 'trophy', current: Math.min(endings, 3), target: 3 },
  ];
  return items.map((item) => ({ ...item, earned: item.current >= item.target }));
}

export function countCorrectAnswers(state: ProgressState): number {
  return countCorrect(state);
}

export function studyMinutesThisWeek(state: ProgressState): number {
  // 用近 7 天的 XP 做保守估算：60 XP ≈ 20 分钟。
  const recent = state.history.slice(-7).reduce((sum, item) => sum + item.xp, 0);
  return Math.round(recent / 3);
}

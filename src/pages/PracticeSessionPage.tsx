import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, RotateCcw } from 'lucide-react';
import { ExerciseRunner } from '../components/ExerciseRunner';
import { Mascot } from '../components/Mascot';
import { useProgress } from '../lib/useProgress';
import { navigate } from '../lib/router';
import { exercises, exerciseSets } from '../data/exercises';
import { pickDailyExercises } from '../lib/answer';
import { dateKey } from '../lib/date';
import type { Exercise } from '../types';

export function PracticeSessionPage({ sessionId }: { sessionId: string }) {
  const { state } = useProgress();
  const today = dateKey();
  const [snapshot] = useState<{ title: string; eyebrow: string; questions: Exercise[]; kind: 'daily' | 'set' | 'mistakes'; } | null>(() => {
    if (sessionId === 'daily') {
      return { title: '每日一练', eyebrow: 'DAILY MIX · 5 题', questions: pickDailyExercises(exercises, today), kind: 'daily' };
    }
    if (sessionId === 'mistakes') {
      const mistakes = state.mistakes.map((id) => exercises.find((item) => item.id === id)).filter((item): item is Exercise => Boolean(item)).slice(0, 20);
      return { title: '错题重练', eyebrow: 'MISTAKE REPLAY', questions: mistakes, kind: 'mistakes' };
    }
    const set = exerciseSets.find((item) => item.id === sessionId);
    if (!set) return null;
    const questions = set.questionIds.map((id) => exercises.find((item) => item.id === id)).filter((item): item is Exercise => Boolean(item));
    return { title: set.title, eyebrow: `专项实战 · 约 ${set.minutes} 分钟`, questions, kind: 'set' };
  });

  const setIdForStore = sessionId === 'daily' ? 'daily' : sessionId === 'mistakes' ? 'mistakes' : sessionId;
  const onExit = () => navigate('/practice');

  if (!snapshot) {
    return (
      <div className="not-found page-pad page-enter"><span className="not-found-code">404</span><h1>没有找到这个题组</h1><p>它可能已经被移除。回实战场选另一个吧。</p><button className="btn btn-primary" onClick={onExit}>回到实战场</button></div>
    );
  }

  if (snapshot.questions.length === 0) {
    return (
      <div className="mistake-empty page-enter">
        <button className="icon-btn mistake-back" onClick={onExit} aria-label="返回实战场"><ArrowLeft size={21} /></button>
        <div className="mistake-empty-art"><Mascot size={180} /></div>
        <p className="eyebrow">ALL CLEAR</p>
        <h1>{snapshot.kind === 'mistakes' ? '错题本空空的。' : '这个题组还没有题目。'}</h1>
        <p>{snapshot.kind === 'mistakes' ? '答错的题会自动出现在这里。没有错题，说明你一直很稳——去实战一场，试试手气？' : '去实战场选一个别的题组吧。'}</p>
        <button className="btn btn-primary btn-wide" onClick={onExit}><BookOpen size={18} /> 去实战场看看</button>
      </div>
    );
  }

  return (
    <ExerciseRunner
      key={sessionId}
      title={snapshot.title}
      eyebrow={snapshot.eyebrow}
      questions={snapshot.questions}
      setId={setIdForStore}
      onExit={onExit}
    />
  );
}

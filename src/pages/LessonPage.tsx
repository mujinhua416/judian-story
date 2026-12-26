import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, Dumbbell, PlayCircle, Sparkles, Target, Volume2 } from 'lucide-react';
import { ExerciseRunner } from '../components/ExerciseRunner';
import { useProgress } from '../lib/useProgress';
import { scrollToTopNow } from '../lib/motion';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { units } from '../data/courses';
import { exercises } from '../data/exercises';
import { speak, speechSynthesisSupported } from '../lib/speech';
import type { Lesson, LessonCardBadge, Unit } from '../types';

const BADGE_TONE: Record<LessonCardBadge, string> = {
  '核心规则': 'lime', '易错点': 'coral', '记忆口诀': 'yellow', '对比例句': 'sky', '高考链接': 'violet', '用法拓展': 'sky',
};

function findLesson(lessonId: string): { unit: Unit; lesson: Lesson } | null {
  for (const unit of units) {
    const lesson = unit.lessons.find((item) => item.id === lessonId);
    if (lesson) return { unit, lesson };
  }
  return null;
}

export function LessonPage({ lessonId }: { lessonId: string }) {
  const { state } = useProgress();
  const toast = useToast();
  const [practicing, setPracticing] = useState(false);
  const context = useMemo(() => findLesson(lessonId), [lessonId]);
  const lesson = context?.lesson;
  const unit = context?.unit;
  const questions = useMemo(() => lesson ? lesson.exerciseIds.map((id) => exercises.find((item) => item.id === id)).filter((item): item is (typeof exercises)[number] => Boolean(item)) : [], [lesson]);

  if (!lesson || !unit) {
    return (
      <div className="not-found page-pad page-enter">
        <span className="not-found-code">404</span><h1>这节课暂时走丢了</h1><p>可能是链接写错了。回到特训营，重新选一课吧。</p>
        <button className="btn btn-primary" onClick={() => navigate('/courses')}>回到特训营 <ArrowRight size={17} /></button>
      </div>
    );
  }

  const completed = state.completedLessons.includes(lesson.id);
  const lessonIndex = units.flatMap((item) => item.lessons).findIndex((item) => item.id === lesson.id) + 1;

  const readExample = (text: string) => {
    if (!speechSynthesisSupported()) { toast('这个浏览器没有语音朗读，换用 Chrome / Edge 试试。'); return; }
    const ok = speak(text, { accent: state.profile.accent, rate: Math.min(1, state.profile.speechRate) });
    if (!ok) toast('语音朗读没有启动，再点一次试试。');
  };

  if (practicing) {
    return (
      <ExerciseRunner
        title={lesson.title}
        eyebrow={`系统课 ${String(lessonIndex).padStart(2, '0')} · 配套实战`}
        questions={questions}
        lessonId={lesson.id}
        onExit={() => { setPracticing(false); scrollToTopNow(); }}
      />
    );
  }

  return (
    <div className="lesson-page page-enter">
      <div className="lesson-topbar">
        <button className="icon-btn" onClick={() => navigate('/courses')} aria-label="返回特训营"><ArrowLeft size={21} /></button>
        <span>{unit.title} · 第 {lessonIndex} 课</span>
        {completed ? <span className="lesson-done-pill"><CheckCircle2 size={15} /> 已完成</span> : <span className="lesson-done-pill ghost">未完成</span>}
      </div>

      <section className={`lesson-hero tone-${unit.color}`}>
        <span className="lesson-hero-index" aria-hidden="true">{String(lessonIndex).padStart(2, '0')}</span>
        <p className="eyebrow"><Sparkles size={13} /> {unit.title}</p>
        <h1>{lesson.title}</h1>
        <p className="lesson-hook">{lesson.hook}</p>
        <div className="lesson-meta"><span><Clock3 size={14} /> {lesson.minutes} 分钟</span><span><BookOpen size={14} /> {lesson.cards.length} 张知识卡</span><span><Dumbbell size={14} /> {questions.length} 题配套</span></div>
        <div className="lesson-objective"><span>学完你能</span><p>{lesson.objective}</p></div>
      </section>

      <section className="lesson-section page-pad">
        <div className="section-head"><div><p className="eyebrow">THEORY CARDS</p><h2>知识讲解</h2></div><span className="section-aside">点喇叭听例句</span></div>
        <div className="theory-list">
          {lesson.cards.map((card, index) => (
            <article key={`${lesson.id}-${index}`} className={`theory-card tone-${BADGE_TONE[card.badge] ?? 'sky'}`}>
              <div className="theory-head"><span className="theory-no">{String(index + 1).padStart(2, '0')}</span><span className="theory-badge">{card.badge}</span></div>
              <h3>{card.title}</h3>
              <p className="theory-body">{card.body}</p>
              {card.examples && card.examples.length > 0 ? (
                <div className="theory-examples">
                  {card.examples.map((example, exampleIndex) => (
                    <div className="example-line" key={exampleIndex}>
                      <button className="icon-btn example-sound" onClick={() => readExample(example.en)} aria-label={`朗读例句：${example.en}`}><Volume2 size={17} /></button>
                      <div><p className="example-en">{example.en}</p><p className="example-zh">{example.zh}</p></div>
                    </div>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section className="lesson-practice-cta page-pad">
        <div className="practice-cta-icon"><Target size={28} /></div>
        <div><p className="eyebrow">QUICK PRACTICE</p><h2>知识装进脑子了吗？</h2><p>用 {questions.length} 道配套题验收。答错会立刻有解析，错题自动收进错题本。</p></div>
        <button className="btn btn-ink btn-wide" onClick={() => { setPracticing(true); scrollToTopNow(); }}><PlayCircle size={19} /> {completed ? '再练一次' : '开始配套实战'} <ArrowRight size={17} /></button>
        {completed ? <span className="cta-done-stamp"><CheckCircle2 size={16} /> 已通关 · 首次奖励已领取</span> : null}
      </section>
    </div>
  );
}
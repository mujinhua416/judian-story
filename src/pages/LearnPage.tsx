import { useMemo } from 'react';
import { ArrowRight, Check, ChevronRight, Clock3, Dumbbell, Gift, Layers, PenLine, ScanLine, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import { LearnTabs } from '../components/LearnTabs';
import { Mascot } from '../components/Mascot';
import { useProgress } from '../lib/useProgress';
import { getCharacterShortName } from '../lib/identity';
import { navigate } from '../lib/router';
import { units } from '../data/courses';
import { exercises, exerciseSets } from '../data/exercises';
import { dateKey } from '../lib/date';
import { pickDailyExercises } from '../lib/answer';
import type { ExerciseSet, SetIcon } from '../types';

const SET_ICONS: Record<SetIcon, typeof Zap> = { zap: Zap, target: Target, pen: PenLine, scan: ScanLine, layers: Layers };

function CoursesView() {
  const { state } = useProgress();
  const allLessons = useMemo(() => units.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson }))), []);
  const completed = allLessons.filter(({ lesson }) => state.completedLessons.includes(lesson.id)).length;
  const next = allLessons.find(({ lesson }) => !state.completedLessons.includes(lesson.id));
  const percent = Math.round((completed / Math.max(1, allLessons.length)) * 100);

  return (
    <div className="learn-view page-enter">
      <section className="learn-progress-card">
        <div className="learn-progress-copy">
          <p className="eyebrow"><Sparkles size={13} /> {getCharacterShortName(state.profile.characterNames, 'zhixia')}的复习提纲</p>
          <h2>{completed === 0 ? '从第一张语法地图开始' : completed === allLessons.length ? '全部通关，你已经是语法玩家' : '按自己的节奏，继续往前'}</h2>
          <p>{completed} / {allLessons.length} 节完成 · 每节 8–10 分钟 · 学完马上练</p>
          <div className="slim-progress"><span style={{ width: `${percent}%` }} /></div>
        </div>
        {next ? (
          <button className="btn btn-ink" onClick={() => navigate(`/lesson/${next.lesson.id}`)}>
            {completed === 0 ? '从第一课开始' : '继续下一课'} <ArrowRight size={17} />
          </button>
        ) : (
          <button className="btn btn-ink" onClick={() => navigate(`/lesson/${allLessons[0].lesson.id}`)}>重温第一课 <ArrowRight size={17} /></button>
        )}
      </section>

      <div className="unit-list">
        {units.map((unit, unitIndex) => {
          const unitDone = unit.lessons.filter((lesson) => state.completedLessons.includes(lesson.id)).length;
          return (
            <section key={unit.id} className={`unit-block tone-${unit.color}`}>
              <header className="unit-head">
                <div className="unit-num"><span>UNIT</span><strong>{String(unitIndex + 1).padStart(2, '0')}</strong></div>
                <div className="unit-head-copy"><h2>{unit.title}</h2><p>{unit.subtitle}</p></div>
                <span className="unit-frac">{unitDone}/{unit.lessons.length}</span>
              </header>
              <div className="lesson-list">
                {unit.lessons.map((lesson, lessonIndex) => {
                  const done = state.completedLessons.includes(lesson.id);
                  const isNext = next?.lesson.id === lesson.id;
                  return (
                    <button key={lesson.id} className={`lesson-row ${done ? 'done' : ''} ${isNext ? 'is-next' : ''}`} onClick={() => navigate(`/lesson/${lesson.id}`)}>
                      <span className="lesson-index">{done ? <Check size={17} /> : String(lessonIndex + 1).padStart(2, '0')}</span>
                      <span className="lesson-row-copy"><strong>{lesson.title}</strong><small>{lesson.hook}</small><em><Clock3 size={12} /> {lesson.minutes} 分钟 · {lesson.exerciseIds.length} 题配套</em></span>
                      {isNext ? <span className="next-chip">下一课</span> : null}
                      <ChevronRight size={19} className="lesson-chevron" />
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <p className="fineprint center">课程与练习均为原创内容 · 不需联网也可学习</p>
    </div>
  );
}

function SetCard({ set }: { set: ExerciseSet }) {
  const { state } = useProgress();
  const questions = useMemo(() => set.questionIds.map((id) => exercises.find((item) => item.id === id)).filter((item): item is (typeof exercises)[number] => Boolean(item)), [set]);
  const correct = questions.filter((item) => state.solved[item.id]?.correct).length;
  const icon = SET_ICONS[set.icon] ?? Target;
  const Icon = icon;
  const percent = Math.round((correct / Math.max(1, questions.length)) * 100);
  return (
    <button className={`set-card tone-${set.color}`} onClick={() => navigate(`/practice/set/${set.id}`)}>
      <div className="set-card-top"><span className="set-icon"><Icon size={21} /></span><span className="set-status">{correct > 0 ? `已答对 ${correct}/${questions.length}` : '未开始'}</span></div>
      <strong>{set.title}</strong>
      <p>{set.description}</p>
      <div className="set-foot"><span>{questions.length} 题 · 约 {set.minutes} 分钟</span><span className="set-go"><ArrowRight size={17} /></span></div>
      <div className="set-progress"><span style={{ width: `${percent}%` }} /></div>
    </button>
  );
}

function PracticeView() {
  const { state } = useProgress();
  const today = dateKey();
  const daily = useMemo(() => pickDailyExercises(exercises, today), [today]);
  const done = state.setCompletions.find((item) => item.setId === 'daily' && item.date === today);
  const mistakes = state.mistakes.map((id) => exercises.find((item) => item.id === id)).filter(Boolean).slice(0, 20);

  return (
    <div className="learn-view page-enter">
      <section className="daily-battle">
        <span className="daily-battle-stamp">DAILY ×5</span>
        <div className="daily-battle-copy">
          <p className="eyebrow"><Zap size={13} fill="currentColor" /> 今日限定 · 每日一练</p>
          <h2>{done ? '今天的五道题，已经拿下。' : '五分钟，给今天开个张。'}</h2>
          <p>2 道单选 · 2 道语法填空 · 1 道中译英。按日期抽取，每天都不一样。</p>
          <button className="btn btn-lime" onClick={() => navigate('/practice/daily')}>{done ? `再练一次 · 上次 ${done.correct}/${done.total}` : '开始今日一练'} <ArrowRight size={18} /></button>
        </div>
        <div className="daily-battle-art"><Mascot size={128} /><span className="battle-plus">+XP</span></div>
      </section>

      <div className="section-head"><div><p className="eyebrow">TRAINING GROUND</p><h2>专项实战</h2></div><span className="section-aside">原创题 · 即练即讲</span></div>
      <div className="set-grid">
        {exerciseSets.map((set) => <SetCard key={set.id} set={set} />)}
      </div>

      <div className="practice-bottom-grid">
        <button className={`mistake-card ${mistakes.length > 0 ? 'has-mistakes' : ''}`} onClick={() => navigate(mistakes.length > 0 ? '/practice/mistakes' : '/courses')}>
          <span className="mistake-icon">{mistakes.length > 0 ? <Dumbbell size={21} /> : <Trophy size={21} />}</span>
          <div><strong>{mistakes.length > 0 ? `错题重练 · ${mistakes.length} 题` : '错题本空空的'}</strong><p>{mistakes.length > 0 ? '把绊倒你的题，变成下一次的得分点。' : '去系统课攒点错题——或者一直保持全对！'}</p></div>
          <ChevronRight size={18} />
        </button>
        <button className="games-link-card" onClick={() => navigate('/play/reorder')}>
          <span className="mistake-icon"><Gift size={21} /></span>
          <div><strong>课间小游戏</strong><p>台词拼图 / 听力快问，换换脑子还能拿 XP。</p></div>
          <ChevronRight size={18} />
        </button>
      </div>
      <p className="fineprint center">实战题为原创模拟题，不声称来自任何高考真题。</p>
    </div>
  );
}

export function LearnPage({ mode }: { mode: 'courses' | 'practice' }) {
  const { state } = useProgress();
  const partnerNames = state.profile.characterNames;
  return (
    <div className="learn-page page-pad">
      <header className="learn-head">
        <p className="eyebrow">{mode === 'courses' ? 'ENGLISH CLUB · TRAINING' : 'ENGLISH CLUB · BATTLEGROUND'}</p>
        <h1>{mode === 'courses' ? '社团特训营' : '实战场'}</h1>
        <p>{mode === 'courses' ? `${getCharacterShortName(partnerNames, 'zhixia')}划重点，${getCharacterShortName(partnerNames, 'yuan')}陪你练，${getCharacterShortName(partnerNames, 'suyao')}整理笔记。把不会的，练成拿手的。` : '合上笔记，真刀真枪来几题。每一道都有解析，错题也会自动收好。'}</p>
        <LearnTabs active={mode} />
        <div className="learn-stats">
          <span><strong>{state.completedLessons.length}</strong> 节课完成</span>
          <span><strong>{Object.values(state.solved).filter((item) => item.correct).length}</strong> 道题掌握</span>
          <span><strong>{state.xp}</strong> 经验值</span>
        </div>
      </header>
      {mode === 'courses' ? <CoursesView /> : <PracticeView />}
    </div>
  );
}
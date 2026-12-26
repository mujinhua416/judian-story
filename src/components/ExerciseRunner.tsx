import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { scrollToTopNow } from '../lib/motion';
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, Circle, Lightbulb, RotateCcw, Sparkles, Trophy, X, XCircle } from 'lucide-react';
import type { Exercise } from '../types';
import { isAnswerCorrect } from '../lib/answer';
import { useProgress } from '../lib/useProgress';
import { ProgressRing } from './ProgressRing';

export interface ExerciseRunnerProps {
  title: string;
  eyebrow?: string;
  questions: Exercise[];
  onExit: () => void;
  /** 传入后会记录为一次题组完成 */
  setId?: string;
  /** 传入后完成全部题目会解锁课程并发放首次奖励 */
  lessonId?: string;
}

interface Submission { correct: boolean; xp: number; firstCorrect: boolean; input: string; }
interface AnswerRecord { id: string; correct: boolean; input: string; }

function kindLabel(kind: Exercise['kind']): string {
  if (kind === 'choice') return '单项选择';
  if (kind === 'fill') return '语法填空';
  return '中译英';
}

function PromptWithBlanks({ text }: { text: string }) {
  const parts = text.split(/(_{2,})/g);
  return <>{parts.map((part, index) => (/^_{2,}$/.test(part) ? <span className="blank-slot" key={index}>　　</span> : <span key={index}>{part}</span>))}</>;
}

function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 18 }, (_, index) => (
        <span key={index} className={`confetti-piece confetti-${index % 5}`} style={{ left: `${6 + ((index * 37) % 88)}%`, animationDelay: `${(index % 6) * 0.08}s` }} />
      ))}
    </div>
  );
}

export function ExerciseRunner({ title, eyebrow, questions, onExit, setId, lessonId }: ExerciseRunnerProps) {
  const { actions } = useProgress();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState<Submission | null>(null);
  const [results, setResults] = useState<AnswerRecord[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [lessonBonus, setLessonBonus] = useState(0);
  const [selfMarked, setSelfMarked] = useState(false);
  const lockRef = useRef(false);
  const finishLock = useRef(false);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const question = questions[index];
  const total = questions.length;
  const correctCount = results.filter((item) => item.correct).length;
  const progress = finished ? 100 : Math.round(((index + (submitted ? 1 : 0)) / Math.max(1, total)) * 100);

  const resetQuestion = useCallback(() => {
    setSelected(''); setInput(''); setSubmitted(null); setShowHint(false); setSelfMarked(false); lockRef.current = false;
  }, []);

  const restart = useCallback(() => {
    setIndex(0); setResults([]); setFinished(false); setEarnedXp(0); setLessonBonus(0); finishLock.current = false; resetQuestion(); scrollToTopNow();
  }, [resetQuestion]);

  useEffect(() => {
    if (!submitted) return;
    const timer = window.setTimeout(() => feedbackRef.current?.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'nearest' }), 80);
    return () => window.clearTimeout(timer);
  }, [submitted]);

  const canSubmit = question?.kind === 'choice' ? Boolean(selected) : Boolean(input.trim());

  const submit = useCallback(() => {
    if (!question || submitted || lockRef.current) return;
    const value = question.kind === 'choice' ? selected : input.trim();
    if (!value) return;
    lockRef.current = true;
    const correct = isAnswerCorrect(question, value);
    const outcome = actions.submitAnswer(question.id, correct);
    setSubmitted({ correct, xp: outcome.xp, firstCorrect: outcome.firstCorrect, input: value });
    setResults((current) => [...current, { id: question.id, correct, input: value }]);
    setEarnedXp((current) => current + outcome.xp);
  }, [actions, input, question, selected, submitted]);

  const selfMarkCorrect = useCallback(() => {
    if (!question || submitted?.correct || selfMarked) return;
    if (question.kind !== 'translate' || !input.trim()) return;
    const outcome = actions.submitAnswer(question.id, true);
    setSelfMarked(true);
    setSubmitted((current) => (current ? { ...current, correct: true, xp: outcome.xp, firstCorrect: outcome.firstCorrect } : current));
    setResults((current) => current.map((item, i) => (i === current.length - 1 ? { ...item, correct: true } : item)));
    setEarnedXp((current) => current + outcome.xp);
  }, [actions, input, question, selfMarked, submitted]);

  const goNext = useCallback(() => {
    if (!submitted) return;
    if (index < total - 1) {
      setIndex(index + 1);
      resetQuestion();
      scrollToTopNow();
      return;
    }
    if (finishLock.current) return;
    finishLock.current = true;
    const finalCorrect = results.filter((item) => item.correct).length;
    if (lessonId) {
      const completion = actions.completeLesson(lessonId);
      setLessonBonus(completion.xp);
    }
    if (setId) actions.recordSetCompletion(setId, finalCorrect, total);
    setFinished(true);
    scrollToTopNow();
  }, [actions, index, lessonId, resetQuestion, results, setId, submitted, total]);

  const hintVisible = useMemo(() => Boolean(question?.hint), [question]);

  if (!question) {
    return <div className="runner-empty page-pad"><p>这个练习暂时没有题目。</p><button className="btn btn-primary" onClick={onExit}>返回</button></div>;
  }

  if (finished) {
    const rate = Math.round((correctCount / Math.max(1, total)) * 100);
    const totalXp = earnedXp + lessonBonus;
    const headline = rate === 100 ? '全对通关，漂亮！' : rate >= 75 ? '稳了，就差一点点' : rate >= 50 ? '半血通关，再战一局' : '别灰心，错题会帮你变强';
    return (
      <div className="runner-page">
        <div className="runner-top">
          <button className="icon-btn" onClick={onExit} aria-label="退出练习"><X size={21} /></button>
          <div className="runner-top-copy"><span className="eyebrow">{eyebrow ?? '实战练习'}</span><strong>{title}</strong></div>
          <span className="runner-count">完成</span>
        </div>
        <div className="runner-summary page-pad">
          {rate === 100 ? <Confetti /> : null}
          <div className={`summary-halo ${rate >= 75 ? 'is-good' : ''}`}>
            <ProgressRing value={rate} size={142} stroke={13} color={rate >= 75 ? '#16211b' : '#ff7a59'} track="#e7e2d4">
              <div className="summary-score"><strong>{rate}</strong><span>分</span></div>
            </ProgressRing>
          </div>
          <p className="eyebrow center">SESSION CLEAR</p>
          <h1 className="summary-title">{headline}</h1>
          <p className="summary-sub">答对 {correctCount} / {total} 题{lessonBonus > 0 ? ' · 课程完成奖励已到账' : ''}</p>
          <div className="summary-stats">
            <div><span>答对</span><strong>{correctCount}<small>/{total}</small></strong></div>
            <div><span>获得经验</span><strong>+{totalXp}<small> XP</small></strong></div>
            <div><span>正确率</span><strong>{rate}<small>%</small></strong></div>
          </div>
          <div className="summary-list">
            {results.map((record, i) => {
              const item = questions[i];
              return (
                <div className={`summary-row ${record.correct ? 'ok' : 'bad'}`} key={record.id}>
                  <span className="summary-mark">{record.correct ? <Check size={17} /> : <X size={17} />}</span>
                  <div><strong>{i + 1}. {item?.knowledge ?? item?.tag ?? '练习'}</strong><span>{record.correct ? '答对了' : `参考答案：${item?.answer ?? ''}`}</span></div>
                </div>
              );
            })}
          </div>
          <div className="summary-actions">
            <button className="btn btn-primary btn-wide" onClick={onExit}>完成，回到{lessonId ? '课程' : '特训营'} <ArrowRight size={18} /></button>
            <button className="btn btn-ghost btn-wide" onClick={restart}><RotateCcw size={17} /> 再练一次</button>
          </div>
          <p className="fineprint">每次练习都会自动保存，不需要手动存档。</p>
        </div>
      </div>
    );
  }

  const selectedForDisplay = question.kind === 'choice' ? (submitted ? submitted.input : selected) : '';

  return (
    <div className="runner-page">
      <div className="runner-top">
        <button className="icon-btn" onClick={onExit} aria-label="退出练习"><X size={21} /></button>
        <div className="runner-top-copy"><span className="eyebrow">{eyebrow ?? '实战练习'}</span><strong>{title}</strong></div>
        <span className="runner-count">{index + 1}<small> / {total}</small></span>
      </div>
      <div className="runner-progress" aria-label={`练习进度 ${progress}%`}><span style={{ width: `${progress}%` }} /></div>
      <div className="runner-body page-pad">
        <div className="question-meta">
          <span className="kind-pill">{kindLabel(question.kind)}</span>
          <span className="tag-pill">{question.tag}</span>
          <span className="difficulty" aria-label={`难度 ${question.difficulty} / 3`}>{[1, 2, 3].map((level) => <i key={level} className={level <= question.difficulty ? 'on' : ''} />)}</span>
        </div>
        <div className="question-card">
          <div className="question-number" aria-hidden="true">Q{String(index + 1).padStart(2, '0')}</div>
          <div className="question-prompt">
            {question.stem ? <p className="question-stem">{question.stem}</p> : null}
            {question.kind === 'fill' ? <PromptWithBlanks text={question.prompt} /> : <p>{question.prompt}</p>}
          </div>
          {question.kind === 'choice' ? (
            <div className="choice-list" role="group" aria-label="选项">
              {(question.options ?? []).map((option, optionIndex) => {
                const chosen = selectedForDisplay === option;
                const isCorrectOption = option === question.answer;
                let stateClass = '';
                if (submitted) {
                  if (isCorrectOption) stateClass = 'is-correct';
                  else if (chosen) stateClass = 'is-wrong';
                } else if (chosen) stateClass = 'is-selected';
                return (
                  <button key={option} type="button" className={`choice-option ${stateClass}`} onClick={() => { if (!submitted) setSelected(option); }} disabled={Boolean(submitted)} aria-pressed={chosen}>
                    <span className="choice-letter">{String.fromCharCode(65 + optionIndex)}</span>
                    <span className="choice-text">{option}</span>
                    {submitted && isCorrectOption ? <Check size={18} /> : null}
                    {submitted && chosen && !isCorrectOption ? <XCircle size={18} /> : null}
                  </button>
                );
              })}
            </div>
          ) : question.kind === 'fill' ? (
            <div className="answer-input-wrap">
              <label htmlFor="fill-answer" className="input-label">把合适的词写在下面</label>
              <input id="fill-answer" className={`answer-input ${submitted ? (submitted.correct ? 'is-correct' : 'is-wrong') : ''}`} value={submitted ? submitted.input : input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !submitted) { event.preventDefault(); submit(); } }} placeholder="在这里输入答案…" autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={Boolean(submitted)} />
              <p className="input-tip">只填一个词或短语，不用抄整句。</p>
            </div>
          ) : (
            <div className="answer-input-wrap">
              <label htmlFor="translate-answer" className="input-label">把你的英文译文写下来</label>
              <textarea id="translate-answer" className={`answer-textarea ${submitted ? (submitted.correct ? 'is-correct' : 'is-wrong') : ''}`} value={submitted ? submitted.input : input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !submitted) { event.preventDefault(); submit(); } }} rows={4} placeholder="Try it in English…" autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={Boolean(submitted)} />
              <p className="input-tip">自动判题比较严格；意思相同但措辞不同的译文，可以在结果里手动标记。</p>
            </div>
          )}
          {!submitted && question.hint ? (
            <div className="hint-area">
              <button type="button" className="hint-toggle" onClick={() => setShowHint((value) => !value)} aria-expanded={showHint}><Lightbulb size={15} /> {showHint ? '收起提示' : '给点提示'}</button>
              {showHint ? <div className="hint-box">{hintVisible ? question.hint : '这题没有额外提示，相信你的语感。'}</div> : null}
            </div>
          ) : null}
        </div>

        {submitted ? (
          <div ref={feedbackRef} className={`feedback-card ${submitted.correct ? 'is-correct' : 'is-wrong'}`} role="status">
            <div className="feedback-head">
              <span className="feedback-icon">{submitted.correct ? <CheckCircle2 size={22} /> : <XCircle size={22} />}</span>
              <div>
                <strong>{submitted.correct ? (selfMarked ? '已按你的判断记为正确' : '回答正确！') : '差一点，看看解析'}</strong>
                <p>{submitted.correct ? (submitted.xp > 0 ? `+${submitted.xp} XP 已入账 · ${submitted.firstCorrect ? '新题掌握' : '复习巩固'}` : '这题之前已经掌握，复习不重复发经验') : '错题已放进错题本，之后可以重练。'}</p>
                {selfMarked ? <p className="selfmark-note">已计为正确；参考答案仍然值得对照学习。</p> : null}
              </div>
            </div>
            {!submitted.correct ? (
              <div className="correct-answer"><span>参考答案</span><p>{question.answer}</p></div>
            ) : null}
            <div className="explanation-box">
              <div className="explanation-title"><BookOpen size={15} /> 解析 · {question.knowledge}</div>
              <p>{question.explanation}</p>
            </div>
            {!submitted.correct && question.kind === 'translate' && !selfMarked ? (
              <button type="button" className="selfmark-btn" onClick={selfMarkCorrect}><Circle size={15} /> 我的译文意思相同，也算我对</button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="runner-actionbar">
        {!submitted ? (
          <button className="btn btn-primary btn-wide" onClick={submit} disabled={!canSubmit}>确认答案 <ArrowRight size={18} /></button>
        ) : (
          <button className="btn btn-primary btn-wide" onClick={goNext}>{index === total - 1 ? <>查看练习结果 <Sparkles size={18} /></> : <>下一题 <ArrowRight size={18} /></>}</button>
        )}
      </div>
    </div>
  );
}
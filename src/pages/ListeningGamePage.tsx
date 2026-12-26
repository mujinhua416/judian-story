import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Ear, Heart, Info, RotateCcw, Volume1, Volume2, X, Zap } from 'lucide-react';
import { listeningQuestions } from '../data/playContent';
import { seededShuffle } from '../lib/answer';
import { useProgress } from '../lib/useProgress';
import { scrollToTopNow } from '../lib/motion';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { dateKey } from '../lib/date';
import { ProgressRing } from '../components/ProgressRing';
import { speak, speechSynthesisSupported, stopSpeaking } from '../lib/speech';
import type { FinishGamePayload, ListeningQuestion } from '../types';

function makeRound(seed: string): ListeningQuestion[] {
  return seededShuffle(listeningQuestions, seed).slice(0, 5);
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function ListeningGamePage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const [round, setRound] = useState<ListeningQuestion[]>(() => makeRound(`${dateKey()}:listen:v1`));
  const [qIndex, setQIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [phase, setPhase] = useState<'question' | 'feedback' | 'ended'>('question');
  const [selected, setSelected] = useState<string | null>(null);
  const [lastCorrect, setLastCorrect] = useState(false);
  const [showScript, setShowScript] = useState(!speechSynthesisSupported());
  const [speaking, setSpeaking] = useState(false);
  const [result, setResult] = useState<{ xp: number; newBest: boolean; rankedGame: boolean } | null>(null);
  const [finishedPayload, setFinishedPayload] = useState<{ score: number; correct: number; total: number } | null>(null);
  const current = round[qIndex];
  const total = round.length;
  const canSpeak = useMemo(() => speechSynthesisSupported(), []);

  const playAudio = useCallback((text: string, slow = false) => {
    if (!canSpeak) { setShowScript(true); return; }
    setSpeaking(true);
    const ok = speak(text, {
      accent: state.profile.accent,
      rate: slow ? Math.max(0.62, state.profile.speechRate * 0.76) : Math.max(0.8, state.profile.speechRate),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (!ok) setSpeaking(false);
  }, [canSpeak, state.profile.accent, state.profile.speechRate]);

  useEffect(() => {
    if (phase !== 'question' || !current || !canSpeak) return;
    const timer = window.setTimeout(() => playAudio(current.sentence), 300);
    return () => window.clearTimeout(timer);
  }, [current, phase, canSpeak, playAudio]);

  useEffect(() => () => { stopSpeaking(); }, []);

  const resetRound = (nextSeed: string) => {
    stopSpeaking(); setSpeaking(false);
    const next = makeRound(nextSeed);
    setRound(next); setQIndex(0); setHearts(3); setCorrectCount(0); setStreak(0); setBestStreak(0); setPhase('question'); setSelected(null); setLastCorrect(false); setShowScript(!canSpeak); setResult(null); setFinishedPayload(null);
    scrollToTopNow();
  };

  const choose = (option: string) => {
    if (phase !== 'question' || !current) return;
    stopSpeaking(); setSpeaking(false);
    const ok = option === current.answer;
    setSelected(option); setLastCorrect(ok); setPhase('feedback');
    if (ok) {
      setCorrectCount((value) => value + 1);
      setStreak((value) => { const next = value + 1; setBestStreak((best) => Math.max(best, next)); return next; });
    } else {
      setStreak(0); setHearts((value) => Math.max(0, value - 1));
    }
  };

  const finish = (correct: number) => {
    if (!finishedPayload) {
      const payload: FinishGamePayload = { type: 'listen', score: Math.round((correct / total) * 100), correct, total };
      setFinishedPayload({ score: payload.score, correct, total });
      const outcome = actions.finishGame(payload);
      setResult(outcome);
      if (outcome.xp > 0) toast(`听力结算 +${outcome.xp} XP`, 'success');
    }
    stopSpeaking(); setPhase('ended'); scrollToTopNow();
  };

  const advance = () => {
    if (phase !== 'feedback') return;
    if ((!lastCorrect && hearts === 0) || qIndex >= total - 1) { finish(correctCount); return; }
    stopSpeaking(); setSpeaking(false);
    setQIndex(qIndex + 1); setSelected(null); setLastCorrect(false); setShowScript(!canSpeak); setPhase('question'); scrollToTopNow();
  };

  if (!current) return null;

  if (phase === 'ended') {
    const correct = finishedPayload?.correct ?? correctCount;
    const accuracy = Math.round((correct / Math.max(1, total)) * 100);
    const headline = accuracy === 100 ? '耳朵开挂，全对！' : accuracy >= 60 ? '听力在线，稳稳的！' : '再听一遍，耳朵会记住的';
    return (
      <div className="game-page page-enter">
        <div className="game-top"><button className="icon-btn" onClick={() => navigate('/home')} aria-label="退出游戏"><X size={21} /></button><div className="game-top-copy"><span className="eyebrow">GAME OVER · 听力快问</span><strong>本局战绩</strong></div><span className="game-top-tag"><Zap size={14} /> +{result?.xp ?? 0} XP</span></div>
        <div className="game-summary page-pad">
          {accuracy === 100 ? <div className="confetti" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <span key={i} className={`confetti-piece confetti-${i % 5}`} style={{ left: `${8 + ((i * 37) % 84)}%`, animationDelay: `${(i % 6) * 0.08}s` }} />)}</div> : null}
          <div className="summary-halo is-good"><ProgressRing value={accuracy} size={136} stroke={12} color="#16211b" track="#e7e2d4"><div className="summary-score"><strong>{accuracy}</strong><span>分</span></div></ProgressRing></div>
          <p className="eyebrow center">EARS ON</p><h1 className="summary-title">{headline}</h1>
          <p className="summary-sub">答对 {correct} / {total} 题 · 最高连击 ×{bestStreak} · {result?.rankedGame ? '经验已入账' : '今日前两局才计经验'}</p>
          <div className="summary-stats"><div><span>答对</span><strong>{correct}<small>/{total}</small></strong></div><div><span>最佳连击</span><strong>×{bestStreak}</strong></div><div><span>获得经验</span><strong>+{result?.xp ?? 0}<small> XP</small></strong></div></div>
          <div className="summary-actions"><button className="btn btn-primary btn-wide" onClick={() => resetRound(`${dateKey()}:listen:${Date.now()}`)}><RotateCcw size={17} /> 再来一局</button><button className="btn btn-ghost btn-wide" onClick={() => navigate('/home')}>回到故事大厅</button></div>
          <p className="fineprint center">听力没有捷径，但每天 5 分钟，耳朵会越来越灵。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="game-page page-enter">
      <div className="game-top"><button className="icon-btn" onClick={() => { stopSpeaking(); navigate('/home'); }} aria-label="退出游戏"><X size={21} /></button><div className="game-top-copy"><span className="eyebrow">课件游戏 · 听力快问</span><strong>听句子，选意思</strong></div><button className="icon-btn" onClick={() => resetRound(`${dateKey()}:listen:${Date.now()}`)} aria-label="重新开始"><RotateCcw size={19} /></button></div>
      <div className="game-info-strip page-pad"><div className="hearts" aria-label={`剩余 ${hearts} 颗心`}>{Array.from({ length: 3 }, (_, i) => <Heart key={i} size={19} fill={i < hearts ? '#ff7a59' : 'none'} color={i < hearts ? '#ff7a59' : '#b8b4a8'} />)}</div><div className="game-dots">{round.map((_, i) => <span key={i} className={i < qIndex ? 'done' : i === qIndex ? 'now' : ''} />)}</div><span className="game-score"><Zap size={14} fill="currentColor" /> {correctCount} 题 {streak >= 2 ? <em>×{streak} 连击</em> : null}</span></div>

      <div className="listen-board page-pad">
        <section className={`listen-stage ${speaking ? 'is-speaking' : ''}`}>
          <span className="listen-round-label">TRACK {String(qIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
          <div className="listen-deco" aria-hidden="true">{Array.from({ length: 13 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 6) * 0.09}s` }} />)}</div>
          <button type="button" className="listen-big-btn" onClick={() => playAudio(current.sentence)} aria-label="播放听力句子"><Ear size={39} /><span>点我听句子</span></button>
          <div className="listen-controls"><button type="button" onClick={() => playAudio(current.sentence)}><Volume2 size={16} /> 重播</button><button type="button" onClick={() => playAudio(current.sentence, true)}><Volume1 size={16} /> 慢速</button></div>
          <p className="listen-auto-note">{canSpeak ? (speaking ? '正在播放… 可以反复听，听清每一个关键词。' : '没听清？再点一次重播，不计次数。') : '这个浏览器没有语音朗读。可以点「显示文字稿」继续练习。'}</p>
        </section>

        <section className="listen-question-card">
          <div className="listen-q-head"><span className="kind-pill">第 {qIndex + 1} 题</span><button type="button" className="listen-transcript-toggle" onClick={() => setShowScript((value) => !value)}><Info size={14} /> {showScript ? '隐藏文字稿' : '听不出？显示文字稿'}</button></div>
          {showScript ? <p className="listen-script">{current.sentence}<button type="button" onClick={() => playAudio(current.sentence)} aria-label="朗读文字稿"><Volume2 size={15} /></button></p> : null}
          <h2>{current.question}</h2>
          <div className="listen-options" role="group" aria-label="听力选项">
            {current.options.map((option, index) => {
              const chosen = selected === option; const correctOption = option === current.answer;
              let stateClass = '';
              if (phase === 'feedback') { if (correctOption) stateClass = 'is-correct'; else if (chosen) stateClass = 'is-wrong'; }
              return <button key={option} type="button" className={`listen-option ${stateClass}`} onClick={() => choose(option)} disabled={phase === 'feedback'} aria-pressed={chosen}>{<span className="choice-letter">{OPTION_LETTERS[index]}</span>}<span>{option}</span>{phase === 'feedback' && correctOption ? <Check size={17} /> : null}</button>;
            })}
          </div>
        </section>

        {phase === 'feedback' ? (
          <div className={`game-feedback ${lastCorrect ? 'is-correct' : 'is-wrong'}`} role="status">
            <div className="game-feedback-head"><span>{lastCorrect ? <Check size={19} /> : <X size={19} />}</span><div><strong>{lastCorrect ? (streak >= 2 ? `漂亮！×${streak} 连击` : '听对了！') : '这次没听准，看看原文'}</strong><p>{lastCorrect ? '耳朵已经抓到关键词了。' : '把原句再听一遍，注意刚才漏掉的关键词。'}</p></div></div>
            <div className="listen-script-card"><button type="button" onClick={() => playAudio(current.sentence)} aria-label="重听原句"><Volume2 size={17} /></button><p>{current.sentence}</p></div>
            <div className="explanation-box"><div className="explanation-title"><Info size={15} /> 解析</div><p>{current.explanation}</p></div>
            <button type="button" className="btn btn-primary btn-wide" onClick={advance}>{(!lastCorrect && hearts === 0) || qIndex >= total - 1 ? '查看本局战绩' : '下一题'} <ArrowRight size={17} /></button>
          </div>
        ) : null}
      </div>
      <p className="fineprint center game-fineprint">每局 5 题 · 3 颗心 · 每日前两局可拿经验，学习不设上限</p>
    </div>
  );
}
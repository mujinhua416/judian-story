import { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Heart, Lightbulb, RotateCcw, Sparkles, Undo2, X, Zap } from 'lucide-react';
import { reorderPuzzles } from '../data/playContent';
import { seededShuffle, shuffleTiles } from '../lib/answer';
import { useProgress } from '../lib/useProgress';
import { scrollToTopNow } from '../lib/motion';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { dateKey } from '../lib/date';
import { ProgressRing } from '../components/ProgressRing';
import type { FinishGamePayload, ReorderPuzzle } from '../types';

interface Tile { id: string; text: string; }
interface Round { puzzles: ReorderPuzzle[]; tileSets: Tile[][]; }

function makeRound(seed: string): Round {
  const puzzles = seededShuffle(reorderPuzzles, seed).slice(0, 5);
  const tileSets = puzzles.map((puzzle, index) => shuffleTiles(puzzle.tokens, `${seed}:q${index}`).map((text, tileIndex) => ({ id: `t${index}-${tileIndex}`, text })));
  return { puzzles, tileSets };
}

export function ReorderGamePage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const [seed, setSeed] = useState(`${dateKey()}:reorder:v1`);
  const [round, setRound] = useState<Round>(() => makeRound(`${dateKey()}:reorder:v1`));
  const [qIndex, setQIndex] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [hearts, setHearts] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'feedback' | 'ended'>('playing');
  const [lastCorrect, setLastCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<{ xp: number; newBest: boolean; rankedGame: boolean } | null>(null);
  const [finishedPayload, setFinishedPayload] = useState<{ score: number; correct: number; total: number } | null>(null);

  const puzzle = round.puzzles[qIndex];
  const tiles = round.tileSets[qIndex];
  const byId = useMemo(() => new Map(tiles.map((tile) => [tile.id, tile])), [tiles]);
  const available = tiles.filter((tile) => !placed.includes(tile.id));
  const total = round.puzzles.length;

  const resetRound = (nextSeed: string) => {
    const next = makeRound(nextSeed);
    setSeed(nextSeed); setRound(next); setQIndex(0); setPlaced([]); setHearts(3); setCorrectCount(0); setStreak(0); setBestStreak(0); setPhase('playing'); setLastCorrect(false); setShowHint(false); setResult(null); setFinishedPayload(null);
    scrollToTopNow();
  };

  const addTile = (id: string) => { if (phase === 'playing' && !placed.includes(id)) setPlaced((current) => [...current, id]); };
  const removeTile = (id: string) => { if (phase === 'playing') setPlaced((current) => current.filter((item) => item !== id)); };
  const clearPlaced = () => { if (phase === 'playing') setPlaced([]); };

  const check = () => {
    if (phase !== 'playing' || placed.length !== tiles.length || !puzzle) return;
    const answer = placed.map((id) => byId.get(id)?.text ?? '');
    const ok = answer.every((text, index) => text === puzzle.tokens[index]) && answer.length === puzzle.tokens.length;
    setLastCorrect(ok); setPhase('feedback');
    if (ok) {
      setCorrectCount((current) => current + 1);
      setStreak((current) => { const next = current + 1; setBestStreak((best) => Math.max(best, next)); return next; });
    } else {
      setStreak(0); setHearts((current) => Math.max(0, current - 1));
    }
  };

  const finish = (correct: number) => {
    if (!finishedPayload) {
      const payload: FinishGamePayload = { type: 'reorder', score: Math.round((correct / total) * 100), correct, total };
      setFinishedPayload({ score: payload.score, correct, total });
      const outcome = actions.finishGame(payload);
      setResult(outcome);
      if (outcome.xp > 0) toast(`拼图结算 +${outcome.xp} XP`, 'success');
    }
    setPhase('ended'); scrollToTopNow();
  };

  const handleFeedbackAction = () => {
    if (!lastCorrect && hearts > 0) { setPhase('playing'); return; }
    advance();
  };

  const advance = () => {
    if (phase !== 'feedback') return;
    if (!lastCorrect && hearts === 0) { finish(correctCount); return; }
    if (qIndex >= total - 1) { finish(correctCount); return; }
    setQIndex(qIndex + 1); setPlaced([]); setPhase('playing'); setLastCorrect(false); setShowHint(false); scrollToTopNow();
  };

  if (phase === 'ended') {
    const score = finishedPayload?.score ?? 0;
    const correct = finishedPayload?.correct ?? correctCount;
    const accuracy = Math.round((correct / Math.max(1, total)) * 100);
    const headline = accuracy === 100 ? '语序大师，全对！' : accuracy >= 60 ? '语感在线，漂亮！' : '再来一局，手感就回来了';
    return (
      <div className="game-page page-enter">
        <div className="game-top"><button className="icon-btn" onClick={() => navigate('/home')} aria-label="退出游戏"><X size={21} /></button><div className="game-top-copy"><span className="eyebrow">GAME OVER · 台词拼图</span><strong>本局战绩</strong></div><span className="game-top-tag"><Zap size={14} /> +{result?.xp ?? 0} XP</span></div>
        <div className="game-summary page-pad">
          {accuracy === 100 ? <div className="confetti" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <span key={i} className={`confetti-piece confetti-${i % 5}`} style={{ left: `${8 + ((i * 41) % 84)}%`, animationDelay: `${(i % 6) * 0.08}s` }} />)}</div> : null}
          <div className="summary-halo is-good"><ProgressRing value={accuracy} size={136} stroke={12} color="#16211b" track="#e7e2d4"><div className="summary-score"><strong>{accuracy}</strong><span>分</span></div></ProgressRing></div>
          <p className="eyebrow center">PUZZLE CLEAR</p><h1 className="summary-title">{headline}</h1>
          <p className="summary-sub">拼对 {correct} / {total} 句 · 最高连击 ×{bestStreak} · {result?.rankedGame ? '经验已入账' : '今日前两局才计经验'}</p>
          <div className="summary-stats"><div><span>拼对</span><strong>{correct}<small>/{total}</small></strong></div><div><span>最佳连击</span><strong>×{bestStreak}</strong></div><div><span>获得经验</span><strong>+{result?.xp ?? 0}<small> XP</small></strong></div></div>
          <div className="summary-actions"><button className="btn btn-primary btn-wide" onClick={() => resetRound(`${dateKey()}:reorder:${Date.now()}`)}><RotateCcw size={17} /> 再来一局</button><button className="btn btn-ghost btn-wide" onClick={() => navigate('/home')}>回到故事大厅</button></div>
          <p className="fineprint center">觉得太简单？去「社团特训」挑战翻译和语法填空。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="game-page page-enter">
      <div className="game-top"><button className="icon-btn" onClick={() => navigate('/home')} aria-label="退出游戏"><X size={21} /></button><div className="game-top-copy"><span className="eyebrow">课件游戏 · 台词拼图</span><strong>把台词拼回原样</strong></div><button className="icon-btn" onClick={() => resetRound(`${dateKey()}:reorder:${Date.now()}`)} aria-label="重新开始"><RotateCcw size={19} /></button></div>
      <div className="game-info-strip page-pad"><div className="hearts" aria-label={`剩余 ${hearts} 颗心`}>{Array.from({ length: 3 }, (_, i) => <Heart key={i} size={19} fill={i < hearts ? '#ff7a59' : 'none'} color={i < hearts ? '#ff7a59' : '#b8b4a8'} />)}</div><div className="game-dots">{round.puzzles.map((_, i) => <span key={i} className={i < qIndex ? 'done' : i === qIndex ? 'now' : ''} />)}</div><span className="game-score"><Zap size={14} fill="currentColor" /> {correctCount} 题 {streak >= 2 ? <em>×{streak} 连击</em> : null}</span></div>

      <div className="reorder-board page-pad">
        <div className="reorder-headline"><span className="round-label">ROUND {String(qIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span><button type="button" className="hint-toggle" onClick={() => setShowHint((value) => !value)} aria-expanded={showHint}><Lightbulb size={15} /> {showHint ? '收起提示' : '中文提示'}</button></div>
        <p className="reorder-instruction">读出中文意思，再把下面的语块按正确顺序拼成英文。点语块可放入 / 取出。</p>
        {showHint ? <div className="reorder-hint"><Lightbulb size={15} /><span>{puzzle.hint}</span></div> : null}

        <div className={`answer-zone ${phase === 'feedback' ? (lastCorrect ? 'correct' : 'wrong') : ''} ${placed.length === 0 ? 'empty' : ''}`} aria-label="你的答案区">
          {placed.length === 0 ? <span className="answer-placeholder">你的答案会出现在这里<br /><small>按顺序点选下面的语块</small></span> : placed.map((id, index) => <button type="button" key={id} className="tile placed" onClick={() => removeTile(id)} disabled={phase !== 'playing'} aria-label={`移除第 ${index + 1} 个词块：${byId.get(id)?.text}`}>{byId.get(id)?.text}</button>)}
        </div>
        <div className="tile-pool" aria-label="可选的语块">
          {available.length === 0 ? <span className="pool-empty">所有语块都用上了，检查一下顺序吧。</span> : available.map((tile) => <button type="button" key={tile.id} className="tile" onClick={() => addTile(tile.id)} disabled={phase !== 'playing'}>{tile.text}</button>)}
        </div>
        {phase === 'playing' ? (
          <div className="reorder-actions"><button type="button" className="text-link" onClick={clearPlaced} disabled={placed.length === 0}><Undo2 size={15} /> 全部重排</button><button type="button" className="btn btn-primary btn-wide reorder-check" onClick={check} disabled={placed.length !== tiles.length}>检查答案 <ArrowRight size={17} /></button></div>
        ) : (
          <div className={`game-feedback ${lastCorrect ? 'is-correct' : 'is-wrong'}`} role="status">
            <div className="game-feedback-head"><span>{lastCorrect ? <Check size={19} /> : <X size={19} />}</span><div><strong>{lastCorrect ? (streak >= 2 ? `漂亮！×${streak} 连击` : '漂亮，拼对了！') : hearts === 0 ? '心用完了，看看解析再出发' : '顺序还差一点，再调一调'}</strong><p>{lastCorrect ? '语感 +1，保持这个节奏。' : hearts === 0 ? '正确的语序是：' : '别急，把刚才的顺序挪一挪，再检查一次。'}</p></div></div>
            {(!lastCorrect && hearts > 0) ? null : <><p className="game-answer-line">{puzzle.tokens.join(' ')}</p><div className="explanation-box"><div className="explanation-title"><Lightbulb size={15} /> 解析</div><p>{puzzle.explanation}</p></div></>}
            <button type="button" className="btn btn-primary btn-wide" onClick={handleFeedbackAction}>{!lastCorrect && hearts > 0 ? '再试一次' : ((!lastCorrect && hearts === 0) || qIndex >= total - 1 ? '查看本局战绩' : '下一题')} <ArrowRight size={17} /></button>
          </div>
        )}
      </div>
      <p className="fineprint center game-fineprint">每局 5 题 · 3 颗心 · 每日前两局可拿经验，学习不设上限</p>
    </div>
  );
}
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, AudioLines, CheckCircle2, ChevronLeft, ChevronRight, Info, Lightbulb, Mic, MicOff, RotateCcw, Sparkles, Volume2, Volume1, XCircle } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { getCharacterShortName, localizeCharacterText } from '../lib/identity';
import type { CharacterNames } from '../types';
import { VOICE_ACCENTS, voiceScripts, type VoiceScript } from '../data/playContent';
import { useProgress } from '../lib/useProgress';
import { useToast } from '../components/Toast';
import { scoreSpeech, type SpeechScore } from '../lib/answer';
import { dateKey } from '../lib/date';
import { isNativeMobileShell, recognitionErrorMessage, speak, speechRecognitionSupported, speechSynthesisSupported, startEnglishRecognition, type RecognitionHandle } from '../lib/speech';
import { ProgressRing } from '../components/ProgressRing';
import type { Accent } from '../types';
import { navigate } from '../lib/router';

const CUSTOM_ID = 'custom-from-lab';

function VoiceCharacter({ script, names }: { script: VoiceScript; names: CharacterNames }) {
  if (!script.character) return <span className="voice-char neutral"><Sparkles size={13} /> 自由对戏</span>;
  const character = CHARACTERS[script.character];
  const short = getCharacterShortName(names, script.character);
  return <span className={`voice-char tone-${character.color}`}><i>{short.slice(0, 1)}</i>{short}</span>;
}

export function VoicePage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const draft = state.voiceDraft;
  const customScript = useMemo<VoiceScript | null>(() => draft ? {
    id: CUSTOM_ID, title: '来自拆句台的句子', scenario: '拆句台 · 自由对戏', tag: '我的台词',
    en: draft.en, zh: draft.zh ?? '这是你刚刚拆过的句子，试着把它读成自己的台词。',
    tip: '先听示范，再慢速跟读一遍。注意句子的意群停顿；跟读时不用赶速度，把每个词读清楚。',
  } : null, [draft]);
  const allScripts = useMemo(() => (customScript ? [customScript, ...voiceScripts] : voiceScripts), [customScript]);
  const [selectedId, setSelectedId] = useState(customScript?.id ?? voiceScripts[0].id);
  const script = allScripts.find((item) => item.id === selectedId) ?? allScripts[0];
  const [listening, setListening] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [score, setScore] = useState<SpeechScore | null>(null);
  const [recognized, setRecognized] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [xpGain, setXpGain] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const handleRef = useRef<RecognitionHandle | null>(null);
  const today = dateKey();
  const todayBest = state.daily[today]?.voiceBest ?? 0;
  const supported = useMemo(() => speechRecognitionSupported(), []);
  const nativeShell = useMemo(() => isNativeMobileShell(), []);

  const resetRun = useCallback(() => {
    setLiveText(''); setScore(null); setRecognized(''); setError(null); setXpGain(0);
  }, []);

  const stopListening = useCallback(() => {
    handleRef.current?.stop();
  }, []);

  useEffect(() => () => { handleRef.current?.abort(); handleRef.current = null; }, []);

  const selectScript = (id: string) => {
    if (id === selectedId) return;
    handleRef.current?.abort(); handleRef.current = null; setListening(false); resetRun(); setSelectedId(id); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const changeAccent = (accent: Accent) => {
    if (state.profile.accent !== accent) actions.updateProfile({ accent });
  };

  const listen = (slow = false) => {
    if (listening) return;
    if (!speechSynthesisSupported()) { toast('这个浏览器没有语音朗读，换用 Chrome / Edge 试试。'); return; }
    setSpeaking(true);
    const ok = speak(script.en, {
      accent: state.profile.accent,
      rate: slow ? Math.max(0.6, state.profile.speechRate * 0.74) : Math.max(0.78, state.profile.speechRate),
      character: script.character ?? 'player',
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (!ok) { setSpeaking(false); toast('语音朗读没有启动，再点一次试试。'); }
  };

  const start = () => {
    if (!supported) {
      setError(nativeShell ? '当前设备没有可用的系统语音识别服务。你仍然可以先听示范，自己跟读。' : '当前浏览器不支持实时语音识别。请用 Chrome / Edge 打开；你仍然可以先听示范，自己跟读。');
      return;
    }
    resetRun();
    setListening(true);
    let hadError = false;
    const handle = startEnglishRecognition({
      accent: state.profile.accent,
      onInterim: (combined) => setLiveText(combined),
      onError: (code) => { hadError = true; setError(recognitionErrorMessage(code)); },
      onEnd: (transcript) => {
        handleRef.current = null; setListening(false); setLiveText(transcript); setRecognized(transcript);
        if (transcript.trim()) {
          const nextScore = scoreSpeech(script.en, transcript);
          setScore(nextScore); setError(null);
          const outcome = actions.recordVoice(nextScore.score, script.en);
          setXpGain(outcome.xp);
          if (outcome.xp > 0) toast(`跟读结算 +${outcome.xp} XP`, 'success');
        } else if (!hadError) {
          setError('没听清你的声音。确认麦克风可用，靠近一点，再按一次试试。');
        }
      },
    });
    if (!handle) { setListening(false); setError('语音识别没有启动成功。请检查浏览器麦克风权限，或换用 Chrome / Edge。'); return; }
    handleRef.current = handle;
  };

  const toggleMic = () => { if (listening) stopListening(); else start(); };

  const retry = () => { resetRun(); window.setTimeout(() => start(), 120); };
  const nextScript = () => {
    const index = allScripts.findIndex((item) => item.id === script.id);
    const next = allScripts[(index + 1) % allScripts.length];
    handleRef.current?.abort(); handleRef.current = null; setListening(false); resetRun(); setSelectedId(next.id); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scoreTone = score ? (score.score >= 85 ? 'great' : score.score >= 60 ? 'good' : 'low') : '';
  const scoreTitle = score ? (score.score >= 95 ? '一字不差，像极了原声！' : score.score >= 85 ? '太稳了，下一站是舞台。' : score.score >= 60 ? '过了！再把漏掉的词读清楚。' : '别怕，先听慢速示范再来一次。') : '';
  const missed = score ? score.marks.filter((mark) => mark.status === 'miss').map((mark) => mark.word) : [];

  return (
    <div className="voice-page page-pad page-enter">
      <header className="voice-head">
        <p className="eyebrow"><AudioLines size={13} /> VOICE STUDIO · 对戏间</p>
        <h1>对戏间</h1>
        <p className="voice-lead">听角色的示范，再把它读成你自己的台词。实时识别，逐词打分。</p>
        <button type="button" className="voice-lab-entry" onClick={() => navigate('/voice-lab')}><AudioLines size={14} /> 声线工坊 · 用你自己的 RVC × IndexTTS 音色 <ChevronRight size={14} /></button>
        <div className="voice-head-stats">
          <ProgressRing value={Math.min(100, todayBest)} size={50} stroke={6} color="#ff7a59" track="#e9e2d4"><span className="ring-frac">{todayBest || '—'}</span></ProgressRing>
          <div><strong>今日最佳 {todayBest || 0} 分</strong><span>目标 70 分 · 达到 85 分还有额外经验</span></div>
          <span className="voice-count"><strong>{state.voiceSessions}</strong> 次开口</span>
        </div>
      </header>

      <section className="voice-script-picker" aria-label="选择台词">
        <div className="picker-label"><span>挑一句台词</span><button type="button" className="picker-more" onClick={nextScript}>换一个 <ChevronRight size={14} /></button></div>
        <div className="voice-script-strip">
          {allScripts.map((item, index) => {
            const active = item.id === script.id;
            const char = item.character ? CHARACTERS[item.character] : null;
            return (
              <button type="button" key={item.id} className={`voice-script-chip ${active ? 'active' : ''} ${char ? `tone-${char.color}` : 'tone-lime'}`} onClick={() => selectScript(item.id)} aria-pressed={active}>
                <span className="voice-chip-top"><i>{item.id === CUSTOM_ID ? '★' : String(index + (customScript ? 0 : 1)).padStart(2, '0')}</i><em>{item.character ? getCharacterShortName(state.profile.characterNames, item.character) : '我的'}</em></span>
                <strong>{localizeCharacterText(item.title, state.profile.characterNames)}</strong>
                <small>{item.tag}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className={`voice-stage tone-${script.character ? CHARACTERS[script.character].color : 'lime'}`}>
        <div className="voice-stage-top"><span className="voice-scenario">{script.scenario}</span><VoiceCharacter script={script} names={state.profile.characterNames} /></div>
        <p className="voice-english">{script.en}</p>
        <p className="voice-chinese">{script.zh}</p>
        <div className="voice-stage-actions">
          <button type="button" className="btn btn-ink voice-listen" onClick={() => listen(false)} disabled={listening || speaking}><Volume2 size={18} /> {speaking ? '正在示范…' : '听角色示范'}</button>
          <button type="button" className="voice-slow-btn" onClick={() => listen(true)} disabled={listening || speaking}><Volume1 size={16} /> 慢速 0.75×</button>
        </div>
        <div className="voice-accent-row"><span>角色口音</span>{VOICE_ACCENTS.map((accent) => <button type="button" key={accent.id} className={state.profile.accent === accent.id ? 'active' : ''} onClick={() => changeAccent(accent.id)}>{accent.short}<small>{accent.label}</small></button>)}</div>
      </section>

      <div className="voice-tip"><Lightbulb size={17} /><div><strong>{script.character ? getCharacterShortName(state.profile.characterNames, script.character) : '自由对戏'}的跟读小贴士</strong><p>{script.tip}</p></div></div>

      <section className={`voice-record-card ${listening ? 'is-listening' : ''}`}>
        <div className="voice-wave" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} style={{ height: `${16 + ((i * 7) % 26)}px`, animationDelay: `${(i % 7) * 0.08}s` }} />)}</div>
        <div className="mic-zone">
          {listening ? <><span className="mic-ring ring-one" /><span className="mic-ring ring-two" /></> : null}
          <button type="button" className={`mic-button ${listening ? 'listening' : ''}`} onClick={toggleMic} aria-label={listening ? '停止跟读并评分' : '开始跟读'} aria-pressed={listening}>{listening ? <MicOff size={34} /> : <Mic size={36} />}</button>
        </div>
        <p className="mic-status">{listening ? '正在听你说… 读完点击按钮停止' : '点击麦克风，开始跟读整句'}</p>
        <p className="mic-substatus">{supported ? (nativeShell ? '首次使用会请求麦克风权限 · 识别由系统语音服务提供' : '首次使用会请求麦克风权限 · 识别由浏览器提供，需要联网') : '当前环境不支持实时识别，可先用示范跟读'}</p>
        <div className={`live-caption ${listening ? 'visible' : ''}`} aria-live="polite">
          <span>实时识别</span><p>{liveText || (listening ? '把句子大声读出来…' : '你的声音会显示在这里')}</p>
        </div>
      </section>

      {error ? <div className="voice-error" role="alert"><Info size={17} /><p>{error}</p></div> : null}

      {score ? (
        <section className={`voice-result tone-${scoreTone}`} aria-live="polite">
          <div className="voice-result-top">
            <ProgressRing value={score.score} size={96} stroke={9} color={score.score >= 60 ? '#16211b' : '#ff7a59'} track="#e9e2d4"><div className="voice-score"><strong>{score.score}</strong><span>分</span></div></ProgressRing>
            <div className="voice-result-copy"><p className="eyebrow">SHADOWING SCORE</p><h2>{scoreTitle}</h2><p>命中 {score.hits}/{score.total} 个词{score.extra > 0 ? ` · 多读 ${score.extra} 个词` : ' · 没有多读'}{xpGain > 0 ? ` · +${xpGain} XP` : ''}</p></div>
          </div>
          <div className="speech-marks" aria-label="逐词命中情况">{score.marks.map((mark, index) => <span key={`${mark.word}-${index}`} className={mark.status === 'hit' ? 'hit' : 'miss'}>{mark.status === 'hit' ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{mark.word}</span>)}</div>
          {recognized ? <p className="heard-line">听到的是：<span>{recognized}</span></p> : null}
          {missed.length > 0 ? <p className="missed-hint">漏掉 / 没识别清：{Array.from(new Set(missed)).join('、')}。对照原句再读一遍，重音放在实词上。</p> : <p className="perfect-hint">每个词都读到了。试着再连贯一点，把意群连成一口气。</p>}
          <div className="voice-result-actions"><button type="button" className="btn btn-ink" onClick={retry}><RotateCcw size={16} /> 再读一次</button><button type="button" className="btn btn-ghost" onClick={nextScript}>下一句 <ChevronRight size={16} /></button></div>
        </section>
      ) : null}

      <section className="voice-how">
        <div className="section-head"><div><p className="eyebrow">HOW TO SHADOW</p><h2>影子跟读三步法</h2></div><span className="section-aside">约 2 分钟</span></div>
        <div className="voice-steps">
          <div><span>1</span><strong>先听</strong><p>点「听角色示范」，留意重音、停顿和连读。</p></div>
          <div><span>2</span><strong>再读</strong><p>点麦克风，把整句读出来。不用等完全记住再开口。</p></div>
          <div><span>3</span><strong>对照</strong><p>看漏掉的词，再听一次慢速，最后重读一遍。</p></div>
        </div>
      </section>
      <p className="fineprint center">评分按“识别到的词 / 原句词数”计算，仅供参考，不代表正式口语考试成绩。</p>
    </div>
  );
}
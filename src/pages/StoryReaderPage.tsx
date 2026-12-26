import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, History, Lightbulb, Lock, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { getCharacterFullName, getCharacterShortName, localizeCharacterText } from '../lib/identity';
import { storyRoutes } from '../data/story';
import { chapterLead, getChapterById, getChapterNode, isChapterUnlocked, nextChapterAfter, orderedChapters, resolveChapterStart, getRouteInfo } from '../lib/storyEngine';
import { useProgress } from '../lib/useProgress';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { BottomSheet } from '../components/BottomSheet';
import { CharacterSprite } from '../components/CharacterSprite';
import { SceneBackdrop } from '../components/SceneBackdrop';
import { Mascot } from '../components/Mascot';
import { extractEnglish, speak, speechSynthesisSupported, stopSpeaking } from '../lib/speech';
import type { BondCharacterId, CharacterExpression, CharacterNames, SceneId, SpeakerId, StoryChapter, StoryChoice, StoryEffect, StoryNode, StoryTip } from '../types';

const NPC_IDS: BondCharacterId[] = ['zhixia', 'yuan', 'suyao'];
function isNpc(speaker: SpeakerId): speaker is BondCharacterId { return (NPC_IDS as SpeakerId[]).includes(speaker); }

function speakerName(speaker: SpeakerId, playerName: string, names: CharacterNames): string {
  if (speaker === 'narrator') return '';
  if (speaker === 'player') return playerName || '你';
  return getCharacterFullName(names, speaker);
}

function speakerTone(speaker: SpeakerId): string {
  if (speaker === 'player') return 'lime';
  if (speaker === 'narrator') return 'yellow';
  return CHARACTERS[speaker].color;
}

function describeEffect(effect: StoryEffect | undefined, names: CharacterNames): { text: string; tone: 'good' | 'neutral' | 'bad' } | null {
  if (!effect) return null;
  if (effect.route) {
    const route = getRouteInfo(effect.route);
    return { text: `社团担当 · ${route?.label ?? ''}${route?.title ? `「${route.title}」` : ''}`, tone: 'good' };
  }
  if (effect.character && typeof effect.delta === 'number' && effect.delta !== 0) {
    const delta = effect.delta;
    return { text: `${getCharacterShortName(names, effect.character)}的默契 ${delta > 0 ? '+' : ''}${delta}`, tone: delta > 1 ? 'good' : delta > 0 ? 'neutral' : 'bad' };
  }
  if (effect.note) return { text: effect.note, tone: 'neutral' };
  return null;
}

interface TipRecord extends StoryTip { key: string; }

function StoryGate({ kind }: { kind: 'missing' | 'locked' | 'route' }) {
  const title = kind === 'missing' ? '这一话不存在' : kind === 'locked' ? '这一话还没解锁' : '先选一个社团担当';
  const body = kind === 'missing' ? '链接可能写错了。回到故事大厅，重新选一话吧。' : kind === 'locked' ? '读完上一话，新的故事才会向你打开。不用急，故事值得慢慢读。' : '第二话开始，你会沿着自己选择的路线前进。先回第一话，和大家一起决定社团担当吧。';
  return (
    <div className="story-gate">
      <SceneBackdrop scene="night" /><div className="story-gate-shade" />
      <div className="story-gate-card">
        <div className="story-gate-art">{kind === 'locked' ? <Lock size={34} /> : <Mascot size={150} />}</div>
        <p className="eyebrow">AFTER SCHOOL · 304</p><h1>{title}</h1><p>{body}</p>
        <div className="story-gate-actions"><button className="btn btn-lime btn-wide" onClick={() => navigate('/home')}>回到故事大厅 <ArrowRight size={17} /></button>{kind === 'route' ? <button className="btn btn-ghost btn-wide" onClick={() => navigate('/story/ch1')}>去第一话选择担当</button> : kind === 'locked' ? <button className="btn btn-ghost btn-wide" onClick={() => navigate('/story/ch1')}>从第一话开始</button> : null}</div>
      </div>
    </div>
  );
}

export function StoryReaderPage({ chapterId }: { chapterId: string }) {
  const { state } = useProgress();
  const chapter = getChapterById(chapterId);
  if (!chapter) return <StoryGate kind="missing" />;
  if (!isChapterUnlocked(state, chapter)) return <StoryGate kind="locked" />;
  const resumeNodeId = state.story.lastChapterId === chapter.id && state.story.lastNodeId && getChapterNode(chapter, state.story.lastNodeId) ? state.story.lastNodeId : null;
  const startId = resumeNodeId ?? resolveChapterStart(chapter, state.story.route) ?? chapter.nodes[0]?.id;
  if (!startId) return <StoryGate kind="route" />;
  return <StoryPlayer key={chapter.id} chapter={chapter} initialNodeId={startId} />;
}

function StoryPlayer({ chapter, initialNodeId }: { chapter: StoryChapter; initialNodeId: string }) {
  const { state, actions } = useProgress();
  const toast = useToast();
  const initialNode = getChapterNode(chapter, initialNodeId) ?? chapter.nodes[0];
  const leadFallback = chapterLead(state, chapter);
  const initialChar: BondCharacterId = isNpc(initialNode.speaker) ? initialNode.speaker : leadFallback;
  const [currentId, setCurrentId] = useState(initialNode.id);
  const [scene, setScene] = useState<SceneId>(initialNode.scene ?? chapter.scene);
  const [visibleChar, setVisibleChar] = useState<BondCharacterId | null>(initialChar);
  const [visibleExpr, setVisibleExpr] = useState<CharacterExpression>(isNpc(initialNode.speaker) ? (initialNode.expression ?? 'neutral') : 'neutral');
  const [phase, setPhase] = useState<'dialogue' | 'response'>('dialogue');
  const [choice, setChoice] = useState<StoryChoice | null>(null);
  const [flash, setFlash] = useState<{ text: string; tone: 'good' | 'neutral' | 'bad' } | null>(null);
  const [autoMode, setAutoMode] = useState(false);
  const [voiceOn, setVoiceOn] = useState(() => speechSynthesisSupported());
  const [typedLen, setTypedLen] = useState(0);
  const [typedFor, setTypedFor] = useState('');
  const [tipOpen, setTipOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<{ key: string; speaker: SpeakerId; text: string }[]>([]);
  const [runTips, setRunTips] = useState<TipRecord[]>([]);
  const [ended, setEnded] = useState(false);
  const [endInfo, setEndInfo] = useState<{ xp: number; first: boolean; endingNodeId: string } | null>(null);
  const typeTimerRef = useRef<number | null>(null);
  const node: StoryNode = getChapterNode(chapter, currentId) ?? initialNode;
  const playerName = state.profile.name || '你';
  const characterNames = state.profile.characterNames;
  const replaceName = (text: string) => localizeCharacterText(text.replaceAll('{name}', playerName), characterNames);
  const responseSpeaker = phase === 'response' && choice ? (choice.responseSpeaker ?? (isNpc(node.speaker) ? node.speaker : 'narrator')) : null;
  const displaySpeaker: SpeakerId = responseSpeaker ?? node.speaker;
  const displayText = replaceName(phase === 'response' && choice ? choice.response : node.text);
  const displayKey = `${currentId}:${phase === 'response' && choice ? choice.id : 'main'}`;
  const displayEn = phase === 'response' && choice ? (choice.responseEn ?? extractEnglish(choice.response)) : (node.en ?? extractEnglish(node.text));
  const typing = typedFor !== displayKey || typedLen < displayText.length;
  const showChoices = !ended && !typing && phase === 'dialogue' && Boolean(node.choices?.length);
  const currentTip = phase === 'dialogue' ? node.tip : undefined;
  const tipsShown = typedFor === displayKey ? displayText.slice(0, typedLen) : displayText.slice(0, typedLen);

  useEffect(() => {
    if (ended) return;
    actions.saveStoryPosition(chapter.id, currentId);
  }, [actions, chapter.id, currentId, ended]);

  useEffect(() => {
    const tip = node.tip;
    if (ended || !tip) return;
    const key = `${chapter.id}:${node.id}`;
    setRunTips((current) => current.some((item) => item.key === key) ? current : [...current, { ...tip, key }]);
    actions.collectStoryTip(key);
  }, [actions, chapter.id, ended, node.id, node.tip]);

  useEffect(() => {
    if (typeTimerRef.current) { window.clearInterval(typeTimerRef.current); typeTimerRef.current = null; }
    setTypedFor(displayKey); setTypedLen(0);
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setTypedLen(displayText.length); return; }
    const step = Math.max(15, Math.min(27, 2600 / Math.max(20, displayText.length)));
    let count = 0;
    typeTimerRef.current = window.setInterval(() => {
      count += 1; setTypedLen(count);
      if (count >= displayText.length) { if (typeTimerRef.current) window.clearInterval(typeTimerRef.current); typeTimerRef.current = null; }
    }, step);
    return () => { if (typeTimerRef.current) { window.clearInterval(typeTimerRef.current); typeTimerRef.current = null; } };
  }, [displayKey, displayText]);

  useEffect(() => {
    if (ended) return;
    setHistory((current) => current.length > 0 && current[current.length - 1].key === displayKey ? current : [...current, { key: displayKey, speaker: displaySpeaker, text: displayText }].slice(-50));
  }, [displayKey, displaySpeaker, displayText, ended]);

  useEffect(() => {
    if (!speechSynthesisSupported()) return;
    if (ended) return;
    stopSpeaking();
    if (!voiceOn || !displayEn) return;
    const accent = isNpc(displaySpeaker) ? CHARACTERS[displaySpeaker].accent : state.profile.accent;
    const rate = isNpc(displaySpeaker) ? CHARACTERS[displaySpeaker].rate : Math.max(0.8, state.profile.speechRate);
    const pitch = isNpc(displaySpeaker) ? CHARACTERS[displaySpeaker].pitch : 1;
    const voiceRole = isNpc(displaySpeaker) ? displaySpeaker : displaySpeaker === 'player' ? 'player' as const : undefined;
    speak(displayEn, { accent, rate, pitch, character: voiceRole });
    // 只在换句或开关语音时切换朗读
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayKey, voiceOn, ended]);

  useEffect(() => () => { stopSpeaking(); }, []);

  const finishTyping = () => {
    if (typeTimerRef.current) { window.clearInterval(typeTimerRef.current); typeTimerRef.current = null; }
    setTypedFor(displayKey); setTypedLen(displayText.length);
  };

  const goToNode = (nextId: string) => {
    const next = getChapterNode(chapter, nextId);
    if (!next) return;
    setPhase('dialogue'); setChoice(null); setFlash(null); setTipOpen(false); setHistoryOpen(false); setCurrentId(next.id);
    if (next.scene) setScene(next.scene);
    if (isNpc(next.speaker)) { setVisibleChar(next.speaker); setVisibleExpr(next.expression ?? 'neutral'); }
  };

  const completeChapter = () => {
    if (ended) return;
    stopSpeaking();
    // 只有最终话的结局节点才计入“结局收集”；前面的章节终点只是章节完结。
    const endingId = nextChapterAfter(chapter.id) ? undefined : currentId;
    const result = actions.completeStoryChapter(chapter.id, endingId);
    setEndInfo({ xp: result.xp, first: result.first, endingNodeId: endingId ?? '' });
    setAutoMode(false); setEnded(true);
  };

  const handleAdvance = () => {
    if (ended) return;
    if (typing) { finishTyping(); return; }
    if (tipOpen || historyOpen) return;
    if (phase === 'response' && choice) { goToNode(choice.next); return; }
    if (node.choices?.length) return;
    if (node.next) { goToNode(node.next); return; }
    completeChapter();
  };

  useEffect(() => {
    if (!autoMode || ended || typing || tipOpen || historyOpen || node.choices?.length) return;
    const timer = window.setTimeout(() => { handleAdvance(); }, phase === 'response' ? 2400 : 2800);
    return () => window.clearTimeout(timer);
    // handleAdvance 随当前节点 / 阶段更新，这里显式依赖所有触发条件
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoMode, ended, typing, tipOpen, historyOpen, phase, currentId, choice, displayKey]);

  const choose = (selected: StoryChoice) => {
    if (phase !== 'dialogue' || typing) return;
    actions.applyStoryEffect(selected.effect ?? {});
    setChoice(selected); setPhase('response');
    const responder = selected.responseSpeaker ?? (isNpc(node.speaker) ? node.speaker : 'narrator');
    if (isNpc(responder)) { setVisibleChar(responder); setVisibleExpr(selected.quality === 'best' ? 'smile' : selected.quality === 'ouch' ? 'serious' : 'neutral'); }
    setFlash(describeEffect(selected.effect, characterNames));
  };

  const replay = () => {
    stopSpeaking();
    const start = resolveChapterStart(chapter, state.story.route) ?? chapter.nodes[0]?.id;
    const first = start ? getChapterNode(chapter, start) : undefined;
    if (!first) return;
    setEnded(false); setEndInfo(null); setPhase('dialogue'); setChoice(null); setFlash(null); setAutoMode(false); setHistory([]); setRunTips([]); setTypedLen(0); setTypedFor(''); setTipOpen(false); setHistoryOpen(false); setCurrentId(first.id); setScene(first.scene ?? chapter.scene);
    if (isNpc(first.speaker)) { setVisibleChar(first.speaker); setVisibleExpr(first.expression ?? 'neutral'); } else { setVisibleChar(chapterLead(state, chapter)); setVisibleExpr('neutral'); }
  };

  const toggleVoice = () => { setVoiceOn((value) => { if (value) stopSpeaking(); return !value; }); };

  const speakLine = () => {
    if (!displayEn) { toast('这一句没有英文可以朗读。'); return; }
    if (!speechSynthesisSupported()) { toast('这个浏览器没有语音朗读，换用 Chrome / Edge 试试。'); return; }
    const accent = isNpc(displaySpeaker) ? CHARACTERS[displaySpeaker].accent : state.profile.accent;
    const rate = isNpc(displaySpeaker) ? CHARACTERS[displaySpeaker].rate : Math.max(0.8, state.profile.speechRate);
    const pitch = isNpc(displaySpeaker) ? CHARACTERS[displaySpeaker].pitch : 1;
    const voiceRole = isNpc(displaySpeaker) ? displaySpeaker : displaySpeaker === 'player' ? 'player' as const : undefined;
    speak(displayEn, { accent, rate, pitch, character: voiceRole });
  };

  const speakTip = (text: string) => {
    if (!speechSynthesisSupported()) { toast('这个浏览器没有语音朗读，换用 Chrome / Edge 试试。'); return; }
    speak(text, { accent: state.profile.accent, rate: Math.max(0.8, state.profile.speechRate) });
  };

  if (ended && endInfo) {
    const next = nextChapterAfter(chapter.id);
    const route = getRouteInfo(state.story.route);
    const lead = route?.character ?? (isNpc(node.speaker) ? node.speaker : null);
    const bond = lead ? state.story.bonds[lead] : 0;
    const endings = state.story.endingsSeen.length;
    const completedAll = orderedChapters.every((item) => state.story.completedChapters.includes(item.id));
    const endTitle = next ? `${chapter.label} · 完` : '第一季 · 完';
    const title = next ? chapter.title : (route?.title ?? chapter.title);
    const speakerLead = lead ?? 'zhixia';
    return (
      <div className="story-end-page">
        <div className="story-end-bg"><SceneBackdrop scene="night" /></div><div className="story-end-shade" />
        <div className="story-end-scroll">
          <div className="story-end-top"><span><Sparkles size={14} /> {endTitle}</span><button type="button" onClick={() => navigate('/home')}>回到大厅</button></div>
          {completedAll && endInfo.first ? <div className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <span key={i} className={`confetti-piece confetti-${i % 5}`} style={{ left: `${6 + ((i * 41) % 88)}%`, animationDelay: `${(i % 6) * 0.08}s` }} />)}</div> : null}
          <div className="story-end-hero">
            <div className="story-end-sprite"><CharacterSprite who={speakerLead} expression="smile" srcOverride={state.profile.customPortraits[speakerLead]} /></div>
            <div className="story-end-copy"><p className="eyebrow">CHAPTER CLEAR · {next ? chapter.label : 'SEASON 01 FINALE'}</p><h1>{title}</h1><p>{next ? chapter.subtitle : (route ? `${route.label} · ${route.blurb}` : chapter.subtitle)}</p></div>
          </div>
          <div className="story-end-card">
            <div className="story-end-stats"><div><span>获得经验</span><strong>+{endInfo.xp}<small> XP</small></strong></div><div><span>{lead ? `${getCharacterShortName(characterNames, lead)}的默契` : '故事进度'}</span><strong>{lead ? bond : completedAll ? '完结' : chapter.label}<small>{lead ? ' / 20' : ''}</small></strong></div><div><span>本话表达</span><strong>{runTips.length}<small> 个</small></strong></div></div>
            <div className="story-end-note"><Heart size={15} fill="currentColor" /><span>{next ? '选择已经被好好记下。下一话，你们的默契会继续长大。' : endings >= 3 ? '三条路线的结局全部收集。谢谢你把 English Night 带到了舞台上。' : `结局收集 ${endings} / ${storyRoutes.length}。第一话的选择会带你走向不同的伙伴与结局。`}</span></div>
            {runTips.length > 0 ? <div className="story-end-tips"><div className="section-head"><div><p className="eyebrow">EXPRESSIONS COLLECTED</p><h2>本话表达收集</h2></div><span className="section-aside">{runTips.length} 条</span></div>{runTips.map((tip) => <div className="story-end-tip" key={tip.key}><strong>{replaceName(tip.title)}</strong><p>{replaceName(tip.body)}</p>{tip.example ? <button type="button" className="tip-example" onClick={() => speakTip(tip.example ?? '')}><Volume2 size={14} /> {replaceName(tip.example)}</button> : null}</div>)}</div> : null}
            <div className="story-end-actions">
              {next ? <button className="btn btn-lime btn-wide btn-lg" onClick={() => navigate(`/story/${next.id}`)}>下一话 · {next.title} <ArrowRight size={19} /></button> : <button className="btn btn-lime btn-wide btn-lg" onClick={() => navigate('/home')}>回到故事大厅 <ArrowRight size={19} /></button>}
              <div className="story-end-secondary"><button type="button" className="btn btn-ghost" onClick={replay}><History size={16} /> 重温本话</button>{!next && endings < storyRoutes.length ? <button type="button" className="btn btn-ghost" onClick={() => navigate('/story/ch1')}>从第一话重选路线</button> : null}</div>
            </div>
            <p className="story-end-save">进度已自动保存 · 本话的羁绊和选择会留在你的社团档案里</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`story-reader tone-${speakerTone(displaySpeaker)}`}>
      <div className="story-scene" key={scene}><SceneBackdrop scene={scene} /></div>
      <div className="story-vignette" aria-hidden="true" />
      <header className="story-hud">
        <button className="story-hud-btn" onClick={() => { stopSpeaking(); navigate('/home'); }} aria-label="回到故事大厅"><ChevronLeft size={22} /></button>
        <div className="story-hud-title"><span>{chapter.label}</span><strong>{chapter.title}</strong></div>
        <div className="story-hud-actions">
          <button type="button" className={`hud-pill ${autoMode ? 'active' : ''}`} onClick={() => setAutoMode((value) => !value)} aria-pressed={autoMode}>{autoMode ? '自动中' : '自动'}</button>
          <button type="button" className="story-hud-btn" onClick={() => setHistoryOpen(true)} aria-label="回顾对话"><History size={19} /></button>
          <button type="button" className={`story-hud-btn ${voiceOn ? 'on' : ''}`} onClick={toggleVoice} aria-label={voiceOn ? '关闭英文朗读' : '开启英文朗读'}>{voiceOn ? <Volume2 size={19} /> : <VolumeX size={19} />}</button>
        </div>
      </header>

      <div className="story-stage">
        {visibleChar ? <div key={visibleChar} className={`story-sprite-wrap ${displaySpeaker === visibleChar ? 'is-speaking' : 'is-away'}`}><CharacterSprite who={visibleChar} expression={visibleExpr} srcOverride={state.profile.customPortraits[visibleChar]} /></div> : null}
      </div>

      <div className="story-bottom">
        {showChoices ? (
          <>
            <div className="choice-mine"><PlayerAvatar look={state.profile.playerLook} size={27} srcOverride={state.profile.customPortraits.playerAvatar} /><span>{playerName}，这次你想怎么说？</span></div>
            <div className="story-choices" aria-label="选择你的回应">
              {node.choices?.map((item, index) => (
                <button type="button" key={item.id} className="story-choice" onClick={() => choose(item)}>
                  <span className="choice-key">{String.fromCharCode(65 + index)}</span>
                  <span className="choice-copy"><strong>{replaceName(item.en)}</strong><small>{replaceName(item.zh)}</small></span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          </>
        ) : null}

        <div className="story-dialogue-shell">
          {flash && phase === 'response' ? (
            <div className={`story-debrief ${flash.tone}`}>
              <span className="debrief-badge"><Heart size={13} fill="currentColor" /> {flash.text}</span>
              {choice?.effect?.note ? <p><b>语用小贴士</b>{replaceName(choice.effect.note)}</p> : null}
            </div>
          ) : null}
          <div className={`story-dialogue ${displaySpeaker === 'narrator' ? 'narration' : ''}`} onClick={handleAdvance}>
            {displaySpeaker === 'narrator' ? <span className="narration-label">NARRATION</span> : <div className={`story-nameplate tone-${speakerTone(displaySpeaker)}`}>{speakerName(displaySpeaker, playerName, characterNames)}{isNpc(displaySpeaker) ? <span className="nameplate-role">{CHARACTERS[displaySpeaker].role.split(' · ')[0]}</span> : null}</div>}
            <p className="story-text" aria-live="polite">{tipsShown}{typing ? <span className="type-caret" aria-hidden="true" /> : null}</p>
            <div className="story-dialogue-tools">
              {currentTip ? <button type="button" className="story-tip-chip" onClick={(event) => { event.stopPropagation(); setTipOpen(true); }}><Lightbulb size={14} /> 表达彩蛋 · {replaceName(currentTip.title)}</button> : <span />}
              <div className="dialogue-tools-right">
                {displayEn ? <button type="button" className="dialogue-icon-btn" onClick={(event) => { event.stopPropagation(); speakLine(); }} aria-label="朗读当前英文"><Volume2 size={17} /></button> : null}
                {!showChoices ? <button type="button" className="dialogue-next-btn" onClick={(event) => { event.stopPropagation(); handleAdvance(); }}>{typing ? '显示全文' : phase === 'response' ? '继续' : node.next ? '继续' : '收束本话'} <ChevronRight size={16} /></button> : null}
              </div>
            </div>
          </div>
          {showChoices ? <p className="story-choose-hint">选一句你想说的话 · 默契会记住你的回应</p> : null}
        </div>
      </div>

      <BottomSheet open={tipOpen} onClose={() => setTipOpen(false)} title={currentTip ? `表达彩蛋 · ${replaceName(currentTip.title)}` : '表达彩蛋'}>
        {currentTip ? <div className="tip-sheet"><p className="tip-sheet-lead"><Lightbulb size={17} /> {replaceName(currentTip.title)}</p><p>{replaceName(currentTip.body)}</p>{currentTip.example ? <button type="button" className="tip-example big" onClick={() => speakTip(currentTip.example ?? '')}><Volume2 size={16} /><span>{replaceName(currentTip.example)}</span></button> : null}<p className="tip-sheet-foot">这个表达已经收进社团档案，结局时会出现在「本话表达收集」里。</p></div> : null}
      </BottomSheet>

      <BottomSheet open={historyOpen} onClose={() => setHistoryOpen(false)} title="对话回顾">
        <div className="history-sheet">{history.length === 0 ? <p className="empty-line">故事才刚刚开始。</p> : history.map((item) => <div key={item.key} className="history-row"><strong>{item.speaker === 'narrator' ? '旁白' : speakerName(item.speaker, playerName, characterNames)}</strong><p>{item.text}</p></div>)}</div>
      </BottomSheet>
    </div>
  );
}
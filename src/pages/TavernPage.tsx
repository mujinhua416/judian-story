import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Heart, Info, Pencil, Plus, Send, Settings2, Sparkles, Trash2, Upload, Volume2, X } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { CharacterSprite } from '../components/CharacterSprite';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { BottomSheet } from '../components/BottomSheet';
import { useProgress } from '../lib/useProgress';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { speak } from '../lib/speech';
import { getCharacterFullName, localizeCharacterText } from '../lib/identity';
import { processPortraitFile } from '../lib/portraitUpload';
import { talkTopics } from '../data/talkContent';
import { loadEngineConfig, saveEngineConfig, type EngineConfig } from '../lib/translator';
import {
  BUILTIN_TAVERN, MAX_TAVERN_HISTORY, loadTavernStore, newTavernId, requestTavernReply, sanitizeTavernCharacter,
  saveTavernStore, tavernAiReady, type TavernCharacter, type TavernLevel, type TavernMessage, type TavernStored,
} from '../lib/tavern';
import type { BondCharacterId } from '../types';
import type { VoiceRole } from '../lib/voiceLab';

const BUILTINS: BondCharacterId[] = ['zhixia', 'yuan', 'suyao'];
const VOICE_CHOICES: { id: VoiceRole; label: string }[] = [
  { id: 'zhixia', label: '知夏的声线' }, { id: 'yuan', label: '予安的声线' }, { id: 'suyao', label: '苏遥的声线' }, { id: 'player', label: '我的声线 / 旁白' },
];
const LEVELS: { id: TavernLevel; label: string }[] = [
  { id: 'A2', label: 'A2 · 简单一点' }, { id: 'B1', label: 'B1 · 高中日常' }, { id: 'B2', label: 'B2 · 更丰富一些' },
];

interface CharacterDraft {
  name: string; identity: string; persona: string; greeting: string; greetingZh: string; level: TavernLevel; voiceRole: VoiceRole; portrait?: string; avatar?: string;
}

function emptyDraft(): CharacterDraft {
  return { name: '', identity: '', persona: '', greeting: '', greetingZh: '', level: 'B1', voiceRole: 'player' };
}

function TavernThumb({ character, small = false }: { character: TavernCharacter; small?: boolean }) {
  if (character.builtin) {
    return <CharacterSprite who={character.builtin} expression="smile" srcOverride={character.portrait} />;
  }
  if (character.avatar) return <img src={character.avatar} alt="" draggable={false} />;
  if (character.portrait) return <img src={character.portrait} alt="" draggable={false} />;
  return <span className="tavern-thumb-initial">{character.name.slice(0, 1)}</span>;
}

function MessageBubble({ message, character, playerLook, playerAvatar, onSpeak }: { message: TavernMessage; character: TavernCharacter; playerLook: ReturnType<typeof useProgress>['state']['profile']['playerLook']; playerAvatar?: string; onSpeak: (message: TavernMessage) => void }) {
  const isUser = message.role === 'user';
  return (
    <div className={`tavern-row ${isUser ? 'is-user' : 'is-char'}`}>
      {!isUser ? <span className="tavern-msg-avatar"><TavernThumb character={character} small /></span> : null}
      <div className="tavern-bubble">
        <button type="button" className="tavern-speak-btn" onClick={() => onSpeak(message)} aria-label={isUser ? '朗读你的句子' : `朗读${character.name}的回复`}><Volume2 size={13} /></button>
        <p className="tavern-en">{message.en}</p>
        {message.zh ? <p className="tavern-zh">{message.zh}</p> : null}
      </div>
      {isUser ? <span className="tavern-msg-avatar is-player"><PlayerAvatar look={playerLook} size={30} srcOverride={playerAvatar} /></span> : null}
    </div>
  );
}

export function TavernPage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const [store, setStore] = useState<TavernStored>(() => loadTavernStore());
  const [engine, setEngine] = useState<EngineConfig>(() => loadEngineConfig());
  const [showAiSetup, setShowAiSetup] = useState(false);
  const [aiBaseUrl, setAiBaseUrl] = useState(engine.aiBaseUrl);
  const [aiModel, setAiModel] = useState(engine.aiModel);
  const [aiKey, setAiKey] = useState(engine.aiKey);
  const [input, setInput] = useState('');
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'ai' | 'script'>(() => tavernAiReady(loadEngineConfig()) ? 'ai' : 'script');
  const [scriptTopicId, setScriptTopicId] = useState<string | null>(null);
  const [scriptPicks, setScriptPicks] = useState<number[]>([]);
  const [scriptReward, setScriptReward] = useState({ xp: 0, bond: 0 });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CharacterDraft>(emptyDraft);
  const [draftBusy, setDraftBusy] = useState(false);
  const [deleteArm, setDeleteArm] = useState(false);
  const [clearArm, setClearArm] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const builtinCharacters = useMemo<TavernCharacter[]>(() => BUILTINS.map((id) => {
    const base = BUILTIN_TAVERN[id];
    return {
      id, builtin: id, name: getCharacterFullName(state.profile.characterNames, id), identity: base.identity,
      persona: localizeCharacterText(base.persona, state.profile.characterNames), greeting: base.greeting, greetingZh: base.greetingZh,
      level: 'B1', voiceRole: id, portrait: state.profile.customPortraits[id], starters: base.starters,
    };
  }), [state.profile.characterNames, state.profile.customPortraits]);
  const allCharacters = useMemo(() => [...builtinCharacters, ...store.characters], [builtinCharacters, store.characters]);
  const active = allCharacters.find((item) => item.id === store.activeId) ?? allCharacters[0];
  const history = store.histories[active.id] ?? [];
  const aiReady = tavernAiReady(engine);
  const scriptTopics = active.builtin ? talkTopics.filter((topic) => topic.character === active.builtin) : [];
  const scriptTopic = scriptTopics.find((topic) => topic.id === scriptTopicId) ?? null;
  const scriptTurnIndex = Math.min(scriptPicks.length, scriptTopic?.turns.length ?? 0);

  useEffect(() => {
    if (!allCharacters.some((item) => item.id === store.activeId)) {
      const fixed = { ...store, activeId: 'zhixia' };
      setStore(fixed); saveTavernStore(fixed);
    }
  }, [allCharacters, store]);

  useEffect(() => {
    setDeleteArm(false); setClearArm(false); setError(null); setPendingText(null);
    setScriptTopicId(null); setScriptPicks([]); setScriptReward({ xp: 0, bond: 0 });
  }, [active.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [history.length, pendingText, busy, error]);

  const commitStore = (next: TavernStored) => {
    setStore(next);
    if (!saveTavernStore(next)) toast('本机存储空间不足：酒馆角色或聊天记录可能没有保存。');
  };

  const selectCharacter = (id: string) => {
    if (busy || id === active.id) return;
    const nextCharacter = allCharacters.find((item) => item.id === id);
    commitStore({ ...store, activeId: id });
    if (nextCharacter && !nextCharacter.builtin && mode === 'script') setMode('ai');
    setInput(''); setError(null);
  };

  const saveAiConfig = () => {
    if (!aiBaseUrl.trim() || !aiModel.trim()) { setError('请填写 AI 接口地址和模型名。'); return; }
    const next: EngineConfig = { ...engine, aiBaseUrl: aiBaseUrl.trim(), aiModel: aiModel.trim(), aiKey: aiKey.trim() };
    saveEngineConfig(next); setEngine(next); setShowAiSetup(false); setMode('ai'); setError(null);
    toast('AI 引擎已保存，可以开始聊天了。', 'success');
  };

  const runSpeak = (message: TavernMessage) => {
    if (message.role === 'assistant') {
      speak(message.en, { accent: 'en-US', rate: Math.max(0.8, state.profile.speechRate), character: active.voiceRole });
    } else {
      speak(message.en, { accent: state.profile.accent, rate: Math.max(0.8, state.profile.speechRate) });
    }
  };

  const sendMessage = async (raw?: string) => {
    if (busy) return;
    const text = (raw ?? input).trim();
    if (!text) return;
    if (!tavernAiReady(engine)) { setShowAiSetup(true); setError('先配置 AI 引擎，再和角色自由聊天。'); return; }
    const target = active;
    const baseHistory = store.histories[target.id] ?? [];
    const userMessage: TavernMessage = { id: newTavernId('m'), role: 'user', en: text, ts: Date.now() };
    setBusy(true); setPendingText(text); setInput(''); setError(null);
    try {
      const reply = await requestTavernReply({ character: target, history: baseHistory, message: text, config: engine });
      const reward = actions.recordTavernChat(target.builtin);
      const assistantMessage: TavernMessage = {
        id: newTavernId('m'), role: 'assistant', en: reply.reply, zh: reply.replyZh || undefined, feedback: reply.feedback || undefined,
        suggestions: reply.suggestions.length ? reply.suggestions : undefined, reward, ts: Date.now(),
      };
      const nextHistory = [...baseHistory, userMessage, assistantMessage].slice(-MAX_TAVERN_HISTORY);
      commitStore({ ...store, activeId: target.id, histories: { ...store.histories, [target.id]: nextHistory } });
      if (reward.xp > 0 || reward.bond > 0) {
        toast(reward.bond > 0 ? `+${reward.xp} XP · ${target.name}的默契 +${reward.bond}` : `+${reward.xp} XP · 今晚的表达又自然了一点`, 'success');
      }
    } catch (sendError) {
      setInput(text);
      setError(sendError instanceof Error ? sendError.message : '发送失败，检查 AI 配置或网络后再试。');
    } finally {
      setPendingText(null); setBusy(false);
    }
  };

  const useSuggestion = (text: string) => { setInput(text); window.setTimeout(() => inputRef.current?.focus(), 30); };

  const clearHistory = () => {
    if (!clearArm) { setClearArm(true); window.setTimeout(() => setClearArm(false), 3200); return; }
    commitStore({ ...store, histories: { ...store.histories, [active.id]: [] } });
    setClearArm(false); setError(null); toast('和这位角色的聊天记录已清空。');
  };

  const openAdd = () => { setEditingId(null); setDraft(emptyDraft()); setFormOpen(true); };
  const openEdit = () => {
    if (!active || active.builtin) return;
    setEditingId(active.id);
    setDraft({ name: active.name, identity: active.identity, persona: active.persona, greeting: active.greeting === 'Hey, you made it. Pull up a chair—what do you want to talk about tonight?' ? '' : active.greeting, greetingZh: active.greetingZh, level: active.level, voiceRole: active.voiceRole, portrait: active.portrait, avatar: active.avatar });
    setFormOpen(true);
  };

  const handleDraftAvatar = async (file?: File) => {
    if (!file || draftBusy) return;
    setDraftBusy(true);
    try {
      const processed = await processPortraitFile(file, true);
      setDraft((current) => ({ ...current, portrait: processed.full, avatar: processed.avatar }));
      toast('头像与立绘已处理好，记得保存角色。', 'success');
    } catch (uploadError) {
      toast(uploadError instanceof Error ? uploadError.message : '图片处理失败，换一张试试。');
    } finally { setDraftBusy(false); }
  };

  const saveCharacter = () => {
    if (!draft.name.trim()) { toast('先给角色起个名字吧。'); return; }
    const id = editingId ?? newTavernId('custom');
    const character = sanitizeTavernCharacter({
      id, name: draft.name, identity: draft.identity, persona: draft.persona, greeting: draft.greeting, greetingZh: draft.greetingZh,
      level: draft.level, voiceRole: draft.voiceRole, portrait: draft.portrait, avatar: draft.avatar,
      starters: ['Hi! I am glad to be here.', 'Can we talk about something easy tonight?'],
    });
    if (!character) { toast('角色名字不能为空。'); return; }
    const characters = editingId ? store.characters.map((item) => (item.id === editingId ? character : item)) : [...store.characters, character];
    commitStore({ ...store, characters, activeId: character.id });
    setMode('ai');
    setFormOpen(false); setEditingId(null); setError(null);
    toast(editingId ? `${character.name}的人物卡已更新。` : `${character.name}已经来到酒馆！`, 'success');
  };

  const deleteCharacter = () => {
    if (!active || active.builtin) return;
    if (!deleteArm) { setDeleteArm(true); window.setTimeout(() => setDeleteArm(false), 3200); return; }
    const nextHistories = { ...store.histories }; delete nextHistories[active.id];
    commitStore({ ...store, characters: store.characters.filter((item) => item.id !== active.id), histories: nextHistories, activeId: 'zhixia' });
    setDeleteArm(false); toast(`${active.name}已经离开了酒馆。`);
  };

  const chooseScriptReply = (replyIndex: number) => {
    if (!scriptTopic) return;
    const turn = scriptTopic.turns[scriptPicks.length];
    if (!turn || !turn.replies[replyIndex]) return;
    const reward = actions.recordTavernChat(active.builtin);
    setScriptReward((current) => ({ xp: current.xp + reward.xp, bond: current.bond + reward.bond }));
    setScriptPicks((current) => [...current, replyIndex]);
    if (reward.xp > 0 || reward.bond > 0) {
      toast(reward.bond > 0 ? `+${reward.xp} XP · ${active.name}的默契 +${reward.bond}` : `+${reward.xp} XP · 表达顺了一点`, 'success');
    }
  };

  const startScriptTopic = (topicId: string) => {
    setScriptTopicId(topicId); setScriptPicks([]); setScriptReward({ xp: 0, bond: 0 }); setError(null);
  };

  const resetScript = () => { setScriptTopicId(null); setScriptPicks([]); setScriptReward({ xp: 0, bond: 0 }); };

  const switchMode = (nextMode: 'ai' | 'script') => {
    if (nextMode === 'script' && !active.builtin) {
      toast('自定义角色会用 AI 夜谈；想玩预置桌边闲话，先点上方三位内置伙伴之一。');
      setMode('ai'); return;
    }
    setMode(nextMode); setError(null);
  };

  const starters = history.length === 0 ? active.starters : [];
  const lastAssistant = [...history].reverse().find((item) => item.role === 'assistant');
  const suggestions = busy ? [] : (lastAssistant?.suggestions?.length ? lastAssistant.suggestions : starters);

  return (
    <div className="tavern-page page-enter">
      <div className="lesson-topbar">
        <button className="icon-btn" onClick={() => navigate('/home')} aria-label="回到故事大厅"><ArrowLeft size={21} /></button>
        <span>句点酒馆 · 今夜营业中</span>
        <span className="lesson-done-pill ghost">OPEN</span>
      </div>

      <div className="page-pad tavern-body">
        <header className="tavern-head">
          <p className="eyebrow"><Sparkles size={13} /> THE PERIOD TAVERN · 句点酒馆</p>
          <h1>今晚，想和谁说说话？</h1>
          <p>点一杯无酒精特调，用英语和喜欢的角色聊几句。她/他会认真回你，还会顺手把你的表达改得更自然。</p>
        </header>

        <section className="tavern-shelf" aria-label="酒馆角色">
          <div className="tavern-shelf-head"><span>今晚的客人</span><span>{allCharacters.length} 位</span></div>
          <div className="tavern-strip">
            {allCharacters.map((character) => (
              <button type="button" key={character.id} className={`tavern-card ${character.id === active.id ? 'active' : ''}`} onClick={() => selectCharacter(character.id)} aria-pressed={character.id === active.id}>
                <span className={`tavern-card-art ${character.builtin ? 'is-builtin' : 'is-custom'}`}><TavernThumb character={character} /></span>
                <strong>{character.name}</strong><small>{character.builtin ? '内置伙伴' : '我的角色'}</small>
              </button>
            ))}
            <button type="button" className="tavern-card tavern-add-card" onClick={openAdd}><span className="tavern-add-plus"><Plus size={22} /></span><strong>添加角色</strong><small>把喜欢的人请进酒馆</small></button>
          </div>
        </section>

        <section className="tavern-room" aria-label={`和${active.name}聊天`}>
          <div className="tavern-room-head">
            <div className={`tavern-room-avatar ${active.builtin ? 'is-builtin' : 'is-custom'}`}><TavernThumb character={active} /></div>
            <div className="tavern-room-copy"><span className="tavern-room-label">NOW TALKING WITH</span><strong>{active.name}</strong><small>{active.identity}</small></div>
            <button type="button" className={`tavern-ai-chip ${aiReady ? 'ready' : ''}`} onClick={() => { setAiBaseUrl(engine.aiBaseUrl); setAiModel(engine.aiModel); setAiKey(engine.aiKey); if (mode === 'script') { setMode('ai'); setShowAiSetup(!aiReady); } else { setShowAiSetup((value) => !value); } }}><Settings2 size={13} /> {aiReady ? 'AI 已连接' : 'AI 设置'}</button>
          </div>

          {!active.builtin ? (
            <div className="tavern-custom-tools">
              <button type="button" className="tavern-mini-btn" onClick={openEdit}><Pencil size={12} /> 编辑人物卡</button>
              <button type="button" className="tavern-mini-btn danger" onClick={deleteCharacter}><Trash2 size={12} /> {deleteArm ? '再点一次，确认删除' : '删除角色'}</button>
              <span>自定义角色</span>
            </div>
          ) : null}

          <div className="tavern-mode-tabs" role="tablist" aria-label="酒馆聊天方式">
            <button type="button" role="tab" aria-selected={mode === 'ai'} className={`tavern-mode-tab ${mode === 'ai' ? 'active' : ''}`} onClick={() => switchMode('ai')}><strong>AI 夜谈</strong><small>自由聊 · 需要 AI 配置</small></button>
            <button type="button" role="tab" aria-selected={mode === 'script'} className={`tavern-mode-tab ${mode === 'script' ? 'active' : ''}`} onClick={() => switchMode('script')}><strong>桌边闲话</strong><small>预置剧情 · 不用配置</small></button>
          </div>

          {mode === 'ai' ? (
            <>
          {(!aiReady || showAiSetup) ? (
            <section className="tavern-setup">
              <div className="tavern-setup-head"><span className="settings-icon tone-sky"><Settings2 size={18} /></span><div><strong>先接上 AI 引擎</strong><p>自由聊天需要兼容 OpenAI 的 <code>/chat/completions</code> 接口。填你自己的地址、模型与 Key；配置只保存在本机，与拆句台共用。没有 AI？也可以先玩预置的桌边闲话。</p></div></div>
              <div className="tavern-setup-fields">
                <label className="voice-field"><span>接口地址 Base URL</span><input value={aiBaseUrl} onChange={(event) => setAiBaseUrl(event.target.value)} placeholder="https://api.example.com/v1" autoComplete="off" spellCheck={false} /></label>
                <label className="voice-field"><span>模型名</span><input value={aiModel} onChange={(event) => setAiModel(event.target.value)} placeholder="例如 gpt-4o-mini / deepseek-chat" autoComplete="off" spellCheck={false} /></label>
                <label className="voice-field"><span>API Key（可选）</span><input type="password" value={aiKey} onChange={(event) => setAiKey(event.target.value)} placeholder="本地模型可留空" autoComplete="off" /></label>
              </div>
              <div className="tavern-setup-actions"><button type="button" className="btn btn-primary" onClick={saveAiConfig}><Check size={16} /> 保存 AI 配置</button><span>不会上传到句点的服务器</span></div>
            </section>
          ) : null}

          <div className="tavern-chat-head"><span><span className="tavern-live-dot" /> {history.length > 0 ? '夜谈进行中' : '今夜刚开始'}</span><button type="button" className="tavern-clear-btn" onClick={clearHistory} disabled={history.length === 0}>{clearArm ? '再点一次确认清空' : '清空聊天'}</button></div>

          <div className="tavern-messages" aria-live="polite">
            <div className={`tavern-row is-char tavern-greeting-row`}>
              <span className="tavern-msg-avatar"><TavernThumb character={active} small /></span>
              <div className="tavern-bubble">
                <button type="button" className="tavern-speak-btn" onClick={() => speak(active.greeting, { accent: 'en-US', rate: Math.max(0.8, state.profile.speechRate), character: active.voiceRole })} aria-label={`朗读${active.name}的开场白`}><Volume2 size={13} /></button>
                <p className="tavern-en">{active.greeting}</p>
                {active.greetingZh ? <p className="tavern-zh">{active.greetingZh}</p> : null}
              </div>
            </div>

            {history.map((message) => (
              <div key={message.id} className="tavern-turn">
                {message.role === 'assistant' && message.feedback ? <div className="tavern-feedback"><span><Sparkles size={12} /> 表达小贴士</span><p>{message.feedback}</p></div> : null}
                <MessageBubble message={message} character={active} playerLook={state.profile.playerLook} playerAvatar={state.profile.customPortraits.playerAvatar} onSpeak={runSpeak} />
                {message.reward && (message.reward.xp > 0 || message.reward.bond > 0) ? <div className="tavern-reward">{message.reward.xp > 0 ? `+${message.reward.xp} XP` : ''}{message.reward.bond > 0 ? `${message.reward.xp > 0 ? ' · ' : ''}${active.name}的默契 +${message.reward.bond}` : ''}</div> : null}
              </div>
            ))}

            {pendingText ? (
              <div className="tavern-row is-user">
                <div className="tavern-bubble"><p className="tavern-en">{pendingText}</p></div>
                <span className="tavern-msg-avatar is-player"><PlayerAvatar look={state.profile.playerLook} size={30} srcOverride={state.profile.customPortraits.playerAvatar} /></span>
              </div>
            ) : null}
            {busy ? <div className="tavern-typing"><span /><span /><span /><em>{active.name} 正在组织语言…</em></div> : null}
            {error ? <div className="tavern-error" role="alert"><Info size={15} /><div><p>{error}</p><button type="button" onClick={() => setShowAiSetup(true)}>检查 AI 设置</button></div></div> : null}
            <div ref={messagesEndRef} />
          </div>

          <div className="tavern-composer">
            {suggestions.length > 0 ? (
              <div className="tavern-suggestions" aria-label="建议回复">
                <span><Sparkles size={12} /> 可以这样说</span>
                <div className="tavern-sugg-list">{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => useSuggestion(suggestion)}>{suggestion}</button>)}</div>
              </div>
            ) : null}
            <div className="tavern-input-row">
              <textarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void sendMessage(); } }} placeholder={aiReady ? '用英语回一句… 中文也可以，先开口最重要' : '先配置 AI 引擎，再开始聊天'} rows={1} maxLength={600} disabled={busy} aria-label="输入你的英文回复" />
              <button type="button" className="tavern-send-btn" onClick={() => void sendMessage()} disabled={busy || !input.trim()} aria-label="发送"><Send size={18} /></button>
            </div>
            <div className="tavern-composer-meta"><span>{aiReady ? `AI · ${engine.aiModel}` : '未配置 AI'}</span><span>Enter 发送 · Shift+Enter 换行</span></div>
          </div>
            </>
          ) : null}

          {mode === 'script' ? (
            <div className="tavern-script">
              {!scriptTopic ? (
                <>
                  <div className="tavern-script-pick-head"><span>今晚桌边聊什么？</span><span>{scriptTopics.length} 个话题</span></div>
                  {scriptTopics.length > 0 ? (
                    <div className="tavern-topics">
                      {scriptTopics.map((topic) => (
                        <button type="button" key={topic.id} className="tavern-topic-card" onClick={() => startScriptTopic(topic.id)}>
                          <span className="tavern-topic-tag">{topic.tag}</span>
                          <strong>{topic.title}</strong><p>{topic.subtitle}</p><em>{topic.turns.length} 个来回 · 开始闲聊 →</em>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="tavern-script-empty">这个角色还没有预置闲话。点上方三位内置伙伴，或切到「AI 夜谈」自由聊。</div>
                  )}
                  <div className="tavern-script-hint"><Sparkles size={13} /><span>每一轮先由角色开口，你从两句英文里选一句；选完会有一句语用小贴士。也可以切到「AI 夜谈」自由发挥。</span></div>
                </>
              ) : (
                <>
                  <div className="tavern-script-head">
                    <div><span className="tavern-room-label">TABLE TALK · 桌边闲话</span><strong>{scriptTopic.title}</strong><small>{scriptTopic.subtitle}</small></div>
                    <button type="button" className="tavern-mini-btn" onClick={resetScript}><ArrowLeft size={12} /> 换个话题</button>
                  </div>
                  <div className="tavern-messages">
                    {scriptTopic.turns.map((turn, turnIndex) => {
                      if (turnIndex > scriptPicks.length) return null;
                      const picked = scriptPicks[turnIndex];
                      const chosen = picked !== undefined ? turn.replies[picked] : undefined;
                      return (
                        <div key={turn.id} className="tavern-script-turn">
                          <div className="tavern-row is-char">
                            <span className="tavern-msg-avatar"><TavernThumb character={active} small /></span>
                            <div className="tavern-bubble">
                              <button type="button" className="tavern-speak-btn" onClick={() => speak(turn.en, { accent: 'en-US', rate: Math.max(0.8, state.profile.speechRate), character: active.voiceRole })} aria-label={`朗读${active.name}的这句话`}><Volume2 size={13} /></button>
                              <p className="tavern-en">{turn.en}</p><p className="tavern-zh">{turn.zh}</p>
                            </div>
                          </div>
                          {chosen ? (
                            <>
                              <div className="tavern-row is-user">
                                <div className="tavern-bubble">
                                  <button type="button" className="tavern-speak-btn" onClick={() => speak(chosen.en, { accent: state.profile.accent, rate: Math.max(0.8, state.profile.speechRate) })} aria-label="朗读你选的句子"><Volume2 size={13} /></button>
                                  <p className="tavern-en">{chosen.en}</p><p className="tavern-zh">{chosen.zh}</p>
                                </div>
                                <span className="tavern-msg-avatar is-player"><PlayerAvatar look={state.profile.playerLook} size={30} srcOverride={state.profile.customPortraits.playerAvatar} /></span>
                              </div>
                              <div className="tavern-row is-char">
                                <span className="tavern-msg-avatar"><TavernThumb character={active} small /></span>
                                <div className="tavern-bubble">
                                  <button type="button" className="tavern-speak-btn" onClick={() => speak(chosen.replyEn, { accent: 'en-US', rate: Math.max(0.8, state.profile.speechRate), character: active.voiceRole })} aria-label={`朗读${active.name}的回应`}><Volume2 size={13} /></button>
                                  <p className="tavern-en">{chosen.replyEn}</p><p className="tavern-zh">{chosen.replyZh}</p>
                                </div>
                              </div>
                              <div className="tavern-feedback"><span><Sparkles size={12} /> 语用小贴士</span><p>{chosen.note}</p></div>
                            </>
                          ) : (
                            <div className="tavern-reply-options" aria-label="选一句回应">
                              {turn.replies.map((reply, replyIndex) => (
                                <button type="button" key={reply.en} className="tavern-reply-option" onClick={() => chooseScriptReply(replyIndex)}>
                                  <span className="tavern-reply-key">{replyIndex === 0 ? 'A' : 'B'}</span>
                                  <span className="tavern-reply-copy"><strong>{reply.en}</strong><small>{reply.zh}</small></span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {scriptTurnIndex >= scriptTopic.turns.length ? (
                      <div className="tavern-script-complete">
                        <span className="tavern-complete-mark"><Sparkles size={22} /></span>
                        <strong>这段闲话，聊得很开心。</strong>
                        <p>{scriptReward.xp > 0 || scriptReward.bond > 0 ? `今晚这段闲话 +${scriptReward.xp} XP${scriptReward.bond > 0 ? ` · ${active.name}的默契 +${scriptReward.bond}` : ''}` : '今日聊天奖励已经拿满啦；不过每一句都算数。'}</p>
                        <div className="tavern-complete-actions">
                          <button type="button" className="btn btn-ghost" onClick={resetScript}>换个话题</button>
                          <button type="button" className="btn btn-primary" onClick={() => switchMode('ai')}>去 AI 夜谈自由聊</button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          ) : null}
        </section>
      </div>

      <BottomSheet open={formOpen} onClose={() => { setFormOpen(false); setEditingId(null); }} title={editingId ? '编辑人物卡' : '添加喜欢的角色'}>
        <div className="tavern-form">
          <p className="tavern-form-lead">把喜欢的人请进酒馆：上传一张立绘，写几句性格设定，就能用英语和 TA 聊天。人物卡只保存在本机。</p>
          <div className="tavern-form-avatar-row">
            <div className="tavern-form-avatar">{draft.avatar || draft.portrait ? <img src={draft.avatar || draft.portrait} alt="" /> : <span>{draft.name.slice(0, 1) || '？'}</span>}</div>
            <div className="tavern-form-avatar-copy"><strong>角色头像 / 立绘</strong><small>选填。可用透明 PNG、动漫插画或任何你喜欢的图片；会自动压缩并裁出圆头像。</small></div>
            <label className={`portrait-upload-btn ${draftBusy ? 'is-busy' : ''}`}><Upload size={13} /> {draftBusy ? '处理中…' : (draft.avatar ? '更换图片' : '上传图片')}<input className="portrait-file" data-tavern-avatar="1" type="file" accept="image/*" onChange={(event) => { const picked = event.target.files?.[0]; event.target.value = ''; void handleDraftAvatar(picked); }} /></label>
          </div>
          <div className="tavern-form-grid">
            <label className="voice-field"><span>TA 的名字 *（最多 12 字）</span><input value={draft.name} maxLength={12} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="例如：邻座的转学生 / 温柔的英语老师" /></label>
            <label className="voice-field"><span>身份 / 一句话介绍</span><input value={draft.identity} maxLength={20} onChange={(event) => setDraft((current) => ({ ...current, identity: event.target.value }))} placeholder="例如：隔壁班的美术社社长" /></label>
            <label className="voice-field"><span>性格与说话方式（AI 会照着演）</span><textarea rows={3} value={draft.persona} maxLength={500} onChange={(event) => setDraft((current) => ({ ...current, persona: event.target.value }))} placeholder="温柔、有点害羞，喜欢摄影；说话轻轻的，会认真追问你的日常……" /></label>
            <label className="voice-field"><span>开场白（英文，选填）</span><input value={draft.greeting} maxLength={240} onChange={(event) => setDraft((current) => ({ ...current, greeting: event.target.value }))} placeholder="Hey, you came! Sit down—how was your day?" /></label>
            <label className="voice-field"><span>开场白中文翻译（选填）</span><input value={draft.greetingZh} maxLength={160} onChange={(event) => setDraft((current) => ({ ...current, greetingZh: event.target.value }))} placeholder="你来了！坐吧——今天过得怎么样？" /></label>
            <div className="tavern-form-two">
              <label className="voice-field"><span>英语难度</span><select value={draft.level} onChange={(event) => setDraft((current) => ({ ...current, level: event.target.value as TavernLevel }))}>{LEVELS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
              <label className="voice-field"><span>朗读声线（RVC / TTS）</span><select value={draft.voiceRole} onChange={(event) => setDraft((current) => ({ ...current, voiceRole: event.target.value as VoiceRole }))}>{VOICE_CHOICES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            </div>
          </div>
          <div className="tavern-form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => { setFormOpen(false); setEditingId(null); }}>取消</button>
            <button type="button" className="btn btn-primary" onClick={saveCharacter}><Check size={16} /> {editingId ? '保存人物卡' : '把 TA 请进酒馆'}</button>
          </div>
          <p className="studio-hint">人物卡和聊天记录只保存在本机；使用 AI 聊天时，对话会发送给你配置的 AI 服务商。请勿在人物设定中填写你不想让服务商看到的隐私。</p>
        </div>
      </BottomSheet>
    </div>
  );
}

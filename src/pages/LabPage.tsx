import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowRight, Bookmark, BookmarkCheck, Check, ChevronDown, ChevronUp, Info, Languages, Lightbulb, LoaderCircle, Mic, ScanText, Settings2, Sparkles, Volume2 } from 'lucide-react';
import { useProgress } from '../lib/useProgress';
import { getCharacterShortName } from '../lib/identity';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { curatedSentences, findCuratedByEn, findCuratedByZh } from '../data/sentenceExamples';
import { EngineError, engineLabel, loadEngineConfig, runChineseToAnalysis, runEnglishToAnalysis, saveEngineConfig, type EngineConfig, type EngineId } from '../lib/translator';
import { speak, speechSynthesisSupported } from '../lib/speech';
import type { ChunkRole, SentenceAnalysis, SentenceChunk, WordGloss } from '../types';

const ZH_LIMIT = 120;
const EN_LIMIT = 360;
const EXAMPLE_IDS = ['env', 'raining', 'book', 'dream', 'wonder', 'reading', 'ai', 'tired'];
const EXAMPLE_LABELS: Record<string, string> = {
  env: '观点表达', raining: '让步从句', book: '最高级 + 定语从句', dream: 'only 倒装',
  wonder: '宾语从句', reading: 'not only...but also...', ai: 'the way 定语从句', tired: 'so...that...',
};

const ROLE_TONE: Partial<Record<ChunkRole, string>> = {
  主语: 'lime', 主谓: 'lime', 动名词: 'lime', 谓语: 'coral', 系动词: 'coral', '谓语+表语': 'coral', '谓语+宾语': 'coral',
  宾语: 'sky', 表语: 'sky', 补语: 'sky', 定语: 'violet', 状语: 'violet', 不定式: 'violet', 介词短语: 'violet', 分词: 'violet',
  连接词: 'yellow', 引导词: 'yellow', 并列结构: 'yellow', 从句: 'sky', 固定搭配: 'yellow', 独立成分: 'yellow', 名词短语: 'violet', 其他: 'paper',
};

function roleTone(role: ChunkRole): string { return ROLE_TONE[role] ?? 'paper'; }

function withTerminalPunctuation(analysis: SentenceAnalysis): SentenceChunk[] {
  const chunks = analysis.chunks;
  const match = analysis.en.trim().match(/([.!?])["'”’]?$/);
  if (!match || chunks.length === 0) return chunks;
  return chunks.map((chunk, index) => index === chunks.length - 1 && !/[.!?]["'”’]?$/.test(chunk.text.trim()) ? { ...chunk, text: `${chunk.text}${match[1]}` } : chunk);
}

function sourceLabel(source: SentenceAnalysis['source']): string {
  if (source === 'curated') return '人工精讲';
  if (source === 'ai') return 'AI 深度拆解';
  return '离线快拆';
}

export function LabPage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const initialDraft = useRef(state.labDraft);
  const [mode, setMode] = useState<'zh' | 'en'>(initialDraft.current?.mode ?? 'zh');
  const [zhInput, setZhInput] = useState(initialDraft.current?.mode === 'zh' ? initialDraft.current.text : '');
  const [enInput, setEnInput] = useState(initialDraft.current?.mode === 'en' ? initialDraft.current.text : '');
  const [analysis, setAnalysis] = useState<SentenceAnalysis | null>(null);
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<EngineConfig>(() => loadEngineConfig());
  const [engineOpen, setEngineOpen] = useState(false);
  const [editConfig, setEditConfig] = useState<EngineConfig>(() => loadEngineConfig());
  const [engineError, setEngineError] = useState<string | null>(null);
  const [activeChunkId, setActiveChunkId] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<WordGloss | null>(null);
  const requestSeq = useRef(0);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const currentInput = mode === 'zh' ? zhInput : enInput;
  const limit = mode === 'zh' ? ZH_LIMIT : EN_LIMIT;
  const displayChunks = useMemo(() => (analysis ? withTerminalPunctuation(analysis) : []), [analysis]);

  const runAnalysis = useCallback(async (targetMode: 'zh' | 'en', rawText: string, activeConfig: EngineConfig) => {
    const text = rawText.trim();
    if (!text) return;
    const seq = ++requestSeq.current;
    setLoading(true); setError(null); setAnalysis(null); setSelectedWord(null); setActiveChunkId(null);
    setLoadingLabel(targetMode === 'zh' ? (activeConfig.engine === 'ai' ? 'AI 正在翻译并拆解…' : '正在翻译成英文，再逐块拆解…') : (activeConfig.engine === 'ai' ? 'AI 正在逐块拆解…' : '正在离线拆句…'));
    try {
      const result = targetMode === 'zh' ? await runChineseToAnalysis(text, activeConfig) : await runEnglishToAnalysis(text, activeConfig);
      if (seq !== requestSeq.current) return;
      setAnalysis(result.analysis); setProvider(result.provider); setActiveChunkId(result.analysis.chunks[0]?.id ?? null);
      const reward = actions.recordSentence(result.analysis.en);
      toast(`拆解完成 · +${reward.xp} XP`, 'success');
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (caught) {
      if (seq !== requestSeq.current) return;
      const message = caught instanceof EngineError ? caught.message : caught instanceof Error ? caught.message : '这次没有拆成功，再试一次。';
      setError(message);
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [actions, toast]);

  useEffect(() => {
    const draft = initialDraft.current;
    if (!draft) return;
    actions.setLabDraft(null);
    const timer = window.setTimeout(() => { void runAnalysis(draft.mode, draft.text, config); }, 60);
    return () => window.clearTimeout(timer);
    // 仅在进入页面时消费一次草稿
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => { requestSeq.current += 1; }, []);

  const switchMode = (next: 'zh' | 'en') => {
    if (next === mode) return;
    requestSeq.current += 1;
    setMode(next); setAnalysis(null); setError(null); setLoading(false); setActiveChunkId(null); setSelectedWord(null);
  };

  const handleSubmit = () => {
    const text = currentInput.trim();
    if (!text) { setError(mode === 'zh' ? '先写一句中文，比如“我想知道你是否能帮我学英语。”' : '先粘贴一个英文句子。'); return; }
    if (text.length > limit) { setError(`先控制在 ${limit} 个字符以内，句子短一点更好拆。`); return; }
    void runAnalysis(mode, text, config);
  };

  const useExample = (id: string) => {
    const example = curatedSentences.find((item) => item.id === id);
    if (!example) return;
    if (mode === 'zh') setZhInput(example.zh); else setEnInput(example.en);
    setError(null);
  };

  const speakText = (text: string, rate = 0.92) => {
    if (!speechSynthesisSupported()) { toast('这个浏览器没有语音朗读，换用 Chrome / Edge 试试。'); return; }
    const ok = speak(text, { accent: state.profile.accent, rate: Math.min(1.1, rate * Math.max(0.7, state.profile.speechRate)) });
    if (!ok) toast('语音朗读没有启动，再点一次试试。');
  };

  const pickChunk = (id: string, scroll = false) => {
    setActiveChunkId((current) => (current === id ? (scroll ? null : current) : id));
    setSelectedWord(null);
    if (scroll) window.setTimeout(() => document.getElementById(`chunk-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };

  const toggleBookmark = () => {
    if (!analysis) return;
    const added = actions.toggleBookmark(analysis.en);
    toast(added ? '已收藏到「我的 · 收藏句子」' : '已取消收藏');
  };

  const openVoice = () => {
    if (!analysis) return;
    actions.setVoiceDraft({ en: analysis.en, zh: analysis.zh || undefined });
    navigate('/voice');
  };

  const openEngineSheet = () => { setEditConfig({ ...config }); setEngineError(null); setEngineOpen(true); };

  const saveEngine = () => {
    const next = { ...editConfig };
    if (next.engine === 'ai' && (!next.aiBaseUrl.trim() || !next.aiModel.trim())) { setEngineError('使用 AI 引擎前，请填写接口地址（Base URL）和模型名。'); return; }
    if (next.engine === 'libre' && !next.libreUrl.trim()) { setEngineError('使用 LibreTranslate 前，请填写服务地址。'); return; }
    saveEngineConfig(next); setConfig(next); setEngineOpen(false); toast(`已切换到${engineLabel(next)}`, 'success');
  };

  const isBookmarked = Boolean(analysis && state.bookmarks.includes(analysis.en));
  const showProvider = Boolean(analysis && provider && provider !== sourceLabel(analysis.source) && provider !== '人工精讲示例' && provider !== '离线拆句引擎' && provider !== '离线快拆');
  const examples = EXAMPLE_IDS.map((id) => curatedSentences.find((item) => item.id === id)).filter((item): item is (typeof curatedSentences)[number] => Boolean(item));
  const reading = state.xp >= 0;

  return (
    <div className="lab-page page-pad page-enter">
      <header className="lab-head">
        <div><p className="eyebrow"><Sparkles size={13} /> SENTENCE LAB · {getCharacterShortName(state.profile.characterNames, 'zhixia')}的拆句笔记</p><h1>拆句台</h1><p className="lab-lead">翻译只是第一步。把句子拆开，才知道它为什么这样写。</p></div>
        <button type="button" className="engine-pill" onClick={openEngineSheet} aria-label={`当前引擎：${engineLabel(config)}，点击切换`}><Settings2 size={15} /><span>{engineLabel(config)}</span><ChevronDown size={14} /></button>
      </header>

      <div className="mode-switch" role="tablist" aria-label="输入模式">
        <button type="button" role="tab" aria-selected={mode === 'zh'} className={mode === 'zh' ? 'active' : ''} onClick={() => switchMode('zh')}><Languages size={17} /> 中译英 + 拆解</button>
        <button type="button" role="tab" aria-selected={mode === 'en'} className={mode === 'en' ? 'active' : ''} onClick={() => switchMode('en')}><ScanText size={17} /> 拆英文原句</button>
      </div>

      <section className="lab-input-card">
        <div className="lab-input-top"><label htmlFor="lab-input">{mode === 'zh' ? '把想说的中文写在这里' : '把要拆的英文句子粘在这里'}</label><span className={`char-count ${currentInput.length > limit ? 'over' : ''}`}>{currentInput.length}/{limit}</span></div>
        <textarea id="lab-input" className="lab-textarea" value={currentInput} onChange={(event) => { if (mode === 'zh') setZhInput(event.target.value); else setEnInput(event.target.value); setError(null); }} maxLength={limit + 30} rows={mode === 'zh' ? 3 : 4} placeholder={mode === 'zh' ? '例如：我想知道你是否能帮我学英语。' : '例如：I wonder if you could help me learn English.'} spellCheck={false} />
        <div className="example-strip" aria-label="试试这些例子">
          <span className="example-strip-label">没灵感？试一个</span>
          <div className="example-chips">
            {examples.map((example) => (
              <button type="button" key={example.id} className="example-chip" onClick={() => useExample(example.id)} title={mode === 'zh' ? example.zh : example.en}>
                <span>{EXAMPLE_LABELS[example.id]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="lab-submit-row">
          <button type="button" className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={loading || !currentInput.trim()}>
            {loading ? <><LoaderCircle size={19} className="spin" /> 正在拆…</> : <>{mode === 'zh' ? '翻译并拆解' : '开始拆句'} <ArrowRight size={19} /></>}
          </button>
          <span className="lab-engine-note">{mode === 'zh' && config.engine !== 'ai' ? '翻译需联网 · 拆句可在本地完成' : config.engine === 'ai' ? '会发送给你配置的 AI 接口' : '完全在本地离线完成'}</span>
        </div>
        {error ? (
          <div className="lab-error" role="alert"><AlertTriangle size={18} /><div><strong>这次没拆成</strong><p>{error}</p><div className="lab-error-actions"><button type="button" onClick={handleSubmit}>再试一次</button>{config.engine !== 'free' ? <button type="button" onClick={() => { const next = { ...config, engine: 'free' as EngineId }; setConfig(next); saveEngineConfig(next); toast('已切回免费公共翻译'); }}>切回免费翻译</button> : null}</div></div></div>
        ) : null}
      </section>

      {loading ? (
        <div className="lab-loading" aria-live="polite"><LoaderCircle size={20} className="spin" /><span>{loadingLabel}</span><div className="skeleton-line wide" /><div className="skeleton-line" /><div className="skeleton-line short" /></div>
      ) : null}

      {!analysis && !loading ? (
        <section className="lab-how">
          <div className="lab-how-step"><span>01</span><strong>翻成英文</strong><p>中文进，地道英文出。免费公共翻译或你的 AI 引擎。</p></div>
          <div className="lab-how-arrow" aria-hidden="true">→</div>
          <div className="lab-how-step"><span>02</span><strong>切成语块</strong><p>颜色块标出主语、谓语、从句、介词短语……</p></div>
          <div className="lab-how-arrow" aria-hidden="true">→</div>
          <div className="lab-how-step"><span>03</span><strong>点开精讲</strong><p>点任意语块或单词，看含义、发音和用法。</p></div>
        </section>
      ) : null}

      {analysis && !loading ? (
        <div className="lab-result" ref={resultRef}>
          <div className="result-meta-row">
            <span className={`source-badge source-${analysis.source}`}><Sparkles size={13} /> {sourceLabel(analysis.source)}</span>
            {showProvider ? <span className="provider-note">{provider}</span> : null}
            <button type="button" className={`icon-btn result-bookmark ${isBookmarked ? 'active' : ''}`} onClick={toggleBookmark} aria-label={isBookmarked ? '取消收藏' : '收藏这句话'} aria-pressed={isBookmarked}>{isBookmarked ? <BookmarkCheck size={19} /> : <Bookmark size={19} />}</button>
            <button type="button" className="icon-btn" onClick={() => speakText(analysis.en)} aria-label="朗读整句"><Volume2 size={19} /></button>
          </div>

          <section className="result-sentence-card">
            {analysis.zh ? <p className="result-zh"><span>原句</span>{analysis.zh}</p> : null}
            <div className="chunk-sentence" aria-label="可点击语块查看精讲">
              {displayChunks.map((chunk) => (
                <button type="button" key={chunk.id} className={`chunk-token tone-${roleTone(chunk.role)} ${activeChunkId === chunk.id ? 'active' : ''}`} onClick={() => pickChunk(chunk.id, true)} aria-pressed={activeChunkId === chunk.id}>{chunk.text}</button>
              ))}
            </div>
            <p className="sentence-hint"><span className="hint-dot" /> 点任意彩色语块，下面就会展开它的精讲。</p>
            <div className="structure-box"><span>主干速览</span><p>{analysis.structure}</p></div>
          </section>

          <section className="chunk-detail-section">
            <div className="section-head"><div><p className="eyebrow">CHUNK BY CHUNK</p><h2>逐块精讲</h2></div><span className="section-aside">{displayChunks.length} 个语块</span></div>
            <div className="chunk-cards">
              {displayChunks.map((chunk, index) => {
                const open = activeChunkId === chunk.id;
                return (
                  <article key={chunk.id} id={`chunk-${chunk.id}`} className={`chunk-card tone-${roleTone(chunk.role)} ${open ? 'open' : ''}`}>
                    <button type="button" className="chunk-card-head" onClick={() => pickChunk(chunk.id)} aria-expanded={open}>
                      <span className="chunk-index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="chunk-head-copy"><span className="chunk-role">{chunk.role}</span><strong>{chunk.text}</strong><em>{chunk.meaning}</em></span>
                      <span className="chunk-expand">{open ? <ChevronUp size={19} /> : <ChevronDown size={19} />}</span>
                    </button>
                    {open ? (
                      <div className="chunk-card-body">
                        <div className="chunk-sound-row"><button type="button" className="mini-sound" onClick={() => speakText(chunk.text, 0.84)}><Volume2 size={15} /> 听这个语块</button>{chunk.phonetic ? <span className="chunk-phonetic">/{chunk.phonetic}/</span> : null}</div>
                        <p className="chunk-note">{chunk.note}</p>
                        {chunk.words && chunk.words.length > 0 ? (
                          <div className="word-area">
                            <span className="word-area-label">逐词小卡 · 点单词看释义</span>
                            <div className="word-chips">
                              {chunk.words.map((word, wordIndex) => {
                                const active = selectedWord?.word === word.word && selectedWord?.posLabel === word.posLabel && wordIndex >= 0;
                                return <button type="button" key={`${word.word}-${wordIndex}`} className={`word-chip ${word.known ? 'known' : 'unknown'} ${selectedWord?.word === word.word ? 'active' : ''}`} onClick={() => setSelectedWord(selectedWord?.word === word.word ? null : word)}>{word.word}<small>{word.zh ? word.zh.split(/[；;，,]/)[0].slice(0, 5) : '未收录'}</small></button>;
                              })}
                            </div>
                            {selectedWord ? (
                              <div className="word-detail">
                                <div className="word-detail-main"><strong>{selectedWord.word}</strong>{selectedWord.phonetic ? <span>/{selectedWord.phonetic}/</span> : null}<em>{selectedWord.posLabel}</em></div>
                                <p>{selectedWord.zh ?? '本地词库暂未收录这个词。可以先听发音、把整块意思记住，再把它加入生词本。'}{selectedWord.lemma && selectedWord.lemma !== selectedWord.word.toLowerCase() ? <small> · 原形 {selectedWord.lemma}</small> : null}</p>
                                <div className="word-actions"><button type="button" className="mini-btn" onClick={() => speakText(selectedWord.word, 0.8)}><Volume2 size={14} /> 听发音</button>{state.vocab.some((item) => item.word.toLowerCase() === selectedWord.word.toLowerCase()) ? <span className="word-saved"><Check size={14} /> 已在生词本</span> : <button type="button" className="mini-btn" onClick={() => { actions.addVocab(selectedWord.word, selectedWord.zh ?? '待补充', selectedWord.phonetic); toast(`「${selectedWord.word}」已加入生词本`, 'success'); }}><Bookmark size={14} /> 加入生词本</button>}</div>
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>

          {analysis.translateNote ? (
            <section className="translate-note"><div className="translate-note-icon"><Lightbulb size={18} /></div><div><span>表达 / 翻译小贴士</span><p>{analysis.translateNote}</p></div></section>
          ) : null}

          {analysis.notes.length > 0 ? (
            <section className="grammar-notes-section">
              <div className="section-head"><div><p className="eyebrow">GRAMMAR NOTES</p><h2>语法点拨</h2></div><span className="section-aside">{analysis.notes.length} 条</span></div>
              <div className="grammar-notes">
                {analysis.notes.map((note, index) => (
                  <article key={`${note.title}-${index}`} className="grammar-note"><span className="note-number">{String(index + 1).padStart(2, '0')}</span><div><h3>{note.title}</h3><p>{note.body}</p></div></article>
                ))}
              </div>
            </section>
          ) : null}

          {analysis.source === 'ai' ? <p className="ai-caveat"><Info size={14} /> AI 讲解由模型生成，可能有个别不准确之处。请对照英文原句和老师课堂笔记。</p> : null}

          <section className="lab-next">
            <button type="button" className="btn btn-primary btn-wide" onClick={openVoice}><Mic size={18} /> 去对戏间，把这句读出来 <ArrowRight size={17} /></button>
            <button type="button" className="btn btn-ghost btn-wide" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }}><ScanText size={17} /> 再拆一句</button>
          </section>
        </div>
      ) : null}

      <p className="fineprint center lab-fineprint">拆句内容仅供学习参考 · 免费公共翻译由 MyMemory 提供，额度有限</p>

      {engineOpen ? createPortal(
        <div className="engine-layer" role="presentation">
          <button className="sheet-backdrop" aria-label="关闭引擎设置" onClick={() => setEngineOpen(false)} />
          <section className="engine-sheet" role="dialog" aria-modal="true" aria-label="翻译与拆句引擎设置">
            <div className="sheet-handle" />
            <header className="sheet-head"><h2>翻译与拆句引擎</h2><button type="button" className="icon-btn" onClick={() => setEngineOpen(false)} aria-label="关闭"><XMark /></button></header>
            <div className="engine-sheet-body">
              <p className="engine-sheet-lead">默认的免费翻译不需要注册。想要更详细的 AI 讲解，可以接入你信任的 OpenAI 兼容接口。</p>
              {(['free', 'ai', 'libre'] as EngineId[]).map((engine) => (
                <button type="button" key={engine} className={`engine-option ${editConfig.engine === engine ? 'active' : ''}`} onClick={() => { setEditConfig((current) => ({ ...current, engine })); setEngineError(null); }} aria-pressed={editConfig.engine === engine}>
                  <span className="engine-radio">{editConfig.engine === engine ? <Check size={14} /> : null}</span>
                  <span className="engine-option-copy"><strong>{engine === 'free' ? '免费公共翻译 · 默认' : engine === 'ai' ? 'AI 深度拆解 · 可选' : 'LibreTranslate 自建 · 可选'}</strong><small>{engine === 'free' ? 'MyMemory 免注册翻译 + 离线拆句。每日公共额度有限，中文会发送给 MyMemory。' : engine === 'ai' ? '一次完成中译英 + 逐块精讲。可使用本地 Ollama 或有免费额度的在线模型。' : '中文翻译发给你自己的 LibreTranslate 服务；拆句仍由离线引擎完成。'}</small></span>
                </button>
              ))}
              {editConfig.engine === 'ai' ? (
                <div className="engine-fields">
                  <label>接口地址 Base URL<input value={editConfig.aiBaseUrl} onChange={(event) => setEditConfig((current) => ({ ...current, aiBaseUrl: event.target.value }))} placeholder="https://api.example.com/v1" autoComplete="off" spellCheck={false} /></label>
                  <label>模型名 Model<input value={editConfig.aiModel} onChange={(event) => setEditConfig((current) => ({ ...current, aiModel: event.target.value }))} placeholder="例如 llama-3.1-8b-instant" autoComplete="off" spellCheck={false} /></label>
                  <label>API Key（本地模型可留空）<input type="password" value={editConfig.aiKey} onChange={(event) => setEditConfig((current) => ({ ...current, aiKey: event.target.value }))} placeholder="只保存在这台设备" autoComplete="off" /></label>
                  <p className="engine-hint">接口需要支持 OpenAI 的 /chat/completions 格式和浏览器跨域请求。本地 Ollama 需先设置 OLLAMA_ORIGINS。Key 只存在本机 localStorage，不会上传到句点。</p>
                </div>
              ) : null}
              {editConfig.engine === 'libre' ? (
                <div className="engine-fields">
                  <label>LibreTranslate 服务地址<input value={editConfig.libreUrl} onChange={(event) => setEditConfig((current) => ({ ...current, libreUrl: event.target.value }))} placeholder="https://你的服务地址" autoComplete="off" spellCheck={false} /></label>
                  <label>API Key（如果服务开启）<input type="password" value={editConfig.libreKey} onChange={(event) => setEditConfig((current) => ({ ...current, libreKey: event.target.value }))} placeholder="可留空" autoComplete="off" /></label>
                  <p className="engine-hint">LibreTranslate 服务本身需允许浏览器跨域访问。公共实例的可用性和限额不归句点控制。</p>
                </div>
              ) : null}
              {engineError ? <p className="engine-error" role="alert"><AlertTriangle size={15} /> {engineError}</p> : null}
              <div className="engine-actions"><button type="button" className="btn btn-primary btn-wide" onClick={saveEngine}>保存并使用</button><button type="button" className="text-link" onClick={() => setEngineOpen(false)}>先不换</button></div>
            </div>
          </section>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}

function XMark() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>;
}
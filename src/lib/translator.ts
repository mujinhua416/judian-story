import type { ChunkRole, GrammarNote, SentenceAnalysis, SentenceChunk } from '../types';
import { analyzeLocalSentence } from './analyzer';
import { findCuratedByEn, findCuratedByZh } from '../data/sentenceExamples';

export type EngineId = 'free' | 'libre' | 'ai';

export interface EngineConfig {
  engine: EngineId;
  libreUrl: string;
  libreKey: string;
  aiBaseUrl: string;
  aiModel: string;
  aiKey: string;
}

export const ENGINE_STORAGE_KEY = 'judian.engine.v1';

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  engine: 'free',
  libreUrl: '',
  libreKey: '',
  aiBaseUrl: '',
  aiModel: '',
  aiKey: '',
};

export function loadEngineConfig(): EngineConfig {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_ENGINE_CONFIG };
    const raw = window.localStorage.getItem(ENGINE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ENGINE_CONFIG };
    const parsed = JSON.parse(raw) as Partial<EngineConfig>;
    return {
      engine: parsed.engine === 'ai' || parsed.engine === 'libre' ? parsed.engine : 'free',
      libreUrl: String(parsed.libreUrl ?? ''),
      libreKey: String(parsed.libreKey ?? ''),
      aiBaseUrl: String(parsed.aiBaseUrl ?? ''),
      aiModel: String(parsed.aiModel ?? ''),
      aiKey: String(parsed.aiKey ?? ''),
    };
  } catch {
    return { ...DEFAULT_ENGINE_CONFIG };
  }
}

export function saveEngineConfig(config: EngineConfig): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(ENGINE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    /* localStorage 不可用时，配置仅在当前页面的 state 中有效 */
  }
}

export class EngineError extends Error {
  code: 'network' | 'quota' | 'config' | 'invalid' | 'server';
  constructor(code: EngineError['code'], message: string) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
  }
}

function decodeEntities(input: string): string {
  const named: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  return input
    .replace(/&#(x?[0-9a-f]+);/gi, (_, code: string) => {
      const value = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : parseInt(code, 10);
      return Number.isFinite(value) ? String.fromCodePoint(value) : '';
    })
    .replace(/&(amp|quot|apos|lt|gt|nbsp);/g, (_, name: string) => named[name] ?? '');
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 25000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw new EngineError('network', '请求超时了，检查网络后再试一次。');
    throw new EngineError('network', '连不上翻译服务。检查网络，或在设置里换一个翻译引擎。');
  } finally {
    clearTimeout(timer);
  }
}

async function translateFree(text: string): Promise<{ en: string; quality?: number }> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=zh-CN|en`;
  const response = await fetchWithTimeout(url);
  if (!response.ok) throw new EngineError('server', `免费翻译服务暂时不可用（${response.status}）。稍后再试，或在设置里换一个引擎。`);
  let data: { responseData?: { translatedText?: string; match?: number }; responseStatus?: number | string; quotaFinished?: boolean; responseDetails?: string };
  try { data = await response.json(); } catch { throw new EngineError('invalid', '翻译服务返回了看不懂的内容，稍后再试。'); }
  const translated = decodeEntities(String(data.responseData?.translatedText ?? '')).trim();
  if (data.quotaFinished || /MYMEMORY WARNING|QUOTA/i.test(translated)) {
    throw new EngineError('quota', '今天的免费公共翻译额度用完了。明天再来，或在设置里接入自己的免费 AI / 自建 LibreTranslate。');
  }
  const status = Number(data.responseStatus ?? 200);
  if (status !== 200 || !translated) throw new EngineError('server', '免费翻译没有给出结果。换一句话试试，或在设置里换一个引擎。');
  if (/QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(translated)) throw new EngineError('invalid', '这句话对公共翻译有点长，先缩短到 120 字以内。');
  return { en: translated.replace(/\s+/g, ' ').trim(), quality: typeof data.responseData?.match === 'number' ? data.responseData.match : undefined };
}

async function translateLibre(text: string, config: EngineConfig): Promise<{ en: string }> {
  if (!config.libreUrl.trim()) throw new EngineError('config', '还没有填写 LibreTranslate 服务地址。到设置里补上地址，或切换回免费翻译。');
  const endpoint = `${config.libreUrl.trim().replace(/\/$/, '')}/translate`;
  const response = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: text, source: 'zh', target: 'en', format: 'text', ...(config.libreKey.trim() ? { api_key: config.libreKey.trim() } : {}) }),
  });
  if (!response.ok) throw new EngineError('server', `LibreTranslate 返回 ${response.status}。检查服务地址、API Key 和跨域设置。`);
  const data = await response.json().catch(() => null) as { translatedText?: string; error?: string } | null;
  if (!data?.translatedText) throw new EngineError('invalid', data?.error ? `LibreTranslate：${data.error}` : 'LibreTranslate 没有返回译文。');
  return { en: decodeEntities(data.translatedText).trim() };
}

function chatEndpoint(base: string): string {
  const trimmed = base.trim().replace(/\/$/, '');
  return trimmed.endsWith('/chat/completions') ? trimmed : `${trimmed}/chat/completions`;
}

async function chatCompletion(config: EngineConfig, messages: { role: 'system' | 'user' | 'assistant'; content: string }[]): Promise<string> {
  if (!config.aiBaseUrl.trim() || !config.aiModel.trim()) throw new EngineError('config', 'AI 引擎还没配置好。到设置里填写接口地址和模型名，或先切换回免费翻译。');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.aiKey.trim()) headers.Authorization = `Bearer ${config.aiKey.trim()}`;
  const response = await fetchWithTimeout(chatEndpoint(config.aiBaseUrl), {
    method: 'POST',
    headers,
    body: JSON.stringify({ model: config.aiModel.trim(), temperature: 0.2, messages, stream: false }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    if (response.status === 401 || response.status === 403) throw new EngineError('config', 'AI 接口拒绝了请求（401/403）。检查 API Key 和模型权限。');
    if (response.status === 404) throw new EngineError('config', '找不到 AI 接口或模型（404）。检查 Base URL 是否包含 /v1，模型名是否正确。');
    throw new EngineError('server', `AI 接口返回 ${response.status}${detail ? `：${detail.slice(0, 140)}` : ''}`);
  }
  const data = await response.json().catch(() => null) as { choices?: { message?: { content?: string } }[]; error?: { message?: string } } | null;
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new EngineError('invalid', data?.error?.message ? `AI 返回错误：${data.error.message}` : 'AI 没有返回内容，换个模型或稍后再试。');
  return content;
}

const ROLE_LIST: ChunkRole[] = ['主语', '谓语', '系动词', '宾语', '表语', '定语', '状语', '补语', '连接词', '引导词', '从句', '介词短语', '不定式', '动名词', '分词', '固定搭配', '独立成分', '主谓', '谓语+宾语', '谓语+表语', '名词短语', '其他'];

const ANALYSIS_FORMAT = [
  '{',
  '  "en": "英文句子",',
  '  "structure": "一句话中文主干说明",',
  '  "translateNote": "翻译/表达上的要点，1-2 句",',
  '  "chunks": [{ "text": "英文原句中的连续原文片段", "role": "主语|谓语|宾语|表语|定语|状语|从句|引导词|介词短语|不定式|动名词|补语|其他等", "phonetic": "可选 IPA", "meaning": "中文意思", "note": "这个词块在句中的作用、语法或搭配，具体且适合高中生" }],',
  '  "notes": [{ "title": "知识点标题", "body": "中文讲解" }]',
  '}',
].join('\n');

function promptForAnalysis(source: 'zh' | 'en', text: string): string {
  return [
    '你是给中国高中生讲解英语的资深老师。讲解要准确、具体、鼓励式，用简体中文。',
    source === 'zh' ? '先把用户的中文翻译成自然、适合高中书面表达的英文，再逐块拆解。' : '用户给的是英文原句，请直接逐块拆解。',
    '要求：1) chunks 按原句顺序完整覆盖英文句子，text 必须是原句里的连续原文片段（保留标点），不要遗漏或改写；2) 语块数量 4-9 个，语法角色用给定标签；3) 每个 note 讲清它在句中的成分、语法或搭配；4) notes 给 2-4 条高中生能直接用的规则、易错点或翻译技巧；5) 英语必须地道、语法正确。',
    '可用 role：' + ROLE_LIST.join('、'),
    '只输出一个合法 JSON 对象，不要 Markdown 代码块，不要额外说明。格式：',
    ANALYSIS_FORMAT,
    source === 'zh' ? `中文原句：${text}` : (text.startsWith('{') ? text : `英文原句：${text}`),
  ].join('\n');
}

function extractJson(content: string): unknown {
  const stripped = content.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start < 0 || end <= start) throw new EngineError('invalid', 'AI 的返回不是 JSON，无法展示拆句。再试一次，或换一个模型。');
  try { return JSON.parse(stripped.slice(start, end + 1)); } catch { throw new EngineError('invalid', 'AI 返回的 JSON 有语法问题，再试一次，或换一个模型。'); }
}

function normalizeAiAnalysis(raw: unknown, fallback: { zh: string; en: string }): SentenceAnalysis {
  if (!raw || typeof raw !== 'object') throw new EngineError('invalid', 'AI 返回的结构不对，再试一次试试。');
  const value = raw as Record<string, unknown>;
  const en = typeof value.en === 'string' && value.en.trim() ? value.en.trim() : fallback.en;
  const rawChunks = Array.isArray(value.chunks) ? value.chunks : [];
  if (!Array.isArray(rawChunks) || rawChunks.length === 0) throw new EngineError('invalid', 'AI 没有返回语块（chunks），再试一次。');
  const chunks: SentenceChunk[] = rawChunks.slice(0, 12).map((item, index) => {
    const chunk = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const roleValue = String(chunk.role ?? '其他');
    const role = (ROLE_LIST.includes(roleValue as ChunkRole) ? roleValue : '其他') as ChunkRole;
    return {
      id: `ai-c${index + 1}`,
      text: String(chunk.text ?? '').trim(),
      role,
      phonetic: typeof chunk.phonetic === 'string' && chunk.phonetic.trim() ? chunk.phonetic.trim() : undefined,
      meaning: String(chunk.meaning ?? '').trim() || '（AI 未给释义）',
      note: String(chunk.note ?? '').trim() || '点开单词卡听发音，或再让 AI 讲详细一点。',
    };
  }).filter((chunk) => chunk.text.length > 0);
  if (chunks.length === 0) throw new EngineError('invalid', 'AI 返回了空语块，再试一次。');
  const notesValue = Array.isArray(value.notes) ? value.notes : [];
  const notes: GrammarNote[] = notesValue.slice(0, 6).map((item) => {
    const note = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return { title: String(note.title ?? '知识点').trim(), body: String(note.body ?? '').trim() };
  }).filter((note) => note.body);
  return {
    source: 'ai',
    zh: fallback.zh,
    en,
    chunks,
    structure: String(value.structure ?? '').trim() || 'AI 没有给出主干说明，可以点开语块逐个理解。',
    notes,
    translateNote: typeof value.translateNote === 'string' && value.translateNote.trim() ? value.translateNote.trim() : undefined,
  };
}

export interface TranslateResult {
  en: string;
  provider: string;
  quality?: number;
}

export function engineLabel(config: EngineConfig): string {
  if (config.engine === 'ai') return config.aiModel.trim() ? `AI · ${config.aiModel.trim()}` : 'AI 深度拆解';
  if (config.engine === 'libre') return 'LibreTranslate';
  return '免费公共翻译';
}

/** 仅翻译（免费 / LibreTranslate 使用）。AI 引擎走 translateAndAnalyzeWithAi。 */
export async function translateZhToEn(text: string, config: EngineConfig): Promise<TranslateResult> {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) throw new EngineError('invalid', '先输入一句中文。');
  if (clean.length > 120) throw new EngineError('invalid', '先缩短到 120 个汉字以内，翻译会更准。');
  if (!/[\u4e00-\u9fff]/.test(clean)) throw new EngineError('invalid', '没有识别到中文，请切换到「拆英文原句」。');
  if (config.engine === 'libre') {
    const result = await translateLibre(clean, config);
    return { ...result, provider: engineLabel(config) };
  }
  const result = await translateFree(clean);
  return { en: result.en, quality: result.quality, provider: 'MyMemory 免费公共翻译' };
}

/** 中文 → 英文 + 深度拆解（需要配置 OpenAI 兼容接口）。 */
export async function translateAndAnalyzeWithAi(text: string, config: EngineConfig): Promise<SentenceAnalysis> {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) throw new EngineError('invalid', '先输入一句中文。');
  if (clean.length > 300) throw new EngineError('invalid', '先缩短到 300 字以内。');
  const content = await chatCompletion(config, [
    { role: 'system', content: '你只返回严格的 JSON，不输出 Markdown。' },
    { role: 'user', content: promptForAnalysis('zh', clean) },
  ]);
  const raw = extractJson(content) as Record<string, unknown>;
  return normalizeAiAnalysis(raw, { zh: clean, en: String(raw.en ?? '').trim() });
}

export async function analyzeEnglishWithAi(english: string, zh: string, config: EngineConfig): Promise<SentenceAnalysis> {
  const clean = english.replace(/\s+/g, ' ').trim();
  if (!clean) throw new EngineError('invalid', '先输入一个英文句子。');
  if (clean.length > 360) throw new EngineError('invalid', '先分句，控制到 360 个字符以内。');
  const content = await chatCompletion(config, [
    { role: 'system', content: '你只返回严格的 JSON，不输出 Markdown。' },
    { role: 'user', content: promptForAnalysis('en', JSON.stringify({ zh, en: clean })) },
  ]);
  const raw = extractJson(content) as Record<string, unknown>;
  return normalizeAiAnalysis(raw, { zh, en: clean });
}

/** 中文模式入口：AI 引擎一次完成翻译+拆解；免费 / 自建引擎则先翻译再离线拆句。例子优先命中人工精讲。 */
export async function runChineseToAnalysis(text: string, config: EngineConfig): Promise<{ analysis: SentenceAnalysis; provider: string; quality?: number }> {
  const curated = findCuratedByZh(text);
  if (curated) return { analysis: { ...curated, source: 'curated' }, provider: '人工精讲示例' };
  if (config.engine === 'ai') {
    const analysis = await translateAndAnalyzeWithAi(text, config);
    return { analysis, provider: engineLabel(config) };
  }
  const translated = await translateZhToEn(text, config);
  const curatedEn = findCuratedByEn(translated.en);
  if (curatedEn) return { analysis: { ...curatedEn, source: 'curated', zh: text }, provider: translated.provider, quality: translated.quality };
  return { analysis: analyzeLocalSentence(translated.en, text), provider: translated.provider, quality: translated.quality };
}

/** 英文模式入口：AI 引擎走 AI 深度拆解，免费引擎走离线拆句。 */
export async function runEnglishToAnalysis(english: string, config: EngineConfig): Promise<{ analysis: SentenceAnalysis; provider: string }> {
  const curated = findCuratedByEn(english);
  if (curated) return { analysis: { ...curated, source: 'curated' }, provider: '人工精讲示例' };
  if (config.engine === 'ai') {
    return { analysis: await analyzeEnglishWithAi(english, '', config), provider: engineLabel(config) };
  }
  return { analysis: analyzeLocalSentence(english, ''), provider: '离线拆句引擎' };
}

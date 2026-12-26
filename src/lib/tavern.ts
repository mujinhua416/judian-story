import type { BondCharacterId } from '../types';
import type { VoiceRole } from './voiceLab';

export type TavernLevel = 'A2' | 'B1' | 'B2';
export type TavernMode = 'ai' | 'script';

export interface TavernCharacter {
  id: string;
  /** 内置伙伴保留 BondCharacterId，自定义角色为 undefined */
  builtin?: BondCharacterId;
  name: string;
  identity: string;
  persona: string;
  greeting: string;
  greetingZh: string;
  level: TavernLevel;
  voiceRole: VoiceRole;
  /** data URL：完整立绘 / 圆形头像（自定义角色） */
  portrait?: string;
  avatar?: string;
  starters: string[];
}

export interface TavernMessage {
  id: string;
  role: 'user' | 'assistant';
  en: string;
  zh?: string;
  feedback?: string;
  suggestions?: string[];
  reward?: { xp: number; bond: number };
  ts: number;
}

export interface TavernStored {
  characters: TavernCharacter[];
  histories: Record<string, TavernMessage[]>;
  activeId: string;
}

export const TAVERN_STORAGE_KEY = 'judian.tavern.v1';
export const MAX_TAVERN_HISTORY = 24;

const IMAGE_PREFIX = 'data:image/';
const VALID_VOICE_ROLES: VoiceRole[] = ['zhixia', 'yuan', 'suyao', 'player'];
const VALID_LEVELS: TavernLevel[] = ['A2', 'B1', 'B2'];

function sanitizeImage(value: unknown): string | undefined {
  return typeof value === 'string' && value.startsWith(IMAGE_PREFIX) && value.length < 900_000 ? value : undefined;
}

export function sanitizeTavernCharacter(raw: unknown, savedAt = Date.now()): TavernCharacter | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const name = String(input.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 12);
  if (!name) return null;
  const identity = String(input.identity ?? '').replace(/\s+/g, ' ').trim().slice(0, 20) || '酒馆里的新朋友';
  const persona = String(input.persona ?? '').replace(/\s+/g, ' ').trim().slice(0, 500) || '温柔、健谈、对英语学习很有耐心，喜欢和客人聊日常。';
  const greeting = String(input.greeting ?? '').trim().slice(0, 300);
  const greetingZh = String(input.greetingZh ?? '').trim().slice(0, 200);
  const level = VALID_LEVELS.includes(input.level as TavernLevel) ? (input.level as TavernLevel) : 'B1';
  const voiceRole = VALID_VOICE_ROLES.includes(input.voiceRole as VoiceRole) ? (input.voiceRole as VoiceRole) : 'player';
  const allChars = String(input.id ?? '').startsWith('custom-') ? String(input.id).slice(0, 40) : `custom-${savedAt.toString(36)}`;
  return {
    id: allChars,
    name, identity, persona,
    greeting: greeting || 'Hey, you made it. Pull up a chair—what do you want to talk about tonight?',
    greetingZh: greetingZh || (greeting ? '' : '你来了。坐吧——今晚想聊点什么？'),
    level, voiceRole,
    portrait: sanitizeImage(input.portrait),
    avatar: sanitizeImage(input.avatar),
    starters: (Array.isArray(input.starters) ? input.starters : []).map((item) => String(item).slice(0, 140)).filter(Boolean).slice(0, 3),
  };
}

export function sanitizeTavernMessage(raw: unknown): TavernMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const role = input.role === 'user' || input.role === 'assistant' ? input.role : null;
  const en = String(input.en ?? '').trim().slice(0, 3000);
  if (!role || !en) return null;
  const suggestions = (Array.isArray(input.suggestions) ? input.suggestions : []).map((item) => String(item).slice(0, 180)).filter(Boolean).slice(0, 3);
  return {
    id: String(input.id ?? `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`),
    role, en,
    zh: String(input.zh ?? '').slice(0, 1500) || undefined,
    feedback: String(input.feedback ?? '').slice(0, 1200) || undefined,
    suggestions: suggestions.length ? suggestions : undefined,
    reward: input.reward && typeof input.reward === 'object' ? { xp: Number((input.reward as { xp?: number }).xp) || 0, bond: Number((input.reward as { bond?: number }).bond) || 0 } : undefined,
    ts: Number(input.ts) || Date.now(),
  };
}

export function loadTavernStore(): TavernStored {
  const empty: TavernStored = { characters: [], histories: {}, activeId: 'zhixia' };
  try {
    if (typeof window === 'undefined') return empty;
    const raw = window.localStorage.getItem(TAVERN_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<TavernStored>;
    const characters = (Array.isArray(parsed.characters) ? parsed.characters : []).map((item) => sanitizeTavernCharacter(item)).filter((item): item is TavernCharacter => Boolean(item)).slice(0, 20);
    const histories: Record<string, TavernMessage[]> = {};
    if (parsed.histories && typeof parsed.histories === 'object') {
      for (const [key, value] of Object.entries(parsed.histories)) {
        if (!Array.isArray(value)) continue;
        histories[key] = value.map((item) => sanitizeTavernMessage(item)).filter((item): item is TavernMessage => Boolean(item)).slice(-MAX_TAVERN_HISTORY);
      }
    }
    const activeId = typeof parsed.activeId === 'string' && parsed.activeId ? parsed.activeId : 'zhixia';
    return { characters, histories, activeId };
  } catch {
    return empty;
  }
}

export function saveTavernStore(store: TavernStored): boolean {
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(TAVERN_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function newTavernId(prefix = 'custom'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** 预置伙伴的「人物卡」：语气、设定、开场白与建议开场句。 */
export const BUILTIN_TAVERN: Record<BondCharacterId, { identity: string; persona: string; greeting: string; greetingZh: string; starters: string[] }> = {
  zhixia: {
    identity: '英语社社长 · 温柔而认真',
    persona: '英语社社长林知夏。外表从容、认真，有一点外冷内热的小毒舌，其实很照顾人；喜欢书、烘焙与把英文句子读得好听。说话自然、克制、温柔，不油腻，偶尔轻轻逗你一句。',
    greeting: 'You made it. I saved you the seat by the window. So—how was your day?',
    greetingZh: '你来了。窗边的位子给你留着。所以——今天过得怎么样？',
    starters: ['It was a long day, but I am glad to see you.', 'I tried to study English on the bus today.'],
  },
  yuan: {
    identity: '广播站 DJ · 嘴快心热',
    persona: '广播站 DJ 周予安。嘴快、心热、幽默，行动力强，喜欢音乐、骑车和鼓励别人勇敢开口；说话有节奏感，会接梗，偶尔冒出一点俏皮话，但很懂分寸。',
    greeting: 'Hey, you are here! I was just picking songs for tomorrow\'s broadcast. Got a request for me?',
    greetingZh: '嘿，你来了！我正给明天的广播挑歌呢。要不要点一首？',
    starters: ['Surprise me! What song would you play for a rainy evening?', 'I had a pretty good day today. How about you?'],
  },
  suyao: {
    identity: '校刊编辑 · 安静但很会接话',
    persona: '校刊编辑苏遥。安静、敏感、爱读书，观察细致，慢热但有冷幽默；喜欢诗、旧书店和雨声。说话轻柔，句子漂亮但不做作，会给很具体的回应。',
    greeting: 'Oh… you came. I was just reading a poem. Would you like to read a line with me?',
    greetingZh: '啊……你来了。我刚刚在读一首诗。要不要和我一起读一句？',
    starters: ['I would love to. Which poem are you reading?', 'I am not sure I can read it well, but I will try.'],
  },
};

/* ---------------- AI chat ---------------- */

export interface TavernAiConfig { aiBaseUrl: string; aiModel: string; aiKey: string; }

export interface TavernAiReply { reply: string; replyZh: string; feedback: string; suggestions: string[]; }

export class TavernError extends Error {
  constructor(message: string) { super(message); this.name = 'TavernError'; }
}

export function tavernAiReady(config: TavernAiConfig): boolean {
  return Boolean(config.aiBaseUrl.trim() && config.aiModel.trim());
}

function endpoint(base: string): string {
  const trimmed = base.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/chat/completions') ? trimmed : `${trimmed}/chat/completions`;
}

function buildSystemPrompt(character: TavernCharacter): string {
  return [
    `你正在「句点酒馆」里扮演「${character.name}」。身份：${character.identity}。人物设定：${character.persona}`, 
    '这是面向中国高中生的全年龄英语学习聊天。始终保持角色口吻，用自然、温暖、符合人设的英语回复（2–4 句，适合 B1 左右，不要教科书腔）。不涉及露骨、暴力或成人内容。',
    `英文水平参考：${character.level}。用词要让高中生能读懂，但保留一点人设的个性和幽默。`, 
    '',
    '你要回应用户最新发来的消息。请只返回一个 JSON 对象，不要 markdown 代码围栏、不要额外解释，结构如下：',
    '{"reply":"角色说的英文回复（2–4 句）","replyZh":"reply 的简体中文翻译","feedback":"用简体中文给用户最新英文的一句到两句温和反馈：先肯定，再给一个更自然/更地道的说法；如果用户用了中文，就给出英文表达建议，不批评","suggestions":["用户下一句可以说的英文 1","用户下一句可以说的英文 2"]}',
    'suggestions 要短（18 词以内）、自然、能让对话继续；每条都用英文。',
    '无论角色性格如何，feedback 都要保持友善、具体、简短；不要替用户编造经历。',
  ].join('\n');
}

export async function requestTavernReply(input: { character: TavernCharacter; history: TavernMessage[]; message: string; config: TavernAiConfig; signal?: AbortSignal }): Promise<TavernAiReply> {
  const { character, history, message, config, signal } = input;
  if (!tavernAiReady(config)) throw new TavernError('还没有配置 AI 引擎。展开上方的「AI 设置」，填入兼容 OpenAI 的接口地址与模型名即可开始。');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.aiKey.trim()) headers.Authorization = `Bearer ${config.aiKey.trim()}`;
  const prior = history.slice(-12).map((item) => ({ role: item.role === 'assistant' ? 'assistant' as const : 'user' as const, content: item.en }));
  const messages = [
    { role: 'system' as const, content: buildSystemPrompt(character) },
    { role: 'assistant' as const, content: character.greeting },
    ...prior,
    { role: 'user' as const, content: message },
  ];
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), 90_000);
  let response: Response;
  try {
    response = await fetch(endpoint(config.aiBaseUrl), {
      method: 'POST', headers, signal: controller.signal,
      body: JSON.stringify({ model: config.aiModel.trim(), temperature: 0.85, max_tokens: 700, stream: false, messages }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted) throw new TavernError('AI 回复超时了（90 秒）。检查网络或换一个响应更快的模型。');
    throw new TavernError('连不上 AI 服务。检查接口地址、网络和跨域（CORS）设置。');
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 240);
    throw new TavernError(`AI 服务返回 ${response.status}${detail ? `：${detail}` : ''}`);
  }
  let data: { choices?: { message?: { content?: string } }[] } | null = null;
  try { data = await response.json(); } catch { /* fall through */ }
  const raw = data?.choices?.[0]?.message?.content;
  if (typeof raw !== 'string' || !raw.trim()) throw new TavernError('AI 没有返回内容。检查模型名和服务日志后再试。');
  return parseTavernReply(raw);
}

export function parseTavernReply(raw: string): TavernAiReply {
  const original = raw.trim();
  const cleaned = original.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  let parsed: Record<string, unknown> | null = null;
  try { parsed = JSON.parse(cleaned) as Record<string, unknown>; } catch {
    const start = cleaned.indexOf('{'); const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) { try { parsed = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>; } catch { /* ignore */ } }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { reply: cleaned || original, replyZh: '', feedback: '', suggestions: [] };
  }
  const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
  if (!reply) return { reply: cleaned, replyZh: '', feedback: '', suggestions: [] };
  const suggestions = (Array.isArray(parsed.suggestions) ? parsed.suggestions : []).map((item) => String(item).trim().slice(0, 160)).filter(Boolean).slice(0, 3);
  return {
    reply: reply.slice(0, 3000),
    replyZh: typeof parsed.replyZh === 'string' ? parsed.replyZh.trim().slice(0, 1500) : '',
    feedback: typeof parsed.feedback === 'string' ? parsed.feedback.trim().slice(0, 1200) : '',
    suggestions,
  };
}

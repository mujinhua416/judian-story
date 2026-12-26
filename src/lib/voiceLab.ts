import type { BondCharacterId } from '../types';

export type VoiceRole = BondCharacterId | 'player';
export type F0Method = 'harvest' | 'rmvpe' | 'crepe' | 'pm';

export const VOICE_ROLES: { id: VoiceRole; name: string; hint: string }[] = [
  { id: 'zhixia', name: '林知夏', hint: '清冷 · 认真' },
  { id: 'yuan', name: '周予安', hint: '明亮 · 少年感' },
  { id: 'suyao', name: '苏遥', hint: '轻柔 · 书卷气' },
  { id: 'player', name: '我的声线', hint: '旁白 / 主角 / 自定义角色' },
];

export interface VoiceRoleSettings {
  /** 上传到 IndexedDB 的参考音频文件名；为空表示这个角色不走自定义声线 */
  refName: string;
  /** RVC-Server 模型目录名；留空则只用 IndexTTS 原声（不转换） */
  rvcModel: string;
}

export interface VoiceLabConfig {
  enabled: boolean;
  indexTtsUrl: string;
  rvcUrl: string;
  apiKey: string;
  f0Method: F0Method;
  pitch: number;
  indexRate: number;
  protect: number;
  roles: Record<VoiceRole, VoiceRoleSettings>;
}

export const VOICE_LAB_STORAGE_KEY = 'judian.voicelab.v1';
export const VOICE_REF_DB = 'judian-voice-refs';
const REF_STORE = 'refs';
const F0_METHODS: F0Method[] = ['harvest', 'rmvpe', 'crepe', 'pm'];

function defaultRoles(): Record<VoiceRole, VoiceRoleSettings> {
  return { zhixia: { refName: '', rvcModel: '' }, yuan: { refName: '', rvcModel: '' }, suyao: { refName: '', rvcModel: '' }, player: { refName: '', rvcModel: '' } };
}

export function defaultVoiceLabConfig(): VoiceLabConfig {
  return { enabled: false, indexTtsUrl: 'http://127.0.0.1:8000', rvcUrl: 'http://127.0.0.1:5050', apiKey: '', f0Method: 'harvest', pitch: 0, indexRate: 0.5, protect: 0.33, roles: defaultRoles() };
}

export type VoiceLabConfigInput = Partial<Omit<VoiceLabConfig, 'roles'>> & { roles?: Partial<Record<VoiceRole, Partial<VoiceRoleSettings>>> };

export function normalizeVoiceLabConfig(input: VoiceLabConfigInput | null | undefined): VoiceLabConfig {
  const base = defaultVoiceLabConfig();
  if (!input || typeof input !== 'object') return base;
  const rawRoles = (input.roles ?? {}) as Partial<Record<VoiceRole, Partial<VoiceRoleSettings>>>;
  const roles = defaultRoles();
  for (const role of Object.keys(roles) as VoiceRole[]) {
    roles[role] = { refName: String(rawRoles[role]?.refName ?? '').slice(0, 120), rvcModel: String(rawRoles[role]?.rvcModel ?? '').trim().slice(0, 80) };
  }
  const pitch = Number(input.pitch);
  const indexRate = Number(input.indexRate);
  const protect = Number(input.protect);
  return {
    enabled: Boolean(input.enabled),
    indexTtsUrl: String(input.indexTtsUrl ?? base.indexTtsUrl).trim().slice(0, 300),
    rvcUrl: String(input.rvcUrl ?? base.rvcUrl).trim().slice(0, 300),
    apiKey: String(input.apiKey ?? '').trim().slice(0, 300),
    f0Method: F0_METHODS.includes(input.f0Method as F0Method) ? (input.f0Method as F0Method) : base.f0Method,
    pitch: Number.isFinite(pitch) ? Math.max(-24, Math.min(24, Math.round(pitch))) : base.pitch,
    indexRate: Number.isFinite(indexRate) ? Math.max(0, Math.min(1, indexRate)) : base.indexRate,
    protect: Number.isFinite(protect) ? Math.max(0, Math.min(1, protect)) : base.protect,
    roles,
  };
}

export function loadVoiceLabConfig(): VoiceLabConfig {
  try {
    if (typeof window === 'undefined') return defaultVoiceLabConfig();
    const raw = window.localStorage.getItem(VOICE_LAB_STORAGE_KEY);
    return raw ? normalizeVoiceLabConfig(JSON.parse(raw) as Partial<VoiceLabConfig>) : defaultVoiceLabConfig();
  } catch {
    return defaultVoiceLabConfig();
  }
}

export function saveVoiceLabConfig(config: VoiceLabConfig): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(VOICE_LAB_STORAGE_KEY, JSON.stringify(normalizeVoiceLabConfig(config)));
  } catch { /* ignore */ }
}

/** 当前配置是否应该接管某个角色的朗读（要求启用、填了 IndexTTS 地址、且该角色有参考音频）。 */
export function isRoleVoiceReady(config: VoiceLabConfig, role: VoiceRole): boolean {
  return Boolean(config.enabled && config.indexTtsUrl.trim() && config.roles[role]?.refName);
}

export function indexTtsEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (/\/api\/v1\/tts$/i.test(trimmed)) return trimmed;
  return `${trimmed}/api/v1/tts`;
}

export function rvcBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

/* ---------------- IndexedDB: 参考音频 ---------------- */

export interface StoredVoiceReference { role: VoiceRole; name: string; type: string; dataUrl: string; }

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('音频读取失败，换一个文件试试。'));
    reader.readAsDataURL(file);
  });
}

function openRefDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('当前环境不支持本机 IndexedDB，无法保存参考音频。')); return; }
    const request = indexedDB.open(VOICE_REF_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(REF_STORE)) db.createObjectStore(REF_STORE, { keyPath: 'role' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('无法打开本机参考音频库。'));
  });
}

export async function saveVoiceReference(role: VoiceRole, file: File): Promise<StoredVoiceReference> {
  const audioLike = file.type.startsWith('audio/') || /\.(wav|mp3|m4a|ogg|webm|flac|aac)$/i.test(file.name);
  if (!audioLike) throw new Error('请选择音频文件（WAV / MP3 / M4A / OGG 等）。');
  if (file.size > 15 * 1024 * 1024) throw new Error('参考音频太大了，请选择 15MB 以内的文件。');
  const dataUrl = await readAsDataUrl(file);
  const record: StoredVoiceReference = { role, name: file.name.slice(0, 120), type: file.type || 'audio/wav', dataUrl };
  const db = await openRefDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(REF_STORE, 'readwrite');
    tx.objectStore(REF_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error('保存参考音频失败，可能是浏览器存储空间不足。'));
  });
  db.close();
  return record;
}

export async function loadVoiceReference(role: VoiceRole): Promise<StoredVoiceReference | null> {
  const db = await openRefDb();
  try {
    return await new Promise<StoredVoiceReference | null>((resolve, reject) => {
      const request = db.transaction(REF_STORE, 'readonly').objectStore(REF_STORE).get(role);
      request.onsuccess = () => resolve((request.result as StoredVoiceReference | undefined) ?? null);
      request.onerror = () => reject(new Error('读取参考音频失败。'));
    });
  } finally {
    db.close();
  }
}

export async function deleteVoiceReference(role: VoiceRole): Promise<void> {
  try {
    const db = await openRefDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(REF_STORE, 'readwrite');
      tx.objectStore(REF_STORE).delete(role);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch { /* ignore */ }
}

/* ---------------- pipeline: IndexTTS2 /api/v1/tts → RVC-Server ---------------- */

export class VoiceLabError extends Error {
  constructor(message: string) { super(message); this.name = 'VoiceLabError'; }
}

function abortError(): DOMException {
  try { return new DOMException('Aborted', 'AbortError'); } catch { return { name: 'AbortError' } as DOMException; }
}

function isAborted(error: unknown, signal?: AbortSignal): boolean {
  return Boolean(signal?.aborted) || (error instanceof DOMException && error.name === 'AbortError') || (typeof error === 'object' && error !== null && (error as { name?: string }).name === 'AbortError');
}

async function blobToBase64(blob: Blob): Promise<string> {
  const dataUrl = await readAsDataUrl(blob);
  const comma = dataUrl.indexOf(',');
  return comma >= 0 ? dataUrl.slice(comma + 1) : '';
}

export interface SynthesizeOptions { role: VoiceRole; text: string; config: VoiceLabConfig; signal?: AbortSignal; onLog?: (line: string) => void; }

/** 走完整链路：IndexTTS 合成参考声线的英文 → （可选）RVC 转成角色音色。返回可直接播放的 object URL。 */
export async function synthesizeVoiceLab({ role, text, config, signal, onLog }: SynthesizeOptions): Promise<string> {
  const cfg = normalizeVoiceLabConfig(config);
  const spoken = text.trim();
  if (!spoken) throw new VoiceLabError('要合成的文本是空的。');
  if (!cfg.indexTtsUrl) throw new VoiceLabError('请先填写 IndexTTS 服务地址。');
  const reference = await loadVoiceReference(role);
  if (!reference) throw new VoiceLabError('这个角色还没有 IndexTTS 参考音频。请先在「角色声线」里上传 5–15 秒的人声样本。');
  if (signal?.aborted) throw abortError();

  onLog?.('IndexTTS · 上传参考音频并合成语音…');
  let referenceBlob: Blob;
  try { referenceBlob = await (await fetch(reference.dataUrl)).blob(); } catch { throw new VoiceLabError('参考音频读取失败，请重新上传。'); }
  const form = new FormData();
  form.append('spk_audio', referenceBlob, reference.name || 'reference.wav');
  form.append('text', spoken);
  const ttsHeaders: Record<string, string> = {};
  if (cfg.apiKey) ttsHeaders.Authorization = `Bearer ${cfg.apiKey}`;
  let ttsResponse: Response;
  try {
    ttsResponse = await fetch(indexTtsEndpoint(cfg.indexTtsUrl), { method: 'POST', headers: ttsHeaders, body: form, signal });
  } catch (error) {
    if (isAborted(error, signal)) throw abortError();
    throw new VoiceLabError('连不上 IndexTTS 服务。检查地址是否能在当前设备访问、服务是否已启动、是否允许跨域（CORS）。');
  }
  if (!ttsResponse.ok) {
    const detail = (await ttsResponse.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 240);
    throw new VoiceLabError(`IndexTTS 返回 ${ttsResponse.status}${detail ? `：${detail}` : ''}`);
  }
  const ttsType = ttsResponse.headers.get('content-type') ?? '';
  if (ttsType.includes('application/json')) {
    const detail = (await ttsResponse.text().catch(() => '')).slice(0, 240);
    throw new VoiceLabError(`IndexTTS 返回了 JSON 而不是音频：${detail}`);
  }
  let audioBlob = await ttsResponse.blob();
  if (audioBlob.size < 500) throw new VoiceLabError('IndexTTS 返回的音频为空，检查参考音频或服务日志。');
  onLog?.(`IndexTTS · 收到音频 ${(audioBlob.size / 1024).toFixed(0)} KB`);

  const model = cfg.roles[role]?.rvcModel.trim() ?? '';
  if (model) {
    if (!cfg.rvcUrl) throw new VoiceLabError('填写了 RVC 模型名，但还没有 RVC 服务地址。');
    const base = rvcBaseUrl(cfg.rvcUrl);
    onLog?.(`RVC · 加载模型 ${model}…`);
    let loadResponse: Response;
    try {
      loadResponse = await fetch(`${base}/models/${encodeURIComponent(model)}`, { method: 'POST', signal });
    } catch (error) {
      if (isAborted(error, signal)) throw abortError();
      throw new VoiceLabError('连不上 RVC 服务。检查地址、端口与跨域（CORS）设置。');
    }
    if (!loadResponse.ok) {
      const detail = (await loadResponse.text().catch(() => '')).slice(0, 160);
      throw new VoiceLabError(`RVC 加载模型失败（${loadResponse.status}）。检查模型名是否在 /models 列表里${detail ? `：${detail}` : ''}`);
    }
    onLog?.('RVC · 设置音高 / 检索率 / 保护参数…');
    try {
      await fetch(`${base}/params`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
        body: JSON.stringify({ params: { f0method: cfg.f0Method, f0up_key: cfg.pitch, index_rate: cfg.indexRate, protect: cfg.protect } }),
      });
    } catch (error) {
      if (isAborted(error, signal)) throw abortError();
      onLog?.('RVC · /params 请求失败，继续尝试直接转换…');
    }
    onLog?.('RVC · 转换音色…');
    const base64 = await blobToBase64(audioBlob);
    let convertResponse: Response;
    try {
      convertResponse = await fetch(`${base}/convert`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audio_data: base64 }), signal });
    } catch (error) {
      if (isAborted(error, signal)) throw abortError();
      throw new VoiceLabError('RVC /convert 请求失败，检查 RVC 服务与跨域设置。');
    }
    if (!convertResponse.ok) {
      const detail = (await convertResponse.text().catch(() => '')).slice(0, 160);
      throw new VoiceLabError(`RVC 转换失败（${convertResponse.status}）${detail ? `：${detail}` : ''}`);
    }
    const convertType = convertResponse.headers.get('content-type') ?? '';
    if (convertType.includes('application/json')) {
      const detail = (await convertResponse.text().catch(() => '')).slice(0, 200);
      throw new VoiceLabError(`RVC 返回了 JSON 而不是音频：${detail}`);
    }
    audioBlob = await convertResponse.blob();
    if (audioBlob.size < 500) throw new VoiceLabError('RVC 返回的音频为空，检查模型 / 索引文件是否匹配。');
    onLog?.(`RVC · 收到转换音频 ${(audioBlob.size / 1024).toFixed(0)} KB`);
  }

  const url = URL.createObjectURL(audioBlob);
  onLog?.('完成 · 点下面的播放器试听');
  return url;
}

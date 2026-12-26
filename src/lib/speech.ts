import type { Accent } from '../types';
import { isRoleVoiceReady, loadVoiceLabConfig, synthesizeVoiceLab, type VoiceRole } from './voiceLab';

export interface SpeakOptions {
  accent?: Accent;
  rate?: number;
  pitch?: number;
  /** 仅角色朗读：传入角色后，如果声线工坊已为该角色配好 RVC / IndexTTS，会用自定义声线 */
  character?: VoiceRole;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

let cachedVoices: SpeechSynthesisVoice[] = [];

/** Android 壳注入的原生语音桥：WebView 没有 Web Speech API 时改走系统 TTS 与 SpeechRecognizer。 */
interface JudianNativeBridge {
  speak(text: string, lang: string, rate: number, pitch: number): string;
  stopTts(): void;
  startSpeech(language: string): number;
  stopSpeech(): void;
  hasNativeShell(): boolean;
}

interface JudianNativeSpeechEvent { session?: number; id?: string; type: string; text?: string; error?: string; }

declare global {
  interface Window {
    JudianNative?: JudianNativeBridge;
    __judianNativeTtsEvent?: (event: JudianNativeSpeechEvent) => void;
    __judianNativeSpeechEvent?: (event: JudianNativeSpeechEvent) => void;
  }
}

function getNativeBridge(): JudianNativeBridge | null {
  if (typeof window === 'undefined') return null;
  const native = window.JudianNative;
  return native && typeof native.speak === 'function' ? native : null;
}

export function isNativeMobileShell(): boolean {
  return getNativeBridge() !== null;
}


function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) cachedVoices = voices;
  return cachedVoices;
}

export function primeSpeechVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => refreshVoices());
}

function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  const voices = refreshVoices();
  const prefix = accent.toLowerCase();
  const exact = voices.filter((voice) => voice.lang.toLowerCase().replace('_', '-') === prefix);
  const pool = exact.length > 0 ? exact : voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix.slice(0, 2)));
  return pool.find((voice) => /natural|premium|enhanced|google|samantha|daniel|serena|aria|guy|jenny/i.test(voice.name)) ?? pool[0];
}

let customVoiceRun = 0;
let customVoiceAbort: AbortController | null = null;
let customVoiceAudio: HTMLAudioElement | null = null;
let customVoiceObjectUrl: string | null = null;

function stopCustomVoicePlayback(): void {
  customVoiceRun += 1;
  try { customVoiceAbort?.abort(); } catch { /* ignore */ }
  customVoiceAbort = null;
  if (customVoiceAudio) { try { customVoiceAudio.pause(); } catch { /* ignore */ } customVoiceAudio = null; }
  if (customVoiceObjectUrl) { try { URL.revokeObjectURL(customVoiceObjectUrl); } catch { /* ignore */ } customVoiceObjectUrl = null; }
}

function startCustomVoicePlayback(text: string, options: SpeakOptions, role: VoiceRole): void {
  stopCustomVoicePlayback();
  const run = customVoiceRun;
  const controller = new AbortController();
  customVoiceAbort = controller;
  let finished = false;
  let started = false;
  const finish = (kind: 'end' | 'error') => {
    if (finished || run !== customVoiceRun) return;
    finished = true;
    if (kind === 'error') options.onError?.(); else options.onEnd?.();
  };
  void (async () => {
    try {
      const url = await synthesizeVoiceLab({ role, text, config: loadVoiceLabConfig(), signal: controller.signal });
      if (run !== customVoiceRun) { URL.revokeObjectURL(url); return; }
      customVoiceObjectUrl = url;
      const audio = new Audio(url);
      customVoiceAudio = audio;
      audio.onplay = () => { if (run === customVoiceRun && !started) { started = true; options.onStart?.(); } };
      audio.onended = () => {
        if (customVoiceAudio === audio) customVoiceAudio = null;
        if (customVoiceObjectUrl === url) customVoiceObjectUrl = null;
        try { URL.revokeObjectURL(url); } catch { /* ignore */ }
        finish('end');
      };
      audio.onerror = () => {
        if (customVoiceAudio === audio) customVoiceAudio = null;
        if (customVoiceObjectUrl === url) customVoiceObjectUrl = null;
        try { URL.revokeObjectURL(url); } catch { /* ignore */ }
        finish('error');
      };
      try { await audio.play(); } catch {
        if (run === customVoiceRun) {
          // 浏览器拦截了自动播放或没有音频输出：退回到内置 TTS，保证用户仍能听到示范。
          customVoiceAbort = null;
          speakBuiltin(text, options);
        }
      }
    } catch (error) {
      if (run !== customVoiceRun) return;
      if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) return;
      console.warn('[声线工坊] 自定义声线合成失败，回退内置朗读：', error);
      customVoiceAbort = null;
      if (run === customVoiceRun) speakBuiltin(text, options);
    }
  })();
}

export function speechSynthesisSupported(): boolean {
  return getNativeBridge() !== null || (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined');
}

/**
 * 朗读英文。若声线工坊已为角色启用 RVC × IndexTTS 自定义声线，优先走自定义音频；
 * 失败时自动回退到内置 TTS。浏览器完全没有语音合成时返回 false，不抛错。
 */
export function speak(text: string, options: SpeakOptions = {}): boolean {
  if (!text.trim()) return false;
  const role = options.character;
  if (role) {
    const config = loadVoiceLabConfig();
    if (isRoleVoiceReady(config, role) && typeof Audio !== 'undefined') {
      stopSpeaking();
      startCustomVoicePlayback(text, options, role);
      return true;
    }
  }
  return speakBuiltin(text, options);
}

/** 内置朗读：Android 原生 TTS / 浏览器语音合成。 */
function speakBuiltin(text: string, options: SpeakOptions = {}): boolean {
  if (!text.trim()) return false;
  const native = getNativeBridge();
  const accent = options.accent ?? 'en-US';
  const nativeRate = options.rate ?? 0.95;
  const nativePitch = options.pitch ?? 1;
  if (native) {
    let activeId: string | null = null;
    let settled = false;
    let startFired = false;
    window.__judianNativeTtsEvent = (event) => {
      if (!event || event.id !== activeId) return;
      if (event.type === 'start') { startFired = true; options.onStart?.(); }
      else if (event.type === 'end') { settled = true; window.__judianNativeTtsEvent = undefined; options.onEnd?.(); }
      else if (event.type === 'error') { settled = true; window.__judianNativeTtsEvent = undefined; options.onError?.(); }
    };
    try {
      activeId = native.speak(text.trim(), accent, nativeRate, nativePitch);
      // Android 系统 TTS 偶尔不回调：留一个宽松的兜底，避免按钮一直停在「朗读中」。
      window.setTimeout(() => {
        if (settled || !activeId) return;
        settled = true;
        window.__judianNativeTtsEvent = undefined;
        if (startFired) options.onEnd?.(); else options.onError?.();
      }, Math.max(4000, Math.round((text.trim().length * 135) / Math.max(0.6, nativeRate)) + 2500));
      return true;
    } catch {
      window.__judianNativeTtsEvent = undefined;
      return false;
    }
  }
  if (!speechSynthesisSupported()) return false;
  const synth = window.speechSynthesis;
  try { synth.cancel(); } catch { /* ignore */ }
  const utterance = new SpeechSynthesisUtterance(text.trim());
  utterance.lang = accent;
  utterance.rate = nativeRate;
  utterance.pitch = nativePitch;
  utterance.volume = 1;
  const voice = pickVoice(accent);
  if (voice) utterance.voice = voice;
  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();
  // 某些移动浏览器在 cancel 后立刻 speak 会丢第一句，延迟一个事件循环更稳。
  window.setTimeout(() => {
    try { synth.speak(utterance); } catch { options.onError?.(); }
  }, 30);
  return true;
}

export function stopSpeaking(): void {
  stopCustomVoicePlayback();
  const native = getNativeBridge();
  if (native) { try { native.stopTts(); } catch { /* ignore */ } }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
  }
}

/** 从混合着中文的 VN 台词里提取英文片段，供角色配音使用。 */
export function extractEnglish(text: string): string {
  const matches = text.match(/[A-Za-z][A-Za-z0-9'’\-]*(?:[ ,;:]+[A-Za-z0-9'’\-]+)*[.!?]?/g) ?? [];
  const parts = matches.map((part) => part.trim()).filter((part) => /[A-Za-z]{2,}/.test(part));
  if (parts.length === 0) return '';
  // 去掉太短且只是名称的片段，保留真正的英文表达。
  return parts.filter((part) => part.length >= 3 || parts.length === 1).join(' … ');
}

/* ---------------- Web Speech 语音识别（Chrome / Edge / 新版 Safari） ---------------- */

type RecognitionCtor = new () => SpeechRecognitionLike;

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
  length: number;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function speechRecognitionSupported(): boolean {
  return getNativeBridge() !== null || getRecognitionCtor() !== null;
}

export interface RecognitionCallbacks {
  accent?: Accent;
  onListening?: () => void;
  onInterim?: (combined: string, interim: string) => void;
  onError?: (code: string) => void;
  onEnd?: (transcript: string) => void;
}

export interface RecognitionHandle {
  stop: () => void;
  abort: () => void;
}

const RECOGNITION_ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': '麦克风权限没有打开。请在浏览器地址栏允许麦克风，然后再试一次。',
  'service-not-allowed': '当前浏览器不允许使用语音识别服务。换用 Chrome / Edge，或继续用“听示范 + 跟读自评”。',
  'audio-capture': '没有找到可用的麦克风。检查设备连接后再试。',
  'network': '语音识别需要联网。检查网络后再试一次。',
  'language-not-supported': '当前浏览器不支持英语语音识别，换用 Chrome / Edge 试试。',
};

export function recognitionErrorMessage(code: string): string {
  return RECOGNITION_ERROR_MESSAGES[code] ?? '语音识别出了点小状况，再按一次麦克风试试。';
}

/** Android 原生 SpeechRecognizer 的适配：把原生事件转成与 Web Speech 相同的回调序列。 */
function startNativeRecognition(native: JudianNativeBridge, callbacks: RecognitionCallbacks): RecognitionHandle | null {
  let ended = false;
  let started = false;
  let finalText = '';
  let interimText = '';
  let session = -1;
  let safetyTimer: number | null = null;

  const cleanup = () => {
    window.__judianNativeSpeechEvent = undefined;
    if (safetyTimer !== null) { window.clearTimeout(safetyTimer); safetyTimer = null; }
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    cleanup();
    callbacks.onEnd?.((finalText.trim() || interimText.trim()).replace(/\s+/g, ' ').trim());
  };

  window.__judianNativeSpeechEvent = (event) => {
    if (ended || !event || event.session !== session) return;
    if (event.type === 'start') {
      started = true;
      callbacks.onListening?.();
    } else if (event.type === 'partial') {
      interimText = event.text ?? '';
      const combined = `${finalText} ${interimText}`.replace(/\s+/g, ' ').trim();
      callbacks.onInterim?.(combined, interimText.trim());
    } else if (event.type === 'final') {
      finalText = event.text ?? finalText;
      interimText = '';
      const combined = finalText.replace(/\s+/g, ' ').trim();
      callbacks.onInterim?.(combined, '');
    } else if (event.type === 'error') {
      const code = event.error ?? 'unknown';
      if (code !== 'aborted' && code !== 'no-speech') callbacks.onError?.(code);
    } else if (event.type === 'end') {
      finish();
    }
  };

  try {
    session = native.startSpeech(callbacks.accent ?? 'en-US');
  } catch {
    cleanup();
    callbacks.onError?.('start-failed');
    return null;
  }
  if (typeof session !== 'number' || session < 0) {
    cleanup();
    callbacks.onError?.('start-failed');
    return null;
  }

  return {
    stop: () => {
      if (ended) return;
      try { native.stopSpeech(); } catch { /* ignore */ }
      // 原生 stopListening 在部分机型上不回调结果，留一个与浏览器版一致的兜底。
      if (safetyTimer === null) safetyTimer = window.setTimeout(() => { if (!ended && started) finish(); }, 1800);
    },
    abort: () => {
      if (ended) return;
      ended = true;
      cleanup();
      try { native.stopSpeech(); } catch { /* ignore */ }
    },
  };
}

/** 开始一次英语语音识别。返回 null 表示当前环境不支持。 */
export function startEnglishRecognition(callbacks: RecognitionCallbacks): RecognitionHandle | null {
  const native = getNativeBridge();
  if (native) return startNativeRecognition(native, callbacks);
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = callbacks.accent ?? 'en-US';
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalText = '';
  let interimText = '';
  let ended = false;
  let started = false;

  const finish = () => {
    if (ended) return;
    ended = true;
    callbacks.onEnd?.((finalText.trim() || interimText.trim()).replace(/\s+/g, ' ').trim());
  };

  recognition.onstart = () => {
    started = true;
    callbacks.onListening?.();
  };
  recognition.onresult = (event) => {
    finalText = '';
    interimText = '';
    for (let i = 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      const piece = result[0]?.transcript ?? '';
      if (result.isFinal) finalText += `${piece} `;
      else interimText += `${piece} `;
    }
    const combined = `${finalText} ${interimText}`.replace(/\s+/g, ' ').trim();
    callbacks.onInterim?.(combined, interimText.trim());
  };
  recognition.onerror = (event) => {
    const code = event.error ?? 'unknown';
    if (code === 'aborted') return;
    if (code === 'no-speech') return;
    callbacks.onError?.(code);
  };
  recognition.onend = () => {
    finish();
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError?.('start-failed');
    finish();
    return null;
  }

  return {
    stop: () => {
      if (ended) return;
      try { recognition.stop(); } catch { finish(); }
      // 某些浏览器 stop 后不触发 onend，留一个兜底。
      window.setTimeout(() => { if (!ended && started) finish(); }, 1800);
    },
    abort: () => {
      if (ended) return;
      try { recognition.abort(); } catch { /* ignore */ }
      ended = true;
    },
  };
}
import type { Exercise } from '../types';

/** 统一判题口径：忽略大小写、标点和多余空白，保留缩写中的撇号。 */
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[.,!?;:，。！？；：、"“”()（）]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAnswerCorrect(exercise: Exercise, input: string): boolean {
  const submitted = normalizeAnswer(input);
  if (!submitted) return false;
  if (exercise.kind === 'choice') return normalizeAnswer(exercise.answer) === submitted;
  const accepted = [exercise.answer, ...(exercise.accepted ?? [])];
  return accepted.some((candidate) => normalizeAnswer(candidate) === submitted);
}

export interface AnswerCheck {
  correct: boolean;
  normalized: string;
  expected: string[];
}

export function checkExerciseAnswer(exercise: Exercise, input: string): AnswerCheck {
  return {
    correct: isAnswerCorrect(exercise, input),
    normalized: normalizeAnswer(input),
    expected: [exercise.answer, ...(exercise.accepted ?? [])],
  };
}

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/gi, 'can not'],
  [/\bcannot\b/gi, 'can not'],
  [/\bwon't\b/gi, 'will not'],
  [/\bshan't\b/gi, 'shall not'],
  [/\bI'm\b/gi, 'I am'],
  [/\bI've\b/gi, 'I have'],
  [/\bI'll\b/gi, 'I will'],
  [/\bI'd\b/gi, 'I would'],
  [/\b(you|we|they)'re\b/gi, '$1 are'],
  [/\b(you|we|they)'ve\b/gi, '$1 have'],
  [/\b(you|we|they)'ll\b/gi, '$1 will'],
  [/\b(you|we|they)'d\b/gi, '$1 would'],
  [/\b(he|she|it)'s\b/gi, '$1 is'],
  [/\b(he|she|it)'ll\b/gi, '$1 will'],
  [/\b(he|she|it)'d\b/gi, '$1 would'],
  [/\b(that|there|what|who|where|here)'s\b/gi, '$1 is'],
  [/\blet's\b/gi, 'let us'],
  [/\bdon't\b/gi, 'do not'],
  [/\bdoesn't\b/gi, 'does not'],
  [/\bdidn't\b/gi, 'did not'],
  [/\bisn't\b/gi, 'is not'],
  [/\baren't\b/gi, 'are not'],
  [/\bwasn't\b/gi, 'was not'],
  [/\bweren't\b/gi, 'were not'],
  [/\bhaven't\b/gi, 'have not'],
  [/\bhasn't\b/gi, 'has not'],
  [/\bhadn't\b/gi, 'had not'],
  [/\bwouldn't\b/gi, 'would not'],
  [/\bcouldn't\b/gi, 'could not'],
  [/\bshouldn't\b/gi, 'should not'],
  [/\bmustn't\b/gi, 'must not'],
];

export function normalizeSpeechText(text: string): string {
  let result = text.replace(/[’‘]/g, "'");
  for (const [pattern, replacement] of CONTRACTIONS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

export function speechTokens(text: string): string[] {
  const normalized = normalizeSpeechText(text).toLowerCase();
  return normalized.match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [];
}

export type WordMark = 'hit' | 'miss';

export interface SpeechScore {
  score: number;
  hits: number;
  total: number;
  extra: number;
  marks: { word: string; status: WordMark }[];
  transcriptTokens: string[];
}

/** 用最长公共子序列对齐目标句和识别结果，给出逐词命中情况与 0–100 分。 */
export function scoreSpeech(target: string, transcript: string): SpeechScore {
  const targetTokens = speechTokens(target);
  const heard = speechTokens(transcript);
  const n = targetTokens.length;
  const m = heard.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = targetTokens[i] === heard[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const marks: { word: string; status: WordMark }[] = targetTokens.map((word) => ({ word, status: 'miss' }));
  let i = 0;
  let j = 0;
  let hits = 0;
  while (i < n && j < m) {
    if (targetTokens[i] === heard[j]) {
      marks[i].status = 'hit';
      hits += 1;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  const score = n === 0 ? 0 : Math.round((hits / n) * 100);
  return { score, hits, total: n, extra: Math.max(0, m - hits), marks, transcriptTokens: heard };
}

function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], seed: string): T[] {
  const random = mulberry32(hashString(seed));
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 每天 5 题：2 道单选 + 2 道语法填空 + 1 道中译英，按日期稳定抽取。 */
export function pickDailyExercises<T extends Pick<Exercise, 'id' | 'kind'>>(exercises: T[], day: string, total = 5): T[] {
  const quotas: Record<Exercise['kind'], number> = { choice: 2, fill: 2, translate: 1 };
  const picked: T[] = [];
  const used = new Set<string>();
  for (const kind of Object.keys(quotas) as Exercise['kind'][]) {
    const pool = seededShuffle(exercises.filter((item) => item.kind === kind), `${day}:${kind}`);
    for (const item of pool.slice(0, quotas[kind])) {
      picked.push(item);
      used.add(item.id);
    }
  }
  if (picked.length < total) {
    for (const item of seededShuffle(exercises.filter((item) => !used.has(item.id)), `${day}:rest`)) {
      if (picked.length >= total) break;
      picked.push(item);
      used.add(item.id);
    }
  }
  // 题量不足时（题库被裁剪）按已有题目返回，不会报错。
  return seededShuffle(picked, `${day}:order`).slice(0, total);
}

export function shuffleTiles(tokens: string[], seed: string): string[] {
  if (tokens.length < 2) return [...tokens];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const shuffled = seededShuffle(tokens, `${seed}:${attempt}`);
    if (shuffled.some((token, index) => token !== tokens[index])) return shuffled;
  }
  const rotated = [...tokens.slice(1), tokens[0]];
  return rotated;
}
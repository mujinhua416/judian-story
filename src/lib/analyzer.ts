import nlp from 'compromise';
import type { ChunkRole, GrammarNote, SentenceAnalysis, SentenceChunk, WordGloss } from '../types';
import { IRREGULAR_FORMS, WORD_BANK, type WordEntry } from '../data/wordBank';

interface CToken {
  text: string;
  lower: string;
  tags: string[];
  post: string;
  start: number;
}

interface Range {
  start: number;
  end: number;
  fromRelative?: boolean;
}

const PREPOSITIONS = new Set('about above across after against along among around as at before behind below beneath beside between beyond by despite during except for from in inside into like near of off on onto out outside over past since through throughout till to toward towards under underneath until up upon with within without'.split(' '));
const CONNECTORS = new Set('although though because since if unless when while before after until as and but or yet so nor whether that which who whom whose where why what whatever whoever whenever however how'.split(' '));
const COORDINATORS = new Set('and but or yet so nor'.split(' '));
const SUBORDINATORS = new Set('although though because since if unless when while before after until as whether that which who whom whose where why what whatever whoever whenever however how'.split(' '));
const BE_WORDS = new Set(['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being', 'seem', 'seems', 'seemed', 'become', 'became', 'becomes', 'remain', 'remains', 'remained']);
const CONTRACTED_BE = new Set(["i'm", "you're", "we're", "they're", "he's", "she's", "it's", "that's", "there's", "what's", "who's", "where's", "here's"]);
const NEGATIVE_CONTRACTIONS = new Set(["don't", "doesn't", "didn't", "can't", "couldn't", "won't", "wouldn't", "shouldn't", "isn't", "aren't", "wasn't", "weren't", "haven't", "hasn't", "hadn't", "mustn't"]);
const PRE_VERB_MODIFIERS = new Set(['not', 'never', 'still', 'just', 'always', 'often', 'already', 'also', 'only', 'even', 'really', 'sometimes', 'usually', 'almost', 'seldom', 'hardly']);
const AUXILIARIES = new Set(['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must']);

const PHRASE_PATTERNS: string[][] = [
  ['as', 'soon', 'as'], ['as', 'long', 'as'], ['as', 'well', 'as'], ['as', 'if'], ['as', 'though'],
  ['even', 'though'], ['even', 'if'], ['no', 'matter', 'what'], ['no', 'matter', 'how'], ['no', 'matter', 'who'],
  ['no', 'matter', 'when'], ['no', 'matter', 'where'], ['no', 'matter', 'which'], ['not', 'only'], ['but', 'also'],
  ['so', 'that'], ['in', 'order', 'to'], ['in', 'order', 'that'], ['instead', 'of'], ['because', 'of'],
  ['due', 'to'], ['thanks', 'to'], ['according', 'to'], ['such', 'as'], ['in', 'front', 'of'], ['next', 'to'],
  ['a', 'lot', 'of'], ['lots', 'of'], ['a', 'few'], ['a', 'number', 'of'], ['each', 'other'], ['one', 'another'],
  ['at', 'least'], ['at', 'once'], ['in', 'fact'], ['in', 'short'], ['for', 'example'], ['more', 'and', 'more'],
];

const PREP_PHRASES = new Set(['because of', 'instead of', 'due to', 'thanks to', 'according to', 'in front of', 'next to', 'such as']);
const CONNECTOR_PHRASES = new Set(['as soon as', 'as long as', 'as well as', 'as if', 'as though', 'even though', 'even if', 'no matter what', 'no matter how', 'no matter who', 'no matter when', 'no matter where', 'no matter which', 'not only', 'but also', 'so that', 'in order that', 'not only']);

const CONTRACTION_GLOSS: Record<string, { zh: string; pos: string; lemma: string }> = {
  "i'm": { zh: '我是（I am）', pos: '代词 + 系动词', lemma: 'I am' },
  "you're": { zh: '你是；你们是', pos: '代词 + 系动词', lemma: 'you are' },
  "we're": { zh: '我们是', pos: '代词 + 系动词', lemma: 'we are' },
  "they're": { zh: '他们是', pos: '代词 + 系动词', lemma: 'they are' },
  "he's": { zh: '他是；他已', pos: '代词 + 助动词', lemma: 'he is / has' },
  "she's": { zh: '她是；她已', pos: '代词 + 助动词', lemma: 'she is / has' },
  "it's": { zh: '它是', pos: '代词 + 系动词', lemma: 'it is' },
  "that's": { zh: '那是', pos: '代词 + 系动词', lemma: 'that is' },
  "there's": { zh: '有（单数）', pos: 'there be', lemma: 'there is' },
  "don't": { zh: '不；不要（do not）', pos: '助动词 + not', lemma: 'do not' },
  "doesn't": { zh: '不（does not）', pos: '助动词 + not', lemma: 'does not' },
  "didn't": { zh: '没有（did not）', pos: '助动词 + not', lemma: 'did not' },
  "can't": { zh: '不能；不会（cannot）', pos: '情态动词 + not', lemma: 'cannot' },
  "couldn't": { zh: '不能；不会（could not）', pos: '情态动词 + not', lemma: 'could not' },
  "won't": { zh: '将不会（will not）', pos: '情态动词 + not', lemma: 'will not' },
  "wouldn't": { zh: '不会（would not）', pos: '情态动词 + not', lemma: 'would not' },
  "shouldn't": { zh: '不应该（should not）', pos: '情态动词 + not', lemma: 'should not' },
  "isn't": { zh: '不是（is not）', pos: '系动词 + not', lemma: 'is not' },
  "aren't": { zh: '不是（are not）', pos: '系动词 + not', lemma: 'are not' },
  "wasn't": { zh: '不是（was not）', pos: '系动词 + not', lemma: 'was not' },
  "weren't": { zh: '不是（were not）', pos: '系动词 + not', lemma: 'were not' },
  "haven't": { zh: '还没有（have not）', pos: '助动词 + not', lemma: 'have not' },
  "hasn't": { zh: '还没有（has not）', pos: '助动词 + not', lemma: 'has not' },
  "hadn't": { zh: '还没有（had not）', pos: '助动词 + not', lemma: 'had not' },
  "i'd": { zh: '我会；我想（I would）', pos: '代词 + 情态动词', lemma: 'I would' },
  "i've": { zh: '我已经（I have）', pos: '代词 + 助动词', lemma: 'I have' },
  "i'll": { zh: '我将（I will）', pos: '代词 + 情态动词', lemma: 'I will' },
  "you'd": { zh: '你会；你愿意', pos: '代词 + 情态动词', lemma: 'you would' },
  "you've": { zh: '你已经', pos: '代词 + 助动词', lemma: 'you have' },
  "you'll": { zh: '你将会', pos: '代词 + 情态动词', lemma: 'you will' },
  "we'd": { zh: '我们会', pos: '代词 + 情态动词', lemma: 'we would' },
  "we've": { zh: '我们已经', pos: '代词 + 助动词', lemma: 'we have' },
  "we'll": { zh: '我们将', pos: '代词 + 情态动词', lemma: 'we will' },
  "they'd": { zh: '他们会', pos: '代词 + 情态动词', lemma: 'they would' },
  "they've": { zh: '他们已经', pos: '代词 + 助动词', lemma: 'they have' },
  "they'll": { zh: '他们将会', pos: '代词 + 情态动词', lemma: 'they will' },
};

export interface WordLookup { entry?: WordEntry; lemma?: string; contracted?: { zh: string; pos: string; lemma: string } }

function baseLookup(key: string): WordLookup {
  if (WORD_BANK[key]) return { entry: WORD_BANK[key], lemma: key };
  const irregular = IRREGULAR_FORMS[key];
  if (irregular && WORD_BANK[irregular]) return { entry: WORD_BANK[irregular], lemma: irregular };
  return {};
}

/** 离线查词：处理 -s、-ed、-ing、所有格和常见不规则变化。 */
export function lookupAnyWord(raw: string): WordLookup {
  const clean = raw.toLowerCase().replace(/[’]/g, "'").replace(/^[^a-z']+|[^a-z']+$/g, '');
  if (!clean) return {};
  if (CONTRACTION_GLOSS[clean]) return { contracted: CONTRACTION_GLOSS[clean], lemma: CONTRACTION_GLOSS[clean].lemma };
  if (CONTRACTED_BE.has(clean)) return { contracted: { zh: '是（缩写形式）', pos: '代词 + 系动词', lemma: clean }, lemma: clean };
  if (NEGATIVE_CONTRACTIONS.has(clean)) return { contracted: { zh: '不（否定缩写）', pos: '助动词 + not', lemma: clean }, lemma: clean };
  const direct = baseLookup(clean);
  if (direct.entry) return direct;
  const candidates: string[] = [];
  if (clean.endsWith("'s")) candidates.push(clean.slice(0, -2));
  if (clean.endsWith("s'")) candidates.push(clean.slice(0, -1));
  candidates.push(clean);
  if (clean.endsWith('ies')) candidates.push(`${clean.slice(0, -3)}y`);
  if (clean.endsWith('es')) candidates.push(clean.slice(0, -2));
  if (clean.endsWith('s')) candidates.push(clean.slice(0, -1));
  if (clean.endsWith('ied')) candidates.push(`${clean.slice(0, -3)}y`);
  if (clean.endsWith('ed')) candidates.push(clean.slice(0, -2), clean.slice(0, -1));
  if (clean.endsWith('ing')) {
    const stem = clean.slice(0, -3);
    candidates.push(stem, `${stem}e`);
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) candidates.push(stem.slice(0, -1));
  }
  if (clean.endsWith('er')) candidates.push(clean.slice(0, -2), clean.slice(0, -1));
  if (clean.endsWith('est')) candidates.push(clean.slice(0, -3), clean.slice(0, -2));
  for (const candidate of candidates) {
    if (!candidate || candidate === clean) continue;
    const found = baseLookup(candidate);
    if (found.entry) return found;
  }
  return baseLookup(clean);
}

function posLabelFromTags(tags: string[]): string {
  if (tags.includes('Modal')) return '情态动词';
  if (tags.includes('Adverb')) return '副词';
  if (tags.includes('Adjective')) return '形容词';
  if (tags.includes('Preposition')) return '介词';
  if (tags.includes('Conjunction') || tags.includes('Connector')) return '连词';
  if (tags.includes('Pronoun')) return '代词';
  if (tags.includes('Determiner')) return '限定词';
  if (tags.includes('Verb')) return '动词';
  if (tags.includes('Noun')) return '名词';
  if (tags.includes('Number')) return '数词';
  return '其他';
}

function glossFor(token: CToken): WordGloss {
  const lookup = lookupAnyWord(token.lower);
  if (lookup.contracted) {
    return { word: token.text, lemma: lookup.contracted.lemma, posLabel: lookup.contracted.pos, zh: lookup.contracted.zh, known: true };
  }
  if (lookup.entry) {
    return {
      word: token.text,
      lemma: lookup.lemma,
      posLabel: lookup.entry.pos,
      phonetic: lookup.entry.phonetic,
      zh: lookup.entry.zh,
      known: true,
    };
  }
  if (/^\d+$/.test(token.lower)) return { word: token.text, posLabel: '数词', zh: '数字', known: true };
  return { word: token.text, posLabel: posLabelFromTags(token.tags), known: false };
}

function isVerbLike(token: CToken): boolean {
  return token.tags.includes('Verb') || CONTRACTED_BE.has(token.lower) || NEGATIVE_CONTRACTIONS.has(token.lower);
}

function isFiniteCandidate(token: CToken): boolean {
  if (CONTRACTED_BE.has(token.lower)) return true;
  if (!token.tags.includes('Verb')) return false;
  if (!token.tags.includes('Gerund') && !token.tags.includes('Participle')) return true;
  // “interested”会被标成 PastTense + Passive，仍可作表语；单独的 doing 通常不是谓语。
  return token.tags.includes('PastTense') && token.tags.includes('Passive');
}

function isAuxiliaryToken(token: CToken): boolean {
  return token.tags.includes('Auxiliary') || token.tags.includes('Modal') || AUXILIARIES.has(token.lower);
}

/** 在以关系词 / 连接词开头的从句里，寻找后续主句谓语的起点（如 who study hard | will make…）。 */
function findNewClauseStart(tokens: CToken[], start: number, end: number): number {
  let first = -1;
  for (let i = start; i < end; i += 1) {
    if (i > 0 && tokens[i - 1].lower === 'to') continue;
    if (isFiniteCandidate(tokens[i])) { first = i; break; }
  }
  if (first < 0) return -1;
  let chainActive = isAuxiliaryToken(tokens[first]);
  let mainSeen = !chainActive;
  for (let j = first + 1; j < end; j += 1) {
    const token = tokens[j];
    if (!isVerbLike(token) && !/\w+ing$/.test(token.lower)) continue;
    if (j > 0 && tokens[j - 1].lower === 'to') continue;
    if (isAuxiliaryToken(token)) {
      if (!chainActive) return j;
      if (mainSeen) return j;
      chainActive = true;
    } else {
      mainSeen = true;
    }
  }
  return -1;
}

function tokenizeSentence(sentence: string): CToken[] {
  const parsed = nlp(sentence).json({ terms: { tags: true, normal: true } } as never) as unknown as { terms?: { text?: string; normal?: string; tags?: string[]; post?: string }[] }[];
  const rawTerms = parsed.flatMap((item) => item.terms ?? []).filter((term) => term.text && term.text.trim());
  const tokens: CToken[] = [];
  let cursor = 0;
  for (const term of rawTerms) {
    const text = String(term.text ?? '');
    const start = sentence.indexOf(text, cursor);
    if (start < 0) continue;
    cursor = start + text.length;
    tokens.push({
      text,
      lower: String(term.normal || text).toLowerCase().replace(/[’]/g, "'"),
      tags: term.tags ?? [],
      post: term.post ?? '',
      start,
    });
  }
  return tokens;
}

function findPhrases(tokens: CToken[]): Map<number, string> {
  const starts = new Map<number, string>();
  for (let i = 0; i < tokens.length; i += 1) {
    for (const pattern of PHRASE_PATTERNS) {
      if (i + pattern.length > tokens.length) continue;
      let matched = true;
      for (let j = 0; j < pattern.length; j += 1) {
        if (tokens[i + j].lower !== pattern[j]) { matched = false; break; }
      }
      if (matched) starts.set(i, pattern.join(' '));
    }
  }
  return starts;
}

function buildRanges(tokens: CToken[]): Range[] {
  if (tokens.length === 0) return [];
  const phraseStarts = findPhrases(tokens);
  const protectedPositions = new Set<number>();
  for (const [start, label] of phraseStarts) {
    for (let j = start + 1; j < start + label.split(' ').length; j += 1) protectedPositions.add(j);
  }
  const boundary = new Set<number>([0]);
  const relativeStarts = new Set<number>();
  const subjectPronouns = new Set(['i', 'you', 'he', 'she', 'we', 'they']);

  for (let i = 1; i < tokens.length; i += 1) {
    if (protectedPositions.has(i)) continue;
    const token = tokens[i];
    const previous = tokens[i - 1];
    if (phraseStarts.has(i)) { boundary.add(i); continue; }
    if (/[,;:—–]/.test(previous.post)) { boundary.add(i); continue; }
    if (token.lower === 'to') { boundary.add(i); continue; }
    if (PREPOSITIONS.has(token.lower)) { boundary.add(i); continue; }
    if (token.lower === 'so' && i + 1 < tokens.length && (tokens[i + 1].tags.includes('Adjective') || tokens[i + 1].tags.includes('Adverb'))) continue;
    if (CONNECTORS.has(token.lower)) { boundary.add(i); continue; }
    // “the book I bought…”：省略了关系代词 that/which 的定语从句。
    if (subjectPronouns.has(token.lower) && (previous.tags.includes('Noun') || previous.tags.includes('ProperNoun')) && !previous.tags.includes('Verb')) {
      let hasVerbSoon = false;
      for (let j = i + 1; j < Math.min(tokens.length, i + 6); j += 1) {
        if (isFiniteCandidate(tokens[j])) { hasVerbSoon = true; break; }
      }
      if (hasVerbSoon) { boundary.add(i); relativeStarts.add(i); }
    }
  }

  // Only + 状语位于句首时，在倒装的情态动词 / 助动词前切分。
  const startsWithOnly = tokens[0].lower === 'only';
  const invertAux = new Set(['can', 'could', 'will', 'would', 'do', 'does', 'did', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'should', 'must', 'may', 'might']);
  const subjectPronounsForInversion = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they']);
  let onlyInversionAt = -1;
  if (startsWithOnly) {
    for (let i = 1; i < tokens.length - 1; i += 1) {
      if (invertAux.has(tokens[i].lower) && subjectPronounsForInversion.has(tokens[i + 1].lower)) { onlyInversionAt = i; break; }
    }
    if (onlyInversionAt > 0) {
      for (const index of [...boundary]) if (index > 0 && index < onlyInversionAt) boundary.delete(index);
      boundary.add(onlyInversionAt);
    }
  }

  // 省略关系词的定语从句后面若跟了新的谓语（The book I bought yesterday is interesting），再切一刀。
  const sortedBefore = [...boundary].sort((a, b) => a - b);
  for (const relativeStart of relativeStarts) {
    const nextBoundary = sortedBefore.find((index) => index > relativeStart) ?? tokens.length;
    let seenFirstVerb = false;
    let firstWasAux = false;
    for (let j = relativeStart + 1; j < nextBoundary; j += 1) {
      const token = tokens[j];
      if (!isVerbLike(token)) continue;
      if (j > 0 && tokens[j - 1].lower === 'to') continue;
      if (!seenFirstVerb) {
        seenFirstVerb = true;
        firstWasAux = token.tags.includes('Auxiliary') || AUXILIARIES.has(token.lower);
      } else if (firstWasAux) {
        // have / has / had / be + 分词仍是同一个谓语链，不切分。
        firstWasAux = token.tags.includes('Auxiliary') || AUXILIARIES.has(token.lower);
      } else {
        boundary.add(j);
        break;
      }
    }
  }

  // 关系 / 连接词从句之后的主句谓语：who study hard | will make progress…
  const clauseBoundaries = [...boundary].sort((a, b) => a - b);
  const clauseStarters = new Set(['who', 'whom', 'whose', 'which', 'that', 'where', 'when', 'what']);
  for (const start of clauseBoundaries) {
    if (!clauseStarters.has(tokens[start].lower)) continue;
    const end = clauseBoundaries.find((index) => index > start) ?? tokens.length;
    const cut = findNewClauseStart(tokens, start + 1, end);
    if (cut > start) boundary.add(cut);
  }

  const sorted = [...boundary].sort((a, b) => a - b);
  const ranges: Range[] = [];
  sorted.forEach((start, index) => {
    const end = sorted[index + 1] ?? tokens.length;
    if (end > start) ranges.push({ start, end, fromRelative: relativeStarts.has(start) });
  });
  return ranges;
}

const ROLE_NOTES: Record<string, string> = {
  主语: '说明“谁 / 什么”。通常由名词、代词或动名词短语充当，后面跟着它的谓语。',
  谓语: '说明主语“做什么 / 发生了什么”。先找到这句的谓语动词，再看宾语或状语。',
  '谓语+表语': '系动词 + 表语，说明主语“是谁 / 怎么样”。系动词本身没有完整意思，要和表语一起理解。',
  '谓语+宾语': '谓语动词 + 宾语，说明动作作用在谁 / 什么上。',
  系动词: 'be、seem、become 等系动词，后面常接表语。',
  表语: '跟在系动词后，说明主语的身份、状态或特征。',
  宾语: '动作的对象或结果，常由名词、代词、动名词或不定式充当。',
  定语: '修饰名词或代词，说明“哪一个 / 什么样的”。',
  状语: '修饰动词、形容词或整个句子，说明时间、地点、方式、原因等。',
  补语: '补充说明宾语或主语，使意思完整。常见结构：make / allow / help + 宾语 + 补足语。',
  连接词: '起连接作用，把词、短语或分句连在一起；注意它连接的两部分是否并列。',
  引导词: '用来引导从句；先确认它属于哪种从句，再看它在从句里是否充当成分。',
  从句: '从句有自己的主语和谓语，但整体只是主句的一部分。先找引导词，再找从句内部的主谓。',
  介词短语: '介词 + 名词 / 代词 / 动名词等。它常作定语或状语：先看它前面是名词还是动词，再判断它修饰谁。',
  不定式: 'to + 动词原形。可以作宾语、目的状语、定语或补语，本句的具体成分要结合它前面的词判断。',
  动名词: '动词 -ing 形式当名词用，可作主语、宾语或表语；作主语时谓语通常用单数。',
  分词: '现在分词或过去分词，常作定语、状语或补足语；注意它和谓语动词的区别。',
  固定搭配: '这是固定搭配，建议整块记忆。',
  独立成分: '独立于句子主干的成分，如称呼语、感叹词。',
  主谓: '主语 + 谓语，是一句话的核心骨架。',
  名词短语: '以名词为中心词的短语，可在句中作主语、宾语、表语等。',
  并列结构: '由 and、but、or 等并列连词连接的成分。注意前后形式是否一致。',
  其他: '先判断它在句中修饰谁或充当什么成分，再决定它在整句中的角色。',
};

function makeWords(tokens: CToken[]): WordGloss[] {
  return tokens.map(glossFor);
}

function makeChunk(id: string, startIndex: number, endIndex: number, role: ChunkRole, tokens: CToken[], sentence: string): SentenceChunk {
  const rawTokens = tokens.slice(startIndex, endIndex);
  const start = rawTokens[0].start;
  const end = tokens[endIndex]?.start ?? sentence.length;
  const text = sentence.slice(start, end).trim();
  const words = makeWords(rawTokens);
  const glosses = words.map((word) => word.zh ?? `〔${word.word}〕`);
  let meaning = glosses.join(' ').replace(/\s+/g, ' ').trim();
  if (meaning.length > 70) meaning = `${meaning.slice(0, 68)}…`;
  const missing = words.filter((word) => !word.known).map((word) => word.word);
  let note = ROLE_NOTES[role] ?? ROLE_NOTES['其他'];
  const firstLower = rawTokens[0].lower;
  if (role === '从句') note = `由「${rawTokens[0].text}」引出 / 开头的从句。先在这个从句里找自己的主谓，再判断它修饰谁、充当什么成分。`;
  if (role === '定语') note = '修饰前面的名词，说明“哪一个 / 什么样的”。这里可能省略了关系代词 that / which，找到被修饰的名词再读。';
  if (role === '引导词') note = `「${rawTokens[0].text}」在这里起引导或连接作用；注意它在从句中是否充当成分。`;
  if (role === '不定式') note = 'to + 动词原形，构成不定式。它不能单独作谓语：先看它前面的动词或名词，再判断是宾语、目的状语还是定语。';
  if (role === '主谓') note = '主语和谓语在这一个缩写里合体了：例如 I\'m = I am、I\'d = I would。拆开理解，再连回去读。';
  if (missing.length > 0) note += ` 本地词库暂未收录：${missing.slice(0, 3).join('、')}，可以点单词卡听发音并加入生词本。`;
  return { id, text, role, meaning, note, words };
}

function classifyRange(range: Range, tokens: CToken[], sentence: string, idPrefix: string): SentenceChunk[] {
  const rangeTokens = tokens.slice(range.start, range.end);
  if (rangeTokens.length === 0) return [];
  const first = rangeTokens[0];
  const firstLower = first.lower;
  const phrase = findPhrases(tokens).get(range.start) ?? null;
  const finiteIndex = rangeTokens.findIndex(isFiniteCandidate);
  const hasFinite = finiteIndex >= 0;
  const result: SentenceChunk[] = [];

  const push = (from: number, to: number, role: ChunkRole) => {
    result.push(makeChunk(`${idPrefix}-${result.length}`, range.start + from, range.start + to, role, tokens, sentence));
  };
  const whole = (role: ChunkRole) => push(0, rangeTokens.length, role);

  if (range.fromRelative) {
    whole('定语');
    return result;
  }

  // 多词短语 / 从句引导词 / 介词短语 / 不定式
  if (phrase) {
    if (PREP_PHRASES.has(phrase)) { whole('介词短语'); return result; }
    if (phrase === 'in order to') { whole('不定式'); return result; }
    if (phrase === 'not only' || phrase === 'but also') { whole('并列结构'); return result; }
    if (phrase === 'so that' || phrase === 'in order that') { whole('从句'); return result; }
    if (CONNECTOR_PHRASES.has(phrase)) {
      whole(hasFinite ? '从句' : '引导词');
      return result;
    }
  }

  if (firstLower === 'only' && !rangeTokens.slice(1).some(isFiniteCandidate)) {
    whole('状语');
    return result;
  }

  if (firstLower === 'to' && rangeTokens.length > 1 && (isVerbLike(rangeTokens[1]) || rangeTokens[1].lower === 'be' || rangeTokens[1].lower === 'have')) {
    whole('不定式');
    return result;
  }

  if (PREPOSITIONS.has(firstLower)) { whole('介词短语'); return result; }

  if (CONNECTORS.has(firstLower)) {
    whole(hasFinite ? (COORDINATORS.has(firstLower) ? '并列结构' : '从句') : (COORDINATORS.has(firstLower) ? '连接词' : '引导词'));
    return result;
  }

  // 普通语块：有谓语时，把主语和谓语拆开。
  if (hasFinite) {
    let coreStart = finiteIndex;
    while (coreStart > 0) {
      const before = rangeTokens[coreStart - 1];
      if (before.tags.includes('Adverb') || PRE_VERB_MODIFIERS.has(before.lower)) coreStart -= 1;
      else break;
    }
    if (coreStart === 0) {
      if (CONTRACTED_BE.has(firstLower) || NEGATIVE_CONTRACTIONS.has(firstLower)) whole('主谓');
      else whole(BE_WORDS.has(firstLower) ? '谓语+表语' : '谓语');
      return result;
    }
    const firstPredicate = rangeTokens[coreStart].lower;
    const isLinking = BE_WORDS.has(firstPredicate) || CONTRACTED_BE.has(firstPredicate);
    const subjectIsGerund = rangeTokens.slice(0, coreStart).some((token) => token.lower.endsWith('ing') && token.tags.includes('Gerund'));
    push(0, coreStart, subjectIsGerund ? '动名词' : '主语');
    push(coreStart, rangeTokens.length, isLinking ? '谓语+表语' : '谓语');
    return result;
  }

  if (first.tags.includes('Gerund') || (firstLower.endsWith('ing') && first.tags.includes('Verb'))) { whole('动名词'); return result; }
  if (rangeTokens.some((token) => token.tags.includes('Noun') || token.tags.includes('Pronoun'))) { whole('名词短语'); return result; }
  whole('其他');
  return result;
}

const INVERT_AUX_WORDS = new Set(['can', 'could', 'will', 'would', 'do', 'does', 'did', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'should', 'must', 'may', 'might']);
function invertAuxWord(value: string): boolean {
  return INVERT_AUX_WORDS.has(value);
}

function uniqueByTitle(notes: GrammarNote[]): GrammarNote[] {
  const seen = new Set<string>();
  return notes.filter((note) => (seen.has(note.title) ? false : (seen.add(note.title), true)));
}

function ruleNotes(sentence: string): GrammarNote[] {
  const notes: GrammarNote[] = [];
  const add = (title: string, body: string) => notes.push({ title, body });
  if (/\b(although|though|even though)\b/i.test(sentence)) add('让步状语从句', 'although / though / even though 引导让步状语从句，意为“虽然；尽管”。它们不能和 but 在同一个句子里连用；想强调转折，可以用 still 或 yet。');
  if (/\bbecause\b/i.test(sentence)) add('原因状语从句', 'because 引导原因状语从句，用来回答 why。because of 后面只能接名词、代词或动名词，不能接句子。');
  if (/\b(if|unless)\b/i.test(sentence) && !/\b(wonder|know|ask|tell|decide|see|not sure|unsure)\b[^.?!]*\b(if|whether)\b/i.test(sentence)) add('条件状语从句', 'if / unless 引导条件状语从句。记住“主将从现”：主句用一般将来时，从句用一般现在时表示将来。unless 相当于 if...not。');
  if (/\b(wonder|know|ask|tell|decide|see)\b[^.?!]*\b(if|whether|what|where|when|why|how)\b/i.test(sentence)) add('宾语从句用陈述语序', '动词后面的宾语从句要用陈述语序：I wonder where he is. 不能说 where is he。if / whether 表示“是否”。');
  if (/\b(who|whom|whose|which|that)\b/i.test(sentence) && /\b(noun|book|girl|boy|man|woman|thing|way|day|people|friend|place|reason|time|teacher|student|room|story|idea)\b/i.test(sentence)) add('定语从句先找先行词', '关系词 who / which / that 等前面的名词通常是先行词。把“先行词 + 从句”连起来看：从句在说明这个名词“是谁 / 什么样的”。');
  if (/\bnot only\b[^.?!]*\bbut also\b/i.test(sentence)) add('not only...but also...', '意为“不仅……而且……”，连接两个并列成分。连接主语时，谓语遵循就近原则；not only 位于句首连接分句时，前一个分句要部分倒装。');
  if (/\bso\s+\w+\s+that\b/i.test(sentence)) add('so...that... 结果状语从句', 'so + 形容词/副词 + that 从句，表示“如此……以至于……”。接名词时改用 such + (a/an) + 形容词 + 名词 + that...。');
  if (/\bas soon as\b/i.test(sentence)) add('as soon as 时间状语从句', '意为“一……就……”，引导时间状语从句。描述过去两个紧接着的动作时，主从句常用一般过去时。');
  if (/^\s*only\b/i.test(sentence) && /\b(can|could|do|does|did|is|are|was|were|will|would|have|has|had|should|must)\s+(i|you|he|she|it|we|they)\b/i.test(sentence)) add('only 置于句首的倒装', 'only + 状语位于句首时，主句要用部分倒装：把情态动词/助动词放到主语前，实义动词保持原形。若 only 修饰主语，则不用倒装：Only you can do it.');
  if (/\b(no matter (what|who|whom|whose|which|when|where|how)|whatever|whoever|whichever|whenever|wherever|however)\b/i.test(sentence)) add('让步状语从句', 'no matter + 疑问词 或 whatever / whoever 等引导让步状语从句，表示“无论……”。注意从句用陈述语序。');
  if (/\bit (is|was)\s+(said|reported|believed|known|thought|supposed)\s+that\b/i.test(sentence)) add('it 作形式主语', 'It is said / reported / believed that... 中，it 是形式主语，that 从句才是真正的主语，意为“据说 / 据报道 / 人们认为……”。');
  if (/\bthere (is|are|was|were|has been|have been)\b/i.test(sentence)) add('there be 句型', 'there be 表示“某地有某物”，be 的单复数由后面离它最近的名词决定（就近原则）。');
  if (/\b(want|decide|hope|plan|learn|agree|promise|refuse|manage|offer|choose|try|need|expect|wish|would like)\s+to\s+\w+/i.test(sentence)) add('动词 + to do', 'want、decide、hope、plan 等动词后接不定式 to do 作宾语：decide to do sth. 决定做某事。否定式是 decide not to do sth.。');
  if (/\b(enjoy|finish|mind|avoid|keep|practise|practice|suggest|consider|admit|deny|risk|feel like)\s+\w+ing\b/i.test(sentence)) add('动词 + doing', 'enjoy、finish、mind、avoid、keep、practise、suggest 等动词后接动名词 -ing：enjoy doing sth.。介词后也要用动名词。');
  if (/\b(is|are|was|were|be|been|being)\s+(made|written|built|given|taken|spoken|broken|chosen|known|seen|told|asked|used|called|considered|regarded|invited|encouraged|held)\b/i.test(sentence)) add('被动语态', 'be + 过去分词构成被动语态，表示主语是动作的承受者。动作的执行者可用 by 引出；注意保持时态一致。');
  if (/\b(have|has|had)\s+(been\s+)?(\w+ed|done|seen|made|written|taken|given|known|spoken|broken|gone|come|read|heard|found|left|kept|felt|begun|become)\b/i.test(sentence)) add('完成时', 'have/has + 过去分词构成现在完成时，had + 过去分词构成过去完成时。常与 already、yet、ever、never、for、since 等时间状语连用。');
  if (/\b(am|is|are|was|were)\s+(?!interesting\b|exciting\b|boring\b|surprising\b|amazing\b|tiring\b|relaxing\b|moving\b|touching\b|satisfying\b|embarrassing\b|confusing\b|challenging\b|outstanding\b)\w+ing\b/i.test(sentence)) add('进行时', 'be + 现在分词构成进行时：am/is/are + doing 是现在进行时；was/were + doing 是过去进行时，常用来描述过去某个时刻正在发生的动作。');
  if (/\bthe more\b[^.?!]+\bthe more\b/i.test(sentence)) add('the + 比较级, the + 比较级', '表示“越……，越……”。前一个分句相当于条件，后一个分句是结果：The more you practice, the more confident you become.');
  if (/\bhelp\s+(me|us|him|her|them|you|\w+)\s+(to\s+)?\w+/i.test(sentence)) add('help 的搭配', 'help sb. (to) do sth. 帮助某人做某事；help sb. with sth. 在某方面帮助某人。to 可以省略。');
  return uniqueByTitle(notes);
}

export class AnalysisError extends Error {}

interface SentenceParts {
  chunks: SentenceChunk[];
  notes: GrammarNote[];
}

function analyzeSingleSentence(sentence: string, sentenceIndex: number): SentenceParts {
  const tokens = tokenizeSentence(sentence);
  if (tokens.length === 0) return { chunks: [], notes: [] };
  const ranges = buildRanges(tokens);
  const chunks: SentenceChunk[] = [];
  for (const range of ranges) chunks.push(...classifyRange(range, tokens, sentence, `s${sentenceIndex + 1}-c${chunks.length + 1}`));
  // 让“名词短语 + 关系从句”的前一块直接显示为主语，读起来更符合语法直觉。
  const adjusted = chunks.map((chunk, index) => {
    const next = chunks[index + 1];
    if (chunk.role === '名词短语' && next && next.role === '从句' && /^(who|whom|whose|which|that|where|when)\b/i.test(next.text)) {
      return { ...chunk, role: '主语' as ChunkRole };
    }
    return chunk;
  });
  return { chunks: adjusted, notes: ruleNotes(sentence) };
}

const MAX_LENGTH = 360;

/** 离线拆句引擎：基于 compromise 词性标注 + 高中常见连接词 / 短语规则，无需联网。 */
export function analyzeLocalSentence(english: string, zh: string = ''): SentenceAnalysis {
  const clean = english.replace(/\s+/g, ' ').trim();
  if (!clean) throw new AnalysisError('先输入一个英文句子。');
  if (clean.length > MAX_LENGTH) throw new AnalysisError(`句子太长了，先分到 ${MAX_LENGTH} 个字符以内吧。`);
  if (!/[A-Za-z]{2,}/.test(clean)) throw new AnalysisError('没有识别到英文内容，请切换到「中译英」或输入英文句子。');
  const sentences = clean.match(/[^.!?]+(?:[.!?]+|$)/g)?.map((item) => item.trim()).filter(Boolean) ?? [clean];
  const parts = sentences.slice(0, 6).map((sentence, index) => analyzeSingleSentence(sentence, index));
  const chunks = parts.flatMap((part) => part.chunks);
  const rules = uniqueByTitle(parts.flatMap((part) => part.notes));
  if (chunks.length === 0) throw new AnalysisError('这句话没有拆出语块，换一个更完整的句子试试。');
  const predicateRoles = new Set<ChunkRole>(['谓语', '谓语+表语', '谓语+宾语', '主谓', '并列结构', '从句', '定语']);
  const predicateChunks = chunks.filter((chunk) => predicateRoles.has(chunk.role)).map((chunk) => chunk.text.replace(/[.!?;:,]+$/g, '').trim()).filter(Boolean);
  const predicateSummary = predicateChunks.slice(0, 5).map((text) => (text.length > 34 ? `${text.slice(0, 32)}…` : text)).join(' / ');
  const summary: GrammarNote = {
    title: '先抓主干，再看枝叶',
    body: predicateChunks.length > 0
      ? `圈出 ${predicateChunks.length} 个含谓语的语块：${predicateSummary}。先判断哪一块是主句谓语，再顺着连接词看从句，顺着介词 / 不定式看修饰成分。`
      : '没有识别到明显的谓语动词，可能是短语或标题。先确认它是不是一个完整句子。',
  };
  const notes = [summary, ...rules].slice(0, 6);
  const structure = `离线快拆：切成 ${chunks.length} 个语块，其中 ${predicateChunks.length} 块含谓语。彩色块是语块，深色块是主谓宾等成分提示。`;
  return {
    source: 'local',
    zh,
    en: clean,
    chunks,
    structure,
    notes,
    translateNote: '离线快拆按词性、连接词和常见句型规则生成，适合先抓大意和结构；自动切分遇到歧义时可能不够准。特别绕的长难句，可以切换到 AI 深度拆解或请教老师。',
  };
}
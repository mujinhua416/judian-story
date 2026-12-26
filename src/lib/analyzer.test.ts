import { describe, expect, it } from 'vitest';
import { AnalysisError, analyzeLocalSentence } from './analyzer';

function rolesOf(sentence: string) { return analyzeLocalSentence(sentence).chunks.map((chunk) => chunk.role); }

describe('offline sentence analyzer', () => {
  it('splits an adverbial clause, subject, predicate, infinitive and prepositional phrase', () => {
    const result = analyzeLocalSentence('Although it was raining, we still decided to go to the park.', '虽然下雨了，我们仍然决定去公园。');
    expect(result.source).toBe('local');
    expect(result.chunks.map((chunk) => chunk.role)).toEqual(['从句', '主语', '谓语', '不定式', '介词短语']);
    expect(result.chunks.map((chunk) => chunk.text).join(' ')).toBe('Although it was raining, we still decided to go to the park.');
    expect(result.notes.map((note) => note.title)).toContain('让步状语从句');
    expect(result.notes.map((note) => note.title)).toContain('进行时');
  });

  it('understands an object clause and does not mislabel if as a conditional', () => {
    const result = analyzeLocalSentence('I wonder if you could help me learn English.');
    expect(rolesOf('I wonder if you could help me learn English.')).toEqual(['主语', '谓语', '从句']);
    expect(result.notes.map((note) => note.title)).toContain('宾语从句用陈述语序');
    expect(result.notes.map((note) => note.title)).not.toContain('条件状语从句');
    expect(rolesOf('If it rains tomorrow, we will stay at home.')).toContain('从句');
  });

  it('breaks a relative clause away from the main predicate', () => {
    const sentence = 'The students who study hard will make progress every day.';
    const result = analyzeLocalSentence(sentence);
    expect(result.chunks.map((chunk) => chunk.role)).toEqual(['主语', '从句', '谓语']);
    expect(result.chunks[2].text).toBe('will make progress every day.');
    expect(result.notes[0].body).toContain('圈出 2 个含谓语的语块');
    expect(result.chunks.map((chunk) => chunk.text).join(' ')).toBe(sentence);
  });

  it('handles gerunds, correlatives and an inverted clause without false progressive notes', () => {
    expect(rolesOf('Reading not only broadens our horizons, but also allows us to relax.')).toEqual(['动名词', '并列结构', '并列结构', '不定式']);
    const book = analyzeLocalSentence('This is the most interesting book I have ever read.');
    expect(book.chunks.map((chunk) => chunk.role)).toEqual(['主语', '谓语+表语', '定语']);
    expect(book.notes.map((note) => note.title)).not.toContain('进行时');
    expect(book.chunks.map((chunk) => chunk.text).join(' ')).toBe('This is the most interesting book I have ever read.');
    const only = analyzeLocalSentence('Only by studying hard can you make your dreams come true.');
    expect(only.chunks[0].role).toBe('状语');
    expect(only.notes.map((note) => note.title)).toContain('only 置于句首的倒装');
  });

  it('attaches word-level glosses and reports unknown words honestly', () => {
    const result = analyzeLocalSentence('Students enjoy learning new words.');
    const words = result.chunks.flatMap((chunk) => chunk.words ?? []);
    expect(words.find((word) => word.word === 'Students')?.known).toBe(true);
    expect(words.find((word) => word.word === 'enjoy')?.zh).toContain('享受');
    const unknown = analyzeLocalSentence('Students zorblex the flimflam.');
    expect(unknown.chunks.some((chunk) => (chunk.words ?? []).some((word) => !word.known))).toBe(true);
    expect(unknown.chunks.some((chunk) => chunk.note.includes('本地词库暂未收录'))).toBe(true);
  });

  it('rejects empty, non-English and overlong input', () => {
    expect(() => analyzeLocalSentence('这是中文')).toThrow(AnalysisError);
    expect(() => analyzeLocalSentence('')).toThrow(AnalysisError);
    expect(() => analyzeLocalSentence('a'.repeat(500))).toThrow(AnalysisError);
  });
});

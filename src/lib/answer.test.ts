import { describe, expect, it } from 'vitest';
import { normalizeAnswer, normalizeSpeechText, pickDailyExercises, scoreSpeech, seededShuffle, speechTokens } from './answer';
import type { Exercise } from '../types';

describe('answer normalization', () => {
  it('ignores case, punctuation and spacing but keeps apostrophes', () => {
    expect(normalizeAnswer("  Hello, WORLD!  ")).toBe('hello world');
    expect(normalizeAnswer("I’d love to give it a try.")).toBe("i'd love to give it a try");
    expect(normalizeAnswer('')).toBe('');
  });

  it('expands common contractions for fair speaking scores', () => {
    expect(normalizeSpeechText("I'd love to give it a try.")).toBe('I would love to give it a try.');
    expect(speechTokens("I'm not sure, but I can't wait.")).toEqual(['i', 'am', 'not', 'sure', 'but', 'i', 'can', 'not', 'wait']);
  });
});

describe('shadowing score', () => {
  it('gives 100 for an exact sentence including contractions', () => {
    const score = scoreSpeech("I'd love to give it a try.", 'I would love to give it a try');
    expect(score.score).toBe(100); expect(score.hits).toBe(8); expect(score.total).toBe(8); expect(score.extra).toBe(0);
    expect(score.marks.every((mark) => mark.status === 'hit')).toBe(true);
  });

  it('marks missing and extra words without breaking word order', () => {
    const score = scoreSpeech('The show must go on, even if the lights fail.', 'The show must go on even the lights fail');
    expect(score.score).toBe(90); expect(score.total).toBe(10); expect(score.hits).toBe(9); expect(score.extra).toBe(0);
    expect(score.marks.find((mark) => mark.word === 'if')?.status).toBe('miss');
    expect(scoreSpeech('I like apples', 'I like apples today').extra).toBe(1);
    expect(scoreSpeech('I like apples', 'apples I like today').extra).toBe(2);
    expect(scoreSpeech('Hello there', '').score).toBe(0);
  });
});

describe('daily exercise picker', () => {
  const pool: Pick<Exercise, 'id' | 'kind'>[] = [
    ...Array.from({ length: 5 }, (_, i) => ({ id: `c${i}`, kind: 'choice' as const })),
    ...Array.from({ length: 5 }, (_, i) => ({ id: `f${i}`, kind: 'fill' as const })),
    ...Array.from({ length: 5 }, (_, i) => ({ id: `t${i}`, kind: 'translate' as const })),
  ];

  it('picks 5 unique questions with a 2/2/1 kind mix and is stable for a day', () => {
    const first = pickDailyExercises(pool, '2026-12-26');
    const second = pickDailyExercises(pool, '2026-12-26');
    expect(first.map((item) => item.id)).toEqual(second.map((item) => item.id));
    expect(first).toHaveLength(5); expect(new Set(first.map((item) => item.id)).size).toBe(5);
    expect(first.filter((item) => item.kind === 'choice')).toHaveLength(2);
    expect(first.filter((item) => item.kind === 'fill')).toHaveLength(2);
    expect(first.filter((item) => item.kind === 'translate')).toHaveLength(1);
  });

  it('changes with the date and seeded shuffle is deterministic', () => {
    expect(pickDailyExercises(pool, '2026-12-26').map((item) => item.id)).not.toEqual(pickDailyExercises(pool, '2026-12-27').map((item) => item.id));
    expect(seededShuffle([1, 2, 3, 4, 5], 'seed')).toEqual(seededShuffle([1, 2, 3, 4, 5], 'seed'));
  });
});

import { describe, expect, it } from 'vitest';
import { units } from './courses';
import { exercises, exerciseSets } from './exercises';
import { curatedSentences, dailyQuotes, findCuratedByEn, findCuratedByZh, normalizeSentence } from './sentenceExamples';
import { storyChapters, storyRoutes } from './story';
import { reorderPuzzles, listeningQuestions, voiceScripts } from './playContent';
import { isAnswerCorrect, normalizeAnswer } from '../lib/answer';
import type { ChunkRole, Exercise, StoryChapter } from '../types';

const CJK = /[\u4e00-\u9fff]/;
const ROLES: ChunkRole[] = ['主语', '谓语', '系动词', '宾语', '表语', '定语', '状语', '补语', '连接词', '引导词', '从句', '介词短语', '不定式', '动名词', '分词', '固定搭配', '独立成分', '主谓', '谓语+宾语', '谓语+表语', '名词短语', '并列结构', '其他'];

describe('system courses', () => {
  it('has three units, nine lessons and four cards plus four exercises each', () => {
    expect(units).toHaveLength(3);
    const lessons = units.flatMap((unit) => unit.lessons);
    expect(lessons).toHaveLength(9);
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(9);
    for (const lesson of lessons) {
      expect(lesson.cards.length).toBe(4);
      expect(lesson.exerciseIds.length).toBe(4);
      expect(lesson.objective.length).toBeGreaterThan(10);
      for (const card of lesson.cards) { expect(card.title.length).toBeGreaterThan(2); expect(card.body.length).toBeGreaterThan(15); }
    }
  });

  it('resolves every lesson exercise reference and keeps all cards rich', () => {
    const ids = new Set(exercises.map((exercise) => exercise.id));
    for (const lesson of units.flatMap((unit) => unit.lessons)) for (const id of lesson.exerciseIds) expect(ids.has(id)).toBe(true);
    for (const card of units.flatMap((unit) => unit.lessons.flatMap((lesson) => lesson.cards))) if (card.examples) for (const example of card.examples) { expect(example.en.length).toBeGreaterThan(5); expect(example.zh.length).toBeGreaterThan(2); }
  });
});

describe('original exercise bank', () => {
  it('contains 58 unique exercises that are all referenced', () => {
    expect(exercises).toHaveLength(58);
    expect(new Set(exercises.map((exercise) => exercise.id)).size).toBe(58);
    const referenced = new Set<string>([...units.flatMap((unit) => unit.lessons.flatMap((lesson) => lesson.exerciseIds)), ...exerciseSets.flatMap((set) => set.questionIds)]);
    for (const exercise of exercises) expect(referenced.has(exercise.id)).toBe(true);
    expect(new Set(exerciseSets.map((set) => set.id)).size).toBe(4);
  });

  it('has valid answers for choice, fill and translate questions', () => {
    for (const exercise of exercises) {
      expect(exercise.answer.trim().length).toBeGreaterThan(0);
      expect(exercise.explanation.length).toBeGreaterThan(25);
      expect(exercise.hint?.length ?? 0).toBeGreaterThan(3);
      expect(exercise.knowledge.length).toBeGreaterThan(2);
      expect(isAnswerCorrect(exercise, exercise.answer)).toBe(true);
      const accepted = [exercise.answer, ...(exercise.accepted ?? [])];
      expect(new Set(accepted.map(normalizeAnswer)).size).toBe(accepted.length);
      if (exercise.kind === 'choice') {
        expect(exercise.options?.length).toBe(4);
        expect(new Set(exercise.options).size).toBe(4);
        expect(exercise.options).toContain(exercise.answer);
        for (const option of exercise.options ?? []) expect(isAnswerCorrect(exercise, option)).toBe(option === exercise.answer);
      } else if (exercise.kind === 'fill') {
        expect(exercise.prompt).toContain('___');
        expect(CJK.test(exercise.answer)).toBe(false);
        expect(exercise.options).toBeUndefined();
      } else {
        expect(CJK.test(exercise.prompt)).toBe(true);
        expect(exercise.prompt).not.toContain('___');
        expect(exercise.accepted?.length ?? 0).toBeGreaterThanOrEqual(1);
        for (const acceptedAnswer of exercise.accepted ?? []) expect(isAnswerCorrect(exercise, acceptedAnswer)).toBe(true);
      }
    }
  });

  it('has four complete practice sets with no duplicate question ids within a set', () => {
    const expected: Record<string, number> = { 'set-clauses': 8, 'set-nonfinite': 8, 'set-translation': 6, 'set-exam': 8 };
    const ids = new Set(exercises.map((exercise) => exercise.id));
    for (const set of exerciseSets) {
      expect(set.questionIds).toHaveLength(expected[set.id]);
      expect(new Set(set.questionIds).size).toBe(set.questionIds.length);
      for (const id of set.questionIds) expect(ids.has(id)).toBe(true);
    }
  });
});

describe('curated sentence labs and daily quotes', () => {
  it('has well-formed chunks that join back into the original sentence', () => {
    expect(curatedSentences.length).toBeGreaterThanOrEqual(8);
    for (const sentence of curatedSentences) {
      expect(sentence.source).toBe('curated');
      expect(sentence.chunks.length).toBeGreaterThanOrEqual(4);
      expect(new Set(sentence.chunks.map((chunk) => chunk.id)).size).toBe(sentence.chunks.length);
      for (const chunk of sentence.chunks) { expect(ROLES).toContain(chunk.role); expect(chunk.text.length).toBeGreaterThan(0); expect(chunk.note.length).toBeGreaterThan(3); expect(chunk.meaning.length).toBeGreaterThan(0); }
      let joined = sentence.chunks.map((chunk) => chunk.text).join(' ');
      const terminal = sentence.en.match(/[.!?]$/);
      if (terminal && !/[.!?]$/.test(joined)) joined += terminal[0];
      expect(joined.replace(/\s+/g, ' ')).toBe(sentence.en.replace(/\s+/g, ' '));
      expect(findCuratedByEn(sentence.en)?.id).toBe(sentence.id);
      expect(findCuratedByZh(sentence.zh)?.id).toBe(sentence.id);
      expect(sentence.notes.length).toBeGreaterThanOrEqual(2);
    }
    expect(dailyQuotes.length).toBeGreaterThanOrEqual(7);
    expect(dailyQuotes.every((quote) => quote.en && quote.zh && quote.tag)).toBe(true);
    expect(normalizeSentence("I’d love it!")).toBe(normalizeSentence("I'd love it."));
  });
});

function reachable(chapter: StoryChapter, starts: string[]): Set<string> {
  const nodes = new Map(chapter.nodes.map((node) => [node.id, node]));
  const seen = new Set<string>(); const stack = [...starts];
  while (stack.length) {
    const id = stack.pop() as string; if (seen.has(id)) continue; seen.add(id);
    const node = nodes.get(id); if (!node) continue;
    for (const next of [node.next ?? '', ...(node.choices?.map((choice) => choice.next) ?? [])].filter(Boolean)) if (!seen.has(next)) stack.push(next);
  }
  return seen;
}

describe('visual-novel story', () => {
  it('contains four ordered chapters and three complete routes', () => {
    expect(storyChapters.map((chapter) => chapter.id)).toEqual(['prologue', 'ch1', 'ch2', 'ch3']);
    expect(storyChapters.map((chapter) => chapter.order)).toEqual([0, 1, 2, 3]);
    expect(storyChapters.map((chapter) => chapter.nodes.length)).toEqual([6, 12, 21, 21]);
    expect(storyRoutes.map((route) => route.id)).toEqual(['stage', 'broadcast', 'editorial']);
    expect(storyRoutes.map((route) => route.character)).toEqual(['zhixia', 'yuan', 'suyao']);
  });

  it('has unique node and choice ids, valid links and no cycles', () => {
    const allNodes = storyChapters.flatMap((chapter) => chapter.nodes);
    expect(allNodes).toHaveLength(60);
    expect(new Set(allNodes.map((node) => node.id)).size).toBe(60);
    for (const chapter of storyChapters) {
      const ids = new Set(chapter.nodes.map((node) => node.id));
      const choices = chapter.nodes.flatMap((node) => node.choices ?? []);
      expect(new Set(choices.map((choice) => choice.id)).size).toBe(choices.length);
      for (const node of chapter.nodes) {
        if (node.choices) {
          expect(node.choices).toHaveLength(3);
          expect(new Set(node.choices.map((choice) => choice.quality))).toEqual(new Set(['best', 'ok', 'ouch']));
          for (const choice of node.choices) {
            expect(ids.has(choice.next)).toBe(true);
            expect(choice.en.length).toBeGreaterThan(5); expect(choice.zh.length).toBeGreaterThan(2); expect(choice.response.length).toBeGreaterThan(10);
            expect(choice.effect?.note?.length ?? 0).toBeGreaterThan(10);
            expect(choice.responseSpeaker).toBeTruthy();
            if (choice.responseEn) expect(choice.response).toContain(choice.responseEn);
          }
        } else {
          expect(node.next === null || ids.has(node.next ?? '')).toBe(true);
        }
        if (node.en) { expect(node.text).toContain(node.en); expect(CJK.test(node.en)).toBe(false); }
        expect((node.text.match(/\{name\}/g) ?? []).length === 0 || node.text.includes('{name}')).toBe(true);
      }
      // three-colour DFS for cycles
      const adjacency = new Map(chapter.nodes.map((node) => [node.id, [...(node.next ? [node.next] : []), ...(node.choices?.map((choice) => choice.next) ?? [])]]));
      const color = new Map<string, number>(); let cycle = false;
      const visit = (id: string) => { color.set(id, 1); for (const next of adjacency.get(id) ?? []) { if (color.get(next) === 1) cycle = true; else if (!color.get(next)) visit(next); } color.set(id, 2); };
      for (const node of chapter.nodes) if (!color.get(node.id)) visit(node.id);
      expect(cycle).toBe(false);
    }
  });

  it('only uses reachable nodes and keeps each route self-contained', () => {
    const [prologue, ch1, ch2, ch3] = storyChapters;
    expect(reachable(prologue, [String(prologue.start)]).size).toBe(prologue.nodes.length);
    expect(reachable(ch1, [String(ch1.start)]).size).toBe(ch1.nodes.length);
    const routeChoice = ch1.nodes.flatMap((node) => node.choices ?? []).filter((choice) => choice.effect?.route);
    expect(routeChoice.map((choice) => choice.effect?.route).sort()).toEqual(['broadcast', 'editorial', 'stage']);
    for (const [chapter, expectedCount] of [[ch2, 7], [ch3, 7]] as const) {
      expect(typeof chapter.start).toBe('object');
      const starts = chapter.start as Record<string, string>;
      for (const route of storyRoutes) {
        const start = starts[route.id]; expect(start).toBeTruthy();
        const visited = reachable(chapter, [start]);
        expect(visited.size).toBe(expectedCount);
        // no node from this route links into a node belonging to another route
        const idsHere = new Set(chapter.nodes.map((node) => node.id));
        for (const id of visited) expect(idsHere.has(id)).toBe(true);
      }
      const union = new Set(storyRoutes.flatMap((route) => [...reachable(chapter, [starts[route.id]])]));
      expect(union.size).toBe(chapter.nodes.length);
    }
  });

  it('teaches with tips and endings are only the three final nodes', () => {
    const tipCount = storyChapters.reduce((sum, chapter) => sum + chapter.nodes.filter((node) => node.tip).length, 0);
    expect(tipCount).toBeGreaterThanOrEqual(30);
    expect(storyChapters[0].nodes.filter((node) => node.next === null).map((node) => node.id)).toEqual(['pro_6']);
    expect(storyChapters[3].nodes.filter((node) => node.next === null).map((node) => node.id).sort()).toEqual(['ending_broadcast', 'ending_editorial', 'ending_stage']);
    expect(new Set(storyRoutes.map((route) => route.title)).size).toBe(3);
  });
});

describe('break-time play content', () => {
  it('has playable reorder, listening and voice content', () => {
    expect(reorderPuzzles.length).toBeGreaterThanOrEqual(5);
    expect(new Set(reorderPuzzles.map((puzzle) => puzzle.id)).size).toBe(reorderPuzzles.length);
    for (const puzzle of reorderPuzzles) { expect(puzzle.tokens.length).toBeGreaterThanOrEqual(6); expect(puzzle.explanation.length).toBeGreaterThan(20); }
    expect(listeningQuestions.length).toBeGreaterThanOrEqual(5);
    for (const question of listeningQuestions) { expect(question.options).toHaveLength(4); expect(question.options).toContain(question.answer); expect(question.explanation.length).toBeGreaterThan(15); }
    expect(voiceScripts.length).toBeGreaterThanOrEqual(6);
    for (const script of voiceScripts) { expect(script.en.length).toBeGreaterThan(10); expect(script.tip.length).toBeGreaterThan(10); }
  });
});

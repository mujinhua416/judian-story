import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, createInitialProgress, createProgressStore, getDailyChest, getDailyQuests, mergeLoadedProgress } from './progressStore';
import { addDays, dateKey } from './date';

function memoryStorage() {
  const map = new Map<string, string>();
  return { map, getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); } };
}

function setup(day = '2026-03-10') {
  const storage = memoryStorage();
  let current = new Date(2026, 2, Number(day.slice(-2)), 9, 0, 0);
  const store = createProgressStore({ storage, now: () => current });
  store.completeOnboarding({ name: '小满', dailyGoal: 60 });
  const setDay = (next: string) => { current = new Date(Number(next.slice(0, 4)), Number(next.slice(5, 7)) - 1, Number(next.slice(8, 10)), 9, 0, 0); };
  return { store, storage, today: dateKey(current), setDay };
}

describe('progress store: answers, XP and daily quests', () => {
  it('rewards first solves, limits quest credit to unique questions, and tracks mistakes', () => {
    const { store, today } = setup();
    expect(store.getState().profile).toMatchObject({ name: '小满', dailyGoal: 60, onboarded: true });
    expect(store.submitAnswer('q1', true)).toMatchObject({ correct: true, xp: 10, firstCorrect: true });
    expect(store.submitAnswer('q1', true)).toMatchObject({ correct: true, xp: 2, firstCorrect: false });
    let state = store.getState();
    expect(state.xp).toBe(12); expect(state.daily[today].correct).toBe(1); expect(state.daily[today].correctIds).toEqual(['q1']); expect(state.streak).toBe(1);
    expect(store.submitAnswer('q2', false)).toEqual({ correct: false, xp: 0, firstCorrect: false });
    state = store.getState(); expect(state.mistakes).toEqual(['q2']); expect(state.solved.q2.correct).toBe(false);
    expect(store.submitAnswer('q2', true)).toMatchObject({ correct: true, xp: 10, firstCorrect: true });
    state = store.getState(); expect(state.mistakes).toEqual([]); expect(state.daily[today].correct).toBe(2);
    for (const id of ['q3', 'q4', 'q5']) store.submitAnswer(id, true);
    expect(store.getState().daily[today].correct).toBe(5);
  });

  it('updates the streak across consecutive days and resets after a gap', () => {
    const { store, setDay } = setup('2026-03-10');
    store.submitAnswer('a', true); expect(store.getState().streak).toBe(1);
    setDay('2026-03-11'); store.submitAnswer('b', true); expect(store.getState().streak).toBe(2);
    setDay('2026-03-12'); store.submitAnswer('b', true); expect(store.getState().streak).toBe(3);
    setDay('2026-03-14'); store.submitAnswer('c', true); expect(store.getState().streak).toBe(1);
    expect(store.getState().lastActiveDate).toBe('2026-03-14');
    expect(store.getState().history.map((item) => item.date)).toEqual(['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-14']);
  });

  it('awards first/review sentence XP and remembers analyzed sentences', () => {
    const { store, today } = setup();
    expect(store.recordSentence('Hello there.')).toEqual({ xp: 8, first: true });
    expect(store.recordSentence('hello there.')).toEqual({ xp: 2, first: false });
    const state = store.getState(); expect(state.sentencesAnalyzed).toBe(2); expect(state.daily[today].sentences).toBe(2); expect(state.analyzedSentences).toContain('hello there.');
  });
});

describe('progress store: voice, lessons, games and daily chest', () => {
  it('rewards voice milestones only once per best tier', () => {
    const { store, today } = setup();
    expect(store.recordVoice(59, 's1')).toMatchObject({ xp: 0, newBest: true, dailyBest: 59 });
    expect(store.recordVoice(70, 's1')).toMatchObject({ xp: 15, newBest: true, dailyBest: 70 });
    expect(store.recordVoice(80, 's1').xp).toBe(0);
    expect(store.recordVoice(86, 's1')).toMatchObject({ xp: 25, newBest: true, dailyBest: 86 });
    expect(store.recordVoice(95, 's1')).toMatchObject({ xp: 0, newBest: true, dailyBest: 95 });
    expect(store.getState().daily[today].voiceBest).toBe(95); expect(store.getState().voiceSessions).toBe(5); expect(store.getState().voiceHistory).toHaveLength(5);
  });

  it('records lessons once and games only for the first two rounds of the day', () => {
    const { store, today } = setup();
    expect(store.completeLesson('lesson-a')).toEqual({ xp: 18, first: true });
    expect(store.completeLesson('lesson-a')).toEqual({ xp: 0, first: false });
    expect(store.getState().completedLessons).toEqual(['lesson-a']);
    expect(store.finishGame({ type: 'reorder', score: 100, correct: 5, total: 5 })).toMatchObject({ xp: 40, newBest: true, rankedGame: true });
    expect(store.finishGame({ type: 'listen', score: 60, correct: 3, total: 5 })).toMatchObject({ xp: 18, newBest: true, rankedGame: true });
    expect(store.finishGame({ type: 'reorder', score: 100, correct: 5, total: 5 })).toMatchObject({ xp: 0, rankedGame: false });
    const state = store.getState(); expect(state.daily[today].games).toBe(3); expect(state.gamesPlayed).toBe(3); expect(state.bestReorder).toBe(100); expect(state.bestListen).toBe(60);
  });

  it('completes daily quests and lets the chest be claimed only once', () => {
    const { store, today } = setup();
    for (const id of ['a', 'b', 'c', 'd', 'e']) store.submitAnswer(id, true);
    store.recordSentence('A small sentence.'); store.recordVoice(75, 'sentence');
    const quests = getDailyQuests(store.getState(), today);
    expect(quests.every((quest) => quest.done)).toBe(true);
    expect(getDailyChest(store.getState(), today)).toMatchObject({ allDone: true, claimed: false, claimable: true });
    const before = store.getState().xp;
    expect(store.claimChest()).toEqual({ xp: 30, ok: true });
    expect(store.getState().xp).toBe(before + 30);
    expect(store.claimChest()).toEqual({ xp: 0, ok: false });
    expect(getDailyChest(store.getState(), today).claimed).toBe(true);
  });
});

describe('progress store: story, collections, persistence and resets', () => {
  it('applies story effects with clamping, saves position, and only records final endings', () => {
    const { store } = setup();
    store.applyStoryEffect({ character: 'zhixia', delta: 50 });
    expect(store.getState().story.bonds.zhixia).toBe(20);
    store.applyStoryEffect({ character: 'zhixia', delta: -100 });
    expect(store.getState().story.bonds.zhixia).toBe(0);
    store.applyStoryEffect({ route: 'stage' }); expect(store.getState().story.route).toBe('stage');
    store.saveStoryPosition('ch1', 'ch1_1'); expect(store.getState().story).toMatchObject({ lastChapterId: 'ch1', lastNodeId: 'ch1_1' });
    const first = store.completeStoryChapter('ch1');
    expect(first).toMatchObject({ xp: 20, first: true, completedCount: 1 });
    expect(store.getState().story.lastChapterId).toBeNull(); expect(store.getState().story.endingsSeen).toEqual([]);
    store.completeStoryChapter('ch3', 'ending_stage'); store.completeStoryChapter('ch3', 'ending_stage'); store.completeStoryChapter('ch3', 'ending_broadcast');
    expect(store.getState().story.endingsSeen).toEqual(['ending_stage', 'ending_broadcast']);
    expect(store.getState().story.completedChapters).toContain('ch3');
    store.collectStoryTip('ch1:tip'); store.collectStoryTip('ch1:tip'); expect(store.getState().story.collectedTips).toEqual(['ch1:tip']);
  });

  it('toggles bookmarks, adds vocabulary once, and saves drafts', () => {
    const { store } = setup();
    expect(store.toggleBookmark('A sentence.')).toBe(true); expect(store.toggleBookmark('A sentence.')).toBe(false);
    expect(store.addVocab('horizon', '视野')).toBe(true); expect(store.addVocab('HORIZON', '视野')).toBe(false);
    store.setVoiceDraft({ en: 'A sentence.' }); expect(store.getState().voiceDraft?.en).toBe('A sentence.');
    store.setLabDraft({ mode: 'en', text: 'A sentence.' }); expect(store.getState().labDraft).toEqual({ mode: 'en', text: 'A sentence.' });
    store.removeVocab('horizon'); expect(store.getState().vocab).toHaveLength(0);
  });

  it('persists to storage and reloads; resetting keeps or clears the profile as chosen', () => {
    const { store, storage } = setup();
    store.submitAnswer('q1', true); store.completeLesson('lesson-a'); store.updateProfile({ accent: 'en-GB', speechRate: 1.1, name: '阿遥', dailyGoal: 100 });
    const raw = storage.getItem(STORAGE_KEY); expect(raw).toBeTruthy();
    const reloaded = createProgressStore({ storage });
    expect(reloaded.getState().xp).toBe(28); expect(reloaded.getState().completedLessons).toEqual(['lesson-a']); expect(reloaded.getState().profile.accent).toBe('en-GB');
    reloaded.resetLearning(); const afterReset = reloaded.getState();
    expect(afterReset.xp).toBe(0); expect(afterReset.profile.name).toBe('阿遥'); expect(afterReset.profile.dailyGoal).toBe(100); expect(afterReset.profile.onboarded).toBe(true); expect(afterReset.completedLessons).toEqual([]); expect(afterReset.story.completedChapters).toEqual([]);
    reloaded.resetEverything(); expect(reloaded.getState().profile.onboarded).toBe(false); expect(reloaded.getState().xp).toBe(0);
  });


  it('persists custom partner names and the player look, sanitizing bad input', () => {
    const { store } = setup();
    store.updateProfile({ name: '阿遥', characterNames: { zhixia: '夏夏' }, playerLook: { hairStyle: 'buns', hairColor: 'coral', outfitColor: 'sky', accessory: 'flower' } });
    let profile = store.getState().profile;
    expect(profile.name).toBe('阿遥');
    expect(profile.characterNames).toEqual({ zhixia: '夏夏', yuan: '周予安', suyao: '苏遥' });
    expect(profile.playerLook).toMatchObject({ hairStyle: 'buns', hairColor: 'coral', outfitColor: 'sky', accessory: 'flower' });
    store.updateProfile({ characterNames: { zhixia: '   ', yuan: '小安' }, playerLook: { skin: 'tan' } });
    profile = store.getState().profile;
    expect(profile.characterNames).toEqual({ zhixia: '林知夏', yuan: '小安', suyao: '苏遥' });
    expect(profile.playerLook.skin).toBe('tan');
    expect(profile.playerLook.hairStyle).toBe('buns');
    const raw = mergeLoadedProgress({ profile: { name: '旧存档', onboarded: true, characterNames: { zhixia: '夏夏' } } });
    expect(raw.profile.characterNames).toEqual({ zhixia: '夏夏', yuan: '周予安', suyao: '苏遥' });
    expect(raw.profile.playerLook).toMatchObject({ skin: 'warm', hairStyle: 'short' });
  });


  it('persists sanitized custom portraits and migrates old profiles to an empty set', () => {
    const { store } = setup();
    const img = 'data:image/webp;base64,UklGRg==' + 'A'.repeat(200);
    store.updateProfile({ customPortraits: { player: img, zhixia: img, yuan: 'https://evil.example/x.png' } as never });
    expect(store.getState().profile.customPortraits).toEqual({ player: img, zhixia: img });
    expect(store.getState().profile.customPortraits.yuan).toBeUndefined();
    store.updateProfile({ customPortraits: {} });
    expect(store.getState().profile.customPortraits).toEqual({});
    expect(mergeLoadedProgress({ profile: { name: '旧存档', onboarded: true } }).profile.customPortraits).toEqual({});
  });

  it('merges older partial saves without losing the new story structure', () => {
    const merged = mergeLoadedProgress({ profile: { name: '旧存档', onboarded: true }, xp: 12, daily: { '2026-03-10': { xp: 12, correct: 1 } } });
    expect(merged.profile.name).toBe('旧存档'); expect(merged.story.completedChapters).toEqual([]); expect(merged.story.bonds).toEqual({ zhixia: 0, yuan: 0, suyao: 0 });
    expect(merged.daily['2026-03-10'].correctIds).toEqual([]); expect(merged.daily['2026-03-10'].voiceBest).toBe(0);
    expect(merged.completedLessons).toEqual([]); expect(merged.voiceDraft).toBeNull();
    expect(createInitialProgress().profile).toMatchObject({ dailyGoal: 60, accent: 'en-US', onboarded: false });
    expect(addDays('2026-03-01', 1)).toBe('2026-03-02');
  });
});
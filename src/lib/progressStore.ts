import type { Accent, BondCharacterId, CharacterNames, CustomPortraits, DailyRecord, FinishGamePayload, PlayerLook, ProgressState, RouteId, StoryEffect, StoryProgress } from '../types';
import { addDays, dateKey } from './date';
import { DEFAULT_CHARACTER_NAMES, DEFAULT_PLAYER_LOOK, sanitizeCharacterNames, sanitizeCustomPortraits, sanitizePlayerLook } from './identity';

export const STORAGE_KEY = 'judian.progress.v1';
export const DEFAULT_DAILY_GOALS = [30, 60, 100] as const;

const emptyDaily = (): DailyRecord => ({
  xp: 0,
  sentences: 0,
  correct: 0,
  correctIds: [],
  voiceBest: 0,
  games: 0,
  practiceSets: 0,
  chestClaimed: false,
  tavernChats: 0,
});

export function createInitialStoryProgress(): StoryProgress {
  return {
    completedChapters: [],
    route: null,
    bonds: { zhixia: 0, yuan: 0, suyao: 0 },
    lastChapterId: null,
    lastNodeId: null,
    flags: [],
    collectedTips: [],
    endingsSeen: [],
  };
}

function mergeLoadedStory(raw: unknown): StoryProgress {
  const base = createInitialStoryProgress();
  if (!raw || typeof raw !== 'object') return base;
  const value = raw as Partial<StoryProgress>;
  return {
    ...base,
    ...value,
    bonds: { ...base.bonds, ...(value.bonds ?? {}) },
    completedChapters: asArray(value.completedChapters),
    flags: asArray(value.flags),
    collectedTips: asArray(value.collectedTips),
    endingsSeen: asArray(value.endingsSeen),
    lastChapterId: value.lastChapterId ?? null,
    lastNodeId: value.lastNodeId ?? null,
    route: value.route ?? null,
  };
}

export function createInitialProgress(): ProgressState {
  return {
    profile: { name: '同学', dailyGoal: 60, accent: 'en-US', speechRate: 0.9, onboarded: false, characterNames: { ...DEFAULT_CHARACTER_NAMES }, playerLook: { ...DEFAULT_PLAYER_LOOK }, customPortraits: {} },
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    activeDates: [],
    daily: {},
    history: [],
    completedLessons: [],
    solved: {},
    mistakes: [],
    bookmarks: [],
    analyzedSentences: [],
    vocab: [],
    voiceSessions: 0,
    sentencesAnalyzed: 0,
    gamesPlayed: 0,
    bestReorder: 0,
    bestListen: 0,
    voiceHistory: [],
    dailyChestDates: [],
    setCompletions: [],
    voiceDraft: null,
    labDraft: null,
    story: createInitialStoryProgress(),
  };
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    /* 某些隐私模式下 localStorage 不可用，应用仍可运行 */
  }
  return null;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function mergeLoadedProgress(raw: unknown): ProgressState {
  const base = createInitialProgress();
  if (!raw || typeof raw !== 'object') return base;
  const value = raw as Partial<ProgressState>;
  const rawDaily = value.daily && typeof value.daily === 'object' ? value.daily : {};
  const daily: Record<string, DailyRecord> = {};
  for (const [key, record] of Object.entries(rawDaily)) {
    daily[key] = { ...emptyDaily(), ...(record as Partial<DailyRecord>), correctIds: asArray<string>((record as DailyRecord)?.correctIds) };
  }
  const rawProfile = (value.profile ?? {}) as Partial<ProgressState['profile']>;
  const profile: ProgressState['profile'] = {
    ...base.profile,
    ...rawProfile,
    characterNames: sanitizeCharacterNames(rawProfile.characterNames),
    playerLook: sanitizePlayerLook(rawProfile.playerLook),
    customPortraits: sanitizeCustomPortraits(rawProfile.customPortraits),
  };
  return {
    ...base,
    ...value,
    profile,
    daily,
    activeDates: asArray(value.activeDates),
    history: asArray(value.history),
    completedLessons: asArray(value.completedLessons),
    solved: value.solved && typeof value.solved === 'object' ? value.solved : {},
    mistakes: asArray(value.mistakes),
    bookmarks: asArray(value.bookmarks),
    analyzedSentences: asArray(value.analyzedSentences),
    vocab: asArray(value.vocab),
    voiceHistory: asArray(value.voiceHistory),
    dailyChestDates: asArray(value.dailyChestDates),
    setCompletions: asArray(value.setCompletions),
    voiceDraft: value.voiceDraft ?? null,
    labDraft: value.labDraft ?? null,
    story: mergeLoadedStory(value.story),
  };
}

function ensureDaily(state: ProgressState, day: string): DailyRecord {
  const current = state.daily[day];
  return current ? { ...current, correctIds: [...current.correctIds] } : emptyDaily();
}

function addXp(state: ProgressState, amount: number, today: string): ProgressState {
  if (amount <= 0) return state;
  const record = ensureDaily(state, today);
  record.xp += amount;
  const yesterday = addDays(today, -1);
  let streak = state.streak;
  if (state.lastActiveDate !== today) {
    streak = state.lastActiveDate === yesterday ? state.streak + 1 : 1;
  }
  const activeDates = state.activeDates.includes(today)
    ? state.activeDates
    : [...state.activeDates, today].slice(-120);
  const history = [...state.history];
  const index = history.findIndex((item) => item.date === today);
  if (index >= 0) history[index] = { date: today, xp: history[index].xp + amount };
  else history.push({ date: today, xp: amount });
  history.sort((a, b) => a.date.localeCompare(b.date));
  return {
    ...state,
    xp: state.xp + amount,
    streak,
    lastActiveDate: today,
    activeDates,
    history: history.slice(-90),
    daily: { ...state.daily, [today]: record },
  };
}

export interface Quest {
  id: 'sentence' | 'voice' | 'correct';
  title: string;
  hint: string;
  current: number;
  target: number;
  unit: string;
  done: boolean;
}

export function getDailyQuests(state: ProgressState, today: string = dateKey()): Quest[] {
  const day = state.daily[today] ?? emptyDaily();
  return [
    {
      id: 'sentence',
      title: '拆解 1 个句子',
      hint: '去拆句台，把一个句子拆明白',
      current: Math.min(day.sentences, 1),
      target: 1,
      unit: '句',
      done: day.sentences >= 1,
    },
    {
      id: 'voice',
      title: '跟读拿到 70 分',
      hint: '开口练一次，别怕嘴瓢',
      current: Math.min(day.voiceBest, 70),
      target: 70,
      unit: '分',
      done: day.voiceBest >= 70,
    },
    {
      id: 'correct',
      title: '答对 5 道实战题',
      hint: '每日一练、专项或课程练习都算',
      current: Math.min(day.correct, 5),
      target: 5,
      unit: '题',
      done: day.correct >= 5,
    },
  ];
}

export function getDailyChest(state: ProgressState, today: string = dateKey()) {
  const day = state.daily[today] ?? emptyDaily();
  const quests = getDailyQuests(state, today);
  const allDone = quests.every((quest) => quest.done);
  const claimed = Boolean(day.chestClaimed);
  return { allDone, claimed, claimable: allDone && !claimed };
}

export interface AnswerOutcome {
  correct: boolean;
  xp: number;
  firstCorrect: boolean;
}

export interface VoiceOutcome {
  xp: number;
  newBest: boolean;
  dailyBest: number;
}

export interface GameOutcome {
  xp: number;
  newBest: boolean;
  rankedGame: boolean;
}

export interface ProgressStore {
  getState: () => ProgressState;
  subscribe: (listener: () => void) => () => void;
  updateProfile: (patch: Partial<{ name: string; dailyGoal: number; accent: Accent; speechRate: number; characterNames: Partial<CharacterNames>; playerLook: Partial<PlayerLook>; customPortraits: CustomPortraits }>) => void;
  completeOnboarding: (profile: { name: string; dailyGoal: number; accent?: Accent }) => void;
  submitAnswer: (exerciseId: string, correct: boolean) => AnswerOutcome;
  recordSentence: (en: string) => { xp: number; first: boolean };
  recordVoice: (score: number, sentence: string) => VoiceOutcome;
  completeLesson: (lessonId: string) => { xp: number; first: boolean };
  finishGame: (payload: FinishGamePayload) => GameOutcome;
  recordSetCompletion: (setId: string, correct: number, total: number) => void;
  claimChest: () => { xp: number; ok: boolean };
  toggleBookmark: (sentence: string) => boolean;
  addVocab: (word: string, zh: string, phonetic?: string) => boolean;
  removeVocab: (word: string) => void;
  setVoiceDraft: (draft: { en: string; zh?: string } | null) => void;
  setLabDraft: (draft: { mode: 'zh' | 'en'; text: string } | null) => void;
  saveStoryPosition: (chapterId: string, nodeId: string) => void;
  applyStoryEffect: (effect: StoryEffect) => void;
  recordTavernChat: (character?: BondCharacterId) => { xp: number; bond: number };
  collectStoryTip: (tipId: string) => void;
  completeStoryChapter: (chapterId: string, endingNodeId?: string) => { xp: number; first: boolean; completedCount: number };
  resetLearning: () => void;
  resetEverything: () => void;
}

export interface ProgressStoreOptions {
  storage?: StorageLike | null;
  now?: () => Date;
}

export function createProgressStore(options: ProgressStoreOptions = {}): ProgressStore {
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  const now = options.now ?? (() => new Date());
  let state: ProgressState = createInitialProgress();
  if (storage) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw) state = mergeLoadedProgress(JSON.parse(raw));
    } catch {
      state = createInitialProgress();
    }
  }
  const listeners = new Set<() => void>();

  function persist(next: ProgressState): void {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* 存储已满或被禁用时，本次会话仍然可以继续 */
    }
  }

  function commit(updater: (current: ProgressState) => ProgressState): void {
    const next = updater(state);
    if (next === state) return;
    state = next;
    persist(state);
    listeners.forEach((listener) => listener());
  }

  const store: ProgressStore = {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    updateProfile(patch) {
      commit((current) => {
        const profile = { ...current.profile };
        if (typeof patch.name === 'string' && patch.name.trim()) profile.name = patch.name.trim().slice(0, 12);
        if (typeof patch.dailyGoal === 'number' && patch.dailyGoal > 0) profile.dailyGoal = patch.dailyGoal;
        if (patch.accent === 'en-US' || patch.accent === 'en-GB') profile.accent = patch.accent;
        if (typeof patch.speechRate === 'number') profile.speechRate = Math.min(1.2, Math.max(0.6, patch.speechRate));
        if (patch.characterNames) profile.characterNames = sanitizeCharacterNames({ ...profile.characterNames, ...patch.characterNames });
        if (patch.playerLook) profile.playerLook = sanitizePlayerLook({ ...profile.playerLook, ...patch.playerLook });
        if (patch.customPortraits) profile.customPortraits = sanitizeCustomPortraits(patch.customPortraits);
        return { ...current, profile };
      });
    },

    completeOnboarding(profileInput) {
      commit((current) => ({
        ...current,
        profile: {
          ...current.profile,
          name: profileInput.name.trim().slice(0, 12) || '同学',
          dailyGoal: profileInput.dailyGoal > 0 ? profileInput.dailyGoal : 60,
          accent: profileInput.accent === 'en-GB' ? 'en-GB' : 'en-US',
          onboarded: true,
        },
      }));
    },

    submitAnswer(exerciseId, correct) {
      const outcome: AnswerOutcome = { correct, xp: 0, firstCorrect: false };
      commit((current) => {
        const today = dateKey(now());
        const stamp = now().getTime();
        const previous = current.solved[exerciseId];
        const firstCorrect = correct && !previous?.correct;
        let next: ProgressState = {
          ...current,
          solved: {
            ...current.solved,
            [exerciseId]: { correct, attempts: (previous?.attempts ?? 0) + 1, lastAt: stamp },
          },
        };
        if (correct) {
          const daily = ensureDaily(next, today);
          if (!daily.correctIds.includes(exerciseId)) {
            daily.correctIds.push(exerciseId);
            daily.correct += 1;
          }
          next = { ...next, daily: { ...next.daily, [today]: daily }, mistakes: next.mistakes.filter((id) => id !== exerciseId) };
          const gain = firstCorrect ? 10 : 2;
          next = addXp(next, gain, today);
          outcome.xp = gain;
          outcome.firstCorrect = firstCorrect;
        } else {
          next = { ...next, mistakes: next.mistakes.includes(exerciseId) ? next.mistakes : [exerciseId, ...next.mistakes].slice(0, 100) };
        }
        return next;
      });
      return outcome;
    },

    recordSentence(en) {
      const result = { xp: 0, first: false };
      commit((current) => {
        const today = dateKey(now());
        const normalized = en.trim().toLowerCase().replace(/\s+/g, ' ');
        if (!normalized) return current;
        const first = !current.analyzedSentences.includes(normalized);
        const daily = ensureDaily(current, today);
        daily.sentences += 1;
        const gain = first ? 8 : 2;
        let next: ProgressState = {
          ...current,
          daily: { ...current.daily, [today]: daily },
          sentencesAnalyzed: current.sentencesAnalyzed + 1,
          analyzedSentences: first ? [...current.analyzedSentences, normalized].slice(-250) : current.analyzedSentences,
        };
        next = addXp(next, gain, today);
        result.xp = gain;
        result.first = first;
        return next;
      });
      return result;
    },

    recordVoice(score, sentence) {
      const rounded = Math.max(0, Math.min(100, Math.round(score)));
      const result: VoiceOutcome = { xp: 0, newBest: false, dailyBest: rounded };
      commit((current) => {
        const today = dateKey(now());
        const daily = ensureDaily(current, today);
        const previousBest = daily.voiceBest;
        const newBest = rounded > previousBest;
        daily.voiceBest = Math.max(previousBest, rounded);
        let next: ProgressState = {
          ...current,
          daily: { ...current.daily, [today]: daily },
          voiceSessions: current.voiceSessions + 1,
          voiceHistory: [...current.voiceHistory, { date: today, score: rounded, sentence }].slice(-30),
        };
        let gain = 0;
        if (rounded >= 85 && previousBest < 85) gain = 25;
        else if (rounded >= 60 && previousBest < 60) gain = 15;
        next = addXp(next, gain, today);
        result.xp = gain;
        result.newBest = newBest;
        result.dailyBest = daily.voiceBest;
        return next;
      });
      return result;
    },

    completeLesson(lessonId) {
      const result = { xp: 0, first: false };
      commit((current) => {
        if (current.completedLessons.includes(lessonId)) return current;
        const today = dateKey(now());
        result.first = true;
        result.xp = 18;
        const next = addXp({ ...current, completedLessons: [...current.completedLessons, lessonId] }, 18, today);
        return next;
      });
      return result;
    },

    finishGame(payload) {
      const result: GameOutcome = { xp: 0, newBest: false, rankedGame: false };
      commit((current) => {
        const today = dateKey(now());
        const daily = ensureDaily(current, today);
        const previousBest = payload.type === 'reorder' ? current.bestReorder : current.bestListen;
        const rankedGame = daily.games < 2;
        daily.games += 1;
        const gain = rankedGame ? payload.correct * 6 + (payload.total > 0 && payload.correct === payload.total ? 10 : 0) : 0;
        let next: ProgressState = {
          ...current,
          daily: { ...current.daily, [today]: daily },
          gamesPlayed: current.gamesPlayed + 1,
          bestReorder: payload.type === 'reorder' ? Math.max(current.bestReorder, payload.score) : current.bestReorder,
          bestListen: payload.type === 'listen' ? Math.max(current.bestListen, payload.score) : current.bestListen,
        };
        next = addXp(next, gain, today);
        result.xp = gain;
        result.newBest = payload.score > previousBest;
        result.rankedGame = rankedGame;
        return next;
      });
      return result;
    },

    recordSetCompletion(setId, correct, total) {
      commit((current) => {
        const today = dateKey(now());
        const daily = ensureDaily(current, today);
        daily.practiceSets += 1;
        return {
          ...current,
          daily: { ...current.daily, [today]: daily },
          setCompletions: [...current.setCompletions, { setId, date: today, correct, total }].slice(-100),
        };
      });
    },

    claimChest() {
      const result = { xp: 0, ok: false };
      commit((current) => {
        const today = dateKey(now());
        const chest = getDailyChest(current, today);
        if (!chest.claimable) return current;
        const daily = ensureDaily(current, today);
        daily.chestClaimed = true;
        const next = addXp(
          {
            ...current,
            daily: { ...current.daily, [today]: daily },
            dailyChestDates: [...current.dailyChestDates, today],
          },
          30,
          today,
        );
        result.xp = 30;
        result.ok = true;
        return next;
      });
      return result;
    },

    toggleBookmark(sentence) {
      const clean = sentence.trim();
      if (!clean) return false;
      let added = false;
      commit((current) => {
        if (current.bookmarks.includes(clean)) {
          added = false;
          return { ...current, bookmarks: current.bookmarks.filter((item) => item !== clean) };
        }
        added = true;
        return { ...current, bookmarks: [clean, ...current.bookmarks].slice(0, 80) };
      });
      return added;
    },

    addVocab(word, zh, phonetic) {
      const clean = word.trim();
      if (!clean) return false;
      let added = false;
      commit((current) => {
        if (current.vocab.some((item) => item.word.toLowerCase() === clean.toLowerCase())) return current;
        added = true;
        return {
          ...current,
          vocab: [...current.vocab, { word: clean, zh, phonetic, addedAt: now().getTime() }].slice(-300),
        };
      });
      return added;
    },

    removeVocab(word) {
      commit((current) => ({ ...current, vocab: current.vocab.filter((item) => item.word !== word) }));
    },

    setVoiceDraft(draft) {
      commit((current) => ({ ...current, voiceDraft: draft }));
    },

    setLabDraft(draft) {
      commit((current) => ({ ...current, labDraft: draft }));
    },

    saveStoryPosition(chapterId, nodeId) {
      commit((current) => ({
        ...current,
        story: { ...current.story, lastChapterId: chapterId, lastNodeId: nodeId },
      }));
    },

    recordTavernChat(character) {
      const result = { xp: 0, bond: 0 };
      commit((current) => {
        const today = dateKey(now());
        const daily = ensureDaily(current, today);
        const count = daily.tavernChats ?? 0;
        daily.tavernChats = count + 1;
        const gain = count < 8 ? 3 : 0;
        let next: ProgressState = { ...current, daily: { ...current.daily, [today]: daily } };
        if (gain > 0) next = addXp(next, gain, today);
        if (character && daily.tavernChats <= 6) {
          const bonds = { ...next.story.bonds };
          if ((bonds[character] ?? 0) < 20) {
            bonds[character] = (bonds[character] ?? 0) + 1;
            result.bond = 1;
            next = { ...next, story: { ...next.story, bonds } };
          }
        }
        result.xp = gain;
        return next;
      });
      return result;
    },

    applyStoryEffect(effect) {
      commit((current) => {
        const story = current.story;
        const bonds = { ...story.bonds };
        if (effect.character && typeof effect.delta === 'number') {
          const key = effect.character as BondCharacterId;
          bonds[key] = Math.max(0, Math.min(20, (bonds[key] ?? 0) + effect.delta));
        }
        const route: RouteId | null = effect.route ?? story.route;
        return { ...current, story: { ...story, bonds, route } };
      });
    },

    collectStoryTip(tipId) {
      commit((current) => {
        if (current.story.collectedTips.includes(tipId)) return current;
        return {
          ...current,
          story: { ...current.story, collectedTips: [...current.story.collectedTips, tipId].slice(-200) },
        };
      });
    },

    completeStoryChapter(chapterId, endingNodeId) {
      const result = { xp: 0, first: false, completedCount: 0 };
      commit((current) => {
        const story = current.story;
        const first = !story.completedChapters.includes(chapterId);
        const completedChapters = first ? [...story.completedChapters, chapterId] : story.completedChapters;
        const gain = first ? 20 : 3;
        let next: ProgressState = {
          ...current,
          story: {
            ...story,
            completedChapters,
            lastChapterId: null,
            lastNodeId: null,
            endingsSeen: endingNodeId && !story.endingsSeen.includes(endingNodeId) ? [...story.endingsSeen, endingNodeId] : story.endingsSeen,
          },
        };
        next = addXp(next, gain, dateKey(now()));
        result.xp = gain;
        result.first = first;
        result.completedCount = completedChapters.length;
        return next;
      });
      return result;
    },

    resetLearning() {
      commit((current) => ({
        ...createInitialProgress(),
        profile: { ...current.profile, onboarded: true },
      }));
    },

    resetEverything() {
      commit(() => createInitialProgress());
    },
  };

  return store;
}

export const progressStore = createProgressStore();
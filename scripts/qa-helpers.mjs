import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { dateKey, addDays } from '../src/lib/date.ts';

export const BASE = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4173/';
export const EDGE = process.env.BROWSER_PATH ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export const SHOTS = resolve(process.cwd(), '.qa');
mkdirSync(SHOTS, { recursive: true });

export async function launch() {
  return chromium.launch({ executablePath: EDGE, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
}

export async function newPage(browser, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN', timezoneId: 'Asia/Hong_Kong', ...opts });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push('PAGEERROR ' + err.message));
  page._errors = errors;
  return page;
}

export function buildSeed(overrides = {}) {
  const today = dateKey();
  const profile = { name: '小满', dailyGoal: 60, accent: 'en-US', speechRate: 0.9, onboarded: true, ...(overrides.profile ?? {}) };
  const base = {
    profile,
    xp: 186, streak: 3, lastActiveDate: today,
    activeDates: [addDays(today, -2), addDays(today, -1), today],
    daily: { [today]: { xp: 46, sentences: 1, correct: 3, correctIds: ['q-patterns-taste', 'q-patterns-excited', 'q-patterns-svoo'], voiceBest: 72, games: 1, practiceSets: 1, chestClaimed: false } },
    history: [addDays(today, -6), addDays(today, -5), addDays(today, -4), addDays(today, -3), addDays(today, -2), addDays(today, -1), today].map((day, i) => ({ day, xp: [18, 0, 24, 36, 12, 28, 46][i] })).map(({ day, xp }) => ({ date: day, xp })),
    completedLessons: ['lesson-five-patterns'],
    solved: { 'q-patterns-taste': { correct: true, attempts: 1, lastAt: Date.now() }, 'q-patterns-excited': { correct: true, attempts: 1, lastAt: Date.now() }, 'q-patterns-svoo': { correct: true, attempts: 1, lastAt: Date.now() }, 'q-tenses-begin': { correct: false, attempts: 1, lastAt: Date.now() } },
    mistakes: ['q-tenses-begin'],
    bookmarks: ['Although it was raining, we still decided to go to the park.', 'The quietest people often have the loudest stories.'],
    analyzedSentences: ['although it was raining, we still decided to go to the park.'],
    vocab: [{ word: 'horizon', zh: '视野', phonetic: 'həˈraɪzn', addedAt: Date.now() }, { word: 'confident', zh: '自信的', addedAt: Date.now() }],
    voiceSessions: 3, sentencesAnalyzed: 2, gamesPlayed: 2, bestReorder: 80, bestListen: 100,
    voiceHistory: [{ date: addDays(today, -1), score: 72, sentence: "I'd love to give it a try." }],
    dailyChestDates: [], setCompletions: [{ setId: 'set-clauses', date: addDays(today, -1), correct: 6, total: 8 }],
    voiceDraft: null, labDraft: null,
    story: { completedChapters: [], route: null, bonds: { zhixia: 4, yuan: 1, suyao: 0 }, lastChapterId: null, lastNodeId: null, endingsSeen: [], collectedTips: [], flags: [] },
    ...overrides,
  };
  // 让 profile 的覆盖不丢失
  base.profile = profile;
  return base;
}

export async function setState(page, state) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.evaluate((value) => { localStorage.setItem('judian.progress.v1', JSON.stringify(value)); localStorage.removeItem('judian.engine.v1'); }, state);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
}

export async function gotoTab(page, hash) {
  await page.goto(BASE + '#' + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
}

export async function shot(page, name, fullPage = false) {
  await page.screenshot({ path: SHOTS + '/' + name + '.png', fullPage });
}

export async function noErrors(page, label) {
  const errors = page._errors ?? [];
  if (errors.length) { console.log('CONSOLE ERRORS @' + label + ': ' + JSON.stringify(errors.slice(0, 8))); }
  return errors.length === 0;
}

import { launch, newPage, buildSeed, setState, gotoTab, shot, noErrors } from './qa-helpers.mjs';
import { exercises, exerciseSets } from '../src/data/exercises.ts';
import { units } from '../src/data/courses.ts';
import { pickDailyExercises } from '../src/lib/answer.ts';
import { dateKey } from '../src/lib/date.ts';

async function answerCurrent(page, ex) {
  if (ex.kind === 'choice') {
    const idx = await page.locator('.choice-option').evaluateAll((els, ans) => els.findIndex((el) => (el.querySelector('.choice-text')?.textContent || '').trim() === ans), ex.answer);
    if (idx < 0) throw new Error('choice answer not found: ' + ex.id + ' ' + ex.answer);
    await page.locator('.choice-option').nth(idx).click();
  } else if (ex.kind === 'fill') {
    await page.locator('#fill-answer').fill(ex.answer);
  } else {
    await page.locator('#translate-answer').fill(ex.answer);
  }
  await page.locator('.runner-actionbar .btn').click();
  await page.waitForSelector('.feedback-card');
  const fb = await page.locator('.feedback-card').getAttribute('class');
  if (!fb.includes('is-correct')) throw new Error('answer marked wrong: ' + ex.id + ' kind=' + ex.kind + ' answer=' + ex.answer + ' | ' + (await page.locator('.feedback-card').innerText()).slice(0,300));
}

const browser = await launch(); const page = await newPage(browser);
await setState(page, buildSeed()); await gotoTab(page, '/courses');
await page.getByRole('button', {name:/继续下一课/}).click(); await page.waitForSelector('.lesson-hero');
await shot(page, 'qa-lesson-top');
console.log('lesson:', await page.locator('.lesson-hero h1').innerText());
await page.locator('.theory-card').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await shot(page, 'qa-lesson-theory');
await page.getByRole('button', {name:/开始配套实战/}).click(); await page.waitForSelector('.runner-page');
await shot(page, 'qa-runner-question');
const lessonId = 'lesson-tenses';
const lesson = units.flatMap(u=>u.lessons).find(l=>l.id===lessonId);
const qs = lesson.exerciseIds.map(id=>exercises.find(e=>e.id===id));
for (let i=0;i<qs.length;i++) {
  const ex=qs[i]; await answerCurrent(page, ex);
  if(i===0) await shot(page, 'qa-runner-feedback');
  if(i===0) console.log('feedback correct:', (await page.locator('.feedback-card').innerText()).slice(0,120).replace(/\n+/g,' | '));
  await page.locator('.runner-actionbar .btn').click();
  if(i<qs.length-1) await page.waitForFunction((n)=> (document.querySelector('.runner-count')?.textContent||'').replace(/\s+/g,' ').trim().startsWith(String(n)), i+2);
}
await page.waitForSelector('.runner-summary'); await page.waitForTimeout(500);
await shot(page, 'qa-runner-summary');
console.log('summary:', (await page.locator('.runner-summary').innerText()).slice(0,300).replace(/\n+/g,' | '));
let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1')));
console.log('after lesson:', JSON.stringify({xp:saved.xp, completedLessons:saved.completedLessons, daily:saved.daily}));
await page.locator('.summary-actions .btn-primary').click(); await page.waitForSelector('.lesson-hero');
console.log('lesson done pill:', await page.locator('.lesson-done-pill').innerText());

// daily practice
await gotoTab(page, '/practice'); await page.getByRole('button', {name:/开始今日一练|再练一次/}).click(); await page.waitForSelector('.runner-page');
const daily = pickDailyExercises(exercises, dateKey());
console.log('daily order:', daily.map(e=>e.id+':'+e.kind).join(', '));
for(let i=0;i<daily.length;i++){ const ex=daily[i]; if(ex.kind==='translate'){ await shot(page,'qa-runner-translate'); } await answerCurrent(page, ex); await page.locator('.runner-actionbar .btn').click(); if(i<daily.length-1) await page.waitForFunction((n)=> (document.querySelector('.runner-count')?.textContent||'').replace(/\s+/g,' ').trim().startsWith(String(n)), i+2); }
await page.waitForSelector('.runner-summary'); await page.waitForTimeout(400); await shot(page,'qa-daily-summary');
console.log('daily summary:', (await page.locator('.runner-summary').innerText()).slice(0,220).replace(/\n+/g,' | '));
saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1')));
console.log('after daily:', JSON.stringify({xp:saved.xp, daily:saved.daily[dateKey()], completions:saved.setCompletions.slice(-2)}));
console.log('errors', JSON.stringify(page._errors.slice(0,10)));
await browser.close();

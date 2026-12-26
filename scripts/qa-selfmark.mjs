import { launch, newPage, buildSeed, setState, gotoTab, shot, noErrors } from './qa-helpers.mjs';
import { exercises, exerciseSets } from '../src/data/exercises.ts';
const browser=await launch(); const page=await newPage(browser);
await setState(page, buildSeed()); await gotoTab(page,'/practice/set/set-translation'); await page.waitForSelector('.runner-page');
const set=exerciseSets.find(s=>s.id==='set-translation'); const qs=set.questionIds.map(id=>exercises.find(e=>e.id===id));
await page.locator('#translate-answer').fill('hello'); await page.locator('.runner-actionbar .btn').click(); await page.waitForSelector('.feedback-card.is-wrong');
console.log('wrong feedback:', (await page.locator('.feedback-card').innerText()).slice(0,90).replace(/\n+/g,' | '));
await page.locator('.selfmark-btn').click(); await page.waitForTimeout(200);
console.log('selfmarked class:', await page.locator('.feedback-card').getAttribute('class'), '| xp:', (await page.locator('.feedback-card .feedback-head p').first().innerText()).slice(0,40));
await shot(page,'qa-runner-selfmark');
await page.locator('.runner-actionbar .btn').click();
for(let i=1;i<qs.length;i++){ const ex=qs[i]; await page.waitForFunction((n)=> (document.querySelector('.runner-count')?.textContent||'').replace(/\s+/g,' ').trim().startsWith(String(n)), i+1); await page.locator('#translate-answer').fill(ex.answer); await page.locator('.runner-actionbar .btn').click(); await page.waitForSelector('.feedback-card.is-correct'); await page.locator('.runner-actionbar .btn').click(); }
await page.waitForSelector('.runner-summary'); console.log('summary score:', await page.locator('.summary-score strong').innerText());
const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1'))); console.log('mistakes:', JSON.stringify(saved.mistakes), '| completions:', JSON.stringify(saved.setCompletions.slice(-1)));
console.log('errors', JSON.stringify(page._errors.slice(0,8))); await browser.close();
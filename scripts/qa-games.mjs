import { launch, newPage, buildSeed, setState, gotoTab, shot, noErrors } from './qa-helpers.mjs';
import { reorderPuzzles, listeningQuestions } from '../src/data/playContent.ts';
import { seededShuffle } from '../src/lib/answer.ts';
import { dateKey } from '../src/lib/date.ts';
const browser = await launch(); const page = await newPage(browser);
await setState(page, buildSeed()); await gotoTab(page, '/play/reorder');
await shot(page, 'qa-reorder-start');
const seed = dateKey() + ':reorder:v1';
const puzzles = seededShuffle(reorderPuzzles, seed).slice(0,5);
for (let i=0;i<puzzles.length;i++) {
  const p = puzzles[i];
  const poolBefore = await page.locator('.tile-pool .tile').allInnerTexts();
  for (const token of p.tokens) {
    const all = page.locator('.tile-pool .tile');
    const count = await all.count(); let clicked=false;
    for (let k=0;k<count;k++){ const t=(await all.nth(k).innerText()).trim(); if(t===token){ await all.nth(k).click(); clicked=true; break; } }
    if(!clicked) throw new Error('token not found '+token+' in '+JSON.stringify(poolBefore));
  }
  await page.locator('.reorder-check').click();
  await page.waitForSelector('.game-feedback');
  if(!(await page.locator('.game-feedback').getAttribute('class')).includes('is-correct')) throw new Error('reorder wrong for '+p.id+' | '+await page.locator('.game-feedback').innerText());
  if(i===0){ console.log('feedback:', (await page.locator('.game-feedback').innerText()).slice(0,170).replace(/\n+/g,' | ')); await shot(page,'qa-reorder-feedback'); }
  await page.locator('.game-feedback .btn').click();
  if(i<puzzles.length-1) await page.waitForFunction((idx)=>!!document.querySelector('.game-feedback')===false && document.querySelector('.round-label')?.textContent.includes(String(idx).padStart(2,'0')), i+2);
}
await page.waitForSelector('.game-summary'); await page.waitForTimeout(400); await shot(page,'qa-reorder-summary');
console.log('reorder summary:', (await page.locator('.game-summary').innerText()).slice(0,200).replace(/\n+/g,' | '));
let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1')));
console.log('after reorder:', JSON.stringify({xp:saved.xp,bestReorder:saved.bestReorder,gamesPlayed:saved.gamesPlayed}));

await gotoTab(page, '/play/listen'); await shot(page, 'qa-listen-start');
const questions = seededShuffle(listeningQuestions, dateKey() + ':listen:v1').slice(0,5);
for (let i=0;i<questions.length;i++) {
  const q=questions[i];
  await page.waitForSelector('.listen-option');
  if(i===0) console.log('listen first question:', (await page.locator('.listen-question-card').innerText()).slice(0,150).replace(/\n+/g,' | '));
  const idx=await page.locator('.listen-option').evaluateAll((els, ans)=>els.findIndex(el=>(el.textContent||'').includes(ans)), q.answer);
  if(idx<0) throw new Error('listening option missing '+q.id);
  await page.locator('.listen-option').nth(idx).click(); await page.waitForSelector('.game-feedback');
  if(!(await page.locator('.game-feedback').getAttribute('class')).includes('is-correct')) throw new Error('listen wrong '+q.id);
  if(i===0) await shot(page,'qa-listen-feedback');
  await page.locator('.game-feedback .btn').click();
  if(i<questions.length-1) await page.waitForFunction((idx)=>!!document.querySelector('.listen-options') && document.querySelector('.listen-round-label')?.textContent.includes(String(idx).padStart(2,'0')), i+2);
}
await page.waitForSelector('.game-summary'); await page.waitForTimeout(400); await shot(page,'qa-listen-summary');
console.log('listen summary:', (await page.locator('.game-summary').innerText()).slice(0,180).replace(/\n+/g,' | '));
saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1')));
console.log('after listen:', JSON.stringify({xp:saved.xp,bestListen:saved.bestListen,gamesPlayed:saved.gamesPlayed}));
console.log('errors', JSON.stringify(page._errors.slice(0,8)));
await browser.close();

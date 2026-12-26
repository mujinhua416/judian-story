import { launch, newPage, buildSeed, setState, gotoTab, shot, noErrors } from './qa-helpers.mjs';
const browser = await launch(); const page = await newPage(browser);
await setState(page, buildSeed({ story: { completedChapters: [], route: null, bonds: { zhixia: 0, yuan: 0, suyao: 0 }, lastChapterId: null, lastNodeId: null, endingsSeen: [], collectedTips: [], flags: [] } }));
await gotoTab(page, '/home');
await page.getByRole('button', {name:/开始序章/}).click(); await page.waitForSelector('.story-reader');
let totalClicks=0; const seenEnd=[];
for (let chapterNo=0; chapterNo<4; chapterNo++) {
  let guard=0;
  while(guard++<180){
    if(await page.locator('.story-end-page').count()) break;
    const choice=page.locator('.story-choice').first();
    if(await choice.isVisible().catch(()=>false)){ await choice.click(); totalClicks++; await page.waitForTimeout(120); continue; }
    const next=page.locator('.dialogue-next-btn');
    if(await next.isVisible().catch(()=>false)){ await next.click(); totalClicks++; await page.waitForTimeout(70); continue; }
    await page.waitForTimeout(120);
  }
  if(!(await page.locator('.story-end-page').count())) { console.log('STUCK chapter', chapterNo, (await page.locator('.story-reader').innerText()).slice(-700)); break; }
  const title=(await page.locator('.story-end-copy h1').innerText()).trim();
  seenEnd.push(title);
  console.log('END', chapterNo, title, '|', (await page.locator('.story-end-sub, .summary-sub').count()) ? '' : (await page.locator('.story-end-note').innerText()).slice(0,90));
  if(chapterNo===0) await shot(page, 'qa-story-end-prologue');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1')));
  console.log(' state:', JSON.stringify({completed:saved.story.completedChapters, route:saved.story.route, bonds:saved.story.bonds, endings:saved.story.endingsSeen, xp:saved.xp, tips:saved.story.collectedTips.length}));
  const primary=page.locator('.story-end-actions > .btn').first();
  const primaryText=(await primary.innerText()).replace(/\s+/g,' ').trim();
  await primary.click();
  totalClicks++;
  await page.waitForTimeout(500);
  if(chapterNo<3){
    if(!(await page.locator('.story-reader').count())){ console.log('after primary not in reader:', (await page.locator('body').innerText()).slice(0,350)); break; }
    console.log('  next:', primaryText);
  } else {
    console.log('  final button:', primaryText, '| at home?', await page.locator('.home-page').count());
  }
}
await shot(page, 'qa-story-final-state');
console.log('seen endings titles', seenEnd, 'totalClicks', totalClicks);
const finalState=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1')));
console.log('FINAL', JSON.stringify({xp:finalState.xp, chapters:finalState.story.completedChapters, route:finalState.story.route, endings:finalState.story.endingsSeen, bonds:finalState.story.bonds, completedLessons:finalState.completedLessons}));
console.log('errors', JSON.stringify(page._errors.slice(0,10)));
await browser.close();

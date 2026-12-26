import { launch, newPage, buildSeed, setState, gotoTab, shot, noErrors } from './qa-helpers.mjs';
const browser = await launch(); const context = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, locale:'zh-CN', timezoneId:'Asia/Hong_Kong' }); const page = await context.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:4173/', {waitUntil:'networkidle'});
await page.evaluate((value)=>{ localStorage.setItem('judian.progress.v1', JSON.stringify(value)); }, buildSeed());
await page.reload({waitUntil:'networkidle'}); await page.waitForSelector('.home-page');
const sw = await page.evaluate(async()=>{ if(!('serviceWorker' in navigator)) return {supported:false}; const reg=await navigator.serviceWorker.ready; const keys=await caches.keys(); const cache=await caches.open(keys.find(k=>k.includes('judian-story'))||keys[0]); const entries=await cache.keys(); return {supported:true, active:!!reg.active, controller:!!navigator.serviceWorker.controller, keys, cacheEntries:entries.map(r=>new URL(r.url).pathname)}; });
console.log('SW', JSON.stringify(sw).slice(0,900));
if(!sw.active) throw new Error('service worker not active');
await context.setOffline(true);
let reloadErr=''; try { await page.reload({waitUntil:'domcontentloaded', timeout:20000}); } catch(e){ reloadErr=e.message; } await page.waitForSelector('.home-page', {timeout:10000}).catch(()=>{});
console.log('offline reload error:', reloadErr.slice(0,120), '| home count', await page.locator('.home-page').count(), '| title', await page.title());
if(await page.locator('.home-page').count()){
  await page.locator('.nav-item').filter({hasText:'拆句'}).click(); await page.waitForSelector('.lab-page');
  await page.locator('.example-chip').filter({hasText:'观点表达'}).click(); await page.getByRole('button',{name:/翻译并拆解/}).click(); await page.waitForSelector('.lab-result',{timeout:10000});
  console.log('offline curated lab:', await page.locator('.source-badge').innerText(), '| chunks', await page.locator('.chunk-card').count());
  await shot(page, 'qa-offline-lab');
}
console.log('errors', JSON.stringify(errors.slice(0,5)));
await browser.close();
import { launch, newPage, buildSeed, setState, gotoTab, shot } from './qa-helpers.mjs';
const AF='https://afdian.com/a/mujinhua416';
const browser=await launch(); const page=await newPage(browser); await setState(page, buildSeed());
await gotoTab(page,'/settings'); await page.waitForSelector('.settings-page'); await page.waitForTimeout(400);
const support=await page.locator('.support-card').innerText(); const link=page.locator('.support-card a.support-cta');
console.log('settings support card:', support.replace(/\n+/g,' | ').slice(0,140)); console.log('settings support href:', await link.getAttribute('href'));
if((await link.getAttribute('href'))!==AF) throw new Error('settings Afdian href wrong');
console.log('version text:', await page.locator('.settings-page .fineprint').innerText());
await shot(page,'qa-support-settings');
await gotoTab(page,'/me'); await page.waitForSelector('.profile-page'); await page.waitForTimeout(400);
const pl=page.locator('.support-profile-link'); console.log('profile link:', (await pl.innerText()).replace(/\n+/g,' | ').slice(0,120), '| href:', await pl.getAttribute('href'));
if((await pl.getAttribute('href'))!==AF) throw new Error('profile Afdian href wrong');
const aboutText=await page.locator('.profile-links').innerText(); console.log('about version line:', aboutText.replace(/\n+/g,' | ').slice(0,220));
if(aboutText.includes('v0.1.0')) throw new Error('stale version remains');
await shot(page,'qa-support-profile');
// click the settings link with a local stub for external Afdian page; confirms anchor navigates correctly
await page.route('https://afdian.com/**', route=>route.fulfill({status:200,contentType:'text/html',body:'<title>Afdian stub</title>stub'}));
await gotoTab(page,'/settings'); await page.waitForSelector('.support-card a.support-cta'); await page.locator('.support-card a.support-cta').click(); await page.waitForURL('https://afdian.com/a/mujinhua416',{timeout:8000}); console.log('click navigation url:', page.url());
console.log('errors', JSON.stringify(page._errors.slice(0,10))); await browser.close();

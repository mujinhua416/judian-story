import { launch, newPage, buildSeed, setState, gotoTab } from './qa-helpers.mjs';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { storyChapters } from '../src/data/story.ts';
const OUT=resolve(process.cwd(),'docs/screenshots'); mkdirSync(OUT,{recursive:true});
const browser=await launch();

// 01 onboarding
const onboard=await newPage(browser); await onboard.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'}); await onboard.waitForTimeout(600); await onboard.screenshot({path:OUT+'/01-onboarding.png',fullPage:true}); await onboard.close();

const showcase=buildSeed({ xp:348, completedLessons:['lesson-five-patterns','lesson-tenses'], story:{completedChapters:['prologue','ch1'], route:'stage', bonds:{zhixia:8,yuan:3,suyao:2}, lastChapterId:null, lastNodeId:null, endingsSeen:[], collectedTips:[], flags:[]} });
const page=await newPage(browser); await page.addInitScript("class FakeRecognition {\n  constructor(){ this.lang=''; this.continuous=false; this.interimResults=false; this.maxAlternatives=1; this.onresult=null; this.onerror=null; this.onend=null; this.onstart=null; }\n  start(){ this.onstart?.(); const full=window.__fakeTranscript || \"I'd love to give it a try.\"; let i=0; this.timer=setInterval(()=>{ i=Math.min(full.length,i+Math.max(3,Math.ceil(full.length/6))); const isFinal=i>=full.length; const result=[{transcript:full.slice(0,i)}]; result.isFinal=isFinal; const results=[result]; results.length=1; this.onresult?.({resultIndex:0,results}); if(isFinal){ clearInterval(this.timer); setTimeout(()=>this.onend?.(),140); } },130); }\n  stop(){ clearInterval(this.timer); setTimeout(()=>this.onend?.(),80); }\n  abort(){ clearInterval(this.timer); }\n}\nObject.defineProperty(window,'SpeechRecognition',{value:FakeRecognition,configurable:true,writable:true});\nwindow.__fakeTranscript = \"I'd love to give it a try.\";\n");
await setState(page, showcase); await gotoTab(page,'/home'); await page.waitForTimeout(500); await page.screenshot({path:OUT+'/02-home.png'});
await gotoTab(page,'/courses'); await page.waitForTimeout(350); await page.screenshot({path:OUT+'/05-courses.png'});
await gotoTab(page,'/me'); await page.waitForTimeout(350); await page.screenshot({path:OUT+'/07-profile.png'});
await gotoTab(page,'/studio'); await page.waitForTimeout(450); await page.screenshot({path:OUT+'/08-studio.png'});
await page.locator('input[data-portrait-slot="player"]').setInputFiles('public/characters/player-buns.webp');
await page.waitForFunction(()=>{const i=document.querySelector('.studio-preview-art img'); return !!i && (i.getAttribute('src')||'').startsWith('data:image/');},{timeout:15000});
await page.waitForTimeout(3300); await page.evaluate(()=>document.querySelector('.portrait-upload-row')?.scrollIntoView({block:'center'})); await page.waitForTimeout(350); await page.screenshot({path:OUT+'/08b-studio-upload.png'});
await gotoTab(page,'/tavern'); await page.waitForTimeout(700); await page.screenshot({path:OUT+'/09-tavern.png'});
await page.locator('.tavern-topic-card').first().click(); await page.waitForSelector('.tavern-reply-option'); await page.locator('.tavern-reply-option').first().click(); await page.waitForSelector('.tavern-feedback'); await page.waitForTimeout(3300); await page.evaluate(()=>document.querySelector('.tavern-messages')?.scrollIntoView({block:'start'})); await page.waitForTimeout(350); await page.screenshot({path:OUT+'/10-tavern-chat.png'});
await gotoTab(page,'/voice-lab'); await page.waitForTimeout(500); await page.screenshot({path:OUT+'/11-voicelab.png'});
await gotoTab(page,'/theme'); await page.waitForTimeout(600); await page.screenshot({path:OUT+'/12-theme-workshop.png'});
await page.locator('.theme-card').filter({hasText:'自定义主题'}).click(); await page.waitForTimeout(420); await page.locator('.theme-idea').filter({hasText:'海盐薄荷'}).click(); await page.waitForTimeout(3400); await page.evaluate(()=>document.querySelector('.theme-editor')?.scrollIntoView({block:'start'})); await page.waitForTimeout(500); await page.screenshot({path:OUT+'/13-theme-custom.png'});
await gotoTab(page,'/theme'); await page.waitForTimeout(500); await page.locator('.theme-card').filter({hasText:'樱花信笺'}).click(); await page.waitForTimeout(3400); await gotoTab(page,'/home'); await page.waitForTimeout(700); await page.screenshot({path:OUT+'/14-home-sakura.png'});
await gotoTab(page,'/voice'); await page.locator('.mic-button').click(); await page.waitForSelector('.voice-result',{timeout:6000}); await page.waitForTimeout(3300); await page.evaluate(()=>document.querySelector('.voice-result')?.scrollIntoView({block:'center'})); await page.waitForTimeout(400); await page.screenshot({path:OUT+'/06-voice.png'});
await page.close();

// story choice & debrief + lab
const s=await newPage(browser); await setState(s, buildSeed({story:{completedChapters:[],route:null,bonds:{zhixia:0,yuan:0,suyao:0},lastChapterId:null,lastNodeId:null,endingsSeen:[],collectedTips:[],flags:[]}}));
await gotoTab(s,'/story/prologue'); await s.waitForSelector('.story-reader');
for(let i=0;i<28;i++){ if(await s.locator('.story-choice').count()) break; const btn=s.locator('.dialogue-next-btn'); if(await btn.isVisible().catch(()=>false)) await btn.click(); await s.waitForTimeout(140); }
await s.waitForSelector('.story-choice'); await s.waitForTimeout(400); await s.screenshot({path:OUT+'/03-story-choice.png'});
const pro3=storyChapters[0].nodes.find(n=>n.id==='pro_3'); const bestIdx=pro3.choices.findIndex(c=>c.quality==='best'); await s.locator('.story-choice').nth(bestIdx).click(); await s.waitForSelector('.story-debrief'); await s.waitForTimeout(3600); await s.screenshot({path:OUT+'/03b-story-debrief.png'});
await gotoTab(s,'/lab'); await s.locator('.example-chip').filter({hasText:'观点表达'}).click(); await s.getByRole('button',{name:/翻译并拆解/}).click(); await s.waitForSelector('.lab-result'); await s.waitForTimeout(3200); await s.evaluate(()=>document.querySelector('.lab-result')?.scrollIntoView({block:'start'})); await s.waitForTimeout(300); await s.screenshot({path:OUT+'/04-lab.png'});
console.log('docs screenshots saved'); await browser.close();
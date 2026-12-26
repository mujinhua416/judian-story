import http from 'node:http';
import { launch, newPage, buildSeed, setState, gotoTab, shot } from './qa-helpers.mjs';

const requests=[];
const server=http.createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization'); res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if(req.method==='OPTIONS'){ res.writeHead(204); res.end(); return; }
  if(req.url==='/v1/chat/completions' && req.method==='POST'){ let body=''; req.on('data',c=>body+=c); req.on('end',()=>{ let parsed={}; try{parsed=JSON.parse(body);}catch{} requests.push({auth:req.headers.authorization||'', model:parsed.model, messages:parsed.messages}); const content=JSON.stringify({reply:"That sounds like a lovely day. I am really glad you came to talk with me tonight—tell me, what was the best part?", replyZh:"听起来是美好的一天。我很高兴你今晚来找我聊天——告诉我，今天最棒的部分是什么？", feedback:"很自然！「I am happy to see you」完全没问题；如果想更口语一点，可以说「I'm really glad to see you.」", suggestions:["The best part was walking home with you.", "I finally finished my English homework!"]}); res.writeHead(200,{'Content-Type':'application/json'}); res.end(JSON.stringify({choices:[{message:{content}}]})); }); return; }
  res.writeHead(404); res.end();
});
await new Promise(resolve=>server.listen(4198,'127.0.0.1',resolve));
const browser=await launch(); const page=await newPage(browser);
await setState(page, buildSeed()); await gotoTab(page,'/tavern'); await page.waitForSelector('.tavern-page'); await page.waitForTimeout(500);
console.log('tavern title:', await page.locator('.tavern-head h1').innerText(), '| mode:', (await page.locator('.tavern-mode-tab.active').innerText()).replace(/\n+/g,' / '), '| topics:', await page.locator('.tavern-topic-card').count());
await shot(page,'qa-tavern-home');
await page.locator('.tavern-topic-card').first().click(); await page.waitForSelector('.tavern-reply-option');
console.log('topic opened:', await page.locator('.tavern-script-head strong').innerText(), '| reply options:', await page.locator('.tavern-reply-option').count());
await page.locator('.tavern-reply-option').first().click(); await page.waitForSelector('.tavern-feedback'); await page.waitForTimeout(300); await shot(page,'qa-tavern-script-chat');
for(let i=0;i<2;i++){ await page.locator('.tavern-reply-option').first().click(); await page.waitForTimeout(350); }
await page.waitForSelector('.tavern-script-complete'); console.log('script complete:', (await page.locator('.tavern-script-complete').innerText()).replace(/\n+/g,' | ').slice(0,200)); await shot(page,'qa-tavern-script-complete');
const prog=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.progress.v1'))); const today=Object.values(prog.daily).at(-1); console.log('rewards:', {tavernChats:today.tavernChats, bond:prog.story.bonds.zhixia, xp:prog.xp});
await page.locator('.tavern-card').filter({hasText:'周予安'}).click(); await page.waitForTimeout(400); console.log('yuan topics:', await page.locator('.tavern-topic-card').count(), '| names:', await page.locator('.tavern-topic-card strong').allInnerTexts());
// add custom character
await page.locator('.tavern-add-card').click(); await page.waitForSelector('.tavern-form');
await page.locator('.tavern-form input[placeholder*="邻座"]').fill('沈星');
await page.locator('.tavern-form input[placeholder*="隔壁班"]').fill('深夜书店的店员');
await page.locator('.tavern-form textarea').fill('温柔、安静、有点冷幽默的大学书店店员，喜欢科幻小说和热可可；说话不急，会认真追问你的想法。');
await page.locator('.tavern-form input[placeholder*="Hey, you came"]').fill('Oh, you came! I just made hot cocoa. What brought you here tonight?');
await page.locator('.tavern-form input[placeholder*="你来了！坐吧"]').fill('啊，你来了！我刚煮好热可可。今晚是什么风把你吹来的？');
await page.locator('input[data-tavern-avatar]').setInputFiles('public/characters/player-buns.webp');
await page.waitForFunction(()=>{const i=document.querySelector('.tavern-form-avatar img'); return !!i && (i.getAttribute('src')||'').startsWith('data:image/');}, {timeout:15000});
await page.locator('.tavern-form-actions .btn-primary').click(); await page.waitForSelector('.tavern-form', {state:'detached'}); await page.waitForTimeout(500);
console.log('custom added:', {cards:await page.locator('.tavern-card').count(), active:(await page.locator('.tavern-room-copy strong').innerText()), setup:await page.locator('.tavern-setup').count()});
await shot(page,'qa-tavern-custom-added');
// configure mock AI
await page.locator('.tavern-setup input').nth(0).fill('http://127.0.0.1:4198/v1');
await page.locator('.tavern-setup input').nth(1).fill('mock-tavern-model');
await page.locator('.tavern-setup input').nth(2).fill('test-key');
await page.locator('.tavern-setup .btn-primary').click(); await page.waitForSelector('.tavern-setup', {state:'detached'}); await page.waitForTimeout(250);
console.log('ai ready chip:', await page.locator('.tavern-ai-chip').innerText());
await page.locator('.tavern-input-row textarea').fill('Hi! I finished my homework and I am happy to see you.');
await page.locator('.tavern-send-btn').click(); await page.waitForSelector('.tavern-feedback',{timeout:15000}); await page.waitForTimeout(500);
console.log('feedback:', (await page.locator('.tavern-feedback').last().innerText()).replace(/\n+/g,' | ').slice(0,140));
console.log('suggestions:', await page.locator('.tavern-sugg-list button').allInnerTexts());
console.log('reward text:', await page.locator('.tavern-reward').allInnerTexts());
console.log('mock request:', JSON.stringify({auth:requests[0]?.auth, model:requests[0]?.model, count:requests.length, roles:requests[0]?.messages?.slice(0,3).map(m=>({role:m.role,head:String(m.content).slice(0,100)})), user:requests[0]?.messages?.at(-1)?.content}));
await shot(page,'qa-tavern-ai-chat');
await page.reload({waitUntil:'networkidle'}); await page.waitForSelector('.tavern-page'); await page.waitForTimeout(500);
const saved=await page.evaluate(()=>({tavern:JSON.parse(localStorage.getItem('judian.tavern.v1')),engine:JSON.parse(localStorage.getItem('judian.engine.v1')||'{}')}));
console.log('persisted:', {customChars:saved.tavern.characters.map(c=>c.name), active:saved.tavern.activeId, messages:(saved.tavern.histories[saved.tavern.activeId]||[]).length, engineModel:saved.engine.aiModel, feedbackShown:await page.locator('.tavern-feedback').count()});
console.log('errors', JSON.stringify(page._errors.slice(0,10)));
await browser.close(); server.close();

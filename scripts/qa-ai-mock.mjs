import http from 'node:http';
import { launch, newPage, buildSeed, setState, gotoTab, shot, noErrors } from './qa-helpers.mjs';
let lastRequest=null;
const mockAnalysis = { en:'We should read every day.', structure:'主干：We + should read + every day。', translateNote:'“坚持阅读”可以自然地说成 read every day。', chunks:[{text:'We',role:'主语',meaning:'我们',note:'人称代词主格，在句中作主语。'},{text:'should read',role:'谓语',meaning:'应该阅读',note:'should 是情态动词，后面接动词原形 read。'},{text:'every day.',role:'状语',meaning:'每天',note:'表示频率的时间状语，常放在句末。every day 分开写是副词短语，everyday 合写是形容词。'}], notes:[{title:'should 的用法',body:'should 后接动词原形，否定式 should not do，常用来提建议。'},{title:'every day 还是 everyday？',body:'every day 分开写，作状语；everyday 合写是形容词，只放在名词前。'}] };
const server=http.createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization'); res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if(req.method==='OPTIONS'){ res.writeHead(204); res.end(); return; }
  if(req.url==='/v1/chat/completions'){ let body=''; req.on('data',c=>body+=c); req.on('end',()=>{ try{ const parsed=JSON.parse(body); lastRequest={auth:req.headers.authorization, model:parsed.model, user:parsed.messages?.[1]?.content?.slice(-90)}; }catch{} res.writeHead(200,{'Content-Type':'application/json'}); res.end(JSON.stringify({choices:[{message:{content:'```json\n'+JSON.stringify(mockAnalysis)+'\n```'}}]})); }); return; }
  res.writeHead(404); res.end();
});
await new Promise(resolve=>server.listen(4199,'127.0.0.1',resolve));
const browser=await launch(); const page=await newPage(browser);
await setState(page, buildSeed()); await gotoTab(page,'/lab');
await page.getByRole('button',{name:/当前引擎/}).click(); await page.waitForSelector('.engine-sheet'); await page.locator('.engine-option').filter({hasText:'AI 深度拆解'}).click(); await page.getByRole('button',{name:/保存并使用/}).click(); await page.waitForSelector('.engine-error'); console.log('config validation:', (await page.locator('.engine-error').innerText()).trim()); await page.locator('.engine-sheet .icon-btn').first().click();
await page.evaluate(()=>{ localStorage.setItem('judian.engine.v1', JSON.stringify({ engine:'ai', libreUrl:'', libreKey:'', aiBaseUrl:'http://127.0.0.1:4199/v1', aiModel:'mock-study-model', aiKey:'test-key' })); });
await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(400); console.log('engine pill:', (await page.locator('.engine-pill').innerText()).replace(/\n+/g,' '));
await page.locator('#lab-input').fill('我们应该每天阅读。'); await page.getByRole('button',{name:/翻译并拆解/}).click();
try{ await page.waitForSelector('.lab-result',{timeout:15000}); }catch(e){ console.log('AI flow error:', await page.locator('.lab-error').innerText().catch(()=>'no error box')); throw e; }
console.log('AI badge:', await page.locator('.source-badge').innerText(), '| provider:', await page.locator('.provider-note').allInnerTexts());
console.log('AI sentence:', (await page.locator('.chunk-sentence').innerText()).replace(/\n+/g,' '));
console.log('AI chunks:', await page.locator('.chunk-card').count(), '| translator note present:', (await page.locator('.translate-note').innerText()).slice(0,70).replace(/\n+/g,' '));
console.log('request:', JSON.stringify(lastRequest));
await shot(page,'qa-lab-ai-result', true); console.log('errors', JSON.stringify(page._errors.slice(0,8)));
await browser.close(); server.close();
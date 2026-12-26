import http from 'node:http';
import { launch, newPage, buildSeed, setState, gotoTab, shot } from './qa-helpers.mjs';

function wavBuffer(seconds=0.35, freq=330) {
  const rate=16000, n=Math.floor(rate*seconds), buf=Buffer.alloc(44+n*2);
  buf.write('RIFF',0); buf.writeUInt32LE(36+n*2,4); buf.write('WAVE',8); buf.write('fmt ',12); buf.writeUInt32LE(16,16); buf.writeUInt16LE(1,20); buf.writeUInt16LE(1,22); buf.writeUInt32LE(rate,24); buf.writeUInt32LE(rate*2,28); buf.writeUInt16LE(2,32); buf.writeUInt16LE(16,34); buf.write('data',36); buf.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++){ buf.writeInt16LE(Math.round(Math.sin((2*Math.PI*freq*i)/rate)*5500),44+i*2); }
  return buf;
}

const logs={tts:[],models:[],params:[],convert:[]};
const server=http.createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization'); res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if(req.method==='OPTIONS'){ res.writeHead(204); res.end(); return; }
  const chunks=[]; req.on('data',c=>chunks.push(c)); req.on('end',()=>{
    const body=Buffer.concat(chunks);
    try {
      if(req.url==='/api/v1/tts' && req.method==='POST'){ const s=body.toString('latin1'); logs.tts.push({auth:req.headers.authorization||'', type:req.headers['content-type']||'', bytes:body.length, hasText:s.includes('name="text"'), hasAudio:s.includes('name="spk_audio"'), hasSample:s.includes('I was just walking by')||s.includes('I\'d love to give it a try')}); res.writeHead(200,{'Content-Type':'audio/wav'}); res.end(wavBuffer(0.5,440)); return; }
      if(req.url?.startsWith('/models/') && req.method==='POST'){ logs.models.push({name:decodeURIComponent(req.url.slice(8)), auth:req.headers.authorization||''}); res.writeHead(200,{'Content-Type':'application/json'}); res.end(JSON.stringify({status:'ok'})); return; }
      if(req.url==='/params' && req.method==='POST'){ logs.params.push(JSON.parse(body.toString()||'{}')); res.writeHead(200,{'Content-Type':'application/json'}); res.end(JSON.stringify({status:'ok'})); return; }
      if(req.url==='/convert' && req.method==='POST'){ const parsed=JSON.parse(body.toString()||'{}'); logs.convert.push({base64len:String(parsed.audio_data||'').length}); res.writeHead(200,{'Content-Type':'audio/wav'}); res.end(wavBuffer(0.45,550)); return; }
    } catch(e) { console.log('mock parse err', e.message); }
    res.writeHead(404); res.end();
  });
});
await new Promise(resolve=>server.listen(4199,'127.0.0.1',resolve));
const browser=await launch(); const page=await newPage(browser);
await setState(page, buildSeed()); await gotoTab(page,'/voice-lab'); await page.waitForSelector('.voice-lab-page'); await page.waitForTimeout(400);
console.log('lab h1:', await page.locator('.studio-head h1').innerText(), '| role tabs:', await page.locator('.voice-role-tab').count());
const serviceInputs=page.locator('.voice-field-grid input'); await serviceInputs.nth(0).fill('http://127.0.0.1:4199'); await serviceInputs.nth(1).fill('http://127.0.0.1:4199'); await serviceInputs.nth(2).fill('test-key');
await page.locator('input[data-ref-role="zhixia"]').setInputFiles({name:'zhixia-ref.wav', mimeType:'audio/wav', buffer:wavBuffer(0.5,220)});
await page.waitForFunction(()=>document.querySelector('.voice-ref-copy strong')?.textContent?.includes('zhixia-ref.wav'), {timeout:8000});
await page.locator('.voice-role-editor .voice-field input').first().fill('zhixia_test');
await page.locator('.voice-lab-switch-row input[type=checkbox]').check();
await page.locator('.studio-savebar .btn-primary').click(); await page.waitForTimeout(400);
const savedCfg=await page.evaluate(()=>JSON.parse(localStorage.getItem('judian.voicelab.v1')||'{}')); console.log('saved voicelab:', JSON.stringify({enabled:savedCfg.enabled,index:savedCfg.indexTtsUrl,rvc:savedCfg.rvcUrl,model:savedCfg.roles?.zhixia?.rvcModel,ref:savedCfg.roles?.zhixia?.refName}));
await page.getByRole('button',{name:/合成并试听/}).click();
await page.waitForSelector('.voice-lab-player audio',{timeout:15000}); await page.waitForTimeout(500);
console.log('debug logs:', (await page.locator('.voice-lab-log li').allInnerTexts()).slice(0,8));
console.log('debug mock:', JSON.stringify({tts:logs.tts.length,models:logs.models.map(m=>m.name),params:logs.params[0],convert:logs.convert[0]}));
await page.waitForTimeout(2500); await shot(page,'qa-voicelab-result');
const beforeTts=logs.tts.length; await gotoTab(page,'/voice'); await page.waitForSelector('.voice-page'); await page.waitForTimeout(300); await page.locator('.voice-listen').click();
for(let i=0;i<30 && logs.tts.length===beforeTts;i++) await page.waitForTimeout(200);
await page.waitForTimeout(700); console.log('voice listen custom calls:', {ttsBefore:beforeTts,ttsAfter:logs.tts.length,models:logs.models.length,convert:logs.convert.length,auth:logs.tts.at(-1)?.auth,textCheck:logs.tts.at(-1)?.hasSample,audio:logs.tts.at(-1)?.hasAudio});
console.log('request content type:', logs.tts[0]?.type, '| bytes:', logs.tts[0]?.bytes, '| auth:', logs.tts[0]?.auth);
const idb=await page.evaluate(async()=>{ return await new Promise((resolve)=>{ const r=indexedDB.open('judian-voice-refs',1); r.onsuccess=()=>{ const db=r.result; const tx=db.transaction('refs','readonly'); const req=tx.objectStore('refs').getAll(); req.onsuccess=()=>resolve({count:req.result.length,names:req.result.map(x=>x.name)}); req.onerror=()=>resolve({error:'getAll failed'}); }; r.onerror=()=>resolve({error:'open failed'}); }); });
console.log('indexeddb refs:', JSON.stringify(idb));
console.log('errors', JSON.stringify(page._errors.slice(0,10))); await browser.close(); server.close();

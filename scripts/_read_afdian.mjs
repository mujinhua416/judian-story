import { chromium } from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1100,height:900},locale:'zh-CN'});
for(const u of ['https://afdian.com/p/3e5a90c68b4a11e8995852540025c377','https://afdian.com/apply/certify']){ try{ await p.goto(u,{waitUntil:'domcontentloaded',timeout:30000}); await p.waitForTimeout(3500); const t=(await p.locator('body').innerText()).replace(/\s+/g,' '); console.log('===',u,'==='); console.log('url',p.url(),'title',await p.title()); console.log(t.slice(0,2600)); }catch(e){ console.log('ERR',u,e.message.slice(0,120)); } }
await b.close();

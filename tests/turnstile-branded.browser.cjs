'use strict';
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {chromium}=require('playwright');
const {headers}=require('../vercel.json');
const viewports=[[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160],[1482,734]];
const browserName=process.env.IYDU_BRANDED_BROWSER;
const mime={'index.html':'text/html;charset=utf-8','.js':'application/javascript','.css':'text/css'};
const testSiteKey='1x00000000000000000000AA';

async function main(){
 const html=(await readFile('dist/index.html','utf8')).replace(
  /(<meta name="iydu-turnstile-site-key" content=")[^"]+/, (_,prefix)=>prefix+testSiteKey
 );
 assert.ok(html.includes('content="'+testSiteKey+'"'));
 const standalone=(await readFile('dist/verification.html','utf8')).replace(
  /(<meta name="iydu-turnstile-site-key" content=")[^"]+/, (_,prefix)=>prefix+testSiteKey
 );
 assert.ok(standalone.includes('content="'+testSiteKey+'"'));
 const policy=Object.fromEntries(headers[0].headers.map(({key,value})=>[key,value]));
 let standaloneLoads=0;
 const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const type=path==='/'||path==='/verification.html'||path==='/review-app.html'?mime['index.html']:mime[path.slice(path.lastIndexOf('.'))];
  try{
   if(!type||req.method!=='GET'||(path!=='/'&&!/^\/[a-z.-]+$/.test(path)))throw Error('Not a test asset');
   if(path==='/verification.html')standaloneLoads++;
   const body=path==='/'?html:path==='/verification.html'?standalone:await readFile('dist'+path);
   res.writeHead(200,{...policy,'Content-Type':type}).end(body);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  const launch=browserName==='opera'?{executablePath:'/usr/bin/opera',headless:false}:{channel:browserName};
  browser=await chromium.launch(launch);
  const appUrl='http://127.0.0.1:'+server.address().port+'/';
  async function openWelcome(width,height){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1.25,serviceWorkers:'block'});
   await page.addInitScript(()=>localStorage.setItem('iydu.storage-notice.v1','test'));
   await page.route('https://*.supabase.co/**',route=>route.abort());
   await page.goto(appUrl,{waitUntil:'domcontentloaded'});
   return page;
  }
  async function enterLogin(page){
   const button=page.locator('#welcome-continue');
   await button.waitFor();
   await page.evaluate(()=>document.fonts.ready.then(()=>true));
   await button.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await button.click();
   await page.locator('[data-turnstile-status]').waitFor({state:'attached',timeout:8000});
  }
  // Keep the recovery tab in the original browser window while sizing independent tabs.
  const page=await openWelcome(1482,734);
  for(const [width,height] of viewports){
   const page=await openWelcome(width,height);
   await enterLogin(page);
   const status=page.locator('[data-turnstile-status]');
   await page.getByText('Verification complete.',{exact:true}).waitFor({timeout:38000}).catch(async error=>{
    throw new Error(browserName+' '+width+'×'+height+' verification status: '+await status.innerText(),{cause:error});
   });
   assert.equal(await page.locator('dialog.login-verification').isVisible(),false);
   await page.locator('.password-guide summary').evaluate(el=>el.parentElement.open=true);
   const frame=await page.locator('[data-iydu-turnstile]').boundingBox();
   assert.ok(frame&&frame.x>=0&&frame.x+frame.width<=width+1,browserName+' verification exceeds '+width+'×'+height);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),browserName+' form exceeds '+width+'×'+height);
   console.log('PASS',browserName,browser.version(),width+'×'+height);
   await page.close();
  }
  // A confirmed first timeout should recover with a fresh widget on the same form.
  await page.bringToFront();
  await page.goto(appUrl,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof window.turnstile?.render==='function');
  await page.evaluate(()=>{
   const provider=window.turnstile;
   window.turnstile={
    render(node,options){
     window.turnstile=provider;
     queueMicrotask(()=>options['timeout-callback']());
     return 'timed-out-test';
    }
   };
  });
  await enterLogin(page);
  await page.getByText('Verification interrupted. Trying once more…',{exact:true}).waitFor({timeout:5000});
  await page.getByText('Verification complete.',{exact:true}).waitFor({timeout:38000});
  console.log('PASS',browserName,'timeout recovered once on the original form');
  // Force the inline provider to stay pending. The popup uses the real test widget.
  await page.addInitScript(()=>{
   window.turnstile={render(){return 'pending'},remove(){}};
  });
  await page.goto(appUrl,{waitUntil:'domcontentloaded'});
  await enterLogin(page);
  await page.locator('dialog.login-verification[open]').waitFor();
  await page.locator('[data-show-login]').click();
  assert.equal(await page.evaluate(()=>IYTurnstile.ready()),false);
  assert.equal(await page.evaluate(()=>devicePixelRatio),1.25);
  await page.locator('#u').fill('tester@example.invalid');
  await page.locator('#p').fill('test-placeholder-only');
  await page.locator('.verification-alternative').waitFor({timeout:25000});
  // A short-lived child may close before the driver reports a popup. Check the
  // navigation and actual cross-window delivery without recording the proof.
  await page.evaluate(()=>{
   window.addEventListener('message',event=>{
    if(event.origin===location.origin&&event.data?.type==='iydu-verification'&&event.data.action==='login'&&event.source!==window){
     window.testVerificationSender=event.source;
    }
   });
  });
  const alternate=page.getByRole('button',{name:'Verify in a separate window'});
  await alternate.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await alternate.click();
  try{
   await page.getByText('Verification complete.',{exact:true}).waitFor({timeout:38000});
   await page.waitForFunction(()=>window.testVerificationSender?.closed===true,null,{timeout:5000});
   assert.equal(standaloneLoads,1);
  }catch(error){
   console.error('Standalone navigations:',standaloneLoads,'status:',await page.locator('[data-turnstile-status]').innerText());
   throw error;
  }
  assert.equal(await page.locator('#u').inputValue(),'tester@example.invalid');
  assert.equal(await page.locator('#p').inputValue(),'test-placeholder-only');
  assert.ok(await page.evaluate(()=>IYTurnstile.ready()));
  console.log('PASS',browserName,'stalled inline check recovered via standalone test widget');
  await require('./release.browser.cjs').verify(browser,browserName,appUrl.slice(0,-1));
 }finally{
  await browser?.close();
  server.close();
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});

'use strict';
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {chromium}=require('playwright');
const {headers}=require('../vercel.json');
const viewports=[[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]];
const browserName=process.env.IYDU_BRANDED_BROWSER;
const mime={'index.html':'text/html;charset=utf-8','.js':'application/javascript','.css':'text/css'};
const testSiteKey='1x00000000000000000000AA';

async function main(){
 const html=(await readFile('dist/index.html','utf8')).replace(
  /(<meta name="iydu-turnstile-site-key" content=")[^"]+/, (_,prefix)=>prefix+testSiteKey
 );
 assert.ok(html.includes('content="'+testSiteKey+'"'));
 const policy=Object.fromEntries(headers[0].headers.map(({key,value})=>[key,value]));
 const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const type=path==='/'?mime['index.html']:mime[path.slice(path.lastIndexOf('.'))];
  try{
   if(!type||req.method!=='GET'||(path!=='/'&&!/^\/[a-z.-]+$/.test(path)))throw Error('Not a test asset');
   const body=path==='/'?html:await readFile('dist'+path);
   res.writeHead(200,{...policy,'Content-Type':type}).end(body);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  const launch=browserName==='opera'?{executablePath:'/usr/bin/opera',headless:false}:{channel:browserName};
  browser=await chromium.launch(launch);
  const page=await browser.newPage({viewport:{width:320,height:568},serviceWorkers:'block'});
  await page.addInitScript(()=>localStorage.setItem('iydu.storage-notice.v1','test'));
  await page.route('https://*.supabase.co/**',route=>route.abort());
  const appUrl='http://127.0.0.1:'+server.address().port+'/';
  await page.goto(appUrl,{waitUntil:'domcontentloaded'});
  await page.locator('#welcome-continue').click();
  const status=page.locator('[data-turnstile-status]');
  await page.getByText('Verification complete.',{exact:true}).waitFor({timeout:38000}).catch(async error=>{
   throw new Error(browserName+' verification status: '+await status.innerText(),{cause:error});
  });
  for(const [width,height] of viewports){
   await page.setViewportSize({width,height});
   await page.locator('.password-guide summary').evaluate(el=>el.parentElement.open=true);
   const frame=await page.locator('[data-iydu-turnstile]').boundingBox();
   assert.ok(frame&&frame.x>=0&&frame.x+frame.width<=width+1,browserName+' verification exceeds '+width+'×'+height);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),browserName+' form exceeds '+width+'×'+height);
   console.log('PASS',browserName,browser.version(),width+'×'+height);
  }
 }finally{
  await browser?.close();
  server.close();
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});

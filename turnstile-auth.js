/* The public site key belongs in HTML; the secret stays in Supabase Auth. */
window.IYTurnstile=(()=>{
 'use strict';
 const scriptUrl='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
 let loading=null,active=null,widget=null,token='',solvedAt=0,revision=0,prompt=null;
 const sitekey=()=>String(document.querySelector('meta[name="iydu-turnstile-site-key"]')?.content||'').trim();
 const enabled=()=>!!sitekey();
 const text=(a,b)=>typeof tr==='function'&&tr()?a:b;
 const error=(code,message)=>Object.assign(new Error(message),{code});
 const required=()=>error('CAPTCHA_REQUIRED',text('Lütfen Cloudflare robot kontrolünü tamamla.','Please complete the Cloudflare verification.'));
 const unavailable=()=>error('CAPTCHA_UNAVAILABLE',text('Robot kontrolü yüklenemedi. Tekrar dene.','Verification could not load. Try again.'));
 function protects(path,method='GET'){
  if(method.toUpperCase()!=='POST')return false;
  const url=new URL(path,'https://auth.invalid');
  if(url.pathname==='/auth/v1/token')return url.searchParams.get('grant_type')==='password';
  return ['/auth/v1/signup','/auth/v1/recover','/auth/v1/resend','/auth/v1/otp','/auth/v1/magiclink'].includes(url.pathname);
 }
 function markup(action){
  if(!enabled())return '';
  const safe=['login','signup','recovery','resend','account'].includes(action)?action:'account';
  return '<div class="auth-turnstile"><div data-iydu-turnstile="'+safe+'"></div><p data-turnstile-status role="status" aria-live="polite"></p></div>';
 }
 // Only start early when the browser can move a live frame without reloading it.
 function welcomeLogin(){
  if(!document.documentElement?.moveBefore||!window.matchMedia?.('(min-width: 901px) and (hover: hover) and (pointer: fine)').matches)return '';
  return markup('login').replace('class="auth-turnstile"','class="auth-turnstile" data-login-preview');
 }
 function status(value){const el=active?.parentElement?.querySelector('[data-turnstile-status]');if(el)el.textContent=value}
 function failed(){
  active?.parentElement?.removeAttribute?.('data-login-preview');
  status(unavailable().message);
  pending=false;
  const target=active,el=target?.parentElement?.querySelector('[data-turnstile-status]');
  if(!el?.append)return;
  const button=document.createElement('button');
  button.type='button';button.className='g s';
  button.textContent=text('Tekrar dene','Retry');
  button.onclick=()=>{
   if(target!==active||!target.isConnected)return;
   clear();target.replaceChildren();mount(target);
  };
  el.append(' ',button);
 }
 function valid(){return !!token&&solvedAt>0&&Date.now()-solvedAt<240000&&active?.isConnected===true}
 function cancel(){
  if(prompt){const p=prompt;prompt=null;p.observer?.disconnect();clearTimeout(p.timer);p.reject(error('CAPTCHA_CANCELLED','Verification cancelled'));}
  if(typeof closeModal==='function')closeModal('turnstile-check');
 }
 function clear(){
  revision++;pending=false;token='';solvedAt=0;
  if(widget!==null&&window.turnstile)try{window.turnstile.remove(widget)}catch{}
  widget=null;active=null;
 }
 // Short-lived, local diagnostics only. No identity, proof or form contents.
 const timings={scriptMs:null,waitMs:null,verificationMs:null};
 const clock=()=>window.performance?.now?.()??Date.now();
 let started=0;
 function measure(name,from){
  const end=clock();
  timings[name]=Math.max(0,Math.round(end-from));
  try{
   const perf=window.performance;
   const label='iydu.turnstile.'+name;
   perf.clearMeasures(label);perf.measure(label,{start:from,end});
  }catch{}
 }
 function warmup(){
  if(enabled()&&!window.turnstile&&!loading)load().catch(()=>{});
 }
 // An in-flight check may move to its matching form, never to another action.
 let pending=false;
 // Moving via appendChild would reload the iframe. Older browsers remount safely.
 function preserveForm(app,html){
  if(!active?.isConnected||!app.contains(active)||!app.moveBefore||(!pending&&!valid())||prompt)return false;
  const previous=active.closest('.auth-turnstile');
  if(!previous)return false;
  const staging=document.createElement('div');
  staging.innerHTML=html;
  const target=staging.querySelector('[data-iydu-turnstile]');
  if(!target||target.dataset.iyduTurnstile!==active.dataset.iyduTurnstile)return false;
  const placeholder=target.closest('.auth-turnstile');
  if(!placeholder)return false;
  const preview=placeholder.hasAttribute('data-login-preview');
  if(preview&&!previous.hasAttribute('data-login-preview'))return false;
  const old=Array.from(app.childNodes);
  try{
   app.append(...staging.childNodes);
   placeholder.parentNode.moveBefore(previous,placeholder);
   placeholder.remove();
   old.forEach(node=>node.remove());
   if(!preview)previous.removeAttribute('data-login-preview');
   if(valid())status(text('Robot kontrolü tamamlandı.','Verification complete.'));
   else status(widget===null?text('Robot kontrolü yükleniyor…','Loading verification…'):text('Robot kontrolü yapılıyor…','Verifying…'));
   return true;
  }catch{return false}
 }
 function load(){
  if(window.turnstile)return Promise.resolve(window.turnstile);
  if(loading)return loading;
  loading=new Promise((resolve,reject)=>{
   const before=clock(),el=document.createElement('script');let timer;
   const finish=err=>{clearTimeout(timer);el.onload=null;el.onerror=null;if(err){el.remove();loading=null;reject(err)}else{measure('scriptMs',before);resolve(window.turnstile)}};
   el.src=scriptUrl;el.async=true;el.defer=true;
   el.onload=()=>finish(window.turnstile?null:unavailable());
   el.onerror=()=>finish(unavailable());timer=setTimeout(()=>finish(unavailable()),12000);
   document.head.appendChild(el);
  });
  return loading;
 }
 async function mount(container){
  const next=container||document.querySelector('[data-iydu-turnstile]');
  if(next===active)return;
  if(prompt&&active&&!active.isConnected)cancel();
  clear();
  if(!enabled()||!next)return;
  active=next;pending=true;const at=revision,requested=clock();
  timings.waitMs=timings.verificationMs=null;
  status(text('Robot kontrolü yükleniyor…','Loading verification…'));
  try{
   let provider;
   try{provider=await load()}catch{
    await new Promise(resolve=>setTimeout(resolve,900));
    if(at!==revision||!next.isConnected)return;
    provider=await load();
   }
   if(at!==revision||!next.isConnected)return;
   const stillCurrent=()=>at===revision&&active===next&&next.isConnected;
   measure('waitMs',requested);
   started=clock();
   status(text('Robot kontrolü yapılıyor…','Verifying…'));
   widget=provider.render(next,{
    sitekey:sitekey(),action:next.dataset.iyduTurnstile||'account',
    appearance:next.parentElement?.hasAttribute?.('data-login-preview')?'interaction-only':'always',retry:'auto','retry-interval':4000,theme:typeof DB!=='undefined'&&DB.themeChoice==='black'?'dark':'light',
    language:typeof tr==='function'&&tr()?'tr':'en',
    size:next.getBoundingClientRect().width<300?'compact':'flexible',
    'response-field':false,
    callback:value=>{
     if(!stillCurrent()||typeof value!=='string'||!value||value.length>2048)return;
     pending=false;measure('verificationMs',started);token=value;solvedAt=Date.now();status(text('Robot kontrolü tamamlandı.','Verification complete.'));
     if(prompt){const p=prompt;prompt=null;p.observer?.disconnect();clearTimeout(p.timer);p.resolve();}
    },
    'expired-callback':()=>{if(stillCurrent()){pending=false;token='';solvedAt=0;status(required().message)}},
    'error-callback':()=>{if(stillCurrent()){pending=false;token='';solvedAt=0;failed()}}
   });
  }catch(e){if(at===revision)failed()}
 }
 function ready(){
  if(!enabled()||valid())return true;
  if(!active?.parentElement?.querySelector('[data-turnstile-status] button')?.onclick)status(required().message);
  active?.scrollIntoView?.({block:'center',behavior:'smooth'});return false;
 }
 function take(){
  if(!valid())throw required();
  const value=token;token='';solvedAt=0;started=clock();timings.verificationMs=null;
  if(widget!==null&&window.turnstile)try{window.turnstile.reset(widget)}catch{}
  return value;
 }
 function modal(){
  if(prompt)return prompt.promise;
  if(typeof openModal!=='function')return Promise.reject(unavailable());
  clear();
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});
  prompt={resolve,reject,promise};
  openModal('turnstile-check','<h2>'+text('Robot kontrolü','Security verification')+'</h2>'+markup('account')+'<button class="g" onclick="IYTurnstile.cancel()">'+text('Vazgeç','Cancel')+'</button>');
  const container=document.querySelector('#turnstile-check [data-iydu-turnstile]');
  mount(container);
  if(prompt){
   prompt.timer=setTimeout(()=>cancel(),120000);
   prompt.observer=new MutationObserver(()=>{if(!container?.isConnected)cancel()});
   prompt.observer.observe(document.body,{childList:true,subtree:true});
  }
  return promise;
 }
 async function protect(path,method,body){
  if(!enabled()||!protects(path,method))return body;
  let opened=false;
  if(active?.closest?.('.welcome-screen'))throw required();
  if(!valid()){
   if(active?.isConnected)throw required();
   opened=true;await modal();
  }
  try{return {...body,gotrue_meta_security:{...body?.gotrue_meta_security,captcha_token:take()}}}
  finally{if(opened){if(typeof closeModal==='function')closeModal('turnstile-check');clear()}}
 }
 return {enabled,protects,markup,welcomeLogin,mount,ready,protect,cancel,warmup,preserveForm,timings:()=>({...timings})};
})();

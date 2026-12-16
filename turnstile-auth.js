/* The public site key belongs in HTML; the secret stays in Supabase Auth. */
window.IYTurnstile=(()=>{
 'use strict';
 const scriptUrl='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
 let loading=null,active=null,widget=null,token='',solvedAt=0,revision=0,prompt=null;
 let waitTimer=0,splashTimer=0,renewTimer=0,spentLogin=null;
 let pendingResponse=null;
 let separateWindow=null;

 function closeSeparateWindow(){
  if(!separateWindow)return;
  const {popup,receive,monitor}=separateWindow;
  separateWindow=null;
  clearInterval(monitor);
  window.removeEventListener('message',receive);
  if(!popup.closed)popup.close();
 }
 function openSeparateWindow(target){
  if(target!==active||!target.isConnected||valid())return;
  if(separateWindow&&!separateWindow.popup.closed){
   separateWindow.popup.focus();
   return;
  }
  closeSeparateWindow();
  const action=target.dataset.iyduTurnstile;
  const url=new URL('/verification.html',location.origin);
  url.searchParams.set('action',action);
  url.searchParams.set('lang',text('tr','en'));
  const popup=window.open(url.href,'_blank','popup,width=460,height=540');
  if(!popup){
   retryOption(text('Doğrulama penceresi açılamadı.','Could not open the verification window.'));
   return;
  }
  const receive=event=>{
   if(event.origin!==location.origin||event.source!==popup||target!==active||!target.isConnected)return;
   const data=event.data;
   if(data?.type!=='iydu-verification'||data.action!==action||!isProof(data.proof))return;
   // Only the explicitly opened window may finish this attempt. Invalidate inline callbacks.
   revision++;
   removeWidget();
   complete(data.proof);
  };
  const monitor=setInterval(()=>{if(popup.closed||!target.isConnected)closeSeparateWindow()},700);
  separateWindow={popup,receive,monitor};
  window.addEventListener('message',receive);
 }
 function isProof(value){
  return typeof value==='string'&&value.length>0&&value.length<=2048;
 }
 function complete(value){
  if(!isProof(value)||token)return;
  stopWaiting();
  pendingResponse=null;
  closeSeparateWindow();
  closeSplash();
  measure('verificationMs',started);
  token=value;
  solvedAt=Date.now();
  if(isLogin(active)){
   const owner=active,at=revision;
   renewTimer=setTimeout(()=>{
    if(owner===active&&at===revision&&owner.isConnected&&token)renewLogin();
   },maxProofAgeMs);
   renewTimer.unref?.();
  }
  status(text('Robot kontrolü tamamlandı.','Verification complete.'));
  if(prompt){
   const p=prompt;
   prompt=null;
   p.observer?.disconnect();
   clearTimeout(p.timer);
   p.resolve();
  }
 }
 function readResponse(){
  if(!pendingResponse||widget===null||!active?.isConnected)return;
  try{
   if(window.turnstile.isExpired?.(widget))return;
   pendingResponse(window.turnstile.getResponse?.(widget));
  }catch{/* The provider may still be initializing. */}
 }
 const slowCheckMs=6000;
 const maxProofAgeMs=240000;
 const sitekey=()=>String(document.querySelector('meta[name="iydu-turnstile-site-key"]')?.content||'').trim();
 const enabled=()=>!!sitekey();
 const text=(a,b)=>typeof tr==='function'&&tr()?a:b;
 const error=(code,message)=>Object.assign(new Error(message),{code});
 const required=()=>error('CAPTCHA_REQUIRED',text('Lütfen Cloudflare robot kontrolünü tamamla.','Please complete the Cloudflare verification.'));
 const unavailable=()=>error('CAPTCHA_UNAVAILABLE',text('Robot kontrolü yüklenemedi.','Verification could not load.'));
 function protects(path,method='GET'){
  if(method.toUpperCase()!=='POST')return false;
  const url=new URL(path,'https://auth.invalid');
  if(url.pathname==='/auth/v1/token')return url.searchParams.get('grant_type')==='password';
  return ['/auth/v1/signup','/auth/v1/recover','/auth/v1/resend','/auth/v1/otp','/auth/v1/magiclink'].includes(url.pathname);
 }
 function isLogin(node){return node?.dataset.iyduTurnstile==='login'}
 function loginSplash(){
  return `<dialog class="login-verification" aria-labelledby="verify-heading" aria-describedby="verify-info">
   <div class="verify-page">
    <div class="verify-main">
     <div class="verify-site"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 2 28 7v8c0 7-6 12-12 15C10 27 4 22 4 15V7Z"/><rect x="11" y="14" width="10" height="8" rx="2"/><path d="M13 14v-3a3 3 0 0 1 6 0v3"/></svg>badgalnurkan.com</div>
     <h2 id="verify-heading">${text('Güvenlik doğrulaması yapılıyor','Performing security verification')}</h2>
     <p id="verify-info">${text('Siteyi otomatik saldırılardan korumak için tarayıcını kontrol ediyoruz. Kontrol tamamlandığında giriş ekranı kendiliğinden açılacak.','We’re checking your browser to protect this site from automated attacks. The sign-in form will open automatically when the check is complete.')}</p>
     <div class="verify-spin" aria-hidden="true"></div>
    </div>
    <div class="verify-foot"><button type="button" data-show-login>${text('Giriş seçeneklerini göster','Show sign-in options')}</button>
     <div>${text('Doğrulama','Verification')} · Cloudflare · <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">${text('Gizlilik','Privacy')}</a></div>
    </div>
   </div>
  </dialog>`;
 }
 function splash(){return active?.parentElement?.querySelector('dialog.login-verification')}
 function closeSplash(){
  clearTimeout(splashTimer);splashTimer=0;
  const dialog=splash();
  if(dialog?.open)dialog.close();
 }
 function showSplash(){
  const dialog=splash();
  if(!dialog?.showModal||dialog.open)return;
  dialog.querySelector('[data-show-login]').onclick=closeSplash;
  dialog.showModal();
  // A slow script must never trap visitors away from recovery or Google sign-in.
  splashTimer=setTimeout(closeSplash,slowCheckMs);
 }
 function markup(action){
  if(!enabled())return '';
  const safe=['login','signup','recovery','resend','account'].includes(action)?action:'account';
  return '<div class="auth-turnstile">'+(safe==='login'?loginSplash():'')+'<div data-iydu-turnstile="'+safe+'"></div><p data-turnstile-status role="status" aria-live="polite"></p></div>';
 }
 function status(value){const el=active?.parentElement?.querySelector('[data-turnstile-status]');if(el)el.textContent=value}
 function retryOption(message){
  closeSplash();
  status(message);
  const target=active,el=target?.parentElement?.querySelector('[data-turnstile-status]');
  if(!el?.append)return;
  const button=document.createElement('button');
  button.type='button';button.className='g s';
  button.textContent=text('Tekrar dene','Retry');
  button.onclick=()=>{
   if(target!==active||!target.isConnected||!button.isConnected)return;
   clear();target.replaceChildren();return mount(target);
  };
  el.append(' ',button);
  if(!window.open)return;
  const separate=document.createElement('button');
  separate.type='button';
  separate.className='g s';
  separate.textContent=text('Ayrı pencerede doğrula','Verify in a separate window');
  separate.onclick=()=>openSeparateWindow(target);
  el.append(' ',separate);
  if(target.dataset.iyduTurnstile==='login'&&target.closest?.('.login-wrap')?.querySelector('.google-signin')){
   const hint=document.createElement('span');
   hint.className='verification-alternative';
   hint.textContent=text('Hesabın Google’a bağlıysa aşağıdan Google ile de giriş yapabilirsin.','If your account is linked to Google, you can also sign in with Google below.');
   el.append(hint);
  }
 }
 function stopWaiting(){clearTimeout(waitTimer);waitTimer=0}
 function finishWithRetry(message){
  cancelRenewal();
  pendingResponse=null;
  stopWaiting();
  revision++;
  token='';solvedAt=0;
  retryOption(message);
 }
 const refreshMessage=()=>text('Devam etmek için robot kontrolünü yenile.','Refresh the security check to continue.');
 function valid(){return !!token&&solvedAt>0&&Date.now()-solvedAt<maxProofAgeMs&&active?.isConnected===true}
 function cancel(){
  if(prompt)clear();
  if(prompt){const p=prompt;prompt=null;p.observer?.disconnect();clearTimeout(p.timer);p.reject(error('CAPTCHA_CANCELLED','Verification cancelled'));}
  if(typeof closeModal==='function')closeModal('turnstile-check');
 }
 function removeWidget(){
  if(widget!==null&&window.turnstile)try{window.turnstile.remove(widget)}catch{}
  widget=null;
 }
 function cancelRenewal(){
  clearTimeout(renewTimer);renewTimer=0;
  document.removeEventListener?.('visibilitychange',resumeLogin);
  spentLogin=null;
 }
 function resumeLogin(){
  if(!document.hidden)renewLogin();
 }
 function renewLogin(){
  const target=active;
  if(!isLogin(target)||!target.isConnected)return;
  clear();
  target.replaceChildren();
  if(document.hidden&&document.addEventListener){
   active=target;
   document.addEventListener('visibilitychange',resumeLogin);
   return;
  }
  return mount(target,true,false);
 }
 function afterLogin(){
  if(spentLogin&&spentLogin===active)return renewLogin();
 }
 function clear(){
  closeSplash();
  cancelRenewal();
  pendingResponse=null;
  closeSeparateWindow();
  stopWaiting();
  revision++;token='';solvedAt=0;
  removeWidget();
  active=null;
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
 // Keep the control on redraws of the same form. moveBefore preserves the iframe.
 function preserveForm(app,html){
  if(!active?.isConnected||!app.contains(active)||!app.moveBefore||prompt)return false;
  const previous=active.closest('.auth-turnstile');
  if(!previous)return false;
  const staging=document.createElement('div');
  staging.innerHTML=html;
  const target=staging.querySelector('[data-iydu-turnstile]');
  if(!target||target.dataset.iyduTurnstile!==active.dataset.iyduTurnstile)return false;
  const placeholder=target.closest('.auth-turnstile');
  if(!placeholder)return false;
  const old=Array.from(app.childNodes);
  try{
   app.append(...staging.childNodes);
   placeholder.parentNode.moveBefore(previous,placeholder);
   placeholder.remove();
   old.forEach(node=>node.remove());
   if(valid())status(text('Robot kontrolü tamamlandı.','Verification complete.'));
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
 async function mount(container,canRetry=true,showPage=true){
  const next=container||document.querySelector('[data-iydu-turnstile]');
  if(next===active)return;
  if(prompt&&active&&!active.isConnected)cancel();
  clear();
  if(!enabled()||!next)return;
  active=next;const at=revision,requested=clock();
  timings.waitMs=timings.verificationMs=null;
  if(showPage&&isLogin(next))showSplash();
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
   pendingResponse=value=>{if(stillCurrent())complete(value)};
   function retryTransient(message){
    if(!stillCurrent())return;
    if(!canRetry||separateWindow||token||document.hidden){
     finishWithRetry(message);
     return;
    }
    // The provider ended this attempt. Never replace a pending or interactive check on a timer.
    pendingResponse=null;
    stopWaiting();
    const retryRevision=++revision;
    status(text('Kontrol tamamlanamadı. Bir kez daha deneniyor…','Verification interrupted. Trying once more…'));
    waitTimer=setTimeout(()=>{
     if(revision!==retryRevision||active!==next||!next.isConnected)return;
     if(document.hidden){finishWithRetry(message);return}
     clear();
     next.replaceChildren();
     mount(next,false,false);
    },1000);
   }
   const showRetryWhenSlow=(message)=>{
    stopWaiting();
    // A slow check can still return a valid proof. Only a visitor retry replaces it.
    waitTimer=setTimeout(()=>{
     if(!stillCurrent())return;
     readResponse();
     if(!valid())retryOption(message);
    },slowCheckMs);
   };
   const slowMessage=text('Robot kontrolü beklenenden uzun sürüyor.','Verification is taking longer than expected.');
   showRetryWhenSlow(slowMessage);
   widget=provider.render(next,{
    sitekey:sitekey(),action:next.dataset.iyduTurnstile||'account',
    execution:'render',appearance:isLogin(next)?'interaction-only':'always',retry:'never','refresh-expired':'never','refresh-timeout':'never',theme:typeof DB!=='undefined'&&DB.themeChoice==='black'?'dark':'light',
    language:typeof tr==='function'&&tr()?'tr':'en',
    size:next.getBoundingClientRect().width<300?'compact':'flexible',
    'response-field':false,
    callback:pendingResponse,
    'before-interactive-callback':()=>{
     if(!stillCurrent())return;
     closeSplash();
     if(isLogin(next))next.scrollIntoView?.({block:'center',behavior:'smooth'});
     const message=required().message;
     status(message);
     showRetryWhenSlow(message);
    },
    'after-interactive-callback':()=>{if(stillCurrent()&&!valid())showRetryWhenSlow(slowMessage)},
    'unsupported-callback':()=>{
     if(stillCurrent())finishWithRetry(text('Cloudflare bu tarayıcıda doğrulama başlatamadı.','Cloudflare could not verify this browser.'));
    },
    'expired-callback':()=>{
     if(!stillCurrent())return;
     if(token&&isLogin(next))return renewLogin();
     finishWithRetry(refreshMessage());
    },
    'timeout-callback':()=>retryTransient(text('Robot kontrolü zaman aşımına uğradı.','Verification timed out.')),
    'error-callback':code=>{
     if(!stillCurrent())return true;
     const ref=String(code??'');
     const message=ref==='200500'
      ?text('Cloudflare doğrulama kutusu yüklenemedi.','The Cloudflare verification frame could not load.')
      :unavailable().message;
     const detail=/^\d{6}$/.test(ref)?message+' ('+ref+')':message;
     if(['110600','110620','200500'].includes(ref))retryTransient(detail);
     else finishWithRetry(detail);
     return true;
    }
   });
  }catch(e){if(at===revision)finishWithRetry(unavailable().message)}
 }
 function ready(){
  readResponse();
  if(!enabled()||valid())return true;
  if(token){if(isLogin(active))renewLogin();else finishWithRetry(refreshMessage())}
  active?.scrollIntoView?.({block:'center',behavior:'smooth'});return false;
 }
 function take(){
  if(!valid())throw required();
  const value=token;
  if(isLogin(active)){
   // A used proof is invalid immediately. Only renew if the same login remains after the request.
   cancelRenewal();
   spentLogin=active;
   revision++;token='';solvedAt=0;
   status('');
  }else finishWithRetry(refreshMessage());
  removeWidget();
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
  readResponse();
  if(!valid()){
   if(active?.isConnected)throw required();
   opened=true;await modal();
  }
  try{return {...body,gotrue_meta_security:{...body?.gotrue_meta_security,captcha_token:take()}}}
  finally{if(opened){if(typeof closeModal==='function')closeModal('turnstile-check');clear()}}
 }
 return {enabled,protects,markup,mount,ready,afterLogin,protect,cancel,warmup,preserveForm,timings:()=>({...timings})};
})();

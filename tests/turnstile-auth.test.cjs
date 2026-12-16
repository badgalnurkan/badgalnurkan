'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('turnstile-auth.js','utf8');
function fixture({enabled=true,width=320,action='login'}={}){
 let now=1000000,current,callbacks;const events=[];
 let retry,watchdog;
 const status={textContent:'',append(_,button){retry=button}};

 const node=()=>({isConnected:true,dataset:{iyduTurnstile:action},parentElement:{querySelector:()=>status},getBoundingClientRect:()=>({width}),scrollIntoView(){},replaceChildren(){}});
 current=node();
 const ctx={window:{turnstile:{render(el,opts){callbacks=opts;events.push('render');return 'widget'},reset(){events.push('reset')},remove(){events.push('remove')}}},document:{querySelector:q=>q.startsWith('meta')?(enabled?{content:'public-test-key'}:null):current,createElement:()=>({isConnected:true})},Date:class extends Date{static now(){return now}},URL,Promise,Error,setTimeout:fn=>{watchdog=fn;return 1},clearTimeout:()=>{watchdog=null},tr:()=>false};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 return {ctx,provider:ctx.window.turnstile,api:ctx.window.IYTurnstile,events,status,options:()=>callbacks,solve:(token='one-use-proof')=>callbacks.callback(token),advance:ms=>now+=ms,wait:()=>watchdog?.(),retry:()=>retry,replace(){current.isConnected=false;current=node();return current}};
}
test('only supported Supabase auth operations consume a CAPTCHA',()=>{
 const {api}=fixture();
 for(const path of ['/auth/v1/signup','/auth/v1/recover?redirect_to=x','/auth/v1/resend','/auth/v1/otp','/auth/v1/token?grant_type=password'])assert.equal(api.protects(path,'POST'),true,path);
 for(const path of ['/auth/v1/verify','/auth/v1/token?grant_type=refresh_token','/auth/v1/token?grant_type=pkce','/auth/v1/token?grant_type=id_token','/rest/v1/rpc/iydu_load'])assert.equal(api.protects(path,'POST'),false,path);
 assert.equal(api.protects('/auth/v1/signup','GET'),false);
});
test('a solved token is attached once to the REST payload and never reused',async()=>{
 const x=fixture();await x.api.mount();assert.equal(x.api.ready(),false);x.solve();assert.equal(x.api.ready(),true);
 const body={email:'person@example.invalid',gotrue_meta_security:{other:'preserved'}};
 const result=await x.api.protect('/auth/v1/signup','POST',body);
 assert.equal(result.gotrue_meta_security.captcha_token,'one-use-proof');assert.equal(result.gotrue_meta_security.other,'preserved');assert.equal(body.gotrue_meta_security.captcha_token,undefined);
 await assert.rejects(x.api.protect('/auth/v1/signup','POST',body),{code:'CAPTCHA_REQUIRED'});assert.deepEqual(x.events,['render','remove']);
});
test('expired proofs and callbacks from a replaced form cannot authorize requests',async()=>{
 const x=fixture();await x.api.mount();const old=x.options();x.solve();x.advance(240001);assert.equal(x.api.ready(),false);
 await x.api.mount(x.replace());old.callback('stale-proof');assert.equal(x.api.ready(),false);
 x.solve('fresh-proof');x.options()['expired-callback']();assert.equal(x.api.ready(),false);
});
test('small forms use compact rendering and provider errors block submission',async()=>{
 const x=fixture({width:260});await x.api.mount();assert.equal(x.options().size,'compact');assert.equal(x.options().appearance,'interaction-only');x.solve();x.options()['error-callback']();assert.equal(x.api.ready(),false);assert.match(x.status.textContent,/could not load/);
});
test('unconfigured environments preserve auth bodies and do not load the provider',async()=>{
 const x=fixture({enabled:false}),body={email:'test@example.invalid'};await x.api.mount();assert.equal(x.api.markup('login'),'');assert.equal(x.api.ready(),true);assert.equal(await x.api.protect('/auth/v1/signup','POST',body),body);assert.deepEqual(x.events,[]);
});

test('a failed script is replaced once, and manual retry recovers without losing the form',async()=>{
 let count=0,button,cb;
 const status={append(_,btn){button=btn}};
 const node={isConnected:true,dataset:{iyduTurnstile:'login'},replaceChildren(){},parentElement:{querySelector:s=>s.endsWith('button')?button:status},getBoundingClientRect:()=>({width:330})};
 const ctx={window:{},document:{querySelector:s=>s.startsWith('meta')?{content:'test'}:node,createElement:()=>({isConnected:true,remove(){}}),head:{appendChild(el){
  count++;queueMicrotask(()=>el.onerror());
 }}},clearTimeout,setTimeout:(fn,ms)=>ms===900?setTimeout(fn,0):setTimeout(fn,ms)};
 vm.runInNewContext(source,ctx);
 const api=ctx.window.IYTurnstile;
 await api.mount(node);
 assert.equal(count,2);assert.equal(api.ready(),false);
 ctx.window.turnstile={render(container,options){cb=options.callback;return 'test'}};
 button.onclick();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(api.ready(),false);cb('test-proof');assert.equal(api.ready(),true);
});

test('welcome and two fast form mounts share one script, time only the active challenge',async()=>{
 let now=0,script,count=0,renders=0,options;
 const status={};
 const node=()=>({isConnected:true,dataset:{iyduTurnstile:'login'},parentElement:{querySelector:()=>status},getBoundingClientRect:()=>({width:360})});
 const ctx={window:{performance:{now:()=>now}},document:{querySelector:()=>({content:'public-test-key'}),createElement:()=>({remove(){}}),head:{appendChild(el){script=el;count++}}},setTimeout,clearTimeout};
 vm.runInNewContext(source,ctx);
 const api=ctx.window.IYTurnstile;
 api.warmup();api.warmup();
 assert.equal(count,1);assert.equal(renders,0);
 now=600;
 const old=node(),current=node();
 const first=api.mount(old);old.isConnected=false;
 const second=api.mount(current);
 assert.equal(count,1);assert.equal(api.ready(),false);
 now=800;
 ctx.window.turnstile={render(target,opts){assert.equal(target,current);options=opts;renders++;return 'widget'}};
 script.onload();
 await Promise.all([first,second]);
 assert.equal(renders,1);
 now=1170;options.callback('temporary-test-proof');
 assert.deepEqual({...api.timings()},{scriptMs:800,waitMs:200,verificationMs:370});
 assert.equal(api.ready(),true);
});

test('preloading respects an unconfigured environment and never starts verification',()=>{
 const x=fixture({enabled:false});
 x.api.warmup();assert.deepEqual(x.events,[]);
 assert.equal(x.api.timings().scriptMs,null);
});

test('signup errors and expiry can be retried by the visitor',async()=>{
 for(const name of ['error-callback','expired-callback']){
  const x=fixture({action:'signup'});
  await x.api.mount();
  const failed=x.options();
  assert.equal(failed.appearance,'always');
  assert.equal(failed.retry,'never');
  assert.equal(failed['refresh-expired'],'never');
  assert.equal(failed['refresh-timeout'],'never');
  if(name==='expired-callback')x.solve();
  failed[name]();
  failed.callback('late-proof');
  assert.equal(x.api.ready(),false);
  assert.deepEqual(x.events,['render']);
  await x.retry().onclick();
  assert.deepEqual(x.events,['render','remove','render']);
  x.solve('fresh-proof');
  assert.equal(x.api.ready(),true);
 }
});

test('a late proof from the original widget is accepted after the waiting notice',async()=>{
 const x=fixture();
 await x.api.mount();
 x.advance(12500);
 x.wait();
 assert.match(x.status.textContent,/taking longer than expected/);
 assert.equal(x.retry().textContent,'Retry');
 assert.deepEqual(x.events,['render']);
 x.solve('late-valid-proof');
 assert.equal(x.api.ready(),true);
 assert.equal(x.status.textContent,'Verification complete.');
 const body=await x.api.protect('/auth/v1/token?grant_type=password','POST',{});
 assert.equal(body.gotrue_meta_security.captcha_token,'late-valid-proof');
 await assert.rejects(x.api.protect('/auth/v1/token?grant_type=password','POST',{}),{code:'CAPTCHA_REQUIRED'});
});

test('a visitor can retry a stalled interactive check, and old callbacks are ignored',async()=>{
 const x=fixture();
 await x.api.mount();
 const original=x.options();
 original['before-interactive-callback']();
 x.wait();
 assert.equal(x.retry().textContent,'Retry');
 assert.deepEqual(x.events,['render']);
 await x.retry().onclick();
 original.callback('stale-proof');
 assert.equal(x.api.ready(),false);
 assert.deepEqual(x.events,['render','remove','render']);
 x.solve();
 assert.equal(x.api.ready(),true);
});

test('a proof is recovered from the current widget when its callback is delayed',async()=>{
 const x=fixture();
 await x.api.mount();
 x.provider.getResponse=id=>id==='widget'?'provider-proof':'';
 x.wait();
 assert.equal(x.api.ready(),true);
 assert.equal(x.retry(),undefined);
 const path='/auth/v1/token?grant_type=password';
 const payload=await x.api.protect(path,'POST',{});
 assert.equal(payload.gotrue_meta_security.captcha_token,'provider-proof');
 x.options().callback('late-proof');
 assert.equal(x.api.ready(),false);
 await assert.rejects(x.api.protect(path,'POST',{}),{code:'CAPTCHA_REQUIRED'});
});

test('expired or failed widgets cannot be revived by a stale response',async()=>{
 const x=fixture();
 await x.api.mount();
 x.provider.isExpired=()=>true;
 x.provider.getResponse=()=>'expired-proof';
 assert.equal(x.api.ready(),false);
 x.options()['error-callback']('200500');
 x.provider.isExpired=()=>false;
 assert.equal(x.api.ready(),false);
});

test('separate verification accepts only the current window, origin and action, once',async()=>{
 const x=fixture();
 const origin='https://app.example.invalid';
 const popup={closed:false,close(){this.closed=true}};
 let handler;
 Object.assign(x.ctx,{location:{origin},setInterval:()=>1,clearInterval:()=>{}});
 Object.assign(x.ctx.window,{
  open(url){assert.equal(url,origin+'/verification.html?action=login&lang=en');return popup},
  addEventListener(name,fn){if(name==='message')handler=fn},
  removeEventListener(name,fn){if(name==='message'&&handler===fn)handler=null}
 });
 await x.api.mount();
 x.wait();
 x.retry().onclick();
 const data={type:'iydu-verification',action:'login',proof:'popup-proof'};
 const event={source:popup,origin,data};
 handler({...event,origin:'https://other.example.invalid'});
 handler({...event,source:{}});
 handler({...event,data:{...data,action:'signup'}});
 handler({...event,data:{...data,proof:''}});
 assert.equal(x.api.ready(),false);
 handler(event);
 assert.equal(handler,null);
 assert.equal(popup.closed,true);
 x.solve('late-inline-proof');
 const path='/auth/v1/token?grant_type=password';
 const body=await x.api.protect(path,'POST',{});
 assert.equal(body.gotrue_meta_security.captcha_token,'popup-proof');
 await assert.rejects(x.api.protect(path,'POST',{}),{code:'CAPTCHA_REQUIRED'});
});

test('confirmed timeout and iframe errors retry once and then leave the visitor in control',async()=>{
 for(const code of ['110600','110620','200500',null]){
  const x=fixture();
  const fail=opts=>code?opts['error-callback'](code):opts['timeout-callback']();
  await x.api.mount();
  const original=x.options();
  fail(original);
  original.callback('stale');
  assert.equal(x.api.ready(),false);
  assert.match(x.status.textContent,/Trying once more/);
  x.wait();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(x.events,['render','remove','render']);
  fail(x.options());
  x.wait();
  assert.deepEqual(x.events,['render','remove','render']);
  assert.equal(x.retry().textContent,'Retry');
  await x.retry().onclick();
  x.solve();
  assert.equal(x.api.ready(),true);
 }
});

test('replacing a form cancels its delayed retry and configuration errors do not auto-retry',async()=>{
 const x=fixture();
 await x.api.mount();
 x.options()['timeout-callback']();
 await x.api.mount(x.replace());
 x.options()['error-callback']('110200');
 x.wait();
 assert.match(x.status.textContent,/110200/);
 assert.deepEqual(x.events,['render','remove','render']);
 assert.equal(x.api.ready(),false);
});

test('only login gets a waiting screen and the provider starts without a click',async()=>{
 const x=fixture();
 assert.match(x.api.markup('login'),/Performing security verification/);
 for(const key of ['signup','account','recovery','resend'])assert.doesNotMatch(x.api.markup(key),/login-verification/);
 await x.api.mount();
 assert.equal(x.options().execution,'render');
 assert.equal(x.options().appearance,'interaction-only');
 x.options()['error-callback']('110200');
 assert.equal(x.api.ready(),false);
 assert.equal(x.retry().textContent,'Retry');
});
test('login expiration automatically obtains a new proof without accepting a stale callback',async()=>{
 for(const cause of ['provider','clock','submit']){
  const x=fixture();await x.api.mount();const old=x.options();x.solve();
  if(cause==='provider')old['expired-callback']();
  else{x.advance(240001);if(cause==='clock')x.wait();else assert.equal(x.api.ready(),false)}
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(x.events,['render','remove','render']);
  old.callback('stale');assert.equal(x.api.ready(),false);
  assert.equal(x.retry(),undefined);
  x.solve('fresh');assert.equal(x.api.ready(),true);
 }
});
test('consumed proof renews only once if the login form remains after the request',async()=>{
 const x=fixture();await x.api.mount();const old=x.options();x.solve();
 await x.api.protect('/auth/v1/token?grant_type=password','POST',{});
 assert.equal(x.retry(),undefined);
 await x.api.afterLogin();await x.api.afterLogin();
 assert.deepEqual(x.events,['render','remove','render']);
 old.callback('stale');assert.equal(x.api.ready(),false);
 x.solve('fresh');
 await x.api.protect('/auth/v1/token?grant_type=password','POST',{});
 x.replace();await x.api.afterLogin();
 assert.deepEqual(x.events,['render','remove','render','remove']);
});

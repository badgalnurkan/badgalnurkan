import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createHandler as createAccountHandler} from '../../supabase/functions/account-security/handler.mjs';
import {createHandler} from '../../supabase/functions/browser-verification/handler.mjs';
const endpoint=process.env.API_URL,anon=process.env.ANON_KEY;
if(!endpoint||!['127.0.0.1','localhost'].includes(new URL(endpoint).hostname)||!anon)throw Error('Run only on the disposable local Auth stack');
const box=new Map();
const handler=createHandler({env:k=>({SUPABASE_URL:endpoint,SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:process.env.SERVICE_ROLE_KEY,RESEND_API_KEY:'test-only-mailbox',ACCOUNT_MAIL_FROM:'test@example.invalid'})[k],
 fetchImpl:async(url,options)=>{
  if(url==='https://api.resend.com/emails'){
   const mail=JSON.parse(options.body);box.set(mail.to[0],mail.text.match(/\b\d{6}\b/)[0]);
   return Response.json({id:randomUUID()});
  }
  assert.equal(new URL(url).origin,new URL(endpoint).origin);return fetch(url,options);
 }});
async function api(path,body,token){
 const r=await fetch(endpoint+path,{method:body===undefined?'GET':'POST',headers:{apikey:anon,Authorization:'Bearer '+(token||anon),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const value=await r.json().catch(()=>null);return {status:r.status,ok:r.ok,value};
}
async function checked(path,body,token){const r=await api(path,body,token);assert.ok(r.ok,path+' HTTP '+r.status+' '+String(r.value?.code||r.value?.error_code||''));return r.value}
async function gate(session,action,extra={}){
 const r=await handler(new Request('http://localhost/verify',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,...extra})}));
 const body=await r.json();assert.ok(r.ok,'Browser email '+action+' '+(body.code||r.status));return body;
}
const write=(s,baseline,data)=>checked('/rest/v1/rpc/iydu_sync_profile',{p_expected_data:baseline,p_data:data},s.access_token);
const read=async s=>(await checked('/rest/v1/rpc/iydu_load',{p_username:''},s.access_token))[0]?.data||{};
async function signIn(record){
 const session=await checked('/auth/v1/token?grant_type=password',{email:record.email,password:record.password});
 assert.equal((await gate(session,'status')).verified,false);
 assert.equal((await api('/rest/v1/rpc/iydu_sync_profile',{p_expected_data:{},p_data:{authUid:session.user.id}},session.access_token)).ok,false);
 const challenge=await gate(session,'request');
 assert.ok((await gate(session,'confirm',{id:challenge.id,code:box.get(record.email)})).verified);
 const proof=await checked('/rest/v1/rpc/iydu_quick_resume_status',{},session.access_token);
 assert.equal(proof.allowed,true);
 const remaining=Date.parse(proof.expires_at)-Date.now();
 assert.ok(remaining>7150000&&remaining<7210000,'verified resume lasts two hours');
 return session;
}
const mailbox=new URL(process.env.MAILPIT_URL||process.env.INBUCKET_URL||'http://127.0.0.1:54324');
assert.ok(['127.0.0.1','localhost'].includes(mailbox.hostname));
async function readMail(address,extract){
 // The mailbox is disposable and contains only fixture messages. Filter exact
 // recipients ourselves rather than relying on search tokenization.
 const listURL=new URL('/api/v1/messages',mailbox);listURL.searchParams.set('limit','100');
 let matched=0,total=0;
 for(let attempt=0;attempt<60;attempt++){
  const list=await fetch(listURL);assert.equal(list.status,200,'Mailpit message list');
  const body=await list.json();assert.ok(Array.isArray(body.messages),'Mailpit message-list schema');
  total=body.messages.length;matched=0;
  for(const message of body.messages){
   const response=await fetch(new URL('/api/v1/message/'+encodeURIComponent(message.ID),mailbox));
   assert.equal(response.status,200,'Mailpit message detail');
   const detail=await response.json();
   if(!detail.To?.some(to=>String(to.Address).toLowerCase()===address.toLowerCase()))continue;
   matched++;
   const value=extract(detail);if(value)return value;
  }
  await new Promise(resolve=>setTimeout(resolve,500));
 }
 // Do not log message content, verification codes, or addresses.
 throw Error('Local Mailpit expected content missing (messages='+total+', matching recipient='+matched+')');
}
const people=[];
for(let i=0;i<3;i++){
 const record={email:'qa-'+randomUUID()+'@example.invalid',password:randomUUID()+'Aa7!'};
 const signup=await checked('/auth/v1/signup',{email:record.email,password:record.password,data:{username:'qa'+i}});
 assert.ok(!signup.access_token,'Local signup must require email confirmation');
 const signupCode=await readMail(record.email,mail=>{
  if(mail.Subject!=='Signup confirmation')return;
  const html=String(mail.HTML||''),plain=String(mail.Text||'');
  return html.match(/>\s*(\d{6})\s*</)?.[1]||plain.match(/^\s*(\d{6})\s*$/m)?.[1];
 });
 await checked('/auth/v1/verify',{type:'email',email:record.email,token:signupCode});
 const session=await signIn(record),doc={authUid:session.user.id,u:'qa'+i,tasks:[{id:randomUUID(),t:'Private '+i}],future:{}};
 assert.ok(await write(session,{},doc));people.push({record,session,doc});
}
// The per-account code delivery cooldown also applies on a different device.
await new Promise(resolve=>setTimeout(resolve,61000));
const a=people[0],second=await signIn(a.record),base=await read(a.session);
const desktop={...base,future:{'2030-05-01':'From desktop'}},phone={...base,future:{'2030-05-02':'From phone'}};
const race=await Promise.all([write(a.session,base,desktop),write(second,base,phone)]);
assert.deepEqual([...race].sort(),[false,true]);
const latest=await read(second),loser=race[0]?phone:desktop;
const {default:merge}=await import('../../profile-merge.js');
const joined=merge.merge(base,loser,latest);assert.deepEqual(joined.conflicts,[]);assert.equal(await write(second,latest,joined.merged),true);
assert.deepEqual((await read(a.session)).future,{'2030-05-01':'From desktop','2030-05-02':'From phone'});
for(const {session,doc} of people){
 assert.deepEqual((await read(session)).tasks,doc.tasks);
 const rows=await checked('/rest/v1/user_data?select=user_id',undefined,session.access_token);assert.deepEqual(rows,[{user_id:session.user.id}]);
}
console.log('PASS: three Auth signups, four password sessions with separate email challenges, PostgREST RLS, simultaneous CAS and reconciled readback.');

// Both real confirmation links must be consumed before the authenticated user's email changes.
const emailCase=people[0],newAddress='change-'+randomUUID()+'@example.invalid';
const update=await fetch(endpoint+'/auth/v1/user',{method:'PUT',headers:{apikey:anon,Authorization:'Bearer '+second.access_token,'Content-Type':'application/json'},body:JSON.stringify({email:newAddress})});
assert.ok(update.ok,'request email change: HTTP '+update.status);
async function confirmAddress(address){
 const link=await readMail(address,mail=>{
  for(const [,href] of mail.HTML.matchAll(/href="([^"]+)"/gi)){
   const url=new URL(href.replaceAll('&amp;','&'));
   if(url.pathname.endsWith('/verify')&&url.searchParams.get('type')==='email_change')return url;
  }
 });
 assert.ok(['localhost','127.0.0.1'].includes(link.hostname));
 const response=await fetch(link,{redirect:'manual'});
 assert.ok([302,303].includes(response.status),'email confirmation redirects');
 const next=new URL(response.headers.get('location'));
 assert.ok(!next.hash.includes('error=')&&!next.searchParams.has('error'),'provider accepted email link');
}
await confirmAddress(emailCase.record.email);
assert.equal((await checked('/auth/v1/user',undefined,second.access_token)).email,emailCase.record.email);
await confirmAddress(newAddress);
const refreshed=await checked('/auth/v1/token?grant_type=password',{email:newAddress,password:emailCase.record.password});
assert.equal(refreshed.user.id,emailCase.session.user.id);
assert.equal(refreshed.user.email,newAddress);
console.log('PASS: real signup email codes and old/new address change links received in separate local mailboxes.');

// Disposable local user only. A separate client must see the new Auth password.
const changedPassword=randomUUID()+'Zt9!';
const changed=await fetch(endpoint+'/auth/v1/user',{method:'PUT',headers:{apikey:anon,Authorization:'Bearer '+refreshed.access_token,'Content-Type':'application/json'},body:JSON.stringify({password:changedPassword})});
assert.ok(changed.ok,'password update HTTP '+changed.status);
const desktopLogin=await checked('/auth/v1/token?grant_type=password',{email:newAddress,password:changedPassword});
assert.equal(desktopLogin.user.id,refreshed.user.id);
assert.notEqual(desktopLogin.access_token,refreshed.access_token);
assert.equal((await gate(desktopLogin,'status')).verified,false);
console.log('PASS: updated password in a new client, independent email gate and two-hour verified session.');
const captured=new Map();
const lifecycle=createAccountHandler({
 env:key=>({SUPABASE_URL:endpoint,SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:process.env.SERVICE_ROLE_KEY,RESEND_API_KEY:'local-delivery',ACCOUNT_MAIL_FROM:'test@example.invalid'})[key],
 fetchImpl:async(url,options)=>{
  if(url==='https://api.resend.com/emails'){
   const mail=JSON.parse(options.body);captured.set(mail.to[0],mail.text);return Response.json({id:randomUUID()});
  }
  assert.equal(new URL(url).origin,new URL(endpoint).origin);return fetch(url,options);
 }
});
async function accountAction(session,action,fields={}){
 const response=await lifecycle(new Request('http://localhost/account-security',{method:'POST',
  headers:{...(session?{Authorization:'Bearer '+session.access_token}:{}),'Content-Type':'application/json'},
  body:JSON.stringify({action,lang:'en',...fields})}));
 const result=await response.json();assert.ok(response.ok,action+' '+(result.code||response.status));return result;
}
const status=session=>checked('/rest/v1/rpc/iydu_account_status',{},session.access_token);
function checkRetention(result,days){
 const remaining=Date.parse(result.delete_after)-Date.now();
 assert.ok(Math.abs(remaining-days*86400000)<60000,'retention window '+days);
}
const temporary=people[1],permanent=people[2];
const close=await accountAction(temporary.session,'request_deactivate');
const code=captured.get(temporary.record.email).match(/\b\d{6}\b/)[0];
assert.equal((await status(temporary.session)).state,'active');
const inactive=await accountAction(temporary.session,'confirm_deactivate',{id:close.id,token:code});
assert.equal(inactive.state,'deactivated');checkRetention(inactive,30);

await accountAction(permanent.session,'request_delete');
const link=new URL(captured.get(permanent.record.email).match(/https:\/\/[^\s]+/)[0]);
assert.equal(link.pathname,'/account-close.html');
const proof=Object.fromEntries(new URLSearchParams(link.hash.slice(1)));
assert.equal((await status(permanent.session)).state,'active');
const scheduled=await accountAction(null,'confirm_delete',{...proof,reason:'break',confirmation:'YES_DELETE_IN_60_DAYS'});
assert.equal(scheduled.state,'pending_delete');checkRetention(scheduled,60);

await new Promise(resolve=>setTimeout(resolve,61000));
for(const person of [temporary,permanent]){
 const signed=await checked('/auth/v1/token?grant_type=password',{email:person.record.email,password:person.record.password});
 const reopen=await accountAction(signed,'request_reactivate');
 const token=captured.get(person.record.email).match(/\b\d{6}\b/)[0];
 const active=await accountAction(signed,'confirm_reactivate',{id:reopen.id,token});
 assert.equal(active.state,'active');assert.equal(active.delete_after,null);
 assert.deepEqual((await read(await signIn(person.record))).tasks,person.doc.tasks);
}
console.log('PASS: temporary closure, scheduled deletion, both reactivations and preserved data against disposable Auth/Postgres.');

'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const extract=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a+from.length);assert.ok(a>=0&&b>a,from);return source.slice(a,b)};
function fixture(){
 const counts={verifies:0,oauth:0,clears:0,transitions:0,pulls:0,rpc:0,progressRpc:0};const button={isConnected:true,setAttribute(){},removeAttribute(){}};
 const account={u:'sample',nick:'Sample',email:'sample@example.invalid',authUid:'verified-user',loginMethod:'google'};
 const context={URLSearchParams,DB:{accounts:{sample:account},lastUser:'sample'},A:null,A0:null,view:'welcome',pg:'home',reportDetail:'',msg:'',loginDat:{},document:{getElementById:()=>button},goTo(){},window:{scrollTo(){}},history:{replaceState(){}},stopTimers(){},sbClear:()=>counts.clears++,renderAppOrAuth(){},
 restoreCloudOnLoad:async (uid,required,animate)=>{counts.verifies++;context.verifiedUid=uid;context.required=required;context.animate=animate;return context.resumeResult},signInWithGoogle:options=>{counts.oauth++;context.oauthOptions=options},
 playWelcomeTransition:cb=>{counts.transitions++;cb()},continueFromWelcome(){},sbSession:()=>({access_token:'fixture-token',user:{id:'verified-user'}}),sbRefresh:async()=>true,sbCurrentUser:async()=>context.serverUser,sbSave(){},sbPull:async()=>{counts.pulls++;return account},
 sb:async path=>{if(path.includes('iydu_progress_policy')){counts.progressRpc++;return 'daily'}counts.rpc++;return {allowed:context.windowDecisions.length?context.windowDecisions.shift():true}},windowDecisions:[],norm:a=>({...a}),v13ProtectLegacyCollision(){},restorePomodoroState(){},applyTheme(){},save(){},sbPush:async()=>{},
 location:{hash:'',pathname:'/',search:''},v13HasMigrationMarker:()=>false};
 vm.createContext(context);vm.runInContext('let welcomeEntryBusy=false;\n'+extract('function rememberedGoogleAccount(username=DB.lastUser){','function welcomeScreen(){')+extract('function goHome(){','function backToLogin(){')+'\nthis.f={rememberedGoogleAccount,continueWithRememberedGoogle,goHome};',context);
 return {context,f:context.f,button,counts,loadActual:()=>vm.runInContext(extract('const cloudOwnDrafts=', 'function cloudSyncNotice(){')+extract('function bindReportCalendar(', 'function norm(a){')+extract('async function sbProgressPolicy(', 'function th(t)'),context)};
}
test('remembered Google entry starts after Continue and requires the server window',async()=>{const {context,f,counts}=fixture();context.resumeResult=true;assert.equal(f.rememberedGoogleAccount().email,'sample@example.invalid');await f.continueWithRememberedGoogle();assert.equal(context.verifiedUid,'verified-user');assert.equal(context.required,true);assert.equal(counts.transitions,0);assert.equal(context.animate,true);assert.equal(counts.verifies,1);assert.equal(counts.oauth,0)});
test('expired sessions use account selection and repeated taps cannot duplicate entry',async()=>{const {context,f,counts,button}=fixture();context.resumeResult=false;await Promise.all([f.continueWithRememberedGoogle(),f.continueWithRememberedGoogle()]);assert.equal(counts.verifies,1);assert.equal(counts.oauth,1);assert.equal(context.oauthOptions.selectAccount,true);assert.equal(counts.clears,1);assert.equal(button.disabled,false)});
test('remembered entry immediately verifies the server and defers greeting to the home reveal',async()=>{const {context,f,counts}=fixture();let finish;context.restoreCloudOnLoad=(uid,required,animate)=>{counts.verifies++;assert.equal(animate,true);return new Promise(resolve=>{finish=resolve})};const pending=f.continueWithRememberedGoogle();assert.equal(counts.verifies,1);assert.equal(counts.transitions,0);finish(true);await pending;assert.equal(counts.oauth,0)});
test('returning to welcome keeps a Google candidate but clears a normal session',()=>{const {context,f,counts}=fixture();context.A=context.DB.accounts.sample;f.goHome();assert.equal(context.A,null);assert.equal(counts.clears,0);context.A={loginMethod:'password'};f.goHome();assert.equal(counts.clears,1)});
test('actual restore rejects another server identity before reading profile data',async()=>{const {context,loadActual,counts}=fixture();loadActual();context.serverUser={id:'different-user'};assert.equal(await context.restoreCloudOnLoad('verified-user',true),false);assert.equal(context.A,null);assert.equal(counts.pulls,0);assert.equal(counts.rpc,0)});
test('actual restore denies an expired window before loading user data',async()=>{const {context,loadActual,counts}=fixture();loadActual();context.serverUser={id:'verified-user'};context.windowDecisions=[false];assert.equal(await context.restoreCloudOnLoad('verified-user',true),false);assert.equal(context.A,null);assert.equal(counts.pulls,0)});
test('a profile response crossing the server deadline cannot activate an account',async()=>{const {context,loadActual,counts}=fixture();loadActual();context.serverUser={id:'verified-user'};context.windowDecisions=[true,false];assert.equal(await context.restoreCloudOnLoad('verified-user',true),false);assert.equal(context.A,null);assert.equal(counts.pulls,1);assert.equal(counts.rpc,2)});
test('actual restore activates the expected identity only while both server checks allow it',async()=>{const {context,loadActual,counts}=fixture();loadActual();context.serverUser={id:'verified-user',email:'sample@example.invalid',user_metadata:{},app_metadata:{providers:['google']}};assert.equal(await context.restoreCloudOnLoad('verified-user',true),true);assert.equal(context.A.authUid,'verified-user');assert.equal(context.view,'app');assert.equal(counts.rpc,2)});
test('network errors in the server window fail closed',async()=>{const {context,loadActual}=fixture();loadActual();context.serverUser={id:'verified-user'};context.sb=async()=>{throw Error('offline')};assert.equal(await context.restoreCloudOnLoad('verified-user',true),false);assert.equal(context.A,null)});
test('a page reload with a saved session stays on welcome without restoring it',async()=>{const {context,counts}=fixture();vm.runInContext(extract('async function bootstrapCloudAuth(){','const sbSession='),context);await context.bootstrapCloudAuth();assert.equal(counts.verifies,0);assert.equal(context.view,'welcome');assert.equal(context.A,null)});


test('welcome Yes opens the prefilled login screen without authenticating',()=>{
 const {context,counts}=fixture();
 context.rememberedUser=()=> 'sample';context.goTo=(v,p)=>{context.target=[v,p]};
 vm.runInContext("let skipRem=true;this.choose=welcomeIdentityChoice;this.skipped=()=>skipRem;",context);
 context.choose({dataset:{user:'sample'}},true);
 assert.deepEqual(context.target,['login','home']);
 assert.equal(context.loginDat.u,'sample');assert.equal(context.loginDat.p,'');
 assert.equal(context.skipped(),false);assert.equal(context.A,null);
 assert.equal(counts.verifies,0);assert.equal(counts.oauth,0);assert.equal(counts.clears,0);
});
test('welcome No removes the suggestion and personalized CTA only, preserving account records',()=>{
 const {context,counts}=fixture();
 const before=JSON.stringify(context.DB);const actions={innerHTML:''},hint={textContent:''};
 let removed=0,focus=0;
 Object.assign(context,{rememberedUser:()=> 'sample',tr:()=>false,esc:String,t:String,
   document:{querySelector:selector=>selector==='.welcome-cta'?actions:null,getElementById:id=>id==='welcome-signin-hint'?hint:{focus(){focus++}}},
   window:{matchMedia:()=>({matches:true})}});
 vm.runInContext("let skipRem=false;this.choose=welcomeIdentityChoice;this.skipped=()=>skipRem;this.dismissed=()=>welcomeDismissedAccount;",context);
 const prompt={setAttribute(){},remove(){removed++}};
 context.choose({dataset:{user:'sample'},closest:()=>prompt},false);
 assert.equal(context.view,'welcome');assert.equal(context.skipped(),true);
 assert.equal(context.dismissed(),'sample');assert.equal(context.loginDat.u,'');
 assert.equal(removed,1);assert.equal(focus,1);assert.equal(prompt.inert,true);
 assert.match(actions.innerHTML,/continueFromWelcome/);assert.doesNotMatch(actions.innerHTML,/sample@example|continueWithRememberedGoogle|Use another account/);
 assert.equal(JSON.stringify(context.DB),before);assert.equal(counts.oauth,0);assert.equal(counts.clears,0);
 context.choose({dataset:{user:'sample'}},true);assert.equal(context.view,'welcome');
});

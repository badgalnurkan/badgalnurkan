'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const extract=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a+from.length);assert.ok(a>=0&&b>a,from);return source.slice(a,b)};
function fixture(){
 const nodes=new Map(),announcements=[],opened=[],classes=new Set();nodes.set('notification-toggle',{classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k)},setAttribute(){}});
 const context={A:{tasks:[],projects:[],presets:[{w:25,b:5}]},DB:{lang:'tr'},view:'app',pg:'home',pm:{},pomoPipWindow:null,announcements,
 tr:()=>context.DB.lang==='tr',t:k=>k,pad:n=>String(n).padStart(2,'0'),esc:s=>String(s).replace(/</g,'&lt;'),save(){},setInterval(){},setTimeout(){},clearInterval(){},
 renderPage(){},istanbulDayKey:at=>new Date((at?.getTime()||Date.now())+10800000).toISOString().slice(0,10),
 document:{visibilityState:'visible',hidden:false,getElementById:id=>nodes.get(id)||null,addEventListener(){}},window:{crypto:{randomUUID:()=> 'test-project'}},openModal:(id,html)=>{opened.push({id,html});nodes.set(id,{})},closeModal:id=>nodes.delete(id),motionReveal(){},goTo(){},$:()=>null,TITLE:'App',beep:phase=>context.alarms.push(phase),alarms:[],ft:x=>String(x),persistPomodoroState(){},logFocusSegment(){},pi(){},swRender(){}};
 context.recordPomoBreak=()=>false;
 vm.createContext(context);vm.runInContext(extract('const PROGRESS_CUTOVER=','function stopwatchFormat(ms){')+extract('const SITE_RELEASE=','/* End shared notification inbox. */')+extract('function persistPomodoroState(){','const fmtDuration=')+extract('function formatPomoClock(','/* kronometre:')+extract('function pTick(silent=false){','function pS(){')+'\nthis.f={ensureReleaseNotification,addNotification,deleteNotification,openNotifications,notificationList,checkAppReminders,notificationCopy,checkProgressResetReminder,clearProgressResetWarning,pTick,restorePomodoroState};showTopNotification=item=>announcements.push(item);',context);
 return {context,f:context.f,nodes,announcements,opened,classes};
}
test('a release is delivered once and deleting it does not redeliver it',()=>{const {context,f,announcements}=fixture();f.ensureReleaseNotification();f.ensureReleaseNotification();assert.equal(context.A.notifications.length,1);assert.equal(announcements.length,1);f.deleteNotification(context.A.notifications[0].id);f.ensureReleaseNotification();assert.equal(context.A.notifications.length,0)});
test('the red indicator clears when the inbox marks notifications read',()=>{const {context,f,classes,opened}=fixture();f.addNotification('test:1','tasks',{count:2});assert.ok(classes.has('has-unread'));f.openNotifications();assert.equal(context.A.notifications[0].read,true);assert.equal(classes.has('has-unread'),false);assert.equal(opened[0].id,'notifications-modal')});
test('arrivals in an open inbox appear immediately and are already read',()=>{const {context,f,nodes,classes}=fixture();f.openNotifications();nodes.set('notification-list',{innerHTML:''});f.addNotification('test:2','project',{name:'Portfolio'});assert.ok(nodes.get('notification-list').innerHTML.includes('Portfolio'));assert.equal(context.A.notifications[0].read,true);assert.equal(classes.has('has-unread'),false)});
test('project dates fire once; future dates and disabled reminders do not',()=>{const {context,f}=fixture();context.A.notificationPrefs={tasks:false};context.A.projects=[{id:'due',n:'Due',d:'2026-11-15'},{id:'future',n:'Future',d:'2026-11-16'},{id:'off',n:'Off',d:'2026-11-14',reminderEnabled:false}];const now=Date.parse('2026-11-15T09:00:00+03:00');f.checkAppReminders(now);f.checkAppReminders(now+60000);const events=context.A.notifications.filter(n=>n.type==='project');assert.equal(events.length,1);assert.equal(events[0].data.name,'Due')});
test('daily reminders include pending names and only the latest elapsed time slot',()=>{const {context,f}=fixture();context.A.tasks=[{t:'Read',s:''},{t:'Walk',s:'done'},{t:'Skip',s:'miss'}];f.checkAppReminders(Date.parse('2026-11-15T16:00:00+03:00'));f.checkAppReminders(Date.parse('2026-11-15T16:30:00+03:00'));const e=context.A.notifications.filter(n=>n.type==='tasks');assert.equal(e.length,1);assert.equal(e[0].data.count,1);assert.deepEqual(Array.from(e[0].data.items),['Read']);assert.match(e[0].id,/:14$/);f.checkAppReminders(Date.parse('2026-11-15T19:00:00+03:00'));assert.equal(context.A.notifications.filter(n=>n.type==='tasks').length,2)});
test('hidden tabs defer reminders and preferences can disable them',()=>{const {context,f}=fixture();context.A.tasks=[{t:'Read',s:''}];context.document.visibilityState='hidden';f.checkAppReminders(Date.parse('2026-11-15T16:00:00+03:00'));assert.equal(context.A.notifications,undefined);context.document.visibilityState='visible';context.A.notificationPrefs={tasks:false,projects:false};f.checkAppReminders(Date.parse('2026-11-15T16:00:00+03:00'));assert.equal(context.A.notifications.filter(n=>n.type==='tasks').length,0)});
test('sixth idle day warns once that the percentage will reset and each gap gets its own warning',()=>{
 const {context,f}=fixture();
 context.A={tasks:[],projects:[],presets:[{w:25,b:5}],activeDays:{'2026-11-09':true},progressPolicy:'activity-7d-v1'};
 const day6=Date.parse('2026-11-15T12:00:00+03:00');
 f.checkAppReminders(day6);f.checkAppReminders(day6+60000);
 let events=context.A.notifications.filter(n=>n.type==='progress');
 assert.equal(events.length,1);assert.equal(events[0].id,'progress:6:2026-11-09');
 assert.match(f.notificationCopy(events[0]).title,/sıfırlanmak üzere/);
 assert.match(f.notificationCopy(events[0]).body,/sıfırlanacaktır/);
 context.DB.lang='en';assert.match(f.notificationCopy(events[0]).body,/reset to 1%/);
 context.DB.lang='tr';
 f.deleteNotification(events[0].id);f.checkAppReminders(day6+120000);
 assert.equal(context.A.notifications.filter(n=>n.type==='progress').length,0);
 context.A.activeDays['2026-11-20']=true;
 f.checkAppReminders(Date.parse('2026-11-26T12:00:00+03:00'));
 events=context.A.notifications.filter(n=>n.type==='progress');
 assert.equal(events.length,1);assert.equal(events[0].id,'progress:6:2026-11-20');
});
test('seventh idle day resets the percentage without a day-six warning',()=>{
 const {context,f}=fixture();
 context.A={tasks:[],projects:[],presets:[{w:25,b:5}],activeDays:{'2026-11-09':true},progressPolicy:'activity-7d-v1'};
 const pct=day=>vm.runInContext(`accountProgressPercent(A,"${day}")`,context);
 assert.equal(pct('2026-11-15'),7);assert.equal(pct('2026-11-16'),1);
 f.checkAppReminders(Date.parse('2026-11-16T12:00:00+03:00'));
 assert.equal(context.A.notifications.filter(n=>n.type==='progress').length,0);
});
test('legacy daily accounts also receive the day-six warning',()=>{
 const {context,f}=fixture();
 context.A={tasks:[],projects:[],presets:[{w:25,b:5}],activeDays:{'2026-11-09':true},progressState:{version:3,base:4,through:'2026-11-09',startedOn:'2026-11-09'}};
 f.checkAppReminders(new Date(2026,10,15,12).getTime());
 const events=context.A.notifications.filter(n=>n.type==='progress');
 assert.equal(events.length,1);assert.equal(events[0].id,'progress:6:2026-11-09');
});
test('legacy warning falls back to the stored start day when active days were cleared',()=>{
 const {context,f}=fixture();
 context.A={tasks:[],projects:[],presets:[{w:25,b:5}],activeDays:{},progressReset:false,progressState:{version:3,base:4,through:'2026-11-09',startedOn:'2026-11-09'}};
 for(const day of [10,11,12,13,14]){
  f.checkAppReminders(new Date(2026,10,day,12).getTime());
  assert.equal((context.A.notifications||[]).filter(n=>n.type==='progress').length,0);
 }
 f.checkAppReminders(new Date(2026,10,15,12).getTime());
 assert.equal(context.A.notifications.filter(n=>n.type==='progress').length,1);
 assert.equal(context.A.notifications[0].id,'progress:6:2026-11-09');
});
test('hidden tabs defer the day-six reset warning until visible',()=>{
 const {context,f}=fixture();
 context.A={tasks:[],projects:[],presets:[{w:25,b:5}],activeDays:{'2026-11-09':true},progressPolicy:'activity-7d-v1'};
 const day6=Date.parse('2026-11-15T12:00:00+03:00');
 context.document.visibilityState='hidden';f.checkAppReminders(day6);
 assert.equal(context.A.notifications,undefined);
 context.document.visibilityState='visible';f.checkAppReminders(day6);
 assert.equal(context.A.notifications.filter(n=>n.type==='progress').length,1);
});
test('clearing a pending reset warning keeps its delivery record',()=>{
 const {context,f}=fixture();
 context.A={tasks:[],projects:[],presets:[{w:25,b:5}],activeDays:{'2026-11-09':true},progressPolicy:'activity-7d-v1'};
 f.checkAppReminders(Date.parse('2026-11-15T12:00:00+03:00'));
 assert.equal(context.A.notifications.filter(n=>n.type==='progress').length,1);
 f.clearProgressResetWarning(context.A,'2026-11-09');
 assert.equal(context.A.notifications.filter(n=>n.type==='progress').length,0);
 assert.ok(context.A.noticeDelivered['progress:6:2026-11-09']);
});
test('stale task notifications are pruned when no tasks remain pending',()=>{
 const {context,f}=fixture();context.A.tasks=[{t:'Read',s:''}];
 f.checkAppReminders(Date.parse('2026-11-15T16:00:00+03:00'));
 assert.equal(context.A.notifications.filter(n=>n.type==='tasks').length,1);
 context.A.tasks=[{t:'Read',s:'done'}];
 f.checkAppReminders(Date.parse('2026-11-15T16:05:00+03:00'));
 assert.equal(context.A.notifications.filter(n=>n.type==='tasks').length,0);
});
test('pending banners appear once on return to the owning account and skip deleted or read notices',()=>{
 const {context,f,announcements}=fixture(),owner=context.A;
 context.document.visibilityState='hidden';
 f.addNotification('hidden:break','pomo-break');
 f.addNotification('hidden:focus','pomo-focus');
 f.addNotification('hidden:five','pomo-five');
 f.deleteNotification('hidden:focus');
 owner.notifications.find(n=>n.id==='hidden:five').read=true;
 assert.equal(announcements.length,0);
 context.document.visibilityState='visible';context.A={};
 vm.runInContext('flushNoticeBanners()',context);
 assert.equal(announcements.length,0);
 context.A=owner;
 vm.runInContext('flushNoticeBanners();flushNoticeBanners()',context);
 assert.deepEqual(announcements.map(n=>n.id),['hidden:break']);
});
test('inboxes are account scoped and user content is escaped',()=>{const {context,f}=fixture();f.addNotification('x:1','project',{name:'<img src=x onerror=alert(1)>'});assert.ok(f.notificationList().includes('&lt;img'));assert.equal(f.notificationList().includes('<img'),false);context.A={tasks:[],projects:[]};f.ensureReleaseNotification();assert.equal(context.A.notifications.length,1);assert.equal(context.A.notifications[0].type,'release')});
test('a focus session gives a single five-minute warning, even after pause',()=>{const {context,f}=fixture();context.pm={run:1,end:Date.now()+299000,left:299,w:25,b:5,ph:'w',n:0,noticeFive:false};f.pTick(true);f.pTick(true);assert.equal(context.A.notifications.filter(n=>n.type==='pomo-five').length,1);assert.equal(context.pm.noticeFive,true);context.pm.end=Date.now()+298000;f.pTick(true);assert.equal(context.A.notifications.filter(n=>n.type==='pomo-five').length,1)});
test('the fifth focus session keeps its long break and emits a break notice',()=>{const {context,f}=fixture();context.A.presets=[{w:25,b:5},{w:50,b:15}];context.pm={run:1,end:Date.now()-1000,w:25,b:5,ph:'w',n:4,noticeFive:true};f.pTick(true);assert.equal(context.pm.ph,'b');assert.equal(context.pm.lg,1);assert.ok(context.pm.left>890);assert.equal(context.A.notifications[0].type,'pomo-break')});
test('a completed break emits a return-to-focus notice and respects disabled alerts',()=>{const {context,f}=fixture();context.pm={run:1,end:Date.now()-1000,w:25,b:5,ph:'b',n:1};f.pTick(true);assert.equal(context.pm.ph,'w');assert.equal(context.A.notifications[0].type,'pomo-focus');context.A.notificationPrefs.pomo=false;context.pm.end=Date.now()-1000;f.pTick(true);assert.equal(context.A.notifications.length,1)});

test('switching to a fresh account resets the five-minute delivery flag',()=>{const {context,f}=fixture();context.pm={noticeFive:true,iv:0};f.restorePomodoroState();assert.equal(context.pm.noticeFive,false)});
test('restoring a paused saved session preserves its already-delivered warning',()=>{const {context,f}=fixture();context.A.pomo={w:25,b:5,ph:'w',left:250,run:false,n:0,lg:0,noticeFive:true};f.restorePomodoroState();assert.equal(context.pm.noticeFive,true);assert.equal(context.pm.left,250)});
test('Pomodoro sounds once for each new phase in a hidden tab and stays silent on restoration',()=>{
 const {context,f}=fixture();
 context.document.visibilityState='hidden';
 context.document.hidden=true;
 context.pm={run:1,end:Date.now()-1000,w:25,b:5,ph:'w',n:0};
 f.pTick();f.pTick();
 assert.deepEqual(context.alarms,['b']);
 context.pm.end=Date.now()-1000;
 f.pTick();f.pTick();
 assert.deepEqual(context.alarms,['b','w']);
 context.pm.end=Date.now()-1000;
 f.pTick(true);
 assert.deepEqual(context.alarms,['b','w']);
});


function toastFixture(){
 const timers=new Map(),listeners=new Map();let serial=0,element=null,opened=0;
 const document={activeElement:null,querySelector:()=>element,getElementById:()=>null,body:{appendChild(el){element=el}},
  createElement(tag){const classes=new Set();return {tag,classList:{toggle(k,on){on?classes.add(k):classes.delete(k)},add(k){classes.add(k)},contains(k){return classes.has(k)}},children:[],setAttribute(){},querySelector(tag){return this.children.find(child=>child.tag===tag)||null},
   set textContent(value){this.text=value;this.children=[]},get textContent(){return this.text},
   appendChild(child){this.children.push(child)},contains(child){return child===this||this.children.includes(child)},
   addEventListener(type,fn){listeners.set(type,fn)},removeEventListener(type,fn){if(listeners.get(type)===fn)listeners.delete(type)},
   remove(){if(element===this)element=null}}}};
 const ctx={document,setTimeout(fn,delay){const id=++serial;timers.set(id,{fn,delay});return id},clearTimeout(id){timers.delete(id)}};
 vm.createContext(ctx);vm.runInContext(extract('function toast(txt,action,routine=false){','let welcomeEntryBusy=false;'),ctx);
 return {document,show:(action=true)=>ctx.toast('Saved',action?{label:'Reports',open:()=>opened++}:undefined),
  routine:()=>ctx.toast('Routine confirmation',null,true),el:()=>element,opened:()=>opened,fire(){const id=element._t,entry=timers.get(id);timers.delete(id);entry.fn();return entry.delay},
  blur(target){document.activeElement=target;listeners.get('focusout')?.({relatedTarget:target})},listeners};
}
test('action toast remains while focused and closes when focus leaves',()=>{
 const f=toastFixture();f.show();const el=f.el(),button=el.children[0];f.document.activeElement=button;
 assert.equal(f.fire(),12000);assert.equal(f.el(),el);
 f.blur(button);assert.equal(f.el(),el);
 f.blur(null);assert.equal(f.el(),null);assert.equal(f.listeners.has('focusout'),false);
});
test('replacement toast cancels old focus dismissal and uses its own timeout',()=>{
 const f=toastFixture();f.show();f.document.activeElement=f.el().children[0];f.fire();
 f.show(false);assert.equal(f.listeners.has('focusout'),false);f.blur(null);assert.ok(f.el());
 assert.equal(f.fire(),2600);assert.equal(f.el(),null);
});
test('unfocused toast expires and action still navigates immediately',()=>{
 const f=toastFixture();f.show();assert.equal(f.fire(),12000);assert.equal(f.el(),null);
 f.show();f.el().children[0].onclick();assert.equal(f.opened(),1);assert.equal(f.el(),null);
});

test('routine toast preserves a visible action and its original timeout',()=>{
 const f=toastFixture();f.show();const el=f.el(),button=el.children[0],timer=el._t;f.routine();assert.equal(f.el(),el);assert.equal(el.children[0],button);assert.equal(el._t,timer);assert.equal(el.textContent,'Saved');assert.equal(f.fire(),12000);assert.equal(f.el(),null);f.routine();assert.equal(f.el().textContent,'Routine confirmation');assert.equal(f.fire(),2600);
});

 test('only notifications selected for deletion receive the sweep class, including after an arrival',()=>{
 const {context,f,nodes}=fixture();f.openNotifications();const list={innerHTML:'',insertions:0,insertAdjacentHTML(position,html){assert.equal(position,'afterbegin');this.insertions++;this.innerHTML=html+this.innerHTML},classList:{add(){},remove(){}}},classes=new Set(),button={disabled:false,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)}};nodes.set('notification-list',list);nodes.set('notification-clear',button);
 const timers=[];context.setTimeout=(cb,delay)=>{timers.push({cb,delay})};
 f.addNotification('old','project',{name:'Old'},false);vm.runInContext('clearNotifications()',context);
 assert.match(list.innerHTML,/class="notification-item iyv-clearing"><button[^>]+openNotification\('old'\)/);
 const swept=list.innerHTML;
 f.addNotification('new','project',{name:'New'},false);
 assert.equal(list.insertions,1);assert.ok(list.innerHTML.endsWith(swept),'the swept nodes are not replaced');
 assert.match(list.innerHTML,/class="notification-item"><button[^>]+openNotification\('new'\)/);
 assert.match(list.innerHTML,/class="notification-item iyv-clearing"><button[^>]+openNotification\('old'\)/);
 assert.equal(timers[0].delay,360);timers.shift().cb();assert.deepEqual(Array.from(context.A.notifications,n=>n.id),['new']);assert.doesNotMatch(list.innerHTML,/iyv-clearing/);
});

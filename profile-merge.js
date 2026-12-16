'use strict';
const IYProfileMerge=(()=>{
  const ABSENT = Symbol('absent');
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const object = value => value !== null && typeof value === 'object' &&
    !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
  const safe = key => key !== '__proto__' && key !== 'prototype' && key !== 'constructor';
  const clone = value => value === ABSENT ? ABSENT : JSON.parse(JSON.stringify(value));

  function equal(a, b) {
    if (a === ABSENT || b === ABSENT) return a === b;
    if (a === b) return true;
    if (Array.isArray(a) || Array.isArray(b)) {
      return Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
        a.every((v, i) => equal(v, b[i]));
    }
    if (object(a) || object(b)) {
      if (!object(a) || !object(b)) return false;
      const ak = Object.keys(a), bk = Object.keys(b);
      return ak.length === bk.length && ak.every(k => own(b, k) && equal(a[k], b[k]));
    }
    return false;
  }


  // Keep exact event identities compactly, but persist one summary per day.
  // IDs are retained for replay/cross-device deduplication; no historical
  // measured duration is deleted by compaction.
  const insightOffset=10800000,insightDayMs=86400000;
  const insightDay=at=>new Date(at+insightOffset).toISOString().slice(0,10);
  function insightToken(kind,at,seconds){
    if(!['break','missed'].includes(kind)||!Number.isFinite(at)||Math.abs(at)>=8640000000000000-insightOffset||!Number.isFinite(seconds)||seconds<1||seconds>36000)return null;
    return (kind==='break'?'b':'m')+Math.trunc(at).toString(36)+':'+Math.floor(seconds).toString(36);
  }
  function insightDecode(token){
    if(typeof token!=='string'||!/^[bm]-?[0-9a-z]+:[0-9a-z]+$/.test(token))return null;
    const [at,duration]=token.slice(1).split(':'),kind=token[0]==='b'?'break':'missed';
    const event={kind,at:parseInt(at,36),seconds:parseInt(duration,36)};
    return insightToken(kind,event.at,event.seconds)===token?event:null;
  }
  function insightEmptyDay(){return {rest:0,missed:0,breakCount:0,missedCount:0}}
  function insightDayBucket(tokens,since=0){
    const ids=[...new Set(tokens)].sort(),days={};
    const row=day=>days[day]||=(insightEmptyDay());
    for(const id of ids){
      const event=insightDecode(id);if(!event)throw Error('SYNC_INVALID_INSIGHT_EVENT');
      if(since&&event.at<=since)continue;
      const day=insightDay(event.at);
      if(event.kind==='missed'){row(day).missed+=event.seconds;row(day).missedCount++;continue}
      row(day).breakCount++;
      let cursor=since?Math.max(since,event.at-event.seconds*1000):event.at-event.seconds*1000;
      while(cursor<event.at){
        const end=Math.min(event.at,(Math.floor((cursor+insightOffset)/insightDayMs)+1)*insightDayMs-insightOffset);
        if(end<=cursor)throw Error('SYNC_INVALID_INSIGHT_EVENT');
        row(insightDay(cursor)).rest+=(end-cursor)/1000;cursor=end;
      }
    }
    return {v:1,ids:ids.join(','),days};
  }
  function insightTokenSet(events){
    const tokens=new Set();
    if(events===ABSENT||events===undefined||events===null)return tokens;
    if(!object(events))return null;
    for(const [key,value] of Object.entries(events)){
      if(/^day:\d{4}-\d{2}-\d{2}$/.test(key)&&value?.v===1&&typeof value.ids==='string'){
        for(const token of value.ids?value.ids.split(','):[]){
          const event=insightDecode(token);
          if(!event||'day:'+insightDay(event.at)!==key)return null;
          tokens.add(token);
        }
      }else{
        const token=insightToken(value?.kind,value?.at,value?.seconds);
        if(!token)return null;
        tokens.add(token);
      }
    }
    return tokens;
  }
  function insightPack(tokens){
    const groups=new Map();
    for(const token of tokens){
      const event=insightDecode(token);if(!event)throw Error('SYNC_INVALID_INSIGHT_EVENT');
      const key='day:'+insightDay(event.at);
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push(token);
    }
    return Object.fromEntries([...groups.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,ids])=>[key,insightDayBucket(ids)]));
  }
  function appendInsightEvent(events,kind,at,seconds){
    const token=insightToken(kind,at,seconds);if(!token)return null;
    const source=object(events)?events:{};
    if(Object.entries(source).every(([key,v])=>/^day:\d{4}-\d{2}-\d{2}$/.test(key)&&v?.v===1&&typeof v.ids==='string')){
      const key='day:'+insightDay(Math.trunc(at)),ids=source[key]?.ids?source[key].ids.split(','):[];
      if(ids.includes(token))return null;
      if(ids.some(id=>!insightDecode(id)||'day:'+insightDay(insightDecode(id).at)!==key))return null;
      return {...source,[key]:insightDayBucket([...ids,token])};
    }
    // A legacy/invalid document is never overwritten by a failed migration.
    const tokens=insightTokenSet(events);
    if(!tokens||tokens.has(token))return null;
    tokens.add(token);return insightPack(tokens);
  }
  function insightEventDays(events,now,since=0){
    const source=object(events)?events:{};
    const compact=Object.entries(source).every(([key,v])=>/^day:\d{4}-\d{2}-\d{2}$/.test(key)&&v?.v===1&&typeof v.ids==='string');
    const tokens=compact?null:insightTokenSet(source);
    const buckets=compact?source:tokens?insightPack(tokens):{};
    const result={};
    for(const [key,bucket] of Object.entries(buckets)){
      if(key.slice(4)>now)continue;
      if(since&&key.slice(4)<insightDay(since))continue;
      // The next day's break can straddle the reset instant.
      const crossesReset=since&&key.slice(4)<=insightDay(since+insightDayMs);
      const days=!crossesReset&&object(bucket.days)?bucket.days:insightDayBucket(bucket.ids?bucket.ids.split(','):[],since).days;
      for(const [day,values] of Object.entries(days)){
        if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>now||!object(values))continue;
        const row=result[day]||=(insightEmptyDay());
        for(const field of Object.keys(row))if(Number.isFinite(values[field])&&values[field]>=0)row[field]+=values[field];
      }
    }
    return result;
  }
  function mergeInsightEvents(base,local,remote){
    const before=insightTokenSet(base),left=insightTokenSet(local),right=insightTokenSet(remote);
    if(!before||!left||!right)return null;
    // A reset/deletion is not an append. Ordinary conflict handling preserves
    // both alternatives rather than resurrecting or discarding a user's data.
    if([...before].some(id=>!left.has(id)||!right.has(id)))return null;
    return insightPack(new Set([...left,...right]));
  }

  function mergeProjectsWithDeletedReminders(base, local, remote, conflicts, preferLocal) {
    const versions=[base===ABSENT?[]:base,local,remote];
    if(!versions.every(Array.isArray))return null;
    const deleted=new Set(versions.flatMap(projects=>projects.filter(item=>item?.reminderDeleted===true).map(item=>item.id)));
    if(!deleted.size)return null;
    if(!versions.every(projects=>projects.every(item=>object(item)&&typeof item.id==='string'&&item.id)
      &&new Set(projects.map(item=>item.id)).size===projects.length))return null;

    const [before,device,cloud]=versions.map(projects=>new Map(projects.map(item=>[item.id,item])));
    const record=(version,id)=>{
      const item=version.get(id);
      if(!item)return ABSENT;
      if(!deleted.has(id))return item;
      const kept={...item,reminderDeleted:true,reminderEnabled:false};
      for(const field of ['reminderAt','reminderLabel','archivedAt','reminderArchivedAt','reviewDueAt','clearReminderAt','completedReminder'])delete kept[field];
      return kept;
    };
    const keepDevice=typeof preferLocal==='function'?preferLocal('projects'):preferLocal;
    const projectConflicts=[],list=[];
    for(const id of new Set([...cloud.keys(),...device.keys()])){
      const item=mergeNode(record(before,id),record(device,id),record(cloud,id),['projects',id],projectConflicts,keepDevice);
      if(item!==ABSENT)list.push(item);
    }
    const previousConflict=conflicts.indexOf('projects');
    if(previousConflict!==-1)conflicts.splice(previousConflict,1);
    if(projectConflicts.length)conflicts.push('projects');
    return list;
  }

  function mergeNode(base, local, remote, path, conflicts, preferLocal=false) {
    if (path.length===1 && path[0]==='iyduSyncVersion')return clone(remote);
    if (path.length===1 && ['updatedAt','pomoAnalysisResetAt'].includes(path[0]) && Number.isFinite(local) && Number.isFinite(remote))return Math.max(local,remote);
    if (equal(local, remote)) return clone(local);
    if (equal(local, base)) return clone(remote);
    if (equal(remote, base)) return clone(local);
    if(path.length===1&&path[0]==='english'&&object(local)&&object(remote)&&(base===ABSENT||object(base))){
      const decision=typeof preferLocal==='function'?key=>preferLocal('english.'+key):preferLocal;
      const nested=merge(base===ABSENT?{}:base,local,remote,decision);
      conflicts.push(...nested.conflicts.map(key=>'english.'+key));
      return nested.merged;
    }
    if(path.length===1&&['run','lesson'].includes(path[0])&&local!==ABSENT&&remote!==ABSENT){
      conflicts.push(path[0]);
      return clone((typeof preferLocal==='function'?preferLocal(path[0]):preferLocal)?local:remote);
    }
    if(path.length===1&&path[0]==='pomoInsightEvents'){
      const merged=mergeInsightEvents(base,local,remote);
      if(merged)return merged;
      conflicts.push(path.join('.'));
      return clone((typeof preferLocal==='function'?preferLocal(path.join('.')):preferLocal)?local:remote);
    }
    // Independent appends retain their identities and order. Ambiguous edits and removals
    // continue to the ordinary conflict path so a user's existing task cannot disappear.
    if(path.length===1&&path[0]==='tasks'&&Array.isArray(local)&&Array.isArray(remote)&&Array.isArray(base)){
      const appended=list=>list.length>=base.length&&base.every((v,i)=>equal(v,list[i]));
      if(appended(local)&&appended(remote)){
        const extra=local.slice(base.length),other=remote.slice(base.length);
        if([...extra,...other].every(t=>typeof t?.id==='string')){
          const merged=clone(remote);
          for(const t of extra){
            const match=other.find(x=>x.id===t.id);
            if(match&&!equal(match,t)){conflicts.push('tasks');return clone((typeof preferLocal==='function'?preferLocal(path.join('.')):preferLocal)?local:remote)}
            if(!match)merged.push(clone(t));
          }
          return merged;
        }
      }
    }
    if(path.length===1&&path[0]==='notifications'&&Array.isArray(local)&&Array.isArray(remote)){
      const previous=new Map((Array.isArray(base)?base:[]).map(n=>[n.id,n]));
      const left=new Map(local.map(n=>[n.id,n])),right=new Map(remote.map(n=>[n.id,n]));
      const merged=[];
      for(const id of new Set([...left.keys(),...right.keys()])){
        const l=left.get(id),r=right.get(id);
        if(previous.has(id)&&(!l||!r))continue;
        const item=clone(r||l);if(l&&r)item.read=!!(l.read||r.read);merged.push(item);
      }
      return merged.sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,200);
    }
    if((path[0]==='noticeDelivered'||path[path.length-1]==='updatedAt')&&Number.isFinite(local)&&Number.isFinite(remote))return Math.max(local,remote);
    // Keep each period's note, history and archive state together when devices disagree.
    const atomicPeriod=path.length===2&&['annualReports','pomoInsightNotes'].includes(path[0]);
    if (!atomicPeriod && object(local) && object(remote) && (base === ABSENT || object(base))) {
      const before = base === ABSENT ? {} : base;
      const merged = {};
      const keys = new Set([...Object.keys(before), ...Object.keys(local), ...Object.keys(remote)]);
      for (const key of keys) {
        if (!safe(key)) { conflicts.push(path.concat(key).join('.')); continue; }
        const part = mergeNode(
          own(before, key) ? before[key] : ABSENT,
          own(local, key) ? local[key] : ABSENT,
          own(remote, key) ? remote[key] : ABSENT,
          path.concat(key), conflicts, preferLocal
        );
        if (part !== ABSENT) merged[key] = part;
      }
      return merged;
    }
    conflicts.push(path.length ? path.join('.') : '$');
    return clone((typeof preferLocal==='function'?preferLocal(path.join('.')):preferLocal)?local:remote);
  }

  function merge(base, local, remote, preferLocal=false) {
    if (![base, local, remote].every(object)) throw Error('SYNC_INVALID_DOCUMENT');
    const conflicts = [];
    const merged = mergeNode(base, local, remote, [], conflicts, preferLocal);
    const projects=mergeProjectsWithDeletedReminders(base.projects??ABSENT,local.projects,remote.projects,conflicts,preferLocal);
    if(projects)merged.projects=projects;
    if(base.day&&local.day!==remote.day){
      const onOldDay=local.day===base.day?local:remote.day===base.day?remote:null;
      const fields=['day','tasks','completedBatches','hist','plans','backlog','backlogArchive'];
      if(!onOldDay||fields.slice(1).some(k=>!equal(onOldDay[k],base[k]))){
        for(const k of fields){
          if(!conflicts.includes(k))conflicts.push(k);
          const choice=(typeof preferLocal==='function'?preferLocal('day'):preferLocal)?local:remote;
          if(own(choice,k))merged[k]=clone(choice[k]);else delete merged[k];
        }
      }
    }
    // Moving entries between active backlog and archive is one logical transaction.
    // Conflicting concurrent changes must retain both exact alternatives.
    const backlogFields=['backlog','backlogArchive'];
    if(!conflicts.includes('day')&&backlogFields.some(k=>!equal(local[k],base[k]))&&backlogFields.some(k=>!equal(remote[k],base[k]))&&backlogFields.some(k=>!equal(local[k],remote[k]))){
      for(const k of backlogFields){
        if(!conflicts.includes(k))conflicts.push(k);
        const choice=(typeof preferLocal==='function'?preferLocal('backlog'):preferLocal)?local:remote;
        if(own(choice,k))merged[k]=clone(choice[k]);else delete merged[k];
      }
    }
    return { merged, conflicts };
  }

  function eventList(events){
    const ids=insightTokenSet(events);
    return ids?[...ids].map(id=>({id,...insightDecode(id)})):[];
  }
  function removeEvents(events,ids){
    const current=insightTokenSet(events);
    if(!current||ids.some(id=>!current.has(id)))throw Error('SYNC_INVALID_INSIGHT_EVENT');
    for(const id of ids)current.delete(id);
    return insightPack(current);
  }
  return {merge,equal,appendInsightEvent,insightEventDays,eventList,removeEvents};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=IYProfileMerge;

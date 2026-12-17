import {workPatterns,forWork} from '../workPatterns';
import React, {useState} from 'react';
import {nowMinutes, today, isDue, type Item} from '../domain';
import {firstGap, reservations} from '../morningPlan';
import {workItem} from '../periodTask';
import type {Profile} from '../profile';
import {Mascot} from './Mascot';

export function nextTask(items:Item[], profile:Profile, day:string, minute:number, skipped:string[]) {
  const busy=reservations(items,profile,day,new Set());

  const candidates=items.filter(x=>workItem(x)&&!x.google&&!x.done&&!x.time&&!x.spanDays&&!x.routine&&!isDue(x)&&x.date===day&&!skipped.includes(x.id))
    .sort((a,b)=>Number(b.priority==='높음')-Number(a.priority==='높음') || (a.listOrder??Infinity)-(b.listOrder??Infinity));
  if(!candidates.length)return;
  const habits=workPatterns(items,day,profile.hidden);
  for(const item of candidates){
    const pattern=forWork(habits,item);
    if(pattern && pattern.middle>=Math.max(540,minute+1)){
      const slot=firstGap(busy,{item,notBefore:pattern.middle,finishBy:Math.min(1260,pattern.middle+item.duration+30)});
      if(slot)return {item,time:slot,reason:pattern.text};
    }
    const time=firstGap(busy,{item,notBefore:Math.max(540,minute+1),finishBy:1260});
    if(time)return {item,time,reason:''};
  }
}
export function NextTask({items,profile,date,save}:{items:Item[];profile:Profile;date:string;save:(x:Item,before:Item)=>Promise<boolean|undefined>}) {
  const [skipped,skip]=useState<string[]>([]);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  if(date!==today())return null;
  const next=nextTask(items,profile,date,nowMinutes(),skipped);
  if(!next)return null;
  const {item,time}=next;
  async function accept(){
    const fresh=nextTask(items,profile,date,nowMinutes(),skipped);
    if(date!==today()||fresh?.time!==time||fresh.item.id!==item.id){setError('시간이 바뀌었어요. 다시 확인해 주세요.');return;}
    setSaving(true);
    try {if(await save({...item,time,updatedAt:new Date().toISOString()},item))setError('');}
    finally {setSaving(false);}
  }
  return <aside className="next-task" aria-label="빈 시간 제안">
    <Mascot size={26}/><p>{next.reason || (item.priority==='높음'?'중요한 일부터 시작할까요?':'오늘 '+time+'부터 '+item.duration+'분이 비어요.')}<br/><strong>{item.title}</strong></p>
    <div><button type="button" className="ghost" disabled={saving} onClick={accept}>{time}에 시작</button>
    <button type="button" className="ghost" disabled={saving} onClick={()=>{skip([...skipped,item.id]);setError('');}}>{nextTask(items,profile,date,nowMinutes(),[...skipped,item.id])?'다음 제안':'나중에'}</button></div>
    {error&&<small>{error}</small>}
  </aside>;
}

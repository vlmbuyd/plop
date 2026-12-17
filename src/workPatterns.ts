import {addDays,clock,isDue,minutes,type Item} from './domain';
import {workItem} from './periodTask';

const keyOf=(title:string)=>title.trim().normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
export function workPatterns(items:Item[],day:string,hidden:string[]=[]){
  const from=addDays(day,-56);
  const groups=new Map<string,Map<string,Item>>();
  for(const x of items){
    if(!x.done||!x.time||x.date<from||x.date>=day||x.routine||x.google||isDue(x)||!workItem(x)||x.title.length>60)continue;
    const key=keyOf(x.title);
    const days=groups.get(key)??new Map<string,Item>();
    if(!days.has(x.date)||days.get(x.date)!.time>x.time)days.set(x.date,x);
    groups.set(key,days);
  }
  return [...groups].flatMap(([title,days])=>{
    if(days.size<3)return [];
    const times=[...days.values()].map(x=>minutes(x.time)).sort((a,b)=>a-b);
    const middle=Math.round(times[Math.floor(times.length/2)]/15)*15;
    const hits=times.filter(t=>Math.abs(t-middle)<=45).length;
    if(hits<3||hits/times.length<.7)return [];
    const key='usual-'+title;
    if(hidden.includes(key))return [];
    return [{title,key,middle,hits,text:'‘'+days.values().next().value!.title+'’은 보통 '+clock(middle)+' 무렵에 시작해요.'}];
  }).sort((a,b)=>b.hits-a.hits).slice(0,8);
}
export const forWork=(patterns:ReturnType<typeof workPatterns>,item:Item)=>patterns.find(p=>p.title===keyOf(item.title));

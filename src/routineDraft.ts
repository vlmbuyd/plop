import {clock} from './domain';
import type {Routine} from './profile';

/** Deterministic local draft. Never run or persist a guessed schedule. */
export function routineDraft(input:string) {
  let text=input.trim();
  const weekdays='일월화수목금토';
  const days=new Set<number>();
  text=text.replace(/평일|주말|매일|매주|([월화수목금토일])요일|[월화수목금토일]{2,}(?=\s|$)/g,(part,day)=>{
    const letters=part==='평일'?'월화수목금':part==='주말'?'토일':part.startsWith('매')?'':day||part;
    for(const ch of letters)days.add(weekdays.indexOf(ch));
    return ' ';
  });
  let every=0;
  text=text.replace(/(\d+)\s*시간마다/,(_,hours)=>{every=Number(hours);return ' ';});
  if(every && (every>6||days.size))return {error:'시간 간격은 매일 1~6시간 단위로 정할 수 있어요. 요일과 간격 중 하나만 선택해 주세요.'};
  let time='',invalid=false;
  text=text.replace(/(오전|오후|아침|저녁|밤|새벽)?\s*(\d{1,2})(?::(\d{2})|\s*시(?!간)(?:\s*(반|\d{1,2}분))?)\s*에?/,
    (_,period,h,m,rest)=>{
      let hour=Number(h);
      const minute=m?Number(m):rest==='반'?30:parseInt(rest||'0',10);
      if(hour>23||minute>59||period&&hour>12)invalid=true;
      if(period)hour=hour%12+(/오후|저녁|밤/.test(period)?12:0);
      time=clock(hour*60+minute);
      return ' ';
    });
  if(invalid||every&&time>'22:00')return {error:'시간을 다시 확인해 주세요. 예를 들어 오후 6시처럼 적어 주세요.'};
  text=text.replace(/[,·]+/g,' ').replace(/\s*(?:알려|알림|보내|챙겨|해)\s*(?:줘|주세요)\s*[.!?]*$/,'').replace(/\s+/g,' ').trim();
  if(!text)return {error:'무엇을 알려 드릴까요? 시간과 함께 적어 주세요.'};
  const action=/미완료|못 끝낸 일|남은 일 정리/.test(text)?'backlog':/브리핑|오늘 일정 요약/.test(text)?'brief':/마감 알림|다가오는 일정/.test(text)?'upcoming':'remind';
  const changes: Partial<Routine>={title:text.slice(0,80),text,action,time:time||'09:00',repeat:every?'interval':days.size?'weekly':'daily',
    days:days.size?[...days].sort():undefined,every:every||undefined,until:every?'22:00':undefined};
  return {changes,notice:time?'':'시간은 오전 9시로 제안했어요.'};
}

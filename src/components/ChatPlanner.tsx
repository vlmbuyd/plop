import {occasion,workItem} from '../periodTask';
import {Accordion} from './Accordion';
import {PlopRipple, usePlopRipple} from './PlopRipple';
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {addDays, longDate, shortDate, today, type Item, type CategoryColors} from '../domain';
import {isDaily, routineIcon} from '../daily';
import {isDue} from '../reminders';
import {useImeEnter} from '../useImeEnter';
import {dateLabel, toneStyle} from './cards';
import {Icon} from './Icon';
import {PendingReview,type ReviewProps} from './PendingReview';
import {canDateTask, type Drag} from '../useDrag';

/** A fixed event/deadline must never be redated by planning today's work. */
export const canPlanItem = (x: Item, date: string) => !x.done && !occasion(x) && !x.spanDays && !x.google?.readOnly && !x.routine && !isDaily(x) && !routineIcon(x)
  && !isDue(x) && (x.kind==='task'||x.kind==='note') && (!x.date || x.date<=date);
export function ChatPlanner({suggestion,date,onDate,view,onView,focusSignal,items,palette,drag,review,onOpen,onToggle,onCapture,onBring,onCalendar,hidden,children}:{
  suggestion?:React.ReactNode;review:ReviewProps;date:string;onDate:(d:string)=>void;view:'day'|'week';onView:(v:'day'|'week')=>void;focusSignal:number;
  items:Item[];palette:CategoryColors;drag:Drag;onOpen:(x:Item)=>void;onToggle:(x:Item)=>void;
  onCapture:(text:string)=>Promise<string>;onBring:(x:Item)=>Promise<boolean>;onCalendar:()=>void;hidden?:boolean;children:React.ReactNode;
}) {
  const [draft,setDraft]=useState(''),[query,setQuery]=useState(''),[hint,setHint]=useState(''),[working,setWorking]=useState(false);
  const saving=useRef(false),input=useRef<HTMLInputElement>(null);
  useEffect(()=>{if(focusSignal&&!hidden)input.current?.focus({preventScroll:true});},[focusSignal,hidden]);
  const tasks=items.filter(x=>x.date===date&&!x.time&&workItem(x)&&!isDue(x)&&!x.spanDays&&!x.routine);
  const open=tasks.filter(x=>!x.done),done=tasks.filter(x=>x.done);
  const pool=items.filter(x=>canPlanItem(x,date)&&(x.date!==date||x.kind==='note')&&x.title.toLowerCase().includes(query.toLowerCase()));
  const ripple=usePlopRipple();
  const dayLabel=dateLabel(date);
  const buttonLabel=dayLabel.includes('년') ? shortDate(date) : dayLabel;
  const dayList=useRef<HTMLUListElement>(null);
  const previous=useRef<{date:string;ids:Set<string>} | null>(null);
  const draggingFromPool=drag.view?.source==='panel' && pool.some(x=>x.id===drag.view?.id);

  // Reveal the moved row without losing the search or scroll position in the source list.
  useLayoutEffect(()=>{
    const prior=previous.current;
    previous.current={date,ids:new Set(open.map(x=>x.id))};
    const list=dayList.current;
    if(!list || hidden)return;
    if(!prior || prior.date!==date){
      list.scrollTop=0;
      const tray=list.closest('.chat-task-tray');
      if(tray)tray.scrollTop=0;
      setHint('');
      return;
    }
    const incoming=open.findIndex(x=>!prior.ids.has(x.id));
    if(incoming>=0)list.children[incoming]?.scrollIntoView?.({block:'nearest',inline:'nearest'});
  },[date,hidden,items]);

  async function bring(item:Item){
    if(saving.current)return;
    saving.current=true;setWorking(true);
    try {
      setHint(await onBring(item) ? '' : '할 일이 바뀌었어요. 다시 확인해 주세요.');
    } finally {saving.current=false;setWorking(false);}
  }
  async function capture(){
    if(!draft.trim()||saving.current)return;
    saving.current=true;setWorking(true);
    try{const error=await onCapture(draft);setHint(error);if(!error){setDraft('');ripple.play();}}
    finally{saving.current=false;setWorking(false);}
  }
  const ime=useImeEnter(()=>void capture());
  const rows=(list:Item[])=>list.map(x=><li key={x.id} data-item-id={x.id} style={toneStyle(x,palette)} className={x.done?'is-done':''}>
    <input type="checkbox" checked={x.done} aria-label={x.title+' 완료'} onChange={()=>onToggle(x)}/>
    <button type="button" onPointerDown={e=>drag.begin(e,x,'move','panel')} onClick={()=>onOpen(x)}>{x.title}</button>
  </li>);
  return <section className={'chat-plan is-'+view} aria-label="함께 보는 시간표" hidden={hidden}>
    <header className="chat-plan-head">
      <div className="chat-plan-date"><button className="icon-button" type="button" aria-label={view==='week'?'이전 주 시간표':'전날 시간표'} onClick={()=>onDate(addDays(date,view==='week'?-7:-1))}><Icon name="left" size={15}/></button>
        <strong>{longDate(date)}</strong>
        <button className="icon-button" type="button" aria-label={view==='week'?'다음 주 시간표':'다음 날 시간표'} onClick={()=>onDate(addDays(date,view==='week'?7:1))}><Icon name="right" size={15}/></button>
        {date!==today()&&<button className="ghost small" type="button" onClick={()=>onDate(today())}>오늘</button>}
      </div>
      <div className="chat-plan-tools"><div className="chat-plan-views" role="group" aria-label="계획 시간표 보기">{(['day','week'] as const).map(v=><button type="button" key={v} aria-pressed={view===v} onClick={()=>onView(v)}>{v==='day'?'하루':'주간'}</button>)}</div>
        <button type="button" className="icon-button" aria-label="시간표에서 크게 보기" title="시간표에서 크게 보기" onClick={onCalendar}><Icon name="calendar" size={17}/></button></div>
    </header>
    <div className="chat-plan-body">
      <section className="chat-task-tray" data-task-drop={draggingFromPool ? undefined : ''} data-returning={drag.view?.returning||undefined} aria-label="시간 미정 할 일">
        <div className="chat-plan-day" data-allday-date={draggingFromPool ? date : undefined} data-lane="date" data-receiving={draggingFromPool||undefined}>
          <header>
            <h2>{dayLabel} 할 일</h2><span className="chat-task-count">{open.length}</span>
            <small>시간 미정</small>
          </header>
          <form className="chat-plan-capture plop-drop" onSubmit={e=>{e.preventDefault();void capture();}}>
            <PlopRipple signal={ripple.signal}/><input ref={input} aria-label="할 일 담기" placeholder="할 일을 툭 던져두세요" value={draft} disabled={working} onChange={e=>setDraft(e.target.value)} {...ime}/>
            <button type="submit" className="icon-button" aria-label="계획에 담기" disabled={!draft.trim()||working}><Icon name="plus" size={16}/></button>
          </form>
          <ul ref={dayList} className="chat-plan-untimed" aria-label={dayLabel+' 할 일'}>{rows(open)}</ul>
          <p className="chat-drop-hint" role="status">{drag.view?.returning?'여기에 놓으면 시간만 지워져요.':
            draggingFromPool ? '놓으면 시간 없이 담겨요.' : hint || (open.length ? '시간이 정해지면 시간표로 옮기세요.' : '시간은 나중에 정해도 돼요.')}</p>
        </div>
        <div className="chat-plan-list">
          <Accordion className="plan-disclosure plan-import" title="할 일 가져오기" count={pool.length}>
            <input type="search" aria-label="가져올 할 일 검색" placeholder="제목으로 찾기" value={query} onChange={e=>setQuery(e.target.value)}/>
            <ul className="chat-plan-pool">{pool.map(x=><li key={x.id}>
              <div onPointerDown={canDateTask(x) && !working ? e=>drag.begin(e,x,'move','panel') : undefined}
                data-draggable={canDateTask(x) || undefined}>
                <span>{x.title}</span><small>{x.date ? dateLabel(x.date) : '날짜 미정'}{x.time && ' · '+x.time}</small>
              </div>
              <button type="button" className="plan-bring" aria-label={x.title+' '+dayLabel+' 할 일로 옮기기'}
                title={dayLabel+' 할 일로 옮기기 (시간 미정)'} disabled={working} onClick={()=>void bring(x)}>
                {buttonLabel}로
              </button>
            </li>)}</ul>
            {!pool.length&&<p>{query?'검색 결과가 없어요.':'가져올 일이 없어요.'}</p>}
          </Accordion>
          {suggestion}
          {!!review.rows.length&&<Accordion className="plan-disclosure chat-review" title="완료 확인" count={review.rows.length}><PendingReview {...review} compact/></Accordion>}
          {!!done.length&&<Accordion className="plan-disclosure" title="완료한 일" count={done.length}><ul>{rows(done)}</ul></Accordion>}
        </div>
      </section>
      <div className="chat-plan-timeline">{children}</div>
    </div>
  </section>;
}

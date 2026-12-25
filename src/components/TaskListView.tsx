import React, {useEffect, useMemo, useRef, useState} from 'react';
import {addDays, categoryKey, categoryLabel, foldOvernight, mondayOf, shortDate, today, weekdayName, type Item, type CategoryColors, type CategoryLabels} from '../domain';
import {canSpan,lastDay,occursOn,spanLabel,workItem} from '../periodTask';
import {useSpanDrag} from '../useSpanDrag';
import {useImeEnter} from '../useImeEnter';
import {Flags, toneStyle} from './cards';
import {Icon} from './Icon';
import {MotionTabs} from './MotionTabs';
import {Accordion} from './Accordion';
import {useTabScreenMotion} from '../useTabMotion';
import {PlopRipple, usePlopRipple} from './PlopRipple';
import {canArrange, compareListItems, type ListDrop} from '../listOrder';
import type {Drag} from '../useDrag';

export type ListScope = 'day' | 'week';
/** Appointments stay in the timetable, but a trip over several days belongs to every day it covers. */
const listed = (x: Item) => workItem(x) || !!x.spanDays && x.kind === 'event';
export function listRecords(items: Item[], date: string, scope: ListScope) {
  return items.filter(x => scope === 'day' ? occursOn(x,date) : lastDay(x) >= mondayOf(date) && x.date <= addDays(mondayOf(date),6))
    .sort((a,b) => a.date.localeCompare(b.date) || compareListItems(a,b));
}


type Props = {
  scope?: ListScope;
  onScope?: (scope:ListScope) => void;
  ready?: boolean;
  date: string; items: Item[]; palette: CategoryColors; labels: CategoryLabels;
  drag?: Drag;
  onMove?: (item: Item, target: ListDrop) => void;
  onSpan?: (next: Item, before: Item) => void;
  onDate: (date: string) => void; onOpen: (item: Item) => void; onToggle: (item: Item) => void;
  onCapture: (text: string, date: string) => Promise<string>;
};
/** The day card, or the date button above the day list, under the pointer. */
function listDay(root: HTMLElement, x: number, y: number) {
  return [...root.querySelectorAll<HTMLElement>('[data-list-date]')].find(el => {
    const r = el.getBoundingClientRect();
    return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
  })?.dataset.listDate;
}

export function TaskListView({scope='day',onScope,date,items:records,palette,labels,ready=true,drag,onMove,onSpan,onDate,onOpen,onToggle,onCapture}: Props) {
  const items = useMemo(() => foldOvernight(records), [records]);
  const content = useRef<HTMLDivElement>(null);
  const [text,setText] = useState(''), [message,setMessage] = useState('');
  const [working,setWorking] = useState(false);
  const saving = useRef(false), input = useRef<HTMLInputElement>(null);
  const ripple = usePlopRipple();
  const span = useSpanDrag({busy: !ready, dayAt: listDay, onChange: (next, before) => onSpan?.(next, before)});
  const held = span.preview;
  const inSpan = (d: string) => held && d >= held.date && d <= held.end ? ' in-span' : '';
  useTabScreenMotion(content, scope === 'day' ? 0 : 1);
  const week = Array.from({length:7},(_,i)=>addDays(mondayOf(date),i));
  useEffect(() => {
    setMessage('');
  },[date]);
  useEffect(()=>{
    if (content.current) content.current.scrollTop = 0;
  }, [scope]);
  async function capture() {
    if (!ready || !text.trim() || saving.current) return;
    const raw = text; saving.current=true;setWorking(true);
    try {
      const error = await onCapture(raw,date);
      setMessage(error || '할 일을 추가했어요.');
      if (!error) { setText(current => current === raw ? '' : current); ripple.play(); }
    } catch { setMessage('저장하지 못했어요. 다시 시도해 주세요.'); }
    finally { saving.current=false;setWorking(false);input.current?.focus({preventScroll:true}); }
  }
  const ime = useImeEnter(()=>void capture());
  function keyboardMove(e: React.KeyboardEvent, item: Item) {
    if (!ready || !onMove || !canArrange(item) || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();e.stopPropagation();
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') {onMove(item,{date:addDays(item.date,e.key==='ArrowLeft'?-1:1)});return;}
    const peers=listRecords(items,item.date,'day').filter(x=>x.done===item.done&&canArrange(x));
    const index=peers.findIndex(x=>x.id===item.id);
    if(e.key==='ArrowUp'&&index>0)onMove(item,{date:item.date,beforeId:peers[index-1].id});
    if(e.key==='ArrowDown'&&index<peers.length-1)onMove(item,{date:item.date,beforeId:peers[index+2]?.id});
  }
  const row = (x:Item) => <li className={'list-task'+(x.done?' is-done':'')+(drag?.view?.id===x.id?' is-drag-source':'')} key={x.id}
    data-item-id={x.id} data-list-item={x.id} data-done={x.done} style={toneStyle(x,palette)}
    onPointerDown={e=>{if(ready&&canArrange(x)&&!(e.target as HTMLElement).closest('input,.list-task-edit'))drag?.begin(e,x,'move','list');}}>
    <input type="checkbox" checked={x.done} disabled={!ready||x.google?.readOnly} aria-label={x.title+' 완료'} onChange={()=>onToggle(x)}/>
    <button type="button" className="list-task-title" onClick={()=>onOpen(x)}><span>{x.title}</span>
      <small><i className="list-category-dot"/>{categoryLabel(categoryKey(x.category,palette),labels)}{x.spanDays&&<span>{shortDate(x.date)}–{shortDate(lastDay(x))}</span>}{x.time&&<span>{x.time}</span>}<Flags item={x}/>{x.google?.readOnly&&' 읽기 전용'}</small>
    </button>
    {canArrange(x)&&<button type="button" className="list-grip" aria-label={x.title+' 이동'} title="끌어서 순서와 날짜 바꾸기 · 방향키로도 이동" disabled={!ready} onKeyDown={e=>keyboardMove(e,x)}><span aria-hidden="true">⠿</span></button>}
    <button type="button" className="icon-button list-task-edit" aria-label={x.title+' 수정'} onClick={()=>onOpen(x)}><Icon name="right" size={14}/></button>
    {onSpan&&canSpan(x)&&<button type="button" className="span-grip is-end" disabled={!ready} aria-label={x.title+(x.spanDays?' 종료일 조절':' 여러 날로 늘리기')}
      title={(scope==='week'?'다른 날짜 칸':'위쪽 날짜')+'까지 끌면 그날까지 이어져요. 방향키로도 조절할 수 있어요.'}
      onPointerDown={e=>span.begin(e,x,'end')} onKeyDown={e=>span.key(e,x,'end')}/>}
  </li>;
  function dayRows(d: string) {
    const regular=listRecords(items,d,'day').filter(listed);
    const open=regular.filter(x=>!x.done), done=regular.filter(x=>x.done);
    return <>
      <h3 className="list-section-label">할 일 <small>{open.length}</small></h3>
      <ul className="list-open-tasks">{open.map(row)}</ul>
      {!open.length&&<p className="list-empty">{done.length?'할 일을 모두 마쳤어요.':'할 일을 추가하거나 여기로 끌어 놓으세요.'}</p>}
      {!!done.length&&<Accordion title="완료한 일" count={done.length}><ul>{done.map(row)}</ul></Accordion>}

    </>;
  }
  return <section className={'task-page'+(scope==='week'?' is-week-board':'')+(held?' is-spanning':'')} aria-label="할 일 목록">
    {held&&<div className="span-tip" aria-hidden="true" style={{left:held.x,top:held.y}}>{spanLabel(held.date,held.end)}</div>}
    {onScope && <MotionTabs className="list-scope" label="목록 기간" labels={['하루','주간']}
      value={scope==='day'?0:1} onChange={i=>onScope(i===0?'day':'week')}/>}
    <div ref={content} className="task-list-scroll" data-list-scroll="" role="region" tabIndex={0} aria-label={scope==='day'?'하루 목록':'주간 보드'}>
      <div className="task-page-inner">
        {scope==='day'?<nav className="list-week" aria-label="목록 날짜 선택">{week.map(d=><button type="button" key={d} data-list-date={d} aria-pressed={d===date} aria-label={d+' 할 일'} className={(d===today()?'is-today':'')+inSpan(d)} onClick={()=>onDate(d)}>
          <span>{weekdayName(d)}</span><strong>{Number(d.slice(-2))}</strong><i aria-hidden="true" className={items.some(x=>occursOn(x,d)&&listed(x)&&!x.done)?'has-items':''}/>
        </button>)}</nav>:null}
        <form className="list-capture plop-drop" onSubmit={e=>{e.preventDefault();void capture();}}>
          <PlopRipple signal={ripple.signal}/><span className="plop-drop-dot" aria-hidden="true"/>
          <label className="capture-date" htmlFor="list-task-input">{date===today()?'오늘':shortDate(date)}</label>
          <input id="list-task-input" ref={input} aria-label="목록에 할 일 던지기" placeholder="할 일을 툭 던져두세요" value={text} onChange={e=>setText(e.target.value)} {...ime}/>
          <button type="submit" className="icon-button" aria-label="목록에 담기" disabled={!ready||!text.trim()||working}><Icon name="send" size={17}/></button>
        </form>
        <div className="list-feedback" role="status">{message}</div>
        {scope==='week'?<div className="week-board" aria-label="이번 주 할 일 보드">{week.map(d=><section className={'week-card'+(d===today()?' is-today':'')+inSpan(d)} data-list-date={d} key={d} aria-label={d+' 보드'}>
          <header><button type="button" className="week-card-date" aria-current={d===today()?'date':undefined} aria-pressed={d===date} onClick={()=>onDate(d)}><span>{weekdayName(d)}</span><strong>{Number(d.slice(-2))}</strong>{d===today()&&<small>오늘</small>}</button><button type="button" className="icon-button" aria-label={d+'에 할 일 담기'} onClick={()=>{onDate(d);input.current?.focus();}}>+</button></header>
          {dayRows(d)}
        </section>)}</div>:<div className="list-day-content" data-list-date={date}>{dayRows(date)}</div>}
      </div>
    </div>
  </section>;
}

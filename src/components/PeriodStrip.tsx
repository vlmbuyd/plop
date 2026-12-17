import React, {useState} from 'react';
import {addDays, shortDate, type Item, type CategoryColors} from '../domain';
import {lastDay, spanLength} from '../periodTask';
import {toneStyle} from './cards';

type Props = {
  items: Item[]; dates: string[]; palette: CategoryColors; busy: boolean;
  open: (x:Item)=>void; change: (next:Item, before:Item, morning:boolean)=>void;
};

export function PeriodStrip({items, dates, palette, busy, open, change}: Props) {
  const [preview,setPreview] = useState<{id:string; end:string}>();
  const visible = items.filter(x => x.spanDays && x.date <= dates.at(-1)! && lastDay(x) >= dates[0]);
  if (!visible.length) return null;
  function resize(x:Item,end:string) {
    setPreview(undefined);
    if (busy || end < x.date || end === lastDay(x) || spanLength(x.date,end)>366) return;
    change({...x,spanDays:spanLength(x.date,end)===1?undefined:spanLength(x.date,end),updatedAt:new Date().toISOString()},x,false);
  }
  return <div className="period-strip">
    <span>기간</span>
    <div style={{gridTemplateColumns:'repeat('+dates.length+',minmax(0,1fr))'}}>
      {visible.map((x,i)=>{
        const end=preview?.id===x.id?preview.end:lastDay(x);
        const label=x.title+' · '+shortDate(x.date)+' – '+shortDate(end);
        return <div key={x.id} data-item-id={x.id} className={'period-ticket'+(x.done?' is-done':'')}
          style={{...toneStyle(x,palette), gridRow:i+1, gridColumn:(Math.max(0,dates.indexOf(x.date))+1)+' / '+(end>dates.at(-1)!?dates.length+1:dates.indexOf(end)+2)}}>
          <button type="button" title={label} onClick={()=>open(x)}>{x.date<dates[0]?'← ':''}{x.title}{end>dates.at(-1)!?' →':''}</button>
          {lastDay(x)<=dates.at(-1)! && <button type="button" className="period-grip" disabled={busy} aria-label={x.title+' 종료일 조절'} title="끌거나 방향키로 종료일 조절"
            onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();resize(x,addDays(lastDay(x),e.key==='ArrowRight'?1:-1));}}}
            onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);}}
            onPointerMove={e=>{
              if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
              const rect=e.currentTarget.parentElement!.parentElement!.getBoundingClientRect();
              const day=dates[Math.min(dates.length-1,Math.max(0,Math.floor((e.clientX-rect.left)*dates.length/rect.width)))];
              if(day>=x.date && spanLength(x.date,day)<=366)setPreview({id:x.id,end:day});
            }}
            onLostPointerCapture={()=>setPreview(undefined)}
            onPointerUp={()=>{if(preview?.id===x.id)resize(x,preview.end);}}>Ⅱ</button>}
        </div>;
      })}
    </div>
  </div>;
}

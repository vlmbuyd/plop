import React from 'react';
import {type CategoryColors, type Item} from '../domain';
import {canSpan, lastDay, spanLabel} from '../periodTask';
import type {SpanDrag} from '../useSpanDrag';
import {toneStyle} from './cards';

type Props = {
  items: Item[]; dates: string[]; palette: CategoryColors; busy: boolean; span: SpanDrag;
  onOpen: (x: Item) => void; onToggleDone: (x: Item) => void;
};

/** Work over several days, as one bar across the date columns. Either end stretches; the bar itself moves. */
export function PeriodStrip({items, dates, palette, busy, span, onOpen, onToggleDone}: Props) {
  const first = dates[0], last = dates.at(-1)!;
  const held = span.preview;
  const bars = items.filter(x => x.spanDays).map(x => held?.item?.id === x.id ? {x, date: held.date, end: held.end} : {x, date: x.date, end: lastDay(x)})
    .filter(b => b.date <= last && b.end >= first)
    .sort((a, b) => a.x.date.localeCompare(b.x.date) || lastDay(b.x).localeCompare(lastDay(a.x)) || a.x.id.localeCompare(b.x.id));
  if (!bars.length) return null;
  return <div className="period-strip">
    <span>기간</span>
    <div style={{gridTemplateColumns: 'repeat(' + dates.length + ',minmax(0,1fr))'}}>
      {bars.map(({x, date, end}) => {
        const before = date < first, after = end > last, movable = canSpan(x);
        const grip = (edge: 'start' | 'end') => <button type="button" className={'span-grip is-' + edge} disabled={busy}
          aria-label={x.title + (edge === 'start' ? ' 시작일 조절' : ' 종료일 조절')} title={`끌거나 방향키로 ${edge === 'start' ? '시작일' : '종료일'} 조절`}
          onPointerDown={e => span.begin(e, x, edge)} onKeyDown={e => span.key(e, x, edge)} />;
        return <div key={x.id} data-item-id={x.id} className={'period-ticket' + (x.done ? ' is-done' : '') + (held?.item?.id === x.id ? ' is-held' : '')}
          style={{...toneStyle(x, palette), gridColumn: `${before ? 1 : dates.indexOf(date) + 1} / ${after ? dates.length + 1 : dates.indexOf(end) + 2}`}}>
          {movable && !before && grip('start')}
          <input type="checkbox" checked={x.done} disabled={busy} aria-label={x.title + ' 완료'} onChange={() => onToggleDone(x)} />
          <button type="button" className="period-title" title={x.title + ' ' + spanLabel(date, end)} aria-label={`${x.title} ${spanLabel(date, end)} 수정`}
            onPointerDown={e => { if (movable && dates.length > 1) span.begin(e, x, 'move'); }} onClick={() => onOpen(x)}>
            {before ? '← ' : ''}{x.title}<small>{spanLabel(date, end)}</small>{after ? ' →' : ''}
          </button>
          {movable && !after && grip('end')}
        </div>;
      })}
    </div>
  </div>;
}

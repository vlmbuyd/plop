import React, {useEffect, useRef, useState} from 'react';
import {addDays, daysBetween, type Item} from './domain';
import {lastDay, MAX_SPAN, spanLength, withSpan} from './periodTask';

export type SpanEdge = 'start' | 'end' | 'move';
/** The days a held item would cover. A new range drawn on empty days has no item yet. */
export type SpanPreview = {item?: Item; date: string; end: string; x: number; y: number; top: number};

type Options = {
  busy: boolean;
  /** The day under the pointer, or undefined to stay on the last one. */
  dayAt: (root: HTMLElement, x: number, y: number) => string | undefined;
  onChange: (next: Item, before: Item) => void;
  onCreate?: (date: string, spanDays: number) => void;
};

/** Stretches an item over several days, in the timetable and in the list alike. Saved on release. */
export function useSpanDrag(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const [preview, setPreview] = useState<SpanPreview>();
  const cancel = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancel.current?.(), []);

  function save(item: Item, date: string, end: string) {
    if (latest.current.busy || end < date || spanLength(date, end) > MAX_SPAN) return;
    if (date === item.date && end === lastDay(item)) return;
    latest.current.onChange(withSpan(item, date, end), item);
  }

  function hold(e: React.PointerEvent, item: Item | undefined, edge: SpanEdge, from?: string) {
    if (e.button !== 0 || latest.current.busy || cancel.current) return;
    // A finger on the card itself scrolls or swipes; only the handles stretch by touch.
    if (e.pointerType === 'touch' && edge === 'move') return;
    const root = e.currentTarget.closest<HTMLElement>('.timeline, .task-page');
    if (!root) return;
    e.stopPropagation();
    const x0 = e.clientX, y0 = e.clientY;
    const first = from ?? latest.current.dayAt(root, x0, y0) ?? item!.date;
    const area = e.currentTarget.closest('.tl-viewport')?.getBoundingClientRect();
    const top = item && area ? e.currentTarget.closest('[data-item-id]')!.getBoundingClientRect().top - area.top : 4;
    const list = root.querySelector<HTMLElement>('[data-list-scroll]');
    let held: SpanPreview | undefined, x = x0, y = y0;

    const locate = () => {
      const day = latest.current.dayAt(root, x, y);
      let date = held?.date ?? item?.date ?? first, end = held?.end ?? (item ? lastDay(item) : first);
      if (day) {
        if (!item) [date, end] = day < first ? [day, first] : [first, day];
        else if (edge === 'end') end = day < item.date ? item.date : day;
        else if (edge === 'start') date = day > lastDay(item) ? lastDay(item) : day;
        else {
          const days = daysBetween(first, day);
          date = addDays(item.date, days);
          end = addDays(lastDay(item), days);
        }
        if (spanLength(date, end) > MAX_SPAN) { date = held?.date ?? date; end = held?.end ?? addDays(date, MAX_SPAN - 1); }
      }
      held = {item, date, end, x, y, top};
      setPreview(held);
    };
    const move = (ev: PointerEvent) => {
      x = ev.clientX; y = ev.clientY;
      if (held || Math.hypot(x - x0, y - y0) >= 4) locate();
    };
    const scroll = window.setInterval(() => {
      if (!held || !list) return;
      const r = list.getBoundingClientRect(), edgeSize = 40;
      const by = y < r.top + edgeSize ? -10 : y > r.bottom - edgeSize ? 10 : 0;
      if (by) { list.scrollTop += by; locate(); }
    }, 30);
    const finish = (commit: boolean) => {
      cancel.current = undefined;
      window.clearInterval(scroll);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
      window.removeEventListener('keydown', key, true);
      setPreview(undefined);
      if (!held) return;
      // The release must not also open the editor.
      const swallow = (ev: MouseEvent) => { ev.preventDefault(); ev.stopPropagation(); };
      window.addEventListener('click', swallow, {capture: true, once: true});
      window.setTimeout(() => window.removeEventListener('click', swallow, true), 0);
      if (!commit) return;
      if (item) save(item, held.date, held.end);
      else if (held.end > held.date) latest.current.onCreate?.(held.date, spanLength(held.date, held.end));
    };
    const up = (ev: PointerEvent) => {
      if (held) { x = ev.clientX; y = ev.clientY; locate(); }
      finish(true);
    };
    const stop = () => finish(false);
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape' || !held) return;
      ev.preventDefault();
      ev.stopPropagation();
      stop();
    };
    cancel.current = stop;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', stop);
    window.addEventListener('keydown', key, true);
  }

  return {
    preview,
    begin: (e: React.PointerEvent, item: Item, edge: SpanEdge) => hold(e, item, edge),
    draw: (e: React.PointerEvent, date: string) => hold(e, undefined, 'move', date),
    /** Left and right arrows move the edge by a day. */
    key(e: React.KeyboardEvent, item: Item, edge: 'start' | 'end') {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      e.stopPropagation();
      const by = e.key === 'ArrowRight' ? 1 : -1;
      if (edge === 'end') save(item, item.date, addDays(lastDay(item), by));
      else save(item, addDays(item.date, by), lastDay(item));
    },
  };
}

export type SpanDrag = ReturnType<typeof useSpanDrag>;

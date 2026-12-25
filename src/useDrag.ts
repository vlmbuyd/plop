import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {addDays, canSplit, changeTime, daysBetween, inMonthView, minutes, shortDate, weekdayName, type DragMode, type Item} from './domain';
import {isDaily, routineIcon} from './daily';
import {isDue} from './reminders';
import {DAY, NEXT_MORNING, snap, type Scale} from './timeline';
import {canArrange, type ListDrop} from './listOrder';

export type DragSource = 'timeline' | 'panel' | 'allday' | 'list';

/** What the screen should draw while a card is held. */
export type DragView = {overPanel?: boolean; returning?: boolean; returnable?: boolean; moving: boolean; id: string; source: DragSource; item: Item | null; x: number; y: number};

type Session = {
  item: Item;
  mode: DragMode;
  source: DragSource;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  grab: number;
  dayOffset: number;
  column: HTMLElement | null;
  offset: number;
  touch: boolean;
  started: boolean;
  preview: Item | null;
  timer?: number;
  scroller?: number;
  /** Held over the panel's discard strip. */
  trash?: boolean;
  overPanel?: boolean;
  returning?: boolean;
  listDrop?: ListDrop;
};

type Options = {
  scale: Scale;
  busy: boolean;
  onCommit: (next: Item, before: Item) => void;
  onReturn: (item: Item) => void;
  /** A panel row dropped on the discard strip at the panel's right edge. */
  onTrash?: (item: Item) => void;
  onListDrop?: (item: Item, target: ListDrop) => void;
};

function listAt(x: number, y: number, item: Item) {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-list-date]')).reverse()) {
    const rect = el.getBoundingClientRect();
    if (!rect.width || x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) continue;
    const clip = el.closest('[data-list-scroll]')?.getBoundingClientRect();
    if (clip && (y < clip.top || y >= clip.bottom || x < clip.left || x >= clip.right)) continue;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-list-item]')).filter(row => row.dataset.listItem !== item.id && row.dataset.done === String(item.done) && !row.closest('details:not([open])'));
    const before = rows.find(row => {const r = row.getBoundingClientRect();return r.height > 0 && y < r.top + r.height / 2;});
    const last = rows.filter(row => row.getBoundingClientRect().height > 0).at(-1);
    const line = before ? before.getBoundingClientRect().top : last ? last.getBoundingClientRect().bottom + 3 : y;
    return {el, drop: {date: el.dataset.listDate!, beforeId: before?.dataset.listItem}, line: Math.max(3, Math.min(rect.height - 3, line - rect.top))};
  }
  return null;
}

function trashAt(x: number, y: number) {
  const el = document.querySelector<HTMLElement>('[data-trash]');
  const r = el?.getBoundingClientRect();
  // Past the strip, toward the window edge, still counts as throwing it away.
  return el && r && r.width > 0 && x >= r.left && x <= window.innerWidth && y >= r.top && y <= r.bottom ? el : null;
}

function columnAt(x: number, y: number) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-col-date]')) {
    const r = el.getBoundingClientRect();
    if (x < r.left || x >= r.right) continue;
    const area = el.closest('[data-timeline-scroll]')?.getBoundingClientRect();
    if (area && (y < area.top || y > area.bottom)) return null;
    return {el, rect: r, date: el.dataset.colDate!};
  }
  return null;
}

export const canDateTask = (item: Item) => canArrange(item) && item.kind !== 'event' && !item.done &&
  !item.continuationOf && !item.studyLog && !item.google;

export function dateTask(item: Item, date: string): Item {
  return {...item, kind: 'task', date, time: '', updatedAt: new Date().toISOString(),
    ...(isDue(item) && item.time && !item.dueTime ? {dueTime: item.time} : {})};
}

/** A deadline marks one moment, so only work with a length can run past midnight. */
export const canCrossMidnight = (item: Item) => canSplit(item) && !isDue(item);

function alldayAt(x: number, y: number, allowDate: boolean) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-allday-date]')) {
    if (el.dataset.lane === 'date' && !allowDate) continue;
    const r = el.getBoundingClientRect();
    if (x >= r.left && x < r.right && y >= r.top && y < r.bottom) {
      const grid = el.closest('.m-viewport')?.getBoundingClientRect();
      if (grid && (y < grid.top || y >= grid.bottom)) continue;
      // On small screens the date target can scroll behind the timetable.
      const tray = el.closest('.chat-task-tray')?.getBoundingClientRect();
      if (tray && (y < tray.top || y >= tray.bottom)) continue;
      return {el, date: el.dataset.alldayDate!, due: el.dataset.lane === 'due'};
    }
  }
  return null;
}

/**
 * Pointer-based dragging shared by timeline cards, all-day chips and the task
 * panel. The card keeps its own look: the timeline simply draws it at the
 * previewed time, and nothing is saved until the pointer is released.
 */
export function useDrag(options: Options) {
  const opts = useRef(options);
  opts.current = options;
  const session = useRef<Session | null>(null);
  const suppressClick = useRef(false);
  const [view, setView] = useState<DragView | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const cancelSession = useRef<(() => void) | null>(null);
  const target = useRef<HTMLElement | null>(null);
  const range = useRef<HTMLElement[]>([]);
  function highlight(el: HTMLElement | null, y?: number) {
    if (target.current !== el) {
      target.current?.removeAttribute('data-drop-here');
      target.current?.style.removeProperty('--drop-y');
      for (const day of range.current) day.removeAttribute('data-drop-range');
      range.current = [];
      target.current = el;
      el?.setAttribute('data-drop-here', '');
      const span = session.current?.item.spanDays;
      if (el?.dataset.lane === 'month' && span) {
        const first = addDays(el.dataset.alldayDate!, -session.current!.dayOffset);
        const last = addDays(first, span - 1);
        for (const day of document.querySelectorAll<HTMLElement>('[data-lane="month"][data-allday-date]')) {
          if (day.dataset.alldayDate! >= first && day.dataset.alldayDate! <= last) {
            day.setAttribute('data-drop-range', '');
            range.current.push(day);
          }
        }
      }
    }
    if (el && y !== undefined) el.style.setProperty('--drop-y', y + 'px');
  }
  function follow(s: Session) {
    const card = ghost.current;
    if (!card) return;
    const x = Math.max(6, Math.min(window.innerWidth - card.offsetWidth - 6, s.lastX + 12));
    const y = Math.max(6, Math.min(window.innerHeight - card.offsetHeight - 6, s.lastY + 9));
    card.style.transform = `translate3d(${x}px,${y}px,0)`;
    const hit = s.preview;
    const lane = target.current?.dataset.lane;
    let label = '';
    if (s.trash) label = '놓으면 버려져요';
    else if (s.listDrop?.date) label = s.item.spanDays ? shortDate(s.listDrop.date) + ' – ' + shortDate(addDays(s.listDrop.date, s.item.spanDays - 1)) : shortDate(s.listDrop.date) + '에 놓기';
    else if (s.listDrop) label = isDue(s.item) || s.item.kind === 'event' || s.item.done ? '날짜를 유지해야 하는 일정이에요' : '날짜 없이 모아 두기';
    else if (s.returning) label = '시간 미정으로';
    else if (hit) {
      label = shortDate(hit.date) + ' (' + weekdayName(hit.date) + ')';
      if (lane === 'month' && hit.spanDays) label = shortDate(hit.date) + ' – ' + shortDate(addDays(hit.date, hit.spanDays - 1));
      if (lane !== 'month') label += ' ' + (lane === 'due' ? '마감' : hit.time || '시간 미정');
    }
    if (card.lastElementChild && card.lastElementChild.textContent !== label) card.lastElementChild.textContent = label;
  }
  useLayoutEffect(() => {
    if ((view?.source === 'panel' || view?.source === 'list' || view?.overPanel) && session.current) follow(session.current);
  }, [view]);
  useEffect(() => () => cancelSession.current?.(), []);

  useEffect(() => {
    const swallow = (e: MouseEvent) => {
      if (!suppressClick.current) return;
      suppressClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('click', swallow, true);
    return () => window.removeEventListener('click', swallow, true);
  }, []);

  function locate(x: number, y: number) {
    const s = session.current!;
    s.listDrop = undefined;
    if (s.mode === 'move' && opts.current.onListDrop) {
      const trash = !s.item.google?.readOnly && trashAt(x, y);
      const hit = !trash && listAt(x, y, s.item);
      if (hit || s.source === 'list') {
        s.trash = !!trash; s.overPanel = false; s.returning = false; s.preview = null;
        document.querySelector('[data-trash]')?.toggleAttribute('data-armed', s.trash);
        // A period grabbed on a later day keeps that day under the pointer.
        if (hit) s.listDrop = s.dayOffset && hit.drop.date ? {date: addDays(hit.drop.date, -s.dayOffset)} : hit.drop;
        highlight(hit ? hit.el : null, hit ? hit.line : undefined);
        follow(s);
        return;
      }
    }
    const {scale} = opts.current;
    let preview: Item | null = null;
    let overPanel = false;
    const returnable = s.mode === 'move' && s.source === 'timeline' && s.item.kind !== 'note'
      && !!s.item.time && !s.item.routine && !isDaily(s.item) && !routineIcon(s.item) && !s.item.google?.readOnly;
    try {
      if (s.mode === 'move') {
        // On narrow screens the task panel floats above part of the calendar.
        const panel = document.querySelector<HTMLElement>('[data-task-drop], .panel')?.getBoundingClientRect();
        const trash = !s.item.google?.readOnly && trashAt(x, y);
        s.trash = !!trash;
        document.querySelector('[data-trash]')?.toggleAttribute('data-armed', s.trash);
        overPanel = !!trash || (!!panel && x >= panel.left && x < panel.right && y >= panel.top && y < panel.bottom);
        s.overPanel = overPanel;
        s.returning = overPanel && !trash && returnable;
        const allday = overPanel ? null : alldayAt(x, y, s.source === 'panel' && canDateTask(s.item));
        const column = overPanel || allday ? null : columnAt(x, y);
        if (s.source === 'panel') highlight(allday?.el ?? column?.el ?? null, column ? y - column.rect.top : undefined);
        if (allday?.el.dataset.lane === 'month') {
          // Keep the grabbed day under the pointer, including the middle of a span.
          const date = addDays(allday.date, -s.dayOffset);
          preview = {...s.item, date, updatedAt: new Date().toISOString()};
          // An explicit drop from the panel should stay visible even for a short task.
          if (!inMonthView(preview)) preview.monthly = true;
        } else if (allday?.el.dataset.lane === 'date') {
          preview = dateTask(s.item, allday.date);
        } else if (allday) {
          // Moving a deadline between days keeps its precise time. The task row has no time.
          preview = {...s.item, date: allday.date, time: allday.due ? s.item.time : '', updatedAt: new Date().toISOString()};
          // Moving along the lane keeps what put the item there; something new dropped in becomes a deadline.
          if (allday.due && !isDue(s.item) && s.source !== 'allday') preview.priority = '높음';
          if (!allday.due && isDue(s.item)) {
            preview.deadline = false;
            delete preview.dueTime;
          }
        } else if (column) {
          const point = scale.minute(y - column.rect.top);
          const overnight = !!s.item.time && minutes(s.item.time) + s.item.duration > DAY;
          if (canCrossMidnight(s.item) && (scale.nextMorningOpen || overnight)) {
            // Counted from this column's midnight: below zero is the evening before.
            const first = s.offset < 0 ? -DAY : 0;
            const start = Math.max(first, Math.min(scale.lastMinute - 15, snap(point - s.grab)));
            const days = Math.floor(start / DAY);
            preview = changeTime(s.item, 'move', addDays(column.date, days), start - days * DAY, true);
          } else {
          const morning = scale.nextMorningOpen && point >= DAY;
          const date = morning ? addDays(column.date, 1) : column.date;
          const start = snap(point - (morning ? DAY : 0) - s.grab);
          const latest = Math.min(DAY - s.item.duration, morning ? NEXT_MORNING - 15 : DAY - 15);
          preview = changeTime(s.item, 'move', date, Math.max(0, Math.min(latest, start)));
          }
        }
      } else {
        const rect = s.column?.getBoundingClientRect();
        if (rect) {
          const begin = minutes(s.item.time), end = begin + s.item.duration;
          const at = snap(scale.minute(y - rect.top) - s.offset);
          const crosses = canCrossMidnight(s.item);
          // Grabbed in tomorrow's column, today's column, or the opened early hours.
          const limit = s.offset > 0 ? NEXT_MORNING : !crosses ? DAY : s.offset < 0 ? 2 * DAY : scale.lastMinute;
          if (s.mode === 'resize' && end > limit && at >= limit) preview = s.item; // The end is out of view; leave it.
          else {
            const clamped = s.mode === 'resize-start' ? Math.max(0, Math.min(end - 15, Math.min(limit, DAY) - 15, at))
              : Math.max(begin + 15, Math.min(limit, begin + DAY, at));
            preview = changeTime(s.item, s.mode, s.item.date, clamped, crosses);
          }
        }
      }
    } catch {
      preview = s.preview;
    }
    if (preview?.kind === 'note') preview = {...preview, kind: 'task'};
    // A timeline card never disappears: outside the grid it stays at its last valid place.
    if (!preview && s.source !== 'panel') preview = s.preview ?? s.item;
    s.preview = preview;
    // No calendar reflow during a panel drag. The cursor crosses column edges
    // freely, and this candidate is recomputed at the release coordinates.
    if (s.source === 'panel') { follow(s); return; }
    setView({moving: s.mode === 'move' && !s.item.google?.readOnly, id: s.item.id, source: s.source, item: preview, overPanel, returnable, returning: s.returning, x, y});
  }

  function autoScroll() {
    const s = session.current;
    if (!s?.started) return;
    const listArea = Array.from(document.querySelectorAll<HTMLElement>('[data-list-scroll]')).find(el => {
      const r = el.getBoundingClientRect();return s.lastX >= r.left && s.lastX < r.right && s.lastY >= r.top - 20 && s.lastY <= r.bottom + 20;
    });
    const area = listArea ?? document.querySelector<HTMLElement>('[data-timeline-scroll]');
    if (!area) return;
    const r = area.getBoundingClientRect();
    if (!listArea && s.source === 'panel' && (!target.current || target.current.dataset.lane || s.lastX < r.left || s.lastX >= r.right)) return;
    const edge = 40;
    let delta = 0;
    if (s.lastY < r.top + edge && s.lastY > r.top - 80) delta = -Math.ceil((r.top + edge - s.lastY) / 4);
    else if (s.lastY > r.bottom - edge && s.lastY < r.bottom + 80) delta = Math.ceil((s.lastY - (r.bottom - edge)) / 4);
    if (delta) {
      area.scrollTop += delta;
      locate(s.lastX, s.lastY);
    }
  }

  const preventTouchScroll = (e: TouchEvent) => { if (session.current?.started) e.preventDefault(); };

  function start(s: Session) {
    s.started = true;
    if (s.source === 'panel' || s.source === 'list') setView({moving: s.mode === 'move' && !s.item.google?.readOnly, id: s.item.id, source: s.source, item: null, x: s.lastX, y: s.lastY});
    s.scroller = window.setInterval(autoScroll, 30);
    locate(s.lastX, s.lastY);
  }

  function finish(commit: boolean) {
    cancelSession.current = null;
    const s = session.current;
    session.current = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('blur', onCancel);
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('touchmove', preventTouchScroll);
    if (!s) return;
    window.clearTimeout(s.timer);
    window.clearInterval(s.scroller);
    setView(null);
    if (!s.started) return;
    highlight(null);
    suppressClick.current = true;
    window.setTimeout(() => { suppressClick.current = false; }, 0);
    document.querySelector('[data-trash]')?.removeAttribute('data-armed');
    if (commit && s.trash) {
      opts.current.onTrash?.(s.item);
      return;
    }
    if (commit && s.listDrop && s.dayOffset && s.listDrop.date === s.item.date) return; // Order belongs to the first day.
    if (commit && s.listDrop) { opts.current.onListDrop?.(s.item, s.listDrop); return; }
    if (commit && s.source !== 'panel' && s.overPanel) {
      if (s.returning) opts.current.onReturn(s.item);
      return;
    }
    const next = s.preview;
    if (commit && next && (next.kind !== s.item.kind || next.date !== s.item.date || next.time !== s.item.time || next.duration !== s.item.duration || next.deadline !== s.item.deadline || next.priority !== s.item.priority || next.monthly !== s.item.monthly)) {
      opts.current.onCommit(next, s.item);
    }
  }

  function onMove(e: PointerEvent) {
    const s = session.current;
    if (!s) return;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    const distance = Math.hypot(e.clientX - s.startX, e.clientY - s.startY);
    if (!s.started) {
      // Touch waits for a long press so that a swipe still scrolls.
      if (s.touch) { if (distance > 10) finish(false); return; }
      if (distance < 4) return;
      start(s);
      return;
    }
    locate(e.clientX, e.clientY);
  }
  const onUp = (e: PointerEvent) => {
    const s = session.current;
    if (s?.started && s.mode === 'move') {
      locate(e.clientX, e.clientY);
    }
    finish(true);
  };
  const onCancel = () => finish(false);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !session.current?.started) return;
    e.preventDefault();
    e.stopPropagation();
    finish(false);
  };

  function begin(e: React.PointerEvent, item: Item, mode: DragMode, source: DragSource) {
    if (e.button !== 0 || opts.current.busy || session.current) return;
    if (mode !== 'move' && !item.time) return;
    e.stopPropagation();
    // The same record can be visible in two columns. Measure against the one actually grabbed.
    const column = source === 'timeline' ? e.currentTarget.closest<HTMLElement>('[data-col-date]') : null;
    const offset = column ? daysBetween(column.dataset.colDate!, item.date) * DAY : 0;
    let grab = 0;
    if (column && mode === 'move') {
      const rect = column.getBoundingClientRect();
      grab = Math.max(0, Math.min(item.duration, opts.current.scale.minute(e.clientY - rect.top) - offset - minutes(item.time)));
    }
    const day = item.spanDays ? e.currentTarget.closest<HTMLElement>('.m-day, .m-list, [data-list-date]')?.dataset : undefined;
    const grabbedDay = day?.date ?? day?.listDate;
    const dayOffset = grabbedDay ? daysBetween(item.date, grabbedDay) : 0;
    const s: Session = {
      item, mode, source, grab, dayOffset, column, offset, started: false, preview: null,
      startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY,
      touch: e.pointerType === 'touch',
    };
    session.current = s;
    cancelSession.current = onCancel;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onCancel);
    window.addEventListener('keydown', onKey, true);
    if (s.touch) {
      document.addEventListener('touchmove', preventTouchScroll, {passive: false});
      s.timer = window.setTimeout(() => {
        if (session.current !== s) return;
        start(s);
      }, 320);
    }
  }

  return {begin, view, ghost};
}

export type Drag = ReturnType<typeof useDrag>;

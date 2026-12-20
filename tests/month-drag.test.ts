import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {addDays, blank, splitAtMidnight, today, type Item} from '../src/domain';
import {moveMonthOccurrence} from '../src/series';
import {PREFS_KEY} from '../src/prefs';

test('moving either side of midnight keeps the pair together and other repetitions unchanged', () => {
  const start = {...blank('2026-12-30', '23:30'), title: '배포', duration: 75, seriesId: 'weekly', memo: '확인'};
  const [head, tail] = splitAtMidnight(start, 'tail');
  const other = {...head, id: 'other', date: '2027-01-06'};
  for (const part of [head, tail]) {
    const moved = moveMonthOccurrence([head, tail, other], part, {...part, date: addDays(part.date, 1)});
    assert.deepEqual(moved.map(x => [x.date, x.time, x.duration]), [
      ['2026-12-31', '23:30', 30], ['2027-01-01', '00:00', 45], ['2027-01-06', '23:30', 30],
    ]);
    assert.equal(moved[2], other);
  }
});

test('month moves only on release, keeps times, supports undo, spans, cancellation and panel drops', async () => {
  const dom = new JSDOM('<!doctype html><body/>', {url: 'https://month-drag.invalid', pretendToBeVisual: true});
  const {window} = dom;
  Object.assign(globalThis, {window, document: window.document, HTMLElement: window.HTMLElement, Event: window.Event,
    StorageEvent: window.StorageEvent, localStorage: window.localStorage, requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame});
  window.HTMLElement.prototype.scrollIntoView = () => {};
  Object.defineProperty(window, 'innerWidth', {value: 1366});
  const React = await import('react');
  const {render, fireEvent, waitFor, cleanup} = await import('@testing-library/react');
  const {App} = await import('../src/App');
  const date = (day: number) => today().slice(0, 8) + String(day).padStart(2, '0');
  const key = 'daru.preview.records.v1';
  const task = {...blank(date(8), '10:15'), title: '발표', kind: 'task' as const, category: '공부', duration: 45, done: true, memo: '원본', deadline: true, dueTime: '12:00'};
  const span = {...blank(date(12)), title: '여행', spanDays: 3};
  const note = {...blank(''), title: '우표 사기', kind: 'note' as const};
  const birthday = {...blank(date(9)), title: '친구 생일', kind: 'event' as const};
  localStorage.setItem(key, JSON.stringify([task, span, note, birthday]));
  localStorage.setItem(PREFS_KEY, JSON.stringify({taskLayout:'time', panelOpen:true, panelView:'backlog', morning:{enabled:false}, sound:false}));
  const ui = render(React.createElement(App));
  const saved = (): Item[] => JSON.parse(localStorage.getItem(key)!);
  const cell = (day: number) => ui.container.querySelector<HTMLElement>('.m-day[data-date="'+date(day)+'"]')!;
  const row = (day: number) => cell(day).querySelector<HTMLElement>('.m-item')!;
  const rect = (el: HTMLElement, left: number, right: number) => {
    el.getBoundingClientRect = () => ({left, right, top: 100, bottom: 600} as DOMRect);
  };
  const start = (el: Element) => {
    fireEvent.pointerDown(el, {button: 0, clientX: 100, clientY: 150});
    fireEvent.pointerMove(globalThis.window, {clientX: 350, clientY: 200});
  };
  const drop = (x: number) => fireEvent.pointerUp(globalThis.window, {clientX: x, clientY: 200});
  try {
    await waitFor(() => assert.ok(ui.container.querySelector('.panel .task')));
    fireEvent.change(ui.getByLabelText('보기'), {target: {value: 'month'}});
    rect(ui.container.querySelector('.m-viewport')!, 50, 850);
    rect(cell(17), 300, 400);
    rect(cell(18), 400, 500);
    start(row(9));
    assert.equal(ui.container.querySelector('.drag-ghost'), null);
    start(row(8));
    assert.ok(cell(17).hasAttribute('data-drop-here'));
    assert.deepEqual(saved()[0], task);
    drop(450);
    await waitFor(() => assert.equal(saved()[0].date, date(18)));
    assert.deepEqual(saved()[0], {...task, date: date(18), updatedAt: saved()[0].updatedAt});
    fireEvent.keyDown(document.body, {key: 'z', code: 'KeyZ', metaKey: true});
    await waitFor(() => assert.equal(saved()[0].date, date(8)));
    start(row(8));
    drop(900);
    assert.equal(saved()[0].date, date(8));
    start(row(13));
    assert.equal(ui.container.querySelectorAll('[data-drop-range]').length, 3);
    fireEvent.keyDown(globalThis.window, {key: 'Escape'});
    drop(350);
    assert.equal(saved()[1].date, date(12));
    assert.equal(ui.container.querySelector('[data-drop-range]'), null);
    start(row(13));
    drop(350);
    await waitFor(() => assert.equal(saved()[1].date, date(16)));
    assert.equal(saved()[1].spanDays, 3);
    start(ui.container.querySelector('.panel .task')!);
    drop(450);
    await waitFor(() => assert.equal(saved()[2].date, date(18)));
    assert.equal(saved()[2].kind, 'task');
    assert.equal(saved()[2].time, '');
    assert.ok(cell(18).textContent?.includes(note.title));
    assert.equal(saved().length, 4);
  } finally { cleanup(); dom.window.close(); }
});

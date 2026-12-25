import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {addDays, blank, mondayOf, today, validate, type Item} from '../src/domain';
import {canSpan, spanLabel, withSpan} from '../src/periodTask';
import {PREFS_KEY} from '../src/prefs';

test('only untimed work without a repeat or deadline can cover several days', () => {
  const trip = {...blank('2026-12-30'), title: '제주 여행'};
  assert.ok(canSpan(trip));
  const long = withSpan(trip, '2026-12-30', '2027-01-01');
  validate([long]);
  assert.equal(long.spanDays, 3);
  assert.equal(spanLabel(long.date, '2027-01-01'), '12월 30일 – 1월 1일, 3일');
  assert.equal(withSpan(long, '2027-01-01', '2027-01-01').spanDays, undefined);
  for (const x of [{...trip, time: '09:00'}, {...trip, date: ''}, {...trip, kind: 'note' as const}, {...trip, routine: true}, {...trip, deadline: true}, {...trip, title: '친구 생일'}])
    assert.equal(canSpan(x), false, JSON.stringify(x));
});

test('a day stretches over several days in the timetable and the list, and moves as one', async () => {
  const dom = new JSDOM('<!doctype html><body/>', {url: 'https://span.invalid', pretendToBeVisual: true});
  const {window} = dom;
  Object.assign(globalThis, {window, document: window.document, HTMLElement: window.HTMLElement, Event: window.Event,
    StorageEvent: window.StorageEvent, localStorage: window.localStorage, requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame});
  window.HTMLElement.prototype.scrollIntoView = () => {};
  const React = await import('react');
  const {render, fireEvent, waitFor, cleanup, within} = await import('@testing-library/react');
  const {App} = await import('../src/App');
  const monday = mondayOf(today()), day = (n: number) => addDays(monday, n);
  const key = 'daru.preview.records.v1';
  const trip: Item = {...blank(day(0)), title: '제주 여행', priority: '높음'};
  const plan: Item = {...blank(day(1)), title: '짐 싸기'};
  localStorage.setItem(key, JSON.stringify([trip, plan]));
  localStorage.setItem(PREFS_KEY, JSON.stringify({view: 'week', taskLayout: 'time', listScope: 'week', panelOpen: false, morning: {enabled: false}, sound: false}));
  // Each day is 100 px wide in the timetable and in the week board.
  const plain = window.HTMLElement.prototype.getBoundingClientRect;
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    const date = this.dataset.alldayDate ?? this.dataset.listDate;
    const n = date ? Array.from({length: 7}, (_, i) => day(i)).indexOf(date) : -1;
    return this.hasAttribute('data-list-scroll') ? new window.DOMRect(0, 0, 700, 600) : n < 0 ? plain.call(this) : new window.DOMRect(n * 100, 0, 100, 600);
  };
  const ui = render(React.createElement(App));
  const read = (x: Item) => (JSON.parse(localStorage.getItem(key)!) as Item[]).find(i => i.id === x.id)!;
  const range = (x: Item) => [read(x).date, read(x).spanDays];
  const drag = (el: Element, from: number, to: number, end = true) => {
    fireEvent.pointerDown(el, {button: 0, clientX: from, clientY: 200});
    fireEvent.pointerMove(globalThis.window, {clientX: (from + to) / 2, clientY: 200});
    fireEvent.pointerMove(globalThis.window, {clientX: to, clientY: 200});
    if (end) fireEvent.pointerUp(globalThis.window, {clientX: to, clientY: 200});
  };
  try {
    await waitFor(() => assert.equal((ui.getByLabelText('보기') as HTMLSelectElement).disabled, false));
    fireEvent.change(ui.getByLabelText('보기'), {target: {value: 'week'}});
    const grip = await waitFor(() => ui.getByLabelText('제주 여행 여러 날로 늘리기'));
    drag(grip, 95, 250, false);
    assert.match(ui.container.querySelector('.span-draft')!.textContent!, /제주 여행.*3일/);
    assert.deepEqual(range(trip), [day(0), undefined]);
    fireEvent.keyDown(globalThis.window, {key: 'Escape'});
    assert.ok(!ui.container.querySelector('.span-draft'));
    drag(ui.getByLabelText('제주 여행 여러 날로 늘리기'), 95, 250);
    await waitFor(() => assert.deepEqual(range(trip), [day(0), 3]));
    const bar = () => ui.container.querySelector<HTMLElement>('.period-ticket')!;
    await waitFor(() => assert.equal(bar().style.gridColumn, '1 / 4'));
    // The bar moves whole, from whichever day was grabbed; each end also changes alone.
    await waitFor(() => assert.equal((ui.getByLabelText('제주 여행 종료일 조절') as HTMLButtonElement).disabled, false));
    drag(bar().querySelector('.period-title')!, 150, 350);
    await waitFor(() => assert.deepEqual(range(trip), [day(2), 3]));
    await waitFor(() => assert.equal((ui.getByLabelText('제주 여행 시작일 조절') as HTMLButtonElement).disabled, false));
    fireEvent.keyDown(ui.getByLabelText('제주 여행 시작일 조절'), {key: 'ArrowLeft'});
    await waitFor(() => assert.deepEqual(range(trip), [day(1), 4]));
    fireEvent.click(within(bar()).getByLabelText('제주 여행 완료'));
    await waitFor(() => assert.equal(read(trip).done, true));

    // Dragging over empty days opens a new item for that period.
    const empty = ui.container.querySelector(`[data-allday-date="${day(4)}"][data-lane=due] .tl-lane-add`) as HTMLButtonElement;
    await waitFor(() => assert.equal(empty.disabled, false));
    await new Promise(r => setTimeout(r, 5));
    drag(empty, 450, 650);
    const dialog = within(await waitFor(() => ui.getByRole('dialog')));
    assert.ok(dialog.getByText('3일'));
    fireEvent.change(dialog.getByLabelText('제목'), {target: {value: '출장'}});
    fireEvent.click(dialog.getByRole('button', {name: /저장$/}));
    await waitFor(() => assert.ok(!ui.queryByRole('dialog')));
    const made = (JSON.parse(localStorage.getItem(key)!) as Item[]).find(x => x.title === '출장')!;
    assert.deepEqual([made.date, made.spanDays, made.priority], [day(4), 3, '보통']);

    fireEvent.click(ui.getByRole('button', {name: '목록'}));
    const card = (n: number) => ui.container.querySelector<HTMLElement>(`.week-card[data-list-date="${day(n)}"]`)!;
    await waitFor(() => assert.ok(card(1)));
    await new Promise(r => setTimeout(r, 5));
    drag(within(card(1)).getByLabelText('짐 싸기 여러 날로 늘리기'), 190, 350, false);
    assert.equal(ui.container.querySelectorAll('.week-card.in-span').length, 3);
    fireEvent.pointerUp(globalThis.window, {clientX: 350, clientY: 200});
    await waitFor(() => assert.deepEqual(range(plan), [day(1), 3]));
    await waitFor(() => assert.ok(within(card(3)).getByText('짐 싸기')));
    // Grabbed on its second day, the period follows the pointer without jumping a day.
    await new Promise(r => setTimeout(r, 5));
    const later = within(card(2)).getByText('짐 싸기').closest('.list-task')!;
    drag(later, 250, 280);
    await new Promise(r => setTimeout(r, 20));
    assert.deepEqual(range(plan), [day(1), 3]);
    drag(within(card(2)).getByText('짐 싸기').closest('.list-task')!, 250, 350);
    await waitFor(() => assert.deepEqual(range(plan), [day(2), 3]));
  } finally { cleanup(); dom.window.close(); }
});

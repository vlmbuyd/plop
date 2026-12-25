import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {addDays, blank, endLabel, foldOvernight, overlaps, parse, placeItem, progressByDate, splitAtMidnight, today, validate, wholeOf, type Item} from '../src/domain';
import {applyDrafts, planInput} from '../src/commands';
import {arrangeList} from '../src/listOrder';
import {laterInSeries, moveOccurrence, withoutOccurrence} from '../src/series';
import {actionToDraft} from '../src/modelActions';
import {undoOf} from '../src/chatChanges';
import {undoChanges} from '../src/agent';
import {applyReview} from '../src/taskReview';
import {emptyProfile} from '../src/profile';
import {PREFS_KEY} from '../src/prefs';

const day = '2026-12-24', next = '2026-12-25';
const evening = {...blank(day, '20:00'), title: '술 약속', kind: 'task' as const, duration: 260};
const shape = (rows: Item[]) => rows.map(x => [x.date, x.time, x.duration]);

test('an existing item grows past midnight, keeps its ids, and shrinks back to one record', () => {
  const single = {...evening, duration: 240};
  const long = placeItem([single], evening);
  assert.deepEqual(shape(long), [[day, '20:00', 240], [next, '00:00', 20]]);
  assert.equal(long[1].continuationOf, single.id);
  for (const part of long) assert.equal(wholeOf(long, part).duration, 260);
  assert.equal(endLabel(wholeOf(long, long[1])), '다음 날 00:20');
  const longer = placeItem(long, {...wholeOf(long, long[0]), duration: 360});
  assert.deepEqual(shape(longer), [[day, '20:00', 240], [next, '00:00', 120]]);
  assert.equal(longer[1].id, long[1].id);
  assert.deepEqual(shape(placeItem(longer, {...evening, duration: 180})), [[day, '20:00', 180]]);
  // Ten minutes on either side of midnight is a real plan.
  for (const x of [{...evening, duration: 250}, {...evening, time: '23:50', duration: 60}]) validate(placeItem([], x));
  assert.throws(() => validate([{...evening, duration: 10}]));
});

test('lists count the pair once, while separate or unlinked records stay as they are', () => {
  const rows = placeItem([], evening);
  assert.deepEqual(foldOvernight(rows).map(x => [x.id, x.duration]), [[evening.id, 260]]);
  const at = progressByDate(rows);
  assert.deepEqual([at(day).total, at(next).total], [1, 0]);
  const orphan = {...rows[1], continuationOf: 'gone'};
  const apart = [{...rows[0], duration: 120}, rows[1]];
  assert.deepEqual(foldOvernight([orphan]), [orphan]);
  assert.deepEqual(foldOvernight(apart), apart);
  assert.equal(overlaps(evening, rows), false);
  assert.equal(overlaps(evening, [{...blank(next, '00:10'), title: '다른 일'}]), true);
  assert.equal(overlaps(evening, [{...blank(next, '00:20'), title: '다른 일'}]), false);
});

test('moving, listing, deleting and reviewing either half treats it as one item', () => {
  const rows = placeItem([], evening), other = {...blank(next, '09:00'), title: '회의'};
  for (const part of rows) {
    const moved = moveOccurrence([...rows, other], part, {...part, date: addDays(part.date, 2)});
    assert.deepEqual(shape(moved.slice(0, 2)), [['2026-12-26', '20:00', 240], ['2026-12-27', '00:00', 20]]);
    assert.deepEqual(shape(moveOccurrence(rows, part, {...part, date: next, time: '10:00'})), [[next, '10:00', 260]]);
    assert.deepEqual(shape(moveOccurrence(rows, part, {...part, date: next, time: ''})), [[next, '', 260]]);
    assert.deepEqual(withoutOccurrence([...rows, other], part), [other]);
  }
  const listed = arrangeList(rows, evening.id, {date: '2026-12-28'});
  assert.deepEqual(shape(listed), [['2026-12-28', '20:00', 240], ['2026-12-29', '00:00', 20]]);
  assert.deepEqual(shape(arrangeList(rows, evening.id, {date: ''})), [['', '', 260]]);
  const review = (action: 'done' | 'memo' | 'remove') =>
    applyReview(rows, emptyProfile(), '2026-12-26', 600, [{item: foldOvernight(rows)[0], reason: '', action}]);
  assert.deepEqual(review('done').map(x => [x.id, x.done, x.duration]), rows.map(x => [x.id, true, x.duration]));
  assert.equal(review('memo').length, 1);
  assert.equal(review('remove').length, 0);
  const series = rows.map(x => ({...x, seriesId: 'a'}));
  assert.equal(laterInSeries(series[1], series[0]), false);
});

test('typed ranges and proposed changes can end after midnight', () => {
  const read = (text: string) => { const {item, warnings} = parse(text, day); return [item.time, item.duration, warnings.length]; };
  assert.deepEqual(read('오늘 20시부터 새벽 2시까지 약속'), ['20:00', 360, 0]);
  assert.deepEqual(read('오늘 20:00-00:20 약속'), ['20:00', 260, 0]);
  assert.deepEqual(read('오늘 20:00~24:00 약속'), ['20:00', 240, 0]);
  assert.deepEqual(read('오늘 밤 11시부터 1시까지 영화'), ['23:00', 120, 0]);
  assert.equal(read('오늘 8시부터 새벽 2시까지 작업')[2], 1, 'an unclear start is still asked about');
  const plan = planInput([], '오늘 밤 10시부터 3시간 영화', day);
  assert.ok(plan.type === 'drafts');
  const rows = applyDrafts([], plan.drafts);
  assert.deepEqual(shape(rows), [[day, '22:00', 120], [next, '00:00', 60]]);
  const change = actionToDraft({op: 'update', id: rows[0].id, fields: {time: '21:00'}}, rows, rows)!;
  const after = applyDrafts(rows, [change]);
  assert.deepEqual(shape(after), [[day, '21:00', 180]]);
  assert.deepEqual(undoChanges(after, undoOf(rows, after)), rows);
  const removed = applyDrafts(rows, [actionToDraft({op: 'delete', id: rows[0].id}, rows, rows)!]);
  assert.equal(removed.length, 0);
});

test('the timetable draws, resizes, moves, edits, deletes and undoes one card across midnight', async () => {
  const dom = new JSDOM('<!doctype html><body></body>', {url: 'https://overnight-item.invalid', pretendToBeVisual: true});
  const {window} = dom;
  Object.assign(globalThis, {
    window, document: window.document, HTMLElement: window.HTMLElement, localStorage: window.localStorage,
    requestAnimationFrame: window.requestAnimationFrame, cancelAnimationFrame: window.cancelAnimationFrame,
    Event: window.Event, StorageEvent: window.StorageEvent,
  });
  window.HTMLElement.prototype.scrollIntoView = () => {};
  const React = await import('react');
  const {render, fireEvent, waitFor, cleanup, within} = await import('@testing-library/react');
  const {App} = await import('../src/App');
  const date = today(), tomorrow = addDays(date, 1), key = 'daru.preview.records.v1';
  const item = {...blank(date, '20:00'), title: '술 약속', kind: 'task' as const, category: '개인 약속', duration: 240};
  localStorage.setItem(key, JSON.stringify([item]));
  localStorage.setItem(PREFS_KEY, JSON.stringify({hourHeight: 60, folded: false, nextMorningOpen: true, panelOpen: false, sound: false, morning: {enabled: false}}));
  const records = () => JSON.parse(localStorage.getItem(key)!) as Item[];
  const ui = render(React.createElement(App));
  const column = (d: string) => ui.container.querySelector<HTMLElement>(`[data-col-date="${d}"]`)!;
  const cards = (d: string) => [...column(d).querySelectorAll<HTMLElement>('.ev[data-item-id]')].filter(x => x.textContent!.includes('술 약속'));
  const drag = (target: Element, from: number, to: number) => {
    fireEvent.pointerDown(target, {pointerType: 'mouse', button: 0, clientX: 50, clientY: from});
    fireEvent.pointerMove(globalThis.window, {pointerType: 'mouse', clientX: 50, clientY: to});
    fireEvent.pointerUp(globalThis.window, {pointerType: 'mouse', clientX: 50, clientY: to});
  };
  const undo = () => fireEvent.keyDown(document.body, {key: 'z', code: 'KeyZ', metaKey: true});
  const stored = (expected: unknown[]) => waitFor(() => assert.deepEqual(shape(records()), expected));
  try {
    await waitFor(() => assert.equal(cards(date).length, 1));
    ui.container.querySelector<HTMLElement>('[data-timeline-scroll]')!.getBoundingClientRect = () => new window.DOMRect(0, 0, 900, 1800);
    column(date).getBoundingClientRect = () => new window.DOMRect(0, 0, 100, 1620);
    column(tomorrow).getBoundingClientRect = () => new window.DOMRect(100, 0, 100, 1620);
    // Pull the bottom edge from 24:00 to 02:00.
    drag(cards(date)[0].querySelector('.ev-grip-bottom')!, 1440, 1560);
    await stored([[date, '20:00', 240], [tomorrow, '00:00', 120]]);
    assert.equal(cards(date).length, 1, 'one card in the evening column');
    assert.equal(cards(date)[0].style.height, '358px');
    assert.match(cards(date)[0].textContent!, /20:00–다음 날 02:00/);
    assert.match(cards(tomorrow)[0].textContent!, /전날 20:00–02:00/);
    // The same edge can be adjusted from tomorrow's column.
    drag(cards(tomorrow)[0].querySelector('.ev-grip-bottom')!, 120, 60);
    await stored([[date, '20:00', 240], [tomorrow, '00:00', 60]]);
    // Moving the card carries both parts, and undo restores both.
    drag(cards(date)[0].querySelector('.ev-body')!, 1210, 1270);
    await stored([[date, '21:00', 180], [tomorrow, '00:00', 120]]);
    undo();
    await stored([[date, '20:00', 240], [tomorrow, '00:00', 60]]);
    // Opened from tomorrow, the editor shows the whole item.
    fireEvent.click(cards(tomorrow)[0].querySelector('.ev-body')!);
    const dialog = within(ui.getByRole('dialog'));
    assert.equal((dialog.getByLabelText('날짜') as HTMLInputElement).value, date);
    assert.equal((dialog.getByLabelText('시작') as HTMLInputElement).value, '20:00');
    assert.equal(dialog.queryByText(/시간이 겹쳐요/), null);
    fireEvent.change(dialog.getByLabelText('종료'), {target: {value: '00:20'}});
    fireEvent.click(dialog.getByRole('button', {name: '완료'}));
    await stored([[date, '20:00', 240], [tomorrow, '00:00', 20]]);
    await waitFor(() => assert.equal(ui.queryByRole('dialog'), null));
    fireEvent.click(cards(date)[0].querySelector('.ev-check')!);
    await waitFor(() => assert.deepEqual(records().map(x => x.done), [true, true]));
    // Keyboard: back to midnight removes the continuation.
    fireEvent.keyDown(cards(date)[0].querySelector('.ev-body')!, {key: 'ArrowUp', altKey: true, shiftKey: true});
    await waitFor(() => assert.equal(wholeOf(records(), records()[0]).duration, 240));
    undo();
    await stored([[date, '20:00', 240], [tomorrow, '00:00', 20]]);
    // With the early hours closed, the card still says when it ends and a stray pull changes nothing.
    fireEvent.click(ui.container.querySelector('.tl-morning')!);
    await waitFor(() => assert.ok(cards(date)[0].classList.contains('into-tomorrow')));
    assert.match(cards(date)[0].textContent!, /다음 날 00:20/);
    drag(cards(date)[0].querySelector('.ev-grip-bottom')!, 1438, 1450);
    assert.deepEqual(shape(records()), [[date, '20:00', 240], [tomorrow, '00:00', 20]]);
    await new Promise(done => setTimeout(done, 5)); // The click that ends a drag is ignored.
    fireEvent.contextMenu(cards(tomorrow)[0]);
    fireEvent.click(ui.getByRole('menuitem', {name: '삭제'}));
    await stored([]);
    undo();
    await stored([[date, '20:00', 240], [tomorrow, '00:00', 20]]);
  } finally {
    cleanup();
    dom.window.close();
  }
});

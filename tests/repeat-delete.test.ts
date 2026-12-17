import test from 'node:test';
import assert from 'node:assert/strict';
import {blank} from '../src/domain';
import {dailyItems, defaultDaily} from '../src/daily';
import {emptyProfile} from '../src/profile';
import {removeRepeat} from '../src/repeatDelete';

test('a single repeat includes its continuation, and all only removes linked dates', () => {
  const day = {...blank('2026-12-17','23:00'), title:'운동', seriesId:'a', routine:true};
  const tail = {...day, id:'tail', continuationOf:day.id, date:'2026-12-18', time:'00:00'};
  const other = {...day, id:'other', date:'2026-12-19', done:true};
  const separate = {...day, id:'separate', seriesId:'b'};
  const rows = [day,tail,other,separate];
  assert.deepEqual(removeRepeat(rows, defaultDaily(), tail, false).rows, [other,separate]);
  assert.deepEqual(removeRepeat(rows, defaultDaily(), day, true).rows, [separate]);
});

test('a split overnight plan skips both halves, without deleting independent records', () => {
  const p = emptyProfile();
  p.daily.slots.sleep.start = '23:00';
  const bed = dailyItems([], p, ['2026-12-17'], '2026-12-17').find(x => x.id.endsWith(':bed'))!;
  const other = {...blank('2026-12-18','00:00'), title:bed.title};
  assert.deepEqual(removeRepeat([],p.daily,bed,false).daily.skipped, [bed.id,'daily:2026-12-18:sleep']);
  assert.deepEqual(removeRepeat([other],p.daily,bed,true).rows,[other]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,validate} from '../src/domain';
import {workItem,lastDay,occursOn} from '../src/periodTask';
import {routineDraft} from '../src/routineDraft';
import {emptyProfile} from '../src/profile';
import {nextTask} from '../src/components/NextTask';
const day='2026-12-17';
const task={...blank(day),kind:'task' as const,title:'발표 준비',duration:60};
test('기간은 한 기록으로 다음 달에도 이어지며 시간을 중복 지정하지 않는다',()=>{
 const span={...task,date:'2026-12-31',spanDays:3};
 validate([span]);
 assert.equal(lastDay(span),'2027-01-02');
 assert.ok(occursOn(span,'2027-01-01'));
 assert.ok(!occursOn(span,'2027-01-03'));
 assert.throws(()=>validate([{...span,time:'12:00'}]));
 assert.throws(()=>validate([{...span,spanDays:500}]));
});
test('생일은 제안에서 빼고 준비할 일은 이미 잡힌 일정 다음에 제안한다',()=>{
 const birthday={...task,title:'친구 생일'};
 assert.ok(!workItem(birthday));
 const gift={...task,title:'친구 생일 선물 준비'};
 const busy={...blank(day,'09:00'),title:'팀 회의',duration:60};
 const items=[birthday,busy,gift];
 assert.equal(nextTask(items,emptyProfile(),day,535,[])?.time,'10:00');
 assert.equal(nextTask(items,emptyProfile(),day,535,[gift.id]),undefined);
});
test('반복 요청에서 요일, 시각과 알림 내용을 구분한다',()=>{
 const draft=routineDraft('평일 오후 3시 반 스트레칭 알려줘').changes;
 assert.deepEqual(draft?.days,[1,2,3,4,5]);
 assert.equal(draft?.time,'15:30');
 assert.equal(draft?.title,'스트레칭');
 assert.equal(routineDraft('2시간마다 물 마시기').changes?.every,2);
 assert.ok(routineDraft('매일 25시 산책').error);
});

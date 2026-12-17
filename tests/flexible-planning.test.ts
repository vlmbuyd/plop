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

import {learnFacts} from '../src/profile';
import {cleanPersona} from '../src/persona';
import {repetitive} from '../src/components/RecapNarrative';
test('반복 기록에 맞는 시간은 비어 있을 때만 제안하고 잊은 항목은 건너뛴다',()=>{
 const history=[12,13,15].map(d=>({...task,date:'2026-12-'+d,time:'15:30',done:true}));
 const items=[...history,task];
 const profile=emptyProfile();
 const habit=learnFacts(items,day).find(f=>f.key.startsWith('usual-'))!;
 assert.match(habit.text,/15:30/);
 assert.equal(nextTask(items,profile,day,530,[])?.time,'15:30');
 assert.equal(nextTask([...items,{...blank(day,'15:30'),title:'회의'}],profile,day,530,[])?.time,'09:00');
 assert.equal(nextTask(items,{...profile,hidden:[habit.key]},day,530,[])?.time,'09:00');
 assert.equal(nextTask(items.slice(1),profile,day,530,[])?.time,'09:00');
});
test('볼터치는 선택한 경우에만 표시하고 모양과 장식은 따로 보존한다',()=>{
 const p=cleanPersona({accessory:'bow',shape:'mellow',tint:'rose'});
 assert.equal(p.accessory,'bow');assert.equal(p.shape,'mellow');assert.equal(p.tint,'rose');
 assert.ok(!p.blush);assert.equal(cleanPersona({...p,blush:true}).blush,true);
});
test('반복된 회고 표현을 구별한다',()=>{
 assert.ok(repetitive('수료 무렵에는 수료 무렵에 수료가 있었어요.'));
 assert.ok(!repetitive('수료를 앞두고 발표 준비에 시간을 들였어요.'));
});
test('예전 펠트 설정을 솜으로 읽고 다른 질감은 유지한다',()=>{
  assert.equal(cleanPersona({material:'soft'}).material,'cotton');
  for(const material of ['cotton','glass','clay'] as const) assert.equal(cleanPersona({material}).material,material);
});

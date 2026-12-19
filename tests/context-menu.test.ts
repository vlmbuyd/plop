import {duplicateOccurrence} from '../src/series';
import {test} from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import {blank} from '../src/domain';
const dom=new JSDOM('<!doctype html><body/>',{url:'https://menu.invalid',pretendToBeVisual:true});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,localStorage:dom.window.localStorage});
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
const React=await import('react');const {render,fireEvent,cleanup}=await import('@testing-library/react');const {ItemContextMenu}=await import('../src/components/ItemContextMenu');
test('outside pointer handlers cannot trap the item menu; keyboard and focus dismiss it',()=>{
 const x={...blank('2026-12-12'),title:'테스트'};let removed=false, copied=false;
 const ui=render(React.createElement(React.Fragment,null,React.createElement('button',{'data-item-id':x.id},'태스크'),React.createElement('button',{onPointerDown:(e:any)=>e.stopPropagation()},'바깥'),React.createElement(ItemContextMenu,{items:[x],onOpen(){},onToggle(){},onDuplicate(item){assert.equal(item,x);copied=true},onDelete(){removed=true}})));
 const open=()=>fireEvent.contextMenu(ui.getByText('태스크'),{clientX:50,clientY:50});
 open();assert.ok(ui.getByRole('menu'));assert.ok(document.body.classList.contains('item-menu-open'));
 fireEvent.pointerDown(ui.getByText('바깥'));assert.equal(ui.queryByRole('menu'),null);assert.equal(document.body.classList.contains('item-menu-open'),false);
 open();fireEvent.click(ui.getByRole('menuitem',{name:'복제'}));assert.ok(copied);assert.equal(ui.queryByRole('menu'),null);assert.ok(!removed);
 open();fireEvent.click(ui.getByRole('menuitem',{name:'삭제'}));assert.ok(removed);
 open();fireEvent.keyDown(ui.getByRole('menu'),{key:'Escape'});assert.equal(ui.queryByRole('menu'),null);
 cleanup();assert.equal(document.body.classList.contains('item-menu-open'),false);
});

test('copies the visible task as an independent record without repeating or counting logged time twice', () => {
  const task = {...blank('2026-12-18'), title:'발표', memo:'첫 장\n마무리', done:true, priority:'높음' as const, time:'12:00', duration:45,
    category:'공부', color:'#989898', deadline:true, dueTime:'13:00'};
  const x = {...task, seriesId:'weekly', routine:true, google:{id:'ext',account:'sample',etag:'v1'}, studyLog:{'2026-12-18':20}};
  const [original, copy] = duplicateOccurrence([x],x);
  assert.equal(original,x);
  assert.notEqual(copy.id,x.id);
  assert.deepEqual(copy,{...task, id:copy.id, updatedAt:copy.updatedAt, yearly:undefined});
});

test('either half of an overnight task copies both halves with a fresh link', () => {
  const head = {...blank('2026-12-18','23:00'), title:'연습'};
  const tail = {...head, id:'tail', date:'2026-12-19', time:'00:00', continuationOf:head.id};
  for (const selected of [head,tail]) {
    const [a,b,c,d] = duplicateOccurrence([head,tail], selected);
    assert.equal(a,head);assert.equal(c,tail);
    assert.notEqual(b.id,a.id);assert.notEqual(c.id,d.id);assert.equal(d.continuationOf,b.id);
  }
});

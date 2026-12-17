import React, {useEffect, useState} from 'react';
import {Mascot, MASCOT_TINTS} from './Mascot';
import {getPersona, savePersona, type Persona} from '../persona';
import {blank, today, type Item} from '../domain';
import {classify} from '../rules';
import {storage, profileStore} from '../storage';
import {categoryLabel} from '../domain';
import {groupLabels} from '../categoryGroups';
import {pushChat} from '../chatStore';
import {useImeEnter} from '../useImeEnter';

export function PlopMark() {return <a className="plop-wordmark" href="/" aria-label="plop 홈">plop<span aria-hidden="true">.</span></a>;}
export function Pond({persona, children}: {persona?: Persona; children?: React.ReactNode}) {
  const p = persona || getPersona();
  return <div className="plop-pond"><div className="plop-orbit orbit-one"/><div className="plop-orbit orbit-two"/><div className="plop-orbit orbit-three"/><div className="pond-friend"><Mascot size={180} tint={MASCOT_TINTS[p.tint]} shape={p.shape} material={p.material} accessory={p.accessory} blush={!!p.blush} mood="happy"/></div>{children}</div>;
}
export function PersonaEditor({value,onChange}: {value:Persona; onChange:(value:Persona)=>void}) {
  const [name,setName] = useState(value.name), [editing,setEditing] = useState(false);
  useEffect(()=>{if(!editing)setName(value.name);},[value.name,editing]);
  const [play,replay]=useState(0);
  return <div className="persona-editor">
    <label>비서의 이름<input value={name} maxLength={16} onFocus={()=>setEditing(true)} onChange={e=>setName(e.target.value)} onBlur={()=>{onChange({...value,name:name.trim()||value.name});setEditing(false);}} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)e.currentTarget.blur();}} placeholder="어떤 이름으로 부를까요?"/></label>
    <fieldset><legend>비서와 앱 색상</legend><div className="persona-swatches">{Object.entries(MASCOT_TINTS).map(([key,tint])=><button type="button" key={key} style={{background:tint.top}} aria-label={{mint:'민트',peach:'귤빛',sky:'하늘',lilac:'라일락',rose:'장밋빛',lemon:'레몬'}[key]} aria-pressed={value.tint===key} onClick={()=>onChange({...value,tint:key as Persona['tint']})}>{value.tint===key?'✓':''}</button>)}</div></fieldset>
    <fieldset><legend>모양</legend><div className="persona-forms extras">{(['cloud','drop','pebble','mellow'] as const).map((shape,i)=><button type="button" key={shape} aria-pressed={value.shape===shape} onClick={()=>{replay(n=>n+1);onChange({...value,shape});}}><Mascot key={value.shape===shape?play:0} className={value.shape===shape&&play?"greet":""} accessory={value.accessory} blush={!!value.blush} size={42} shape={shape} material={value.material} tint={MASCOT_TINTS[value.tint]}/><span>{['구름','퐁당','조약돌','멍'][i]}</span></button>)}</div></fieldset>
    <fieldset><legend>질감</legend><div className="persona-forms extras">{(['soft','cotton','glass','clay'] as const).map((material,i)=><button type="button" key={material} aria-pressed={value.material===material} onClick={()=>onChange({...value,material})}><Mascot accessory={value.accessory} blush={!!value.blush} size={42} shape={value.shape} material={material} tint={MASCOT_TINTS[value.tint]}/><span>{['펠트','솜','입체','무광'][i]}</span></button>)}</div></fieldset>
    <fieldset><legend>액세서리</legend><div className="persona-forms extras">
      {(['bow','cap','glasses'] as const).map((a,i)=><button type="button" key={a} aria-pressed={value.accessory===a}
        onClick={()=>onChange({...value,accessory:value.accessory===a?'none':a})}>
        <Mascot size={42} shape={value.shape} material={value.material} tint={MASCOT_TINTS[value.tint]} accessory={a} blush={!!value.blush}/>
        <span>{['나비넥타이','모자','안경'][i]}</span>
      </button>)}
      <button type="button" aria-pressed={!!value.blush} onClick={()=>onChange({...value,blush:!value.blush})}>
        <Mascot size={42} shape={value.shape} material={value.material} tint={MASCOT_TINTS[value.tint]} accessory="none" blush/>
        <span>볼터치</span>
      </button>
    </div></fieldset>
  </div>;
}

export function PlopOnboarding({demo=false,onDone,onExit}: {demo?:boolean;onDone:()=>void;onExit:()=>void}) {
  const [step,setStep] = useState(0), [persona,setPersona] = useState(getPersona), [name,setName] = useState('');
  const [text,setText] = useState(''), [rows,setRows] = useState<Item[]>([]), [busy,setBusy]=useState(false), [error,setError]=useState('');
  const add=()=>{const title=text.trim(); if(!title)return; const item={...blank(today()),title,kind:'task' as const,category:classify(title)}; setRows(xs=>[...xs,item]);setText('');};
  const ime=useImeEnter(add);
  async function finish(){if(busy)return;setBusy(true);try{const profile=await profileStore.read();if(name.trim())await profileStore.write({...profile,name:name.trim()});const current=await storage.read();await storage.write([...new Map([...current,...rows].map(x=>[x.id,x])).values()]);if(!getPersona().onboarded)pushChat({role:'agent',by:persona.name,proactive:true,routine:'plop-welcome',text:`${name.trim()?name.trim()+'님, ':''}저는 ${persona.name}이에요. ${rows.length?`방금 던진 ${rows.length}개의 일을 왼쪽에 모아뒀어요. `:''}“오늘 일정 정리해 줘”라고 이야기해 보세요. 시간표로 직접 끌어 원하는 시간에 놓아도 좋아요.`,chips:[{label:'오늘 일정 같이 정리하기',prompt:'오늘 할 일을 빈 시간에 배치해 줘'}]});savePersona({...persona,onboarded:true});onDone();}catch{setError('아직 저장하지 못했어요. 다시 눌러 주세요.');setBusy(false);}}
  return <main className="plop-onboarding" data-tint={persona.tint}><header><PlopMark/><button className="plop-text-button" onClick={onExit}>{demo?'체험 끝내기':'나중에 설정하기'}</button></header>{demo&&<div className="plop-demo-label">체험 공간이에요. 기존 일정에 영향을 주지 않아요.</div>}<div className="onboarding-progress" aria-label={`${step+1} / 3단계`}>{[0,1,2].map(x=><i key={x} className={x<=step?'active':''}/>)}</div><div className="onboarding-body"><div className="onboarding-friend"><Pond persona={persona}/><p>{step===0?'저를 어떻게 불러주실 건가요?':step===1?`안녕하세요! 저는 ${persona.name || '플롭'}이에요.`:'이제 머릿속에만 두지 않아도 돼요.'}</p></div><section className="onboarding-content">
    {step===0?<><span className="plop-eyebrow">01 / 당신만의 비서</span><h1>우리, 이름부터<br/>정해볼까요?</h1><PersonaEditor value={persona} onChange={setPersona}/><button className="plop-primary" onClick={()=>{savePersona(persona);setStep(1);}} disabled={!persona.name.trim()}>이 모습이 좋아요 →</button></>:step===1?<><span className="plop-eyebrow">02 / 반가워요</span><h1>어떻게 불러드리면<br/>좋을까요?</h1><label className="onboarding-name">나의 이름<input autoFocus maxLength={30} placeholder="이름이나 별명을 알려주세요" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)setStep(2);}}/></label><p>떠오르는 일을 이야기해 주세요.<br/>함께 정리하고, 바쁜 날에도 챙길 것을 놓치지 않게 도울게요.</p><button className="plop-primary" onClick={()=>setStep(2)}>첫 번째 생각 던져보기 →</button><button className="plop-text-button" onClick={()=>setStep(0)}>이름과 모습 다시 고르기</button></>:<><span className="plop-eyebrow">03 / 첫 번째 plop</span><h1>{name?`${name}님, `:''}지금 떠오른<br/>일이 있나요?</h1><p>“책 읽기”, “발표 준비”처럼 짧아도 좋아요.<br/>Enter로 하나씩 던지면 할 일로 모아둘게요.</p><form onSubmit={e=>{e.preventDefault();add();}} className="plop-drop-input"><input autoFocus aria-label="첫 할 일" value={text} maxLength={200} placeholder="생각나는 일을 던져주세요" onChange={e=>setText(e.target.value)} {...ime} onKeyDown={e=>{if(ime.onKeyDown(e))e.preventDefault();}}/><button aria-label="할 일 던지기">↵</button></form><div className="onboarding-drops" aria-live="polite">{rows.map(x=><div className="plop-drop-row" key={x.id}><span className="drop-ripple"/><span>{x.title}</span><small>{categoryLabel(x.category||'미분류',groupLabels)}</small><button aria-label={`${x.title} 빼기`} onClick={()=>setRows(xs=>xs.filter(y=>y.id!==x.id))}>×</button></div>)}</div><p className="onboarding-help">오늘 할 일에 담아둘게요. 시간표로 드래그하거나 비서에게 “오늘 일정 정리해 줘”라고 이야기해 보세요.</p><button className="plop-primary" disabled={busy} onClick={()=>void finish()}>{busy?'저장하고 있어요…':rows.length?'함께 하루 시작하기 →':'먼저 둘러볼게요 →'}</button>{error&&<p role="alert">{error}</p>}</>}
  </section></div></main>;
}

import React, {useEffect, useRef, useState} from 'react';
import {Mascot, MASCOT_TINTS} from './Mascot';
import {Icon} from './Icon';
import '../landing.css';

function Download() {
  return <div className="lp-download">
    <a href="/api/download?arch=arm64" aria-label="Mac 앱 다운로드 · Apple Silicon">
      <svg width="19" height="22" viewBox="0 0 24 26" fill="currentColor" aria-hidden="true">
        <path d="M16.7 0c.2 2.9-2.2 5.8-5 5.7C11.4 3 14.1.2 16.7 0ZM21 8.6c-4.3 2.5-3.8 8.3 1 10.1-1.2 3.3-3.4 7-5.7 7-1.7 0-2.6-1.2-4.6-1.2-2 0-3 1.2-4.6 1.2C4 25.7 0 18.7 0 13.6 0 9.1 2.9 6 6.6 6c2 0 3.5 1.3 5 1.3 1.5 0 3.3-1.5 5.5-1.4 1.5 0 3.1.8 3.9 2.7Z"/>
      </svg>Mac 앱 다운로드
    </a>
    <small>Apple Silicon용 <span>·</span> <a href="/api/download?arch=x64">Intel Mac용 받기</a></small>
  </div>;
}

const friends = [
  ['구름','cloud','mint','cotton','bow'],
  ['멍','mellow','lemon','clay','glasses'],
  ['퐁당','drop','rose','glass','cap'],
  ['조약돌','pebble','sky','soft','none'],
] as const;
function Friend({i=0,size=50,mood='idle'}:{i?:number;size?:number;mood?:'idle'|'thinking'|'happy'}) {
  const [,shape,tint,material,accessory]=friends[i];
  return <Mascot key={i} className="greet" size={size} shape={shape} tint={MASCOT_TINTS[tint]} material={material}
    accessory={accessory} blush={i===3} mood={mood}/>;
}

function TimelineDemo({cover=false}:{cover?:boolean}) {
  const [replay,setReplay]=useState(0);
  const [late,setLate]=useState(false);

  return <div className={'lp-schedule '+(cover?'lp-live':'lp-interactive')+(cover?' auto':'')}>
    <div className="lp-window">
      <header><b>오늘</b><span>목요일</span><i/><i/><i/></header>
      <div className="lp-hours">
        {['14:00','15:00','16:00','17:00'].map(t=><div key={t}>{t}</div>)}
        <div className="lp-meeting">팀 회의</div>
        <div key={replay} className={'lp-practice'+(late?' later':'')}><span/>발표 연습 <small>30분</small></div>
        <div className="lp-yoga">요가 수업</div>
      </div>
    </div>
    {cover?<div className="lp-talk">
      <div className="lp-question">오늘 발표 연습할 시간 30분만 잡아 줘</div>
      <div key={replay} className="lp-answer"><Friend size={64}/><span>회의가 끝나는 <strong>오후 3시</strong>에<br/>연습 시간을 잡았어요.</span></div>
      <button onClick={()=>setReplay(n=>n+1)}>다시 보기 ↺</button>
    </div>:<div className="lp-move">
      <button onClick={()=>setLate(!late)}>{late?'다시 3시로 옮기기':'연습을 4시로 옮겨 줘'} <span>↑</span></button>
      <p aria-live="polite"><Friend size={38}/>{late?'오후 4시로 옮겼어요. 요가 전까지 30분 남아요.':'오후 3시에 발표 연습이 있어요.'}</p>
    </div>}
  </div>;
}

function Inbox() {
  const [done,setDone]=useState([true,false,false]);
  return <div className="lp-window lp-list">
    <header>금요일 발표 준비 <span>{done.filter(Boolean).length} / 3</span></header>
    {['자료 모으기','발표 연습하기','팀에 슬라이드 보내기'].map((title,i)=>
      <button className="lp-row" key={title} aria-pressed={done[i]} onClick={()=>setDone(rows=>rows.map((v,j)=>i===j?!v:v))}>
        <span>{done[i]&&<Icon name="check" size={14}/>}</span>{title}
      </button>)}
    <div className="lp-list-hint"><Friend size={44}/>{done.every(Boolean)?'발표 준비를 모두 마쳤어요.':done[0]?(done[1]?'팀에 자료를 공유할까요?':'자료가 준비됐네요. 다음은 발표 연습 어때요?'):'자료부터 모아 볼까요?'}</div>
  </div>;
}

function DressingRoom() {
  const [who,choose]=useState(0);
  return <div className="lp-dress" style={{'--glow':MASCOT_TINTS[friends[who][2]].top} as React.CSSProperties}>
    <div className="lp-pond"><i/><i/><i/><Friend size={212} i={who}/></div>
    <div className="lp-friends">{friends.map(([label],i)=><button key={label} aria-pressed={i===who} onClick={()=>choose(i)}><Friend i={i} size={38}/>{label}</button>)}</div>
  </div>;
}

export function PlopLanding({onDemo}: {onDemo:()=>void}) {
  const site=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(!site.current || typeof IntersectionObserver==='undefined')return;
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('arrived');observer.unobserve(entry.target);}
    }),{root:site.current,threshold:.19});
    site.current.querySelectorAll('section').forEach(section=>observer.observe(section));
    return ()=>observer.disconnect();
  },[]);
  return <main className="plop-site" ref={site}>
    <header className="lp-nav">
      <a className="lp-logo" href="#home" aria-label="plop 홈">plop<span>.</span></a>
      <nav aria-label="기능 소개"><a href="#list">할 일</a><a href="#plan">시간표</a><a href="#friend">꾸미기</a></nav>
      <button onClick={onDemo}>웹에서 써보기 <span>↗</span></button>
    </header>
    <section id="home" className="lp-cover">
      <div className="lp-copy">
        <h1>할 일을 말하면<br/><em>시간표가 돼요.</em></h1>
        <p>생각난 일을 플롭에게 툭 던져 보세요.<br/>오늘 일정 사이에서 딱 맞는 시간을 찾아요.</p>
        <Download/>
      </div>
      <TimelineDemo cover/>
      <a className="lp-down" href="#list" aria-label="할 일 관리 살펴보기">↓</a>
    </section>
    <section id="list">
      <div className="lp-copy">
        <small>01　할 일 모으기</small>
        <h2>머릿속에 있는 일,<br/>일단 툭 던져두세요.</h2>
        <p>날짜가 없어도 괜찮아요. 생각날 때 한 줄씩 적어 두고, 하루 목록과 주간 보드에서 할 일을 나눠 보세요.</p>
      </div>
      <Inbox/>
    </section>
    <section id="plan">
      <div className="lp-copy">
        <small>02　시간표 조정하기</small>
        <h2>일정 옮기기도<br/>말 한마디로.</h2>
        <p>시간표를 보면서 플롭에게 말을 걸어 보세요. 옮긴 일정이 어디에 들어갔는지 바로 보여요.</p>
      </div>
      <TimelineDemo/>
    </section>
    <section id="friend">
      <div className="lp-copy">
        <small>03　나만의 플롭</small>
        <h2>내 하루를 함께할<br/>친구를 골라 보세요.</h2>
        <p>이름을 짓고 좋아하는 색을 입혀 주세요. 함께한 날이 쌓이면 평소에 자주 하던 일은 익숙한 시간에 먼저 제안해요.</p>
        <Download/>
      </div>
      <DressingRoom/>
    </section>
    <footer><strong>plop.</strong><span>대화와 받아쓰기는 Mac 앱에서 이용할 수 있어요.</span><a href="/privacy.html">개인정보</a><a href="https://github.com/vlmbuyd/plop">GitHub ↗</a></footer>
  </main>;
}

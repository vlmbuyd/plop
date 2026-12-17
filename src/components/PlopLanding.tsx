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
  ['조약돌','pebble','sky','cotton','none'],
] as const;
function Friend({i=0,size=50,mood='idle'}:{i?:number;size?:number;mood?:'idle'|'thinking'|'happy'}) {
  const [,shape,tint,material,accessory]=friends[i];
  return <Mascot key={i} className="greet" size={size} shape={shape} tint={MASCOT_TINTS[tint]} material={material}
    accessory={accessory} blush={i===3} mood={mood}/>;
}

// Each section restarts when it comes into view. A manual step pauses its loop.
function useScene(length:number, interval=1250) {
  const ref=useRef<HTMLDivElement>(null);
  const [frame,setFrame]=useState(length-1);
  const [mode,setMode]=useState<'auto'|'play'|'pause'>('auto');
  const [reduced,setReduced]=useState(false);
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    function sync(){
      setReduced(motion.matches);
      if(motion.matches) setFrame(length-1);
      setMode('auto');
    }
    sync();
    motion.addEventListener('change',sync);
    return ()=>motion.removeEventListener('change',sync);
  },[length]);
  const playing=mode==='play'||(mode==='auto'&&!reduced);
  useEffect(()=>{
    if(!playing || !ref.current || !window.IntersectionObserver) return;
    let timer:number | undefined;
    const observer=new IntersectionObserver(([entry])=>{
      window.clearInterval(timer);
      if(entry.intersectionRatio<.28) return;
      if(mode==='auto') setFrame(0);
      timer=window.setInterval(()=>setFrame(i=>(i+1)%length),interval);
    },{threshold:[0,.28]});
    observer.observe(ref.current);
    return ()=>{observer.disconnect();window.clearInterval(timer);};
  },[playing,length,interval,mode]);
  function show(n:number){setMode('pause');setFrame(n);}
  const controls=<div className="lp-controls">
    <button onClick={()=>{if(!playing&&frame===length-1)setFrame(0);setMode(playing?'pause':'play')}}>
      <span aria-hidden="true">{playing?'Ⅱ':'▶'}</span>{playing?'일시 정지':'재생'}
    </button>
    <div aria-hidden="true">{Array.from({length},(_,i)=><i key={i} className={i<=frame?'lit':''}/>)}</div>
    <button onClick={()=>show((frame+1)%length)}>다음 장면 →</button>
  </div>;
  return {ref,frame,show,controls};
}

function Request({text,typing}:{text:string;typing:boolean}){
  return <div className="lp-request"><span key={String(typing)} className={typing?'typing':''}>{text}</span></div>;
}
function Answer({children}:{children:React.ReactNode}){
  return <div className="lp-response"><Friend size={37}/><span key={String(children)}>{children}</span></div>;
}

function TimelineDemo({intro=false}:{intro?:boolean}) {
  const {ref,frame,controls}=useScene(4,1450);
  const placed=frame>=2;
  const late=!intro && placed;
  return <div ref={ref} className="lp-schedule">
    <Request typing={frame===0} text={intro?'오늘 발표 연습할 시간 30분만 잡아 줘':'회의가 4시까지야. 연습도 4시로 옮겨 줘'}/>
    <div className="lp-window">
      <header><b>오늘</b><span>목요일</span><i/><i/><i/></header>
      <div className="lp-hours">
        {['14:00','15:00','16:00','17:00'].map(t=><div key={t}>{t}</div>)}
        <div className={'lp-meeting'+(late?' extended':'')}>팀 회의<small>{late?'14:00 – 16:00':'14:00 – 15:00'}</small></div>
        <div className={'lp-practice'+(late?' later':'')+(intro&&!placed?' waiting':'')}><span/>발표 연습 <small>{late?'16:00 – 16:30':'15:00 – 15:30'}</small></div>
        <div className="lp-yoga">요가 수업<small>17:00</small></div>
      </div>
      <Answer>{frame<2?'빈 시간을 찾고 있어요…':intro?'회의가 끝나는 오후 3시에 발표 연습을 넣었어요.':'오후 4시로 옮겼어요. 연습이 끝나면 요가까지 30분 남아요.'}</Answer>
    </div>
    {controls}
  </div>;
}

const tasks=['발표 자료 다듬기','팀에 슬라이드 보내기','발표 연습하기'];
function Inbox() {
  const {ref,frame,controls}=useScene(7,1100);
  const count=Math.min(3,Math.floor((frame+1)/2));
  const typing=frame<6&&frame%2===0;
  return <div ref={ref} className="lp-list">
    <div className="lp-window">
      <header>미완료<span>날짜 미정 · {count}</span></header>
      <div className="lp-stack">
        {tasks.slice(0,count).map(title=><div className="lp-entry" key={title}><i/>{title}</div>)}
      </div>
      <div className="lp-composer"><span key={frame} className={typing?'typing':''}>{typing?tasks[count]:'떠오른 일을 던져 두세요'}</span><b>↑</b></div>
      <Answer>{count===3?'발표 준비가 세 가지네요. 이번 주에 나눠 볼까요?':'날짜는 나중에 정해도 돼요.'}</Answer>
    </div>
    {controls}
  </div>;
}

function Board() {
  const {ref,frame,controls}=useScene(6,1150);
  const moved=frame>=2;
  return <div ref={ref} className="lp-list">
    <div className="lp-window">
      <header>주간 보드<span>이번 주</span></header>
      <div className={'lp-board'+(moved?' moved':'')+(frame===1?' grabbed':'')}>
        {['수','목','금'].map((day,i)=><div key={day}><b>{day}</b>
          <span className={i===0&&frame>=4?'checked':''}>{i===0&&frame>=4?'✓ ':''}{['자료 정리','팀에 공유','팀 발표'][i]}</span>
        </div>)}
        <span className="lp-ticket">발표 연습<svg aria-hidden="true" width="20" height="23" viewBox="0 0 20 23"><path fill="white" stroke="#18191d" d="M2 2L18 13L11 14L8 21Z"/></svg></span>
      </div>
      <Answer>{frame>=4?'자료는 다듬었고, 목요일엔 공유와 연습이 남았어요.':moved?'발표 연습을 목요일로 옮겼어요.':'연습은 자료를 다듬고 나서 하는 게 어때요?'}</Answer>
    </div>
    {controls}
  </div>;
}

function DressingRoom() {
  const {ref,frame:who,show,controls}=useScene(friends.length,2600);
  return <div ref={ref} className="lp-dress" style={{'--glow':MASCOT_TINTS[friends[who][2]].top} as React.CSSProperties}>
    <div className="lp-pond"><i/><i/><i/><Friend size={212} i={who}/></div>
    <div className="lp-friends">{friends.map(([label],i)=><button key={label} aria-pressed={i===who} onClick={()=>show(i)}><Friend i={i} size={38}/>{label}</button>)}</div>
    {controls}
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
      <nav aria-label="기능 소개"><a href="#list">할 일</a><a href="#board">주간 보드</a><a href="#plan">시간표</a><a href="#friend">꾸미기</a></nav>
      <button onClick={onDemo}>웹에서 써보기 <span>↗</span></button>
    </header>
    <section id="home" className="lp-cover">
      <div className="lp-copy">
        <h1>툭 던진 할 일이<br/><em>오늘의 계획으로.</em></h1>
        <p>오늘 해야 할 일을 플롭에게 말해 보세요.<br/>빈 시간을 찾아 시간표에 넣어 줘요.</p>
        <Download/>
      </div>
      <TimelineDemo intro/>
      <a className="lp-down" href="#list" aria-label="할 일 관리 살펴보기">↓</a>
    </section>
    <section id="list">
      <div className="lp-copy">
        <small>01　빠른 입력</small>
        <h2>날짜는 나중에.<br/>생각날 때 한 줄씩.</h2>
        <p>자료 정리부터 발표 연습까지, 떠오르는 대로 적고 Enter를 누르세요. 날짜가 없는 일은 미완료 목록에 모여요.</p>
      </div>
      <Inbox/>
    </section>
    <section id="board">
      <div className="lp-copy">
        <small>02　주간 보드</small>
        <h2>하루에 몰린 일을<br/>나눠 보세요.</h2>
        <p>수요일엔 자료를 다듬고 목요일엔 연습할까요? 할 일을 원하는 요일로 끌어 놓으세요. 시간까지 정할 필요는 없어요.</p>
      </div>
      <Board/>
    </section>
    <section id="plan">
      <div className="lp-copy">
        <small>03　대화로 일정 변경</small>
        <h2>회의가 길어졌다면<br/>“한 시간만 미뤄 줘.”</h2>
        <p>연습 시간을 바꿀 때도 플롭에게 말해 보세요. 바뀐 시간과 다음 약속까지 남은 여유를 한눈에 확인하세요.</p>
      </div>
      <TimelineDemo/>
    </section>
    <section id="friend">
      <div className="lp-copy">
        <small>04　나만의 플롭</small>
        <h2>내 하루를 함께할<br/>친구를 골라 보세요.</h2>
        <p>보송한 구름부터 말랑한 조약돌까지. 이름을 지어 주고 색과 질감, 작은 액세서리도 골라 보세요.</p>
        <Download/>
      </div>
      <DressingRoom/>
    </section>
    <footer><strong>plop.</strong><span>대화와 받아쓰기는 Mac 앱에서 이용할 수 있어요.</span><a href="/privacy.html">개인정보</a><a href="https://github.com/vlmbuyd/plop">GitHub ↗</a></footer>
  </main>;
}

import React, {useState} from 'react';
import {Mascot} from './Mascot';
import {Icon} from './Icon';
import '../landing.css';

const mac = 'https://github.com/vlmbuyd/plop/releases/latest';
const story = [
  ['목록', '생각날 때 적고,', '날짜는 나중에.', '시간이 정해지지 않은 일도 먼저 적어 두세요. 하루 목록에서 하나씩 끝내거나 주간 보드에서 다른 날로 옮길 수 있어요.'],
  ['시간표', '오늘 할 일에', '자리를 내주세요.', '날짜 위에 놓으면 오늘 할 일로, 시간 칸에 놓으면 일정으로 바뀌어요. 계획이 달라지면 다시 끌어 옮기세요.'],
  ['AI 비서', '바뀐 계획도', '한마디로.', 'Mac 앱에서 채팅 옆에 시간표를 열고 비서와 함께 조정하세요. 어떤 일정이 바뀌었는지 그 자리에서 확인할 수 있어요.'],
] as const;

function Lake() {
  return <div className="lp-lake" aria-hidden="true">
    <svg viewBox="0 0 1440 390" preserveAspectRatio="none">
      <defs>
        <pattern id="lake-grain" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".75" fill="#faf9ef" opacity=".28"/></pattern>
        <path id="island" d="M0 48Q134 63 240 145Q270 163 315 170Q409 174 492 207H0Z"/>
      </defs>
      <use href="#island" fill="#9dd8cf"/><use href="#island" fill="url(#lake-grain)"/>
      <path fill="#b3ddd3" d="M1440 16C1250 112 1220 122 1130 121S980 194 902 208H1440Z"/>
      <path fill="#4f9f9a" d="M0 115Q94 106 185 161T356 208H0ZM1440 93Q1367 103 1307 159T1100 208H1440Z"/>
      <path d="M0 204H1440V390H0Z" fill="#174f6e"/>
      <path d="M0 205H1440V256Q1150 218 720 259T0 232Z" fill="#277998"/>
      <path d="M0 205H1440V390H0Z" fill="url(#lake-grain)" opacity=".36"/>
      <g fill="none" stroke="#97e3d1" strokeWidth="2">
        {[125,217,348].map(r=><ellipse className="lp-wave" key={r} cx="720" cy="252" rx={r} ry={r*.115}/>)}
      </g>
      <g stroke="#faf9ef" strokeWidth="3" strokeLinecap="round" opacity=".75">
        <path d="M114 233h80m18 0h24m816-12h95m-844 82h28m795 12h66m20 0h9M100 344h52m760-79h34"/>
      </g>
      <g fill="none" stroke="#143d43" strokeWidth="3" strokeLinecap="round">
        <path d="M282 60q15-1 23 11q3-14 20-19m10 42q11-1 16 7q3-10 15-13"/>
      </g>
    </svg>
    <div><Mascot size={150} mood="happy"/></div>
  </div>;
}

function ListSample() {
  const [done, setDone] = useState([true,false,false]);
  return <div className="lp-sample">
    <header>금요일 발표 준비 <small>{done.filter(Boolean).length} / 3</small></header>
    {['발표 자료 모으기','발표 연습','팀에 자료 공유하기'].map((title,i)=>
      <button className="lp-row" key={title} aria-pressed={done[i]} onClick={()=>setDone(rows=>rows.map((v,j)=>i===j?!v:v))}>
        <span>{done[i]&&<Icon name="check" size={14}/>}</span>{title}
      </button>)}
  </div>;
}

function TimeSample({assistant=false}: {assistant?:boolean}) {
  const [moved, setMoved] = useState(false);
  return <div className="lp-sample">
    <header>목요일 <small>{assistant ? 'AI 비서' : '시간표'}</small></header>
    <div className="lp-grid">
      {['14:00','15:00','16:00'].map(hour=><div key={hour}>{hour}</div>)}
      <span>팀 회의</span>
      {(assistant || moved) && <span className="lp-rehearsal" style={{transform:moved && assistant?'translateY(var(--slot))':'none'}}>발표 연습</span>}
    </div>
    {assistant ? <div className="lp-conversation">
      <button onClick={()=>setMoved(!moved)}>{moved?'다시 보기':'발표 연습을 4시로 옮겨 줘'} <span aria-hidden="true">{moved?'↺':'↑'}</span></button>
      <p aria-live="polite"><Mascot size={28}/>{moved?'오후 4시로 옮겼어요.':'말풍선을 눌러 일정을 바꿔 보세요.'}</p>
    </div> : <button className="lp-place" onClick={()=>setMoved(!moved)}>{moved?'시간 미정으로 되돌리기':'발표 연습을 오후 3시에 넣기'} <span aria-hidden="true">{moved?'↺':'＋'}</span></button>}
  </div>;
}

export function PlopLanding({onDemo}: {onDemo:()=>void}) {
  return <main className="plop-site">
    <header className="lp-nav">
      <a href="#home" className="lp-logo" aria-label="plop 홈">plop<span>.</span></a>
      <nav aria-label="기능 소개">{story.map(([label],i)=><a href={'#feature-'+i} key={label}>{label}</a>)}</nav>
      <div><a href={mac}>Mac 앱 받기 ↗</a><button onClick={onDemo}>웹에서 써보기</button></div>
    </header>
    <section className="lp-cover" id="home">
      <div className="lp-headline">
        <h1>할 일은 툭,<br/>하루는 가볍게.</h1>
        <p>떠오른 일을 적거나 말해 주세요.<br/>플롭의 AI 비서와 함께 하루를 계획하세요.</p>
        <a href="#feature-0">기능 둘러보기 <span aria-hidden="true">↓</span></a>
      </div>
      <Lake/>
    </section>
    {story.map(([label,first,last,copy],i)=><section className={'lp-chapter lp-scene-'+i} key={label} id={'feature-'+i}>
      <div className="lp-layout">
        <div>
          <div className="lp-index">0{i+1} <i/> {label}</div>
          <h2>{first}<br/>{last}</h2><p>{copy}</p>
          {i<2 ? <a href={'#feature-'+(i+1)}>{story[i+1][0]} 보기 ↓</a> : <button onClick={onDemo}>웹에서 목록과 시간표 써보기 →</button>}
        </div>
        <div className="lp-example" role="group" aria-label={label+' 체험 예시'}>
          {i===0?<ListSample/>:<TimeSample assistant={i===2}/>}
        </div>
      </div>
      {i===2 && <footer><a href={mac}>Mac 앱 받기 ↗</a><a href="/privacy.html">기록과 개인정보</a><a href="https://github.com/vlmbuyd/plop">GitHub ↗</a></footer>}
    </section>)}
  </main>;
}

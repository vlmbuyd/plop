import React, {useEffect, useState} from 'react';
import {copyText} from '../clipboard';
import type {McpInfo} from '../storage';
import {Select} from './Select';

const clients: Record<string,string> = {
  desktop:'Claude Desktop', cursor:'Cursor', gemini:'Gemini CLI', vscode:'VS Code',
  codex:'Codex', code:'Claude Code', other:'기타 로컬 MCP 앱', remote:'웹 AI 연결 안내',
};
const quote = (s:string) => "'" + s.replaceAll("'", "'\\''") + "'";

export function setupText(client:string, info:McpInfo, read:boolean) {
  const args = read ? [...info.args,'--read-only'] : info.args;
  const server = {command:info.command,args,env:info.env};
  const env = Object.entries(info.env).map(([k,v])=>'--env '+k+'='+quote(v));
  const launch = ['--', ...[info.command,...args].map(quote)];
  if (client==='code') return ['claude mcp add --transport stdio --scope user',...env,'plop',...launch].join(' ');
  if (client==='codex') return ['codex mcp add plop',...env,...launch].join(' ');
  return JSON.stringify(client==='vscode' ? {servers:{plop:{type:'stdio',...server}}} : {mcpServers:{plop:server}},null,2);
}

export function McpField() {
  const [info,setInfo] = useState<McpInfo>();
  const [failed,setFailed] = useState(false);
  const [client,setClient] = useState('desktop');
  const [busy,setBusy] = useState(false);
  useEffect(()=>{
    void window.daru?.mcpInfo?.().then(setInfo).catch(()=>setFailed(true));
  },[]);
  if (!window.daru) return <p>Mac 앱에서 로컬 MCP 연결을 설정할 수 있어요.</p>;
  if (!info) return <p>{failed?'연결 정보를 가져오지 못했어요.':'연결 정보를 확인하고 있어요.'}</p>;
  return <div className="mcp">
    <div className="mcp-select"><strong>연결할 AI</strong>
      <Select aria-label="연결할 AI" value={client} disabled={busy} onChange={e=>setClient(e.target.value)}>
        {Object.entries(clients).map(([key,name])=><option key={key} value={key}>{name}</option>)}
      </Select>
    </div>
    {client==='remote' ? <p>현재 Mac의 로컬 MCP만 지원해요. ChatGPT처럼 원격 주소가 필요한 앱에는 연결할 수 없어요.</p>
      : <Connection key={client} {...{info,client,busy,setBusy}}/>}
  </div>;
}

type Mode = 'off'|'read'|'edit';
function Connection({info,client,busy,setBusy}:{info:McpInfo;client:string;busy:boolean;setBusy:(v:boolean)=>void}) {
  const desktop = window.daru!;
  const auto = info.packaged && !!desktop.configureMcp && ['desktop','cursor','gemini','vscode'].includes(client);
  const cli = client==='code' || client==='codex';
  const [mode,setMode] = useState<Mode>();
  const [read,setRead] = useState(true);
  const [message,setMessage] = useState('');
  const value = setupText(client,info,read);
  const desired = read ? 'read' : 'edit';
  useEffect(()=>{
    let live=true;
    if (auto) void desktop.configureMcp!(client,'status').then(r=>{
      if (!live) return;
      setMode(r.mode);
      setRead(r.mode!=='edit');
      setMessage(r.message ?? '');
    }).catch(()=>{if(live)setMessage('등록 상태를 확인하지 못했어요.');});
    return ()=>{live=false;};
  },[auto,client,desktop]);

  async function run(action:Mode|'check'|'copy') {
    setBusy(true);
    setMessage('');
    try {
      if (action==='copy') {
        await copyText(value);
        setMessage(cli?'명령을 복사했어요. 터미널에 붙여넣고 실행하세요.':'설정을 복사했어요. 기존 설정에 plop 항목만 추가하세요.');
      } else if (action==='check') {
        const r=await desktop.checkMcp!(read);
        setMessage(r.ok?'로컬 서버가 응답했어요. 선택한 권한으로 도구 '+r.tools+'개를 쓸 수 있어요.':r.message ?? '서버를 확인하지 못했어요.');
      } else {
        const r=await desktop.configureMcp!(client,action==='off'?'remove':action);
        if (r.mode) setMode(r.mode);
        setMessage(r.message ?? '');
      }
    } catch {setMessage('요청을 처리하지 못했어요. 다시 시도해 주세요.');}
    finally {setBusy(false);}
  }
  return <>
    {mode && <p className="muted">{mode==='off'?'아직 등록하지 않았어요.':mode==='read'?'읽기 전용으로 등록했어요.':'편집 가능으로 등록했어요.'}</p>}
    <div className="mcp-modes" role="group" aria-label="플롭 접근 권한">
      {['읽기 전용','편집 허용'].map((label,i)=><button key={label} type="button" disabled={busy}
        aria-pressed={read===(i===0)} onClick={()=>{setRead(i===0);setMessage('');}}>{label}</button>)}
    </div>
    <p>{read?'일정과 할 일을 조회하고 브리핑을 받을 수 있어요.':'일정을 읽고 추가·수정·완료할 수 있어요. 분류 정리와 개인 기억 조회·추가도 허용해요.'}</p>
    {cli && <p>등록 명령을 터미널에서 실행한 뒤 {client==='codex'?'Codex 설정의 MCP 서버':'Claude Code의 /mcp'}에서 확인하세요.</p>}
    {client==='other' && <p>로컬 MCP(stdio)를 지원하는 앱의 서버 설정에 등록하세요.</p>}
    {!info.packaged && <p>개발용 경로입니다. 설치한 앱에서 다시 복사하세요.</p>}
    <div className="mcp-actions">
      {auto && mode && mode!==desired && <button type="button" disabled={busy} className="primary small" onClick={()=>void run(desired)}>{mode==='off'?clients[client]+'에 연결':'권한 변경'}</button>}
      {auto && mode && mode!=='off' && <button type="button" disabled={busy} className="ghost small" onClick={()=>void run('off')}>연결 해제</button>}
      <button type="button" disabled={busy} className="ghost small" onClick={()=>void run('copy')}>{cli?'명령 복사':'설정 복사'}</button>
      {desktop.checkMcp && <button type="button" disabled={busy} className="ghost small" onClick={()=>void run('check')}>서버 확인</button>}
    </div>
    {message && <p role="status">{message}</p>}
    <details><summary>{cli?'등록 명령 보기':'직접 등록할 설정 보기'}</summary><pre className="code">{value}</pre></details>
    <p className="muted">연결한 AI가 요청한 내용은 해당 AI 서비스로 전달될 수 있어요.</p>
  </>;
}

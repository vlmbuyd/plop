import {PersonaEditor} from './PlopWelcome';
import {usePersona, savePersona} from '../persona';
import {McpField} from './McpField';
import React, {useEffect, useRef, useState} from 'react';
import {Select} from './Select';
import {today, type CategoryColors, type CategoryIcons, type CategoryLabels, type Item} from '../domain';
import {CategorySettings} from './CategorySettings';
import {MemoryField} from './MemoryField';
import {ChatHistory} from './ChatHistory';
import {ModelPicker} from './ModelPicker';
import {Mascot} from './Mascot';
import {Icon} from './Icon';
import {resolveChoice, setChoice, useChoice, useModelOptions} from '../modelChoice';
import {ShortcutSettings} from './ShortcutSettings';
import {GoogleCalendar} from './GoogleCalendar';
import {RemoteCalendar} from './RemoteCalendar';
import {NameField} from './NameField';
import {ReplySettings} from './ReplySettings';
import {MorningSettings} from './RoutinesView';
import {loadDictationPrefs, saveDictationPrefs} from '../useDictation';
import {playDone} from '../sound';
import {rememberUndo} from '../undo';
import type {ClaudeStatus, ModelStatus, Reminders, UpdateStatus} from '../storage';

type ModelProps = {
  status?: ModelStatus;
  busy: boolean;
  message: string;
  onConnect: () => void;
  onDisconnect: () => void;
  onForget: () => void;
};

export type SettingsTab = 'general' | 'account' | 'daru' | 'model' | 'shortcuts' | 'memory' | 'connections' | 'data' | 'updates';
export const SETTINGS_TABS: {id: SettingsTab; label: string; icon: 'sliders' | 'user' | 'chat' | 'spark' | 'keyboard' | 'heart' | 'calendar' | 'database' | 'update'}[] = [
  {id: 'general', label: '일반', icon: 'sliders'},
  {id: 'account', label: '계정', icon: 'user'},
  {id: 'daru', label: '플롭', icon: 'chat'},
  {id: 'model', label: '대화와 받아쓰기', icon: 'spark'},
  {id: 'shortcuts', label: '단축키', icon: 'keyboard'},
  {id: 'memory', label: '기억', icon: 'heart'},
  {id: 'connections', label: '연결', icon: 'calendar'},
  {id: 'data', label: '저장과 백업', icon: 'database'},
  {id: 'updates', label: '업데이트', icon: 'update'},
];

type DaruControls = React.ComponentProps<typeof MorningSettings>;
type Props = DaruControls & {
  items: Item[];
  onSave: (next: Item[]) => Promise<boolean>;
  ready: boolean;
  location: string;
  palette: CategoryColors;
  categoryLabels: CategoryLabels;
  categoryIcons: CategoryIcons;
  onPalette: (palette: CategoryColors, categoryLabels: CategoryLabels, categoryIcons: CategoryIcons) => void;
  model: ModelProps;
  busy: boolean;
  sound: boolean;
  onSound: (on: boolean) => void;
  haptics: boolean;
  onHaptics: (on: boolean) => void;
  tab: SettingsTab;
  onTab: (tab: SettingsTab) => void;
};

export function RemindersField() {
  const desktop = window.daru;
  const [value, setValue] = useState<Reminders>();
  const [testing, setTesting] = useState(false), [testMessage, setTestMessage] = useState('');
  useEffect(() => { void desktop?.getReminders?.().then(setValue).catch(() => {}); }, []);
  if (!desktop || !value) return null;
  const apply = async (next: Reminders) => {
    const saved = await desktop.setReminders(next);
    setValue(saved);
    rememberUndo(async () => {
      const now = await desktop.getReminders();
      if (now.on !== saved.on || now.lead !== saved.lead || now.atStart !== saved.atStart) return 'stale';
      setValue(await desktop.setReminders(value));
    });
  };
  return (
    <div className="reminder-settings">
      <div className="reminder-controls">
      <label className="inline"><input type="checkbox" checked={value.on} onChange={e => void apply({...value, on: e.target.checked})} />시작 전에 알림</label>
      <label className="inline">
        <Select aria-label="알림 시점" value={value.lead} disabled={!value.on} onChange={e => void apply({...value, lead: Number(e.target.value)})}>
          {[5, 10, 15, 30].map(m => <option key={m} value={m}>{m}분 전</option>)}
        </Select>
      </label>
      <label className="inline"><input type="checkbox" checked={value.atStart !== false} disabled={!value.on}
        onChange={e => void apply({...value, atStart: e.target.checked})} />시작할 때도 알림</label>
      </div>
      {value.on && <div className="notice-sample" aria-label="알림 예시">
        <Mascot size={26} /><div><strong>팀 회의</strong><span>{value.lead}분 뒤 시작해요.</span>
          {value.atStart !== false && <small>시작 시각에도 알려 드려요.</small>}</div>
      </div>}
      <p className="muted setting-help">모아에서 가져온 채용 마감은 3일 전과 당일 오전 9시 이후에 알려 드려요.</p>
      {desktop.testReminder && <div className="reminder-test"><button type="button" className="ghost small" disabled={testing} onClick={async () => {
        setTesting(true);setTestMessage('');
        try { setTestMessage(await desktop.testReminder!() ? '테스트 알림을 보냈어요.' : 'Mac 시스템 설정 → 알림에서 plop의 알림을 허용해 주세요.'); }
        catch {setTestMessage('알림을 보내지 못했어요. 다시 시도해 주세요.');}
        finally {setTesting(false);}
      }}>{testing ? '보내는 중…' : '테스트 알림 보내기'}</button><span role="status">{testMessage}</span></div>}
    </div>
  );
}

function ClaudeField() {
  const desktop = window.daru;
  const [status, setStatus] = useState<ClaudeStatus>();
  const [checking, setChecking] = useState(false);
  useEffect(() => { void desktop?.claudeStatus().then(setStatus).catch(() => {}); }, []);
  if (!desktop) return <p className="muted">Mac 앱에서 연결할 수 있어요.</p>;
  return (
    <>
      <p>{!status ? '확인하는 중…' : status.available ? '이 Mac의 Claude Code를 찾았어요' : 'Claude Code를 찾지 못했어요'}</p>
      <p className="muted">터미널에서 <code>claude</code>를 실행해 구독 계정으로 로그인한 뒤 ‘대화와 받아쓰기’에서 Claude를 선택하세요. 플롭은 메시지를 보내기 전에 로그인 방식을 확인하고 계정 정보는 저장하지 않아요.</p>
      <button type="button" className="ghost small" disabled={checking}
        onClick={() => { setChecking(true); void desktop.claudeStatus(true).then(setStatus).finally(() => setChecking(false)); }}>다시 찾기</button>
    </>
  );
}

const updateLabels: Record<UpdateStatus['phase'], string> = {
  disabled: '업데이트를 쓸 수 없어요.',
  idle: '곧 새 버전을 확인해요.',
  checking: '확인하는 중이에요.',
  downloading: '새 버전을 내려받아 확인하는 중이에요.',
  current: '최신 버전이에요.',
  ready: '새 버전을 받아 두었어요. 지금 다시 시작하거나, 플롭을 종료할 때 자동으로 설치돼요.',
  installing: '설치하는 중이에요. 곧 다시 열려요.',
  error: '업데이트하지 못했어요.',
};

function UpdatesField({busy}: {busy: boolean}) {
  const desktop = window.daru;
  const [status, setStatus] = useState<UpdateStatus>();
  useEffect(() => {
    if (!desktop) return;
    let active = true;
    void desktop.updates().then(v => { if (active) setStatus(v); }).catch(() => {});
    const off = desktop.onUpdateStatus?.(v => { if (active) setStatus(v); });
    return () => { active = false; off?.(); };
  }, []);
  if (!desktop) return <p className="muted">웹은 새로 열면 최신 버전을 사용해요.</p>;
  return (
    <div>
      {status && <p>지금 버전 {status.version}{status.nextVersion ? `, 새 버전 ${status.nextVersion}` : ''}</p>}
      {status && <p className={status.phase === 'error' ? 'error-text' : 'muted'} role="status">{status.retryAt
        ? `GitHub 요청 한도에 도달했어요. ${new Date(status.retryAt).toLocaleString('ko-KR', {month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit'})} 이후에 다시 확인할 수 있어요.`
        : [updateLabels[status.phase], status.message].filter(Boolean).join(' ')}</p>}
      <div className="row">
        {status && ['idle', 'current', 'error'].includes(status.phase) &&
          <button type="button" className="ghost small" onClick={() => void desktop.checkUpdates().then(setStatus)}>지금 확인</button>}
        {status?.phase === 'ready' &&
          <button type="button" className="primary small" disabled={busy} onClick={() => void desktop.installUpdate()}>재시작해서 설치</button>}
      </div>
      <p className="muted">사용 중에는 6시간마다 새 버전을 확인해요. 플롭을 열거나 창으로 돌아올 때도 마지막 확인에서 1시간이 지났으면 다시 확인해요. 다운로드가 끝나면 바로 설치하거나 플롭을 종료할 때 설치할 수 있어요.</p>
      <p className="muted">GitHub에서 받은 설치 파일과 서명을 확인해요. 현재 배포본은 Apple 공증을 받기 전이에요.</p>
    </div>
  );
}

function ConnectionService({title, description, icon, children}: {
  title: string; description: string; icon: 'calendar' | 'refresh' | 'chat'; children: React.ReactNode;
}) {
  const [visited, setVisited] = useState(false);
  return <details className="connection-service" onToggle={e => { if (e.currentTarget.open) setVisited(true); }}>
    <summary>
      <span className="service-icon"><Icon name={icon} size={19} /></span>
      <span><strong>{title}</strong><small>{description}</small></span>
      <Icon name="right" size={16} />
    </summary>
    {visited && children}
  </details>;
}

function DefaultModel() {
  const choice = useChoice();
  const {groups, loaded} = useModelOptions();
  const current = resolveChoice(choice, groups, loaded);
  return (
    <div className="setting-row">
      <div>
        <strong>기본 대화 모델</strong>
        <p className="muted">플롭과 대화할 때 사용할 모델을 선택하세요.</p>
      </div>
      <ModelPicker groups={groups} value={current} onChange={setChoice} label="기본 대화 모델" align="right" />
    </div>
  );
}

function DictationSettings({connected}: {connected: boolean}) {
  const [prefs, setPrefs] = useState(loadDictationPrefs);
  const [status, setStatus] = useState<{available: boolean; reason?: string}>();
  useEffect(() => { void window.daru?.dictationStatus?.().then(setStatus).catch(() => {}); }, []);
  const update = (polish: boolean) => {
    const next = {...prefs, polish};
    setPrefs(next);
    saveDictationPrefs(next);
    rememberUndo(() => {
      if (loadDictationPrefs().polish !== polish) return 'stale';
      setPrefs(prefs);
      saveDictationPrefs(prefs);
    });
  };
  return (
    <>
      <div className="setting-row">
        <div>
          <strong>받아쓰기</strong>
          <p className="muted">마이크를 누르거나 ⌘D를 누른 뒤 말해 보세요. 받아쓰는 동안에도 직접 고칠 수 있어요. ⌘Enter로 보내고 Esc로 멈춰요.</p>
          <div className="dictation-sample" aria-label="받아쓰기 예시">
            <Icon name="mic" size={16} /><span>내일 세 시에 팀 회의</span><Icon name="send" size={16} />
          </div>
          {status && !status.available && <p className="error-text">{status.reason}</p>}
        </div>
      </div>
      <div className="setting-row">
        <div>
          <strong>ChatGPT로 다듬기</strong>
          <p className="muted">{connected
            ? '녹음을 ChatGPT에 보내 한 번 더 받아써요. 플롭은 받아쓰기를 마치면 녹음을 지워요.'
            : 'ChatGPT에 로그인하면 말을 끝낸 뒤 ChatGPT 음성 모델로 한 번 더 다듬어요. 지금은 Mac 음성 인식만 써요.'}</p>
        </div>
        <Toggle label="ChatGPT로 다듬기" on={prefs.polish} disabled={!connected} onChange={update} />
      </div>
      <p className="muted small-note">Mac에서 마이크와 음성 인식 권한을 관리해요. 임시 서명 버전은 업데이트 후 Mac이 다시 허용을 요청할 수 있어요.</p>
    </>
  );
}

function Toggle({label, on, onChange, disabled}: {label: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean}) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`switch${on ? ' is-on' : ''}`}
      onClick={() => onChange(!on)}><span /></button>
  );
}

function PersonaSettings() {
  const persona=usePersona();
  const [draft,edit]=useState<string|null>(null);
  const [expanded,expand]=useState(true);
  const [play,replay]=useState(0);
  function commitName() {
    const name=draft?.trim();
    if (name && name!==persona.name) savePersona({...persona,name});
    edit(null);
  }
  return <section className="persona-settings" aria-label="비서 꾸미기">
    <div className="persona-preview">
      <button className="persona-toggle" type="button" aria-expanded={expanded} aria-controls="persona-options"
        onClick={()=>expand(!expanded)}>{expanded?'접기':'꾸미기'} <Icon name="right" size={13}/></button>
      <Mascot key={play} className="greet" size={152}/>
      {draft===null ?
        <button type="button" className="persona-rename" aria-label={persona.name+' 이름 수정'} onClick={()=>edit(persona.name)}>
          <strong>{persona.name}</strong>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 16 17 3l4 4-13 13-5 1zM14 6l4 4"/>
          </svg>
        </button> :
        <div className="persona-name-edit">
          <input autoFocus aria-label="비서의 이름" value={draft} maxLength={16} onFocus={e=>e.target.select()}
            onBlur={commitName} onChange={e=>edit(e.target.value)} onKeyDown={e=>{
              if(e.nativeEvent.isComposing)return;
              if(e.key==='Escape'){e.preventDefault();e.stopPropagation();edit(null);}
              if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}
            }}/>
          <button type="button" aria-label="이름 저장" onMouseDown={e=>e.preventDefault()} onClick={commitName}><Icon name="check" size={16}/></button>
        </div>}
    </div>
    <div id="persona-options" hidden={!expanded}>
      <PersonaEditor value={persona} hideName onChange={next=>{
        if(next.shape!==persona.shape) replay(n=>n+1);
        savePersona(next);
      }}/>
    </div>
  </section>;
}

/** The chat panel edits the same profile and device settings as the full settings page. */
export function DaruSettings({items,onClose,onNavigate}: {items:Item[];onClose?:()=>void;onNavigate?:(tab:SettingsTab)=>void}) {
  const close=useRef<HTMLButtonElement>(null);
  useEffect(()=>{close.current?.focus({preventScroll:true});},[]);
  const content=<>
    <PersonaSettings/>
    <section className="daru-model-setting"><DefaultModel /></section>
    <ReplySettings compact />
    <details className="daru-setting-detail"><summary>플롭이 기억하는 내용</summary><MemoryField items={items} /></details>
    <details className="daru-setting-detail"><summary>다른 AI에서 플롭 사용하기 <small>MCP</small></summary><McpField /></details>
    {onNavigate&&<button type="button" className="ghost small" onClick={()=>onNavigate('account')}>AI 계정 연결 관리</button>}
    <p className="muted small-note">브리핑 시각과 반복 일정은 ‘루틴’에서 바꿀 수 있어요.</p>
  </>;
  if(!onClose)return <div className="daru-controls">{content}</div>;
  return <aside id="daru-preferences" className="daru-controls daru-preferences" aria-label="플롭 설정"
    onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing){e.preventDefault();e.stopPropagation();onClose();}}}>
    <header><h2>플롭 설정</h2><button ref={close} type="button" className="icon-button" onClick={onClose} aria-label="플롭 설정 닫기"><Icon name="close" size={16}/></button></header>
    {content}
  </aside>;
}

export function SettingsView({items, onSave, ready, location, palette, categoryLabels, categoryIcons, onPalette, model, busy, sound, onSound, haptics, onHaptics, tab, onTab, morning, onMorningChange, onMorningOpen}: Props) {
  const desktop = !!window.daru;
  const [manageHistory, setManageHistory] = useState(false);
  const connected = model.status?.connected === true;
  const panelRef = useRef<HTMLDivElement>(null);
  function exportFile() {
    const blob = new Blob([JSON.stringify({schemaVersion: 1, timezone: 'Asia/Seoul', items}, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daru-${today()}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  useEffect(() => { panelRef.current?.scrollTo?.({top: 0}); }, [tab]);

  function tabKeys(e: React.KeyboardEvent) {
    const i = SETTINGS_TABS.findIndex(t => t.id === tab);
    const next = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : -2;
    if (next === -2) return;
    e.preventDefault();
    const t = SETTINGS_TABS[(next + SETTINGS_TABS.length) % SETTINGS_TABS.length];
    onTab(t.id);
    window.requestAnimationFrame(() => document.getElementById(`set-tab-${t.id}`)?.focus());
  }

  const current = SETTINGS_TABS.find(t => t.id === tab)!;
  return (
    <div className="settings">
      <nav className="settings-nav">
        <h1>설정</h1>
        <div role="tablist" aria-orientation="vertical" aria-label="설정 항목" onKeyDown={tabKeys}>
          {SETTINGS_TABS.map(t => (
            <button type="button" key={t.id} id={`set-tab-${t.id}`} role="tab" aria-selected={tab === t.id} aria-controls="set-panel"
              tabIndex={tab === t.id ? 0 : -1} className={tab === t.id ? 'is-on' : ''} onClick={() => onTab(t.id)}>
              <Icon name={t.icon} size={16} /><span>{t.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="settings-panel" id="set-panel" role="tabpanel" aria-labelledby={`set-tab-${tab}`} ref={panelRef} key={tab}>
        <h2 className="settings-title">{current.label}</h2>

        {tab === 'general' && <>
          <section aria-labelledby="set-notify">
            <h3 id="set-notify">알림과 소리</h3>
            <RemindersField />
            <div className="setting-row">
              <div><strong>완료 소리</strong><p className="muted">할 일을 끝내면 맑은 종소리를 내요.</p></div>
              <div className="row">
                <button type="button" className="ghost small" onClick={() => playDone(true)}><Icon name="play" size={13} /><span>들어 보기</span></button>
                <Toggle label="할 일을 끝내면 소리 내기" on={sound} onChange={onSound} />
              </div>
            </div>
            <div className="setting-row">
              <div><strong>트랙패드 햅틱</strong><p className="muted">지원하는 Mac에서 날짜나 시각을 스크롤하거나, 일정을 완료하거나 옮기면 트랙패드가 가볍게 울려요.</p></div>
              <Toggle label="트랙패드 햅틱" on={haptics} onChange={onHaptics} />
            </div>
          </section>
          <CategorySettings items={items} palette={palette} labels={categoryLabels} icons={categoryIcons} onSave={onPalette} onItems={onSave} busy={busy} />
        </>}

        {tab === 'account' && <>
          <section aria-label="내 이름"><NameField /></section><section><h3>나의 plop</h3><p className="muted">비서의 모습과 로그인, 기기 연결을 관리해요.</p><button className="ghost small" onClick={()=>window.dispatchEvent(new Event('plop-account'))}>계정과 비서 설정 열기</button></section>
          <section aria-labelledby="set-chatgpt">
            <h3 id="set-chatgpt">ChatGPT 개인 구독</h3>
            {desktop ? <>
              <div className="account-card">
                <span className={`account-dot${connected ? ' is-on' : ''}`} aria-hidden="true" />
                <div>
                  <strong>{connected ? '로그인됨' : model.status?.pending ? '연결 중…' : '로그인 안 됨'}</strong>
                  <p className="muted">{model.status?.account ?? 'ChatGPT 계정으로 로그인하면 채팅과 받아쓰기에 ChatGPT를 쓸 수 있어요.'}</p>
                </div>
                <button type="button" className={connected ? 'ghost small' : 'primary small'} disabled={model.busy}
                  onClick={connected ? model.onDisconnect : model.onConnect}>{connected ? '로그아웃' : 'ChatGPT로 로그인'}</button>
              </div>
              {!connected && model.status?.account &&
                <button type="button" className="link danger" disabled={model.busy} onClick={model.onForget}>이 Mac에 저장된 계정 정보 삭제</button>}
              {model.status?.persistent === false && <p className="muted">이 기기에서는 앱이 실행 중일 때만 로그인을 유지해요.</p>}
              <p className="muted">대화할 때 선택한 모델에 최근 대화와 관련 일정, 이름, 기억, 루틴, 사용 중인 답변 지침을 보내요. 일정 변경은 채팅에서 되돌릴 수 있어요. 삭제 전에는 확인을 받아요.</p>
            </> : <p className="muted">Mac 앱에서 로그인할 수 있어요.</p>}
            {model.message && <p role="status">{model.message}</p>}
          </section>
          <section aria-labelledby="set-claude">
            <h3 id="set-claude">Claude (Claude Code)</h3>
            <ClaudeField />
          </section>
        </>}

        {tab === 'daru' && <DaruSettings items={items} onNavigate={onTab} />}

        {tab === 'model' && <>
          <section aria-labelledby="set-default-model">
            <h3 id="set-default-model" className="sr-only">기본 모델</h3>
            <DefaultModel />
          </section>
          <section aria-labelledby="set-dictation">
            <h3 id="set-dictation" className="sr-only">받아쓰기</h3>
            {desktop ? <DictationSettings connected={connected} /> : <p className="muted">받아쓰기는 Mac 앱에서 쓸 수 있어요.</p>}
          </section>
        </>}

        {tab === 'shortcuts' && <ShortcutSettings />}

        {tab === 'memory' && (
          <section aria-labelledby="set-memory">
            <h3 id="set-memory" className="memory-head"><Mascot size={26} mood="happy" />플롭이 기억할 내용</h3>
            <MemoryField items={items} />
          </section>
        )}

        {tab === 'data' && <>
          <section aria-labelledby="set-transcript">
            <h3 id="set-transcript">대화 기록</h3>
            <p className="muted">이전에 쓰던 대화의 초안을 불러오거나 대화 기록을 삭제할 수 있어요. 일정은 그대로 남아요.</p>
            <button type="button" className="ghost small" onClick={() => setManageHistory(true)}>대화 기록 관리</button>
            {manageHistory && <ChatHistory onClose={() => setManageHistory(false)} />}
          </section>
          <section aria-labelledby="set-data">
            <h3 id="set-data">저장 위치</h3>
            <p>{desktop ? 'Mac 앱 데이터 파일에 저장해요. 저장할 때마다 직전 기록을 백업해요.' : '이 브라우저에 저장하고 로그인한 계정과 동기화해요. 체험 공간의 기록은 이 브라우저에만 남아요.'}</p>
            <p className="path">{location}</p>
            <p className="muted">일정과 할 일을 파일로 내려받아 보관할 수 있어요.</p>
            <button type="button" className="ghost small" onClick={exportFile} disabled={!ready}>일정 파일 내려받기</button>
          </section>
        </>}

        {tab === 'connections' && <>
          <ConnectionService title="Google 캘린더" icon="calendar" description="Mac에 동기화한 Google 일정 중 필요한 것만 가져와요.">
            <GoogleCalendar items={items} onSave={onSave} />
          </ConnectionService>
          <ConnectionService title="다른 캘린더" icon="refresh" description="캘린더 서비스에서 받은 주소로 일정을 가져와요.">
            <RemoteCalendar items={items} onSave={onSave} />
          </ConnectionService>
          <ConnectionService title="다른 AI 연결 · MCP" icon="chat" description="다른 앱에서 플롭 일정을 확인하고 관리해요.">
            <section aria-label="다른 앱에서 플롭 일정 관리하기">
              <McpField />
            </section>
          </ConnectionService>
        </>}

        {tab === 'updates' && (
          <section aria-labelledby="set-updates">
            <h3 id="set-updates" className="sr-only">앱 업데이트</h3>
            <UpdatesField busy={busy} />
          </section>
        )}
      </div>
    </div>
  );
}

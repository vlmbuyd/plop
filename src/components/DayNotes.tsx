import {PlopRipple, usePlopRipple} from './PlopRipple';
import {useImeEnter} from '../useImeEnter';
import React, {useEffect, useRef, useState} from 'react';
import {colorOf, longDate, type CategoryColors, type Item} from '../domain';
import {Icon} from './Icon';
import {Mascot} from './Mascot';

type Props = {
  date: string;
  items: Item[];
  palette: CategoryColors;
  busy: boolean;
  onAdd: (lines: string[]) => Promise<boolean> | void;
  onToTask: (note: Item) => void;
  onRemove: (note: Item) => void;
  onOpen: (note: Item) => void;
  onAsk: () => void;
};

export function DayNotes({date, items, palette, busy, ...props}: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [drafts, setDrafts] = useState<Record<string,string>>({});
  const text = drafts[date] ?? '';
  function close() {
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }
  useEffect(() => {
    setOpen(false);
    setFresh([]);
    setError('');
  }, [date]);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!panel.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  const [fresh, setFresh] = useState<string[]>([]);
  const [error, setError] = useState('');
  const enter = useImeEnter(() => add([text]));
  const notes = items.filter(x => x.kind === 'note' && x.date === date)
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));

  const ripple = usePlopRipple();
  const saving = useRef(false);
  async function add(raw: string[]) {
    const lines = raw.flatMap(t => t.split('\n')).map(l => l.trim()).filter(Boolean);
    if (!lines.length || busy || saving.current) return;
    saving.current = true;
    setError('');
    try {
      if (await props.onAdd(lines) === false) { setError('저장하지 못했어요. 다시 시도해 주세요.'); return; }
      setFresh(lines); ripple.play();
      setDrafts(current => (current[date] ?? '') === text ? {...current, [date]: ''} : current);
    } catch { setError('저장하지 못했어요. 다시 시도해 주세요.'); }
    finally { saving.current = false; }
  }

  return (
    <>
    <button type="button" className="dn-trigger" ref={trigger} aria-expanded={open} aria-controls={open?'day-records':undefined}
      onClick={()=>setOpen(!open)} aria-label={`이날의 기록 ${notes.length}개`}>
      기록 {notes.length > 0 && <b>{notes.length}</b>}<Icon name="right" size={12}/>
    </button>
    {open && <aside id="day-records" ref={panel} className="day-notes" aria-label="이날의 기록"
      onKeyDown={e=>{if(e.key==='Escape' && !e.nativeEvent.isComposing){e.stopPropagation();close();}}}>
      <header>
        <h2>{longDate(date)} 기록</h2>
        <button type="button" className="icon-button" onClick={close} aria-label="기록 닫기"><Icon name="close" size={15}/></button>
      </header>
      <div className="dn-input plop-drop"><PlopRipple signal={ripple.signal}/>
        <Icon name="plus" size={15} />
        <input autoFocus aria-label="하루 메모 입력" value={text} placeholder="기억할 일이나 결정 사항" autoComplete="off"
          onCompositionStart={enter.onCompositionStart} onCompositionEnd={enter.onCompositionEnd}
          onChange={e => setDrafts({...drafts, [date]: e.target.value})} onKeyDown={enter.onKeyDown}
          onPaste={e => {
            const pasted = e.clipboardData.getData('text');
            if (!pasted.includes('\n')) return;
            e.preventDefault();
            add([text + pasted]);
          }} />
        <button type="button" className="icon-button" aria-label="기록 저장" disabled={!text.trim() || busy} onClick={()=>add([text])}><Icon name="send" size={15}/></button>
      </div>
      {error && <p role="alert">{error}</p>}
      <ul className="notes">
        {notes.map(n => (
          <li key={n.id} className={`note${fresh.includes(n.title) ? ' is-fresh' : ''}`}>
            <i style={{background: colorOf(n, palette)}} aria-hidden="true" />
            <button type="button" className="note-text" aria-label={`${n.title} 수정`} onClick={() => props.onOpen(n)}>{n.title}</button>
            <button type="button" className="icon-button" aria-label={`${n.title} 할 일로 바꾸기`} title="이것만 할 일로" disabled={busy} onClick={() => props.onToTask(n)}>
              <Icon name="check" size={15} />
            </button>
            <button type="button" className="icon-button" aria-label={`${n.title} 지우기`} title="지우기" disabled={busy} onClick={() => props.onRemove(n)}>
              <Icon name="close" size={14} />
            </button>
          </li>
        ))}
        {!notes.length && <li className="notes-empty muted">이 날짜에 저장돼요. 할 일로 바꾸려면 ✓를 누르세요.</li>}
      </ul>
      {notes.length > 0 && <button type="button" className="dn-sort" disabled={busy} onClick={()=>{setOpen(false);props.onAsk();}}>
        <Mascot size={26} mood="happy" />
        <span>
          <strong>기록 {notes.length}개로 계획 세우기</strong>
          <small>플롭이 할 일을 찾아 빈 시간을 제안해요</small>
        </span>
        <Icon name="spark" size={15} />
      </button>}
    </aside>}
    </>
  );
}

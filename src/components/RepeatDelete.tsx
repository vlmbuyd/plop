import React, {useRef, useState} from 'react';
import type {Item} from '../domain';
import {dailyKey, dailyLabels} from '../daily';
import {useModalFocus} from '../useModalFocus';

export function RepeatDelete({item, onCancel, onDelete}: {
  item: Item; onCancel: () => void; onDelete: (scope: 'one' | 'all') => Promise<void>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const key = dailyKey(item);
  useModalFocus(ref, !saving, onCancel);
  async function remove() {
    if (saving) return;
    setSaving(true);
    try { await onDelete(all ? 'all' : 'one'); } finally { setSaving(false); }
  }
  return <div className="backdrop repeat-shade" onClick={e => { if (!saving && e.target === e.currentTarget) onCancel(); }}>
    <div className="repeat-delete" ref={ref} role="dialog" aria-modal="true" aria-labelledby="repeat-title" aria-describedby="repeat-info">
      <h2 id="repeat-title">{all ? '전체 일정을 삭제할까요?' : '어디까지 삭제할까요?'}</h2>
      <strong>{all && key ? dailyLabels[key] : item.title}</strong>
      <p id="repeat-info">{all ? (key ? '이 루틴을 끄고 이전에 완료한 기록까지 모두 삭제해요.' : '이 반복 일정에 속한 모든 날짜의 기록을 삭제해요. 완료한 일정도 포함돼요.')
        : item.date + ' 일정만 삭제하면 다른 날짜의 일정은 그대로 남아요.'}</p>
      <div>
        <button disabled={saving} onClick={onCancel}>취소</button>
        {!all && <button disabled={saving} className="danger" onClick={() => setAll(true)}>전체 삭제</button>}
        <button disabled={saving} className={all ? 'danger' : 'primary'} onClick={remove}>{all ? '모두 삭제할게요' : '이 일정만 삭제'}</button>
      </div>
    </div>
  </div>;
}

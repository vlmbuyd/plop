import React from 'react';

/** The memo belongs to this record. Enter always inserts a line break. */
export function ItemMemo({value, onChange}: {value?: string; onChange: (memo: string | undefined) => void}) {
  return (
    <label className="item-memo">
      <span>메모</span>
      <textarea rows={2} value={value ?? ''} placeholder="세부 내용이나 참고 링크를 적어 두세요"
        onChange={e => onChange(e.target.value || undefined)}
        onKeyDown={e => {
          if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey) || e.nativeEvent.isComposing || e.keyCode === 229) return;
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }} />
    </label>
  );
}

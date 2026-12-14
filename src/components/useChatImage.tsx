import React, {useEffect, useRef, useState} from 'react';

async function prepare(file: File) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error('PNG, JPG, WebP 파일을 선택해 주세요.');
  if (file.size > 20 * 1024 * 1024) throw Error('20MB 이하의 이미지를 선택해 주세요.');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [.93, .8, .65]) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.length <= 4_000_000) return url;
    }
    throw Error('필요한 부분만 잘라서 다시 첨부해 주세요.');
  } finally { bitmap.close(); }
}

export function useChatImage(thread: string, provider: string, disabled: boolean, notice: (msg:string)=>void, insert:(value:string)=>void) {
  const picker = useRef<HTMLInputElement>(null);
  const generation = useRef(0);
  const [pending, setPending] = useState(false);
  const [image, setImage] = useState<string>();
  const model = provider === 'chatgpt' ? 'ChatGPT' : provider === 'claude' ? 'Claude' : '';
  const available = !!window.daru?.readImage;
  const clear = () => { generation.current++; setImage(undefined); setPending(false); };
  useEffect(() => {
    clear();
    return () => { generation.current++; };
  }, [thread, provider]);

  async function work(job:()=>Promise<string>, local = false) {
    if (disabled || pending) return;
    const key = ++generation.current;
    setPending(true);
    try {
      const value = await job();
      if (key !== generation.current) return;
      if (!local) setImage(value);
      else if (!value) notice('읽을 수 있는 글자가 없어요. 더 선명한 사진을 선택해 주세요.');
      else { insert(value); clear(); }
    } catch (error) {
      if (key === generation.current) notice(error instanceof Error && error.name === 'Error' ? error.message : '이미지를 열지 못했어요.');
    } finally { if (key === generation.current) setPending(false); }
  }
  function attach(files:FileList | null) {
    if (!files?.length) return;
    if (files.length > 1) return notice('이미지는 한 번에 한 장씩 첨부해 주세요.');
    const file = files[0]!;
    void work(() => prepare(file));
  }
  const handlers: React.HTMLAttributes<HTMLElement> = available ? {
    onPaste(e) {
      if (e.clipboardData.files.length) { e.preventDefault(); attach(e.clipboardData.files); }
    },
    onDragOver(e) { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); },
    onDrop(e) { if (e.dataTransfer.files.length) { e.preventDefault(); e.stopPropagation(); attach(e.dataTransfer.files); } },
  } : {};
  return {image, pending, clear, handlers, canSend: !!model,
    button: available && <>
      <input hidden type="file" accept="image/png,image/jpeg,image/webp" ref={picker}
        onChange={e => { attach(e.currentTarget.files); e.currentTarget.value = ''; }} />
      <button type="button" className="mic" aria-label="이미지 첨부" title="이미지 첨부 · 붙여넣기 또는 끌어놓기"
        disabled={disabled || pending} onClick={() => picker.current?.click()}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.6"/><path d="m4 18 5-5 3 3 5-6 4 5"/>
        </svg>
      </button>
    </>,
    preview: (pending || image) && <div className="chat-image" role="group" aria-label="첨부 이미지">
      {image && <img src={image} alt="보낼 이미지 미리보기"/>}
      <div><span role="status">{pending ? '이미지를 읽고 있어요…' : model ? '보내면 ' + model + '에 이미지가 전송돼요.' : 'Mac에서 글자를 읽어 입력창에 넣어요.'}</span>
      {image && <button className="link" type="button" disabled={disabled || pending}
        onClick={() => void work(() => window.daru!.readImage!(image), true)}>Mac에서 글자만 추출</button>}</div>
      <button className="link" type="button" aria-label="이미지 제거" disabled={disabled && !pending} onClick={clear}>×</button>
    </div>};
}

"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { useModal } from "@/lib/use-modal";
import { compressImage, makeThumbnail } from "@/lib/image";
import { GALLERY_BUCKET, GALLERY_CATEGORIES, type GalleryItem } from "@/lib/gallery";
import { MEMBERS, getKoreaDateString } from "@/lib/timeline";

type Picked = { file: File; url: string };
const MAX_FILES = 20;
const MAX_BYTES = 15 * 1024 * 1024;

function friendly(error: unknown) {
  const message = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "알 수 없는 오류";
  if (/row-level security|policy|permission|not authorized/i.test(message)) return `권한이 없어요. 관리자 계정으로 로그인했는지, Supabase 정책을 확인해 주세요. (${message})`;
  return message;
}

// 갤러리 사진 추가/수정. 사진은 자동으로 줄여서(본 사진 1600px + 목록용 작은 사진 480px) 저장해요.
export function GalleryEditor({ item, categories, onClose, onSaved }: { item?: GalleryItem; categories: string[]; onClose: () => void; onSaved: () => void }) {
  const { sessionEmail } = useStore();
  const [picked, setPicked] = useState<Picked[]>([]);
  const [date, setDate] = useState(item?.date ?? getKoreaDateString());
  const [category, setCategory] = useState(item?.category ?? GALLERY_CATEGORIES[0]);
  const [member, setMember] = useState(item?.member ?? "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [pinned, setPinned] = useState(item?.pinned ?? false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const urls = useRef<string[]>([]);
  useModal(true, onClose);
  useEffect(() => () => { urls.current.forEach((url) => URL.revokeObjectURL(url)); }, []);

  const pick = (list: FileList | null) => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    const files = Array.from(list ?? []).slice(0, item ? 1 : MAX_FILES);
    const next = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    urls.current = next.map((entry) => entry.url);
    setPicked(next);
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) { setError("Supabase 설정을 확인해 주세요."); return; }
    if (!sessionEmail) { setError("관리자 로그인이 필요해요."); return; }
    if (!item && picked.length === 0) { setError("사진을 선택해 주세요."); return; }
    for (const { file } of picked) {
      if (!file.type.startsWith("image/")) { setError(`${file.name}: 이미지 파일만 올릴 수 있어요.`); return; }
      if (file.size > MAX_BYTES) { setError(`${file.name}: 15MB 이하로 올려 주세요.`); return; }
    }
    setBusy(true);
    setError("");
    const uploadedKeys: string[] = [];
    try {
      const uploaded: { imageUrl: string; imageKey: string; thumbUrl: string | null; thumbKey: string | null }[] = [];
      for (let i = 0; i < picked.length; i += 1) {
        setProgress(`${i + 1}/${picked.length} 올리는 중…`);
        const original = picked[i].file;
        const main = await compressImage(original);
        const thumb = await makeThumbnail(original);
        const stamp = `${Date.now()}-${i}`;
        const safe = main.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const imageKey = `gallery/${stamp}-${safe}`;
        const up = await supabase.storage.from(GALLERY_BUCKET).upload(imageKey, main, { upsert: false, contentType: main.type });
        if (up.error) throw up.error;
        uploadedKeys.push(imageKey);
        let thumbKey: string | null = null;
        let thumbUrl: string | null = null;
        if (thumb) {
          thumbKey = `gallery/thumbs/${stamp}.webp`;
          const upThumb = await supabase.storage.from(GALLERY_BUCKET).upload(thumbKey, thumb, { upsert: false, contentType: "image/webp" });
          if (upThumb.error) throw upThumb.error;
          uploadedKeys.push(thumbKey);
          thumbUrl = supabase.storage.from(GALLERY_BUCKET).getPublicUrl(thumbKey).data.publicUrl;
        }
        uploaded.push({ imageKey, imageUrl: supabase.storage.from(GALLERY_BUCKET).getPublicUrl(imageKey).data.publicUrl, thumbKey, thumbUrl });
      }
      setProgress("저장 중…");
      const fields = { date, category, member: member || null, title: title.trim() || null, description: description.trim() || null, pinned };
      if (item) {
        const patch: Record<string, unknown> = { ...fields };
        if (uploaded[0]) Object.assign(patch, { image_url: uploaded[0].imageUrl, image_key: uploaded[0].imageKey, thumb_url: uploaded[0].thumbUrl, thumb_key: uploaded[0].thumbKey });
        const { data, error: updateError } = await supabase.from("gallery").update(patch).eq("id", item.id).select("id");
        if (updateError) throw updateError;
        if (!data || data.length === 0) throw new Error("수정된 사진이 없어요. 수정 권한(RLS 정책)을 확인해 주세요.");
        if (uploaded[0]) {
          const oldKeys = [item.imageKey, item.thumbKey].filter((key): key is string => Boolean(key));
          if (oldKeys.length) await supabase.storage.from(GALLERY_BUCKET).remove(oldKeys); // 교체한 사진의 예전 파일 정리
        }
      } else {
        const { error: insertError } = await supabase.from("gallery").insert(
          uploaded.map((entry) => ({ ...fields, image_url: entry.imageUrl, image_key: entry.imageKey, thumb_url: entry.thumbUrl, thumb_key: entry.thumbKey })),
        );
        if (insertError) throw insertError;
      }
      onSaved();
      onClose();
    } catch (err) {
      if (uploadedKeys.length) await supabase.storage.from(GALLERY_BUCKET).remove(uploadedKeys); // 실패하면 올린 파일을 되돌려요
      console.error("갤러리 저장 오류:", err);
      setError(friendly(err));
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  const categoryList = Array.from(new Set([...GALLERY_CATEGORIES, ...categories]));
  return (
    <div className="overlay" role="presentation">
      <form className="modal modal-wide gp" role="dialog" aria-modal="true" aria-label={item ? "갤러리 사진 수정" : "갤러리 사진 추가"} onSubmit={submit}>
        <h2>{item ? "갤러리 사진 수정" : "갤러리 사진 추가"}</h2>
        <p className="hint">사진은 자동으로 줄여서 저장돼요. 용량 걱정은 안 하셔도 돼요.</p>
        <label className="field">{item ? "사진 교체 (선택)" : `사진 선택 (한 번에 최대 ${MAX_FILES}장)`}
          <input type="file" accept="image/*" multiple={!item} onChange={(e) => pick(e.target.files)} />
        </label>
        {(picked.length > 0 || item) && (
          <div className="up-list">
            {picked.map((entry) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={entry.url} src={entry.url} alt={entry.file.name} />
            ))}
            {picked.length === 0 && item && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.thumbUrl || item.imageUrl} alt="현재 사진" referrerPolicy="no-referrer" />
            )}
          </div>
        )}
        <div className="field-row">
          <label className="field">날짜
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="field">분류
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {categoryList.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="field">멤버
            <select value={member} onChange={(e) => setMember(e.target.value)}>
              <option value="">단체 / 해당 없음</option>
              {MEMBERS.map((entry) => <option key={entry.slug} value={entry.name}>{entry.name}</option>)}
            </select>
          </label>
        </div>
        <label className="field">제목 (선택{picked.length > 1 ? ", 모든 사진에 같이 적용돼요" : ""})
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 신년 방송 캡처" />
        </label>
        <label className="field">설명 (선택)
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <div className="check-row"><label><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> 상단 고정</label></div>
        {error && <p className="alert" role="alert">{error}</p>}
        <div className="modal-actions">
          {progress && <span className="m" style={{ marginRight: "auto" }}>{progress}</span>}
          <button type="button" className="btn" onClick={onClose} disabled={busy}>취소</button>
          <button type="submit" className="btn btn-p" disabled={busy}>{busy ? "처리 중…" : item ? "저장" : `${picked.length || ""}장 추가`}</button>
        </div>
      </form>
    </div>
  );
}

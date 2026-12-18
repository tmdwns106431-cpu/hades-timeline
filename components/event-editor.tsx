"use client";

import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { useModal } from "@/lib/use-modal";

export function EventEditor() {
  const { editorOpen, setEditorOpen, editingId, form, setForm, photoFile, setPhotoFile, saving, saveEvent, categories } = useStore();
  useModal(editorOpen, () => setEditorOpen(false));
  const preview = useMemo(() => (photoFile ? URL.createObjectURL(photoFile) : form.imageUrl.trim()), [photoFile, form.imageUrl]);
  if (!editorOpen) return null;
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  return (
    <div className="overlay" role="presentation">
      <form className="modal modal-wide gp" role="dialog" aria-modal="true" aria-label={editingId === null ? "새 기록 추가" : "기록 수정"} onSubmit={saveEvent}>
        <h2>{editingId === null ? (form.category === "일정" ? "새 일정 추가" : "새 기록 추가") : "기록 수정"}</h2>
        <p className="hint">미래 날짜로 저장하면 홈의 ‘다가오는 일정’에 나타나요.</p>
        <div className="field-row">
          <label className="field">날짜
            <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} required />
          </label>
          <label className="field">시간 (선택)
            <input type="time" value={form.time} onChange={(e) => set("time", e.target.value)} />
          </label>
        </div>
        <label className="field">제목
          <input value={form.title} onChange={(e) => set("title", e.target.value)} required autoFocus placeholder="예: 미니앨범 발매" />
        </label>
        <label className="field">설명
          <textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} />
        </label>
        <div className="field-row">
          <label className="field">카테고리
            <select value={form.category} onChange={(e) => set("category", e.target.value)}>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="field">활동 유형 (선택)
            <input value={form.activityType} onChange={(e) => set("activityType", e.target.value)} />
          </label>
        </div>
        <label className="field">사진 업로드 (선택)
          <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} />
          {photoFile && <small>선택한 파일: {photoFile.name}</small>}
        </label>
        <label className="field">또는 이미지 주소 (선택)
          <input value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://..." />
        </label>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="editor-preview" src={preview} alt="선택한 사진 미리보기" />
        )}
        <label className="field">YouTube 주소 (선택)
          <input value={form.youtubeUrl} onChange={(e) => set("youtubeUrl", e.target.value)} placeholder="https://youtu.be/..." />
        </label>
        <div className="check-row">
          <label><input type="checkbox" checked={form.important} onChange={(e) => set("important", e.target.checked)} /> 중요 기록</label>
          <label><input type="checkbox" checked={form.pinned} onChange={(e) => set("pinned", e.target.checked)} /> 상단 고정</label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={() => setEditorOpen(false)}>취소</button>
          <button type="submit" className="btn btn-p" disabled={saving}>{saving ? "저장 중…" : "저장"}</button>
        </div>
      </form>
    </div>
  );
}

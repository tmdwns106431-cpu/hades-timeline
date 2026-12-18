"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useModal } from "@/lib/use-modal";
import { formatDuration, type SoopVod } from "@/lib/soop";
import { MEMBERS, formatDate } from "@/lib/timeline";

// 관리자 전용: 멤버 방송국의 다시보기 중 타임라인에 남길 것만 골라서 기록으로 추가해요.
// (기존 timeline 테이블에 그대로 저장하고, 새 칼럼은 쓰지 않아요)
export function SoopImport({ onClose }: { onClose: () => void }) {
  const { events, importEvents } = useStore();
  const [slug, setSlug] = useState(MEMBERS[0].slug);
  const [items, setItems] = useState<SoopVod[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const member = MEMBERS.find((item) => item.slug === slug) ?? MEMBERS[0];
  useModal(true, onClose);

  useEffect(() => {
    let active = true;
    fetch(`/api/soop-vods?id=${encodeURIComponent(member.soopId)}&page=${page}`)
      .then((response) => { if (!response.ok) throw new Error("fail"); return response.json() as Promise<{ vods: SoopVod[]; hasMore: boolean }>; })
      .then((data) => {
        if (!active) return;
        setItems((prev) => (page === 1 ? data.vods : [...prev, ...data.vods]));
        setHasMore(Boolean(data.hasMore));
        setState("ready");
      })
      .catch(() => { if (active) setState("error"); });
    return () => { active = false; };
  }, [member.soopId, page]);

  const existing = useMemo(() => events.map((event) => event.description ?? "").join("\n"), [events]);
  const isAdded = (vod: SoopVod) => existing.includes(`/player/${vod.id}`);
  const selectable = items.filter((vod) => !isAdded(vod));

  const switchMember = (next: string) => { setSlug(next); setPage(1); setItems([]); setPicked(new Set()); setState("loading"); };
  const toggle = (id: number) => setPicked((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  async function add() {
    const chosen = items.filter((vod) => picked.has(vod.id) && !isAdded(vod));
    if (!chosen.length) return;
    setSaving(true);
    const ok = await importEvents(
      chosen.map((vod) => ({
        date: vod.date,
        title: vod.title,
        description: `${member.name} 방송 다시보기\n${vod.url}`,
        imageUrl: vod.thumb || null,
        category: "방송",
        activityType: "SOOP 다시보기",
        important: false,
        pinned: false,
      })),
    );
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <div className="overlay" role="presentation">
      <div className="modal modal-wide gp" role="dialog" aria-modal="true" aria-label="SOOP 다시보기 가져오기">
        <h2>SOOP 다시보기 가져오기</h2>
        <p className="hint">타임라인에 남기고 싶은 방송만 골라서 추가하세요. 모든 방송을 넣을 필요는 없어요.</p>
        <div className="chips" role="group" aria-label="멤버">
          {MEMBERS.map((item) => (
            <button key={item.slug} type="button" className={`chip chip-sm${slug === item.slug ? " on" : ""}`} onClick={() => switchMember(item.slug)}>{item.name}</button>
          ))}
        </div>
        <div className="imp-list">
          {state === "error" && <p className="alert" role="alert">다시보기를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>}
          {items.map((vod) => {
            const added = isAdded(vod);
            return (
              <label key={vod.id} className={`imp-row${added ? " done" : ""}`}>
                <input type="checkbox" disabled={added} checked={picked.has(vod.id)} onChange={() => toggle(vod.id)} />
                {vod.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={vod.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" />
                ) : <span className="imp-noimg" />}
                <span className="imp-text"><b>{vod.title}</b><small className="m">{formatDate(vod.date)}{vod.duration ? ` · ${formatDuration(vod.duration)}` : ""}</small></span>
                {added && <em className="badge">추가됨</em>}
              </label>
            );
          })}
          {state === "loading" && <p className="m">불러오는 중…</p>}
          {state === "ready" && hasMore && <button type="button" className="btn btn-sm" onClick={() => { setState("loading"); setPage((value) => value + 1); }}>더 불러오기</button>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={() => setPicked(new Set(selectable.map((vod) => vod.id)))}>새 항목 모두 선택</button>
          <button type="button" className="btn" onClick={onClose}>닫기</button>
          <button type="button" className="btn btn-p" disabled={saving || picked.size === 0} onClick={() => void add()}>{saving ? "추가 중…" : `선택한 ${picked.size}개 추가`}</button>
        </div>
      </div>
    </div>
  );
}

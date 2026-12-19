"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { useModal } from "@/lib/use-modal";
import { GalleryEditor } from "@/components/gallery-editor";
import { MemberAvatar } from "@/components/member-avatar";
import { GALLERY_BUCKET, GALLERY_CATEGORIES, GALLERY_PAGE_SIZE, isMissingTable, toGalleryItem, type GalleryItem, type GalleryRow } from "@/lib/gallery";
import { MEMBERS, formatDate } from "@/lib/timeline";

type Query = { category: string; member: string; sort: string; q: string; offset: number };

async function fetchGallery(opts: Query): Promise<{ items: GalleryItem[]; total: number; error: string; missing: boolean }> {
  if (!supabase) return { items: [], total: 0, error: "Supabase 환경변수가 설정되지 않았어요.", missing: false };
  let query = supabase.from("gallery").select("*", { count: "exact" });
  if (opts.category !== "전체") query = query.eq("category", opts.category);
  if (opts.member) query = query.eq("member", opts.member);
  if (opts.q) {
    const safe = opts.q.replace(/[%,()\\*]/g, " ");
    query = query.or(`title.ilike.%${safe}%,description.ilike.%${safe}%`);
  }
  const asc = opts.sort === "oldest";
  const { data, count, error } = await query
    .order("pinned", { ascending: false })
    .order("date", { ascending: asc })
    .order("id", { ascending: asc })
    .range(opts.offset, opts.offset + GALLERY_PAGE_SIZE - 1);
  if (error) return { items: [], total: 0, error: error.message, missing: isMissingTable(error) };
  const rows = ((data ?? []) as GalleryRow[]).map(toGalleryItem);
  // 전체 개수를 받지 못해도 "더 보기"가 동작하도록 안전하게 계산해요
  const total = count ?? opts.offset + rows.length + (rows.length === GALLERY_PAGE_SIZE ? 1 : 0);
  return { items: rows, total, error: "", missing: false };
}

function Lightbox({ items, index, onIndex, onClose }: { items: GalleryItem[]; index: number; onIndex: (value: number) => void; onClose: () => void }) {
  useModal(true, onClose);
  const item = items[index];
  const go = (delta: number) => onIndex((index + delta + items.length) % items.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
  return (
    <div className="overlay lb" role="presentation" onClick={onClose}>
      <div className="lb-body" role="dialog" aria-modal="true" aria-label="사진 크게 보기" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.imageUrl} alt={item.title ?? "갤러리 사진"} referrerPolicy="no-referrer" />
        <div className="lb-cap">
          <b>{item.title ?? item.category}</b>
          <span className="m">{formatDate(item.date)} · {item.category}{item.member ? ` · ${item.member}` : ""}</span>
          {item.description && <p>{item.description}</p>}
        </div>
        {items.length > 1 && (
          <>
            <button type="button" className="lb-nav lb-prev" onClick={() => go(-1)} aria-label="이전 사진">‹</button>
            <button type="button" className="lb-nav lb-next" onClick={() => go(1)} aria-label="다음 사진">›</button>
          </>
        )}
        <button type="button" className="lb-close" onClick={onClose} aria-label="닫기">×</button>
      </div>
    </div>
  );
}

export function GalleryView() {
  const { adminMode, sessionEmail } = useStore();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("전체");
  const [member, setMember] = useState("");
  const [sort, setSort] = useState("latest");
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState("");
  const [reload, setReload] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [editor, setEditor] = useState<{ item?: GalleryItem } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setApplied((prev) => { const next = q.trim(); if (next !== prev) setLoading(true); return next; }), 300);
    return () => window.clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let active = true;
    void fetchGallery({ category, member, sort, q: applied, offset: 0 }).then((result) => {
      if (!active) return;
      setItems(result.items);
      setTotal(result.total);
      setMissing(result.missing);
      setError(result.missing ? "" : result.error);
      setLoading(false);
    });
    return () => { active = false; };
  }, [category, member, sort, applied, reload]);

  const change = (apply: () => void) => { setLoading(true); apply(); };

  async function more() {
    setLoading(true);
    const result = await fetchGallery({ category, member, sort, q: applied, offset: items.length });
    setItems((prev) => [...prev, ...result.items.filter((entry) => !prev.some((p) => p.id === entry.id))]);
    setLoading(false);
  }

  async function remove(item: GalleryItem) {
    if (!supabase || !sessionEmail) return;
    if (!window.confirm(`'${item.title ?? item.category}' 사진을 삭제할까요?`)) return;
    const { error: deleteError } = await supabase.from("gallery").delete().eq("id", item.id);
    if (deleteError) { setError(`삭제에 실패했어요: ${deleteError.message}`); return; }
    const keys = [item.imageKey, item.thumbKey].filter((key): key is string => Boolean(key));
    if (keys.length) await supabase.storage.from(GALLERY_BUCKET).remove(keys);
    setReload((value) => value + 1);
  }

  async function togglePin(item: GalleryItem) {
    if (!supabase || !sessionEmail) return;
    const { error: updateError } = await supabase.from("gallery").update({ pinned: !item.pinned }).eq("id", item.id);
    if (updateError) setError(`변경에 실패했어요: ${updateError.message}`);
    else setReload((value) => value + 1);
  }

  const categories = Array.from(new Set(["전체", ...GALLERY_CATEGORIES, ...items.map((item) => item.category)]));

  return (
    <div>
      <section className="page-head">
        <p className="eyebrow o">GALLERY</p>
        <h1 className="ttl o">갤러리</h1>
        <p className="m">방송 캡처와 공식 이미지를 모아둔 곳이에요.</p>
      </section>

      {!missing && (
        <div className="cmd gp gal-cmd">
          <div className="cmd-main">
            <label className="search-box">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
              <input type="search" aria-label="사진 검색" placeholder="제목, 설명 검색" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <div className="member-filter" role="group" aria-label="멤버">
              {MEMBERS.map((entry) => (
                <button key={entry.slug} type="button" aria-pressed={member === entry.name} aria-label={entry.name} title={entry.name} className={member === entry.name ? "on" : ""} onClick={() => change(() => setMember(member === entry.name ? "" : entry.name))}>
                  <MemberAvatar member={entry} size={34} dim={Boolean(member) && member !== entry.name} />
                </button>
              ))}
            </div>
            <div className="cmd-right">
              <select className="sel" aria-label="정렬" value={sort} onChange={(e) => change(() => setSort(e.target.value))}>
                <option value="latest">최신순</option>
                <option value="oldest">오래된순</option>
              </select>
              {adminMode && <button type="button" className="btn btn-p" onClick={() => setEditor({})}>+ 사진 추가</button>}
            </div>
          </div>
          <div className="tabs" role="tablist" aria-label="분류">
            {categories.map((name) => (
              <button key={name} type="button" role="tab" aria-selected={category === name} className={category === name ? "on" : ""} onClick={() => change(() => setCategory(name))}>{name}</button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="alert" role="alert">{error}</p>}

      {missing && (
        <div className="gp empty">
          <p>갤러리가 아직 준비되지 않았어요.</p>
          {adminMode && <p className="m">Supabase SQL Editor에서 <code>supabase/gallery.sql</code> 파일의 내용을 한 번 실행하면 사용할 수 있어요.</p>}
        </div>
      )}

      {!missing && (
        <>
          <p className="count m">{loading && items.length === 0 ? "불러오는 중…" : `사진 ${total}장`}</p>
          <div className="gal-grid">
            {items.map((item, index) => (
              <figure key={item.id} className="gal-item" style={{ "--c": MEMBERS.find((entry) => entry.name === item.member)?.color ?? "#ead7a4" } as CSSProperties}>
                <button type="button" onClick={() => setOpen(index)} aria-label={`${item.title ?? item.category} 크게 보기`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.thumbUrl || item.imageUrl} alt={item.title ?? "갤러리 사진"} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                  {item.pinned && <em className="gal-pin">고정</em>}
                </button>
                <figcaption>
                  <b>{item.title ?? item.category}</b>
                  <span className="m">{formatDate(item.date)}{item.member ? ` · ${item.member}` : ""}</span>
                </figcaption>
                {adminMode && (
                  <div className="admin-row">
                    <button type="button" className="chip-btn" onClick={() => void togglePin(item)}>{item.pinned ? "고정 해제" : "고정"}</button>
                    <button type="button" className="chip-btn" onClick={() => setEditor({ item })}>수정</button>
                    <button type="button" className="chip-btn chip-danger" onClick={() => void remove(item)}>삭제</button>
                  </div>
                )}
              </figure>
            ))}
          </div>
          {!loading && items.length === 0 && !error && (
            <p className="empty gp">{category !== "전체" || member || applied ? "조건에 맞는 사진이 없어요." : "아직 등록된 사진이 없어요."}</p>
          )}
          {items.length < total && (
            <button type="button" className="btn more" disabled={loading} onClick={() => void more()}>{loading ? "불러오는 중…" : `사진 더 보기 (${total - items.length}장 남음)`}</button>
          )}
        </>
      )}

      {open !== null && items[open] && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
      {editor && <GalleryEditor item={editor.item} categories={categories.filter((name) => name !== "전체")} onClose={() => setEditor(null)} onSaved={() => setReload((value) => value + 1)} />}
    </div>
  );
}

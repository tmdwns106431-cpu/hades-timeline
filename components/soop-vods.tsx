"use client";

import { useEffect, useState } from "react";
import { formatDuration, type SoopVod } from "@/lib/soop";
import { formatDate, type Member } from "@/lib/timeline";

// 멤버 방송국의 지난 방송(다시보기) 목록. 데이터베이스에 저장하지 않고 SOOP에서 바로 읽어 와요.
export function SoopVods({ member }: { member: Member }) {
  const [items, setItems] = useState<SoopVod[]>([]);
  const [page, setPage] = useState(1);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [hasMore, setHasMore] = useState(false);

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

  return (
    <section className="vods">
      <h2 className="month o">다시보기 <span className="m">SOOP</span></h2>
      {state === "error" && (
        <p className="empty gp">
          다시보기를 불러오지 못했어요. <a className="more-link" href={member.soopUrl} target="_blank" rel="noreferrer">SOOP 방송국에서 직접 보기 →</a>
        </p>
      )}
      <div className="vod-grid">
        {items.map((vod) => (
          <a key={vod.id} className="vod" href={vod.url} target="_blank" rel="noreferrer">
            <span className="vod-thumb">
              {vod.thumb && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={vod.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              )}
              {vod.duration > 0 && <em>{formatDuration(vod.duration)}</em>}
            </span>
            <b>{vod.title}</b>
            <small className="m">{formatDate(vod.date)}</small>
          </a>
        ))}
      </div>
      {state === "loading" && <p className="m count">불러오는 중…</p>}
      {state === "ready" && items.length === 0 && <p className="empty gp">공개된 다시보기가 없어요.</p>}
      {state === "ready" && hasMore && (
        <button type="button" className="btn more" onClick={() => { setState("loading"); setPage((value) => value + 1); }}>다시보기 더 보기</button>
      )}
    </section>
  );
}

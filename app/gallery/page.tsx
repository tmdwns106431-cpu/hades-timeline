"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { useModal } from "@/lib/use-modal";
import { formatDate, youtubeId } from "@/lib/timeline";

export default function GalleryPage() {
  const { events, loading } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  useModal(open !== null, () => setOpen(null));

  // 타임라인 기록에 올린 사진(없으면 YouTube 썸네일)을 모아요. 보여줄 이미지 주소가 실제로 있는 기록만 사용해요.
  const items = events
    .map((event) => {
      const video = youtubeId(event.youtubeUrl);
      const src = event.imageUrl || (video ? `https://i.ytimg.com/vi/${video}/hqdefault.jpg` : "");
      return { event, src, isVideo: !event.imageUrl && Boolean(video) };
    })
    .filter((item) => item.src);

  return (
    <div>
      <section className="page-head">
        <p className="eyebrow o">GALLERY</p>
        <h1 className="ttl o">갤러리</h1>
        <p className="m">타임라인에 올린 사진과 영상을 모아 봤어요.</p>
      </section>
      <div className="gal-grid">
        {items.map(({ event, src, isVideo }) => (
          <figure key={event.id} className="gal-item">
            <button type="button" onClick={() => setOpen(src)} aria-label={`${event.title} 크게 보기`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={event.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              {isVideo && <span className="play">▶</span>}
            </button>
            <figcaption><b>{event.title}</b><span className="m">{formatDate(event.date)}</span></figcaption>
          </figure>
        ))}
      </div>
      {!loading && items.length === 0 && <p className="empty gp">아직 사진이나 영상이 있는 기록이 없어요.</p>}
      {open && (
        <div className="overlay" role="presentation" onClick={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lightbox" src={open} alt="" referrerPolicy="no-referrer" />
        </div>
      )}
    </div>
  );
}

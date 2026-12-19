"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { GROUP_COLOR, daysUntil, formatDate, formatTime, getKoreaDateString, getMembers, youtubeId, type TimelineEvent } from "@/lib/timeline";
import { GroupAvatars, MemberAvatar } from "@/components/member-avatar";

// 설명 속 주소(https://...)를 눌러서 열 수 있는 링크로 바꿔요. SOOP 다시보기 주소는 "다시보기 ▶"로 보여줘요.
function linkify(text: string): ReactNode[] {
  return text.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
    if (!/^https?:\/\//.test(part)) return part;
    const label = /sooplive\.(com|co\.kr)\/player\//.test(part) ? "다시보기 ▶" : part.replace(/^https?:\/\/(www\.)?/, "").slice(0, 38);
    return <a key={index} className="inline-link" href={part} target="_blank" rel="noopener noreferrer">{label}</a>;
  });
}

export function EventCard({ event, compact = false }: { event: TimelineEvent; compact?: boolean }) {
  const { adminMode, openEdit, deleteEvent, toggleFlag } = useStore();
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const members = getMembers(event);
  const color = members[0]?.color ?? GROUP_COLOR;
  const until = daysUntil(event.date, getKoreaDateString());
  const videoId = youtubeId(event.youtubeUrl);
  const longText = (event.description ?? "").length > 110;

  async function copyLink() {
    const url = `${window.location.origin}/timeline#e-${event.id}`;
    try { await navigator.clipboard.writeText(url); } catch { window.prompt("이 주소를 복사하세요", url); return; }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <article id={`e-${event.id}`} className={`card${event.important ? " card-important" : ""}${until > 0 ? " card-upcoming" : ""}`} style={{ "--c": color } as CSSProperties}>
      <div className="card-top">
        {members.length === 1 ? <MemberAvatar member={members[0]} size={36} /> : members.length > 1 ? (
          <span className="av-stack">{members.map((item) => <MemberAvatar key={item.slug} member={item} size={28} />)}</span>
        ) : <GroupAvatars size={26} />}
        <span className="tag">
          {formatDate(event.date)}{event.time ? ` ${formatTime(event.time)}` : ""} · {members.length ? members.map((item) => item.name).join("·") : "HADES"} · {event.category}
        </span>
        {until > 0 && <span className="badge badge-live">예정 D-{until}</span>}
        {until === 0 && <span className="badge badge-live">오늘</span>}
        {until < 0 && until >= -7 && <span className="badge badge-new">NEW</span>}
        {event.pinned && <span className="badge">고정</span>}
        {event.important && <span className="badge badge-gold">중요</span>}
        {!compact && (
          <button type="button" className="icon-btn" onClick={() => void copyLink()} aria-label="이 기록 링크 복사" title="링크 복사">
            {copied ? "복사됨" : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
            )}
          </button>
        )}
      </div>
      <h3>{event.title}</h3>
      {event.description && !compact && (
        <>
          <p className={expanded ? "" : "clamp"}>{linkify(event.description)}</p>
          {longText && (
            <button type="button" className="link-btn" onClick={() => setExpanded((value) => !value)}>
              {expanded ? "접기" : "더 보기"}
            </button>
          )}
        </>
      )}
      {event.imageUrl && !compact && (
        // 관리자가 입력한 임의의 외부 주소도 쓸 수 있도록 일반 img를 사용합니다.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="card-img" src={event.imageUrl} alt={event.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      )}
      {videoId && !compact && (
        <div className="video">
          {playing ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
              title={event.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <button type="button" className="video-thumb" onClick={() => setPlaying(true)} aria-label={`${event.title} 영상 재생`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" />
              <span className="play">▶</span>
            </button>
          )}
        </div>
      )}
      {adminMode && (
        <div className="admin-row">
          <button type="button" className="chip-btn" onClick={() => void toggleFlag(event, "pinned")}>{event.pinned ? "고정 해제" : "고정"}</button>
          <button type="button" className="chip-btn" onClick={() => void toggleFlag(event, "important")}>{event.important ? "중요 해제" : "중요"}</button>
          <button type="button" className="chip-btn" onClick={() => openEdit(event)}>수정</button>
          <button type="button" className="chip-btn chip-danger" onClick={() => void deleteEvent(event)}>삭제</button>
        </div>
      )}
    </article>
  );
}

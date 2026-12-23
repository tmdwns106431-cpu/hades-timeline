"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, type CSSProperties } from "react";
import { useStore } from "@/lib/store";
import { useSoop } from "@/lib/use-soop";
import { MemberAvatar } from "@/components/member-avatar";
import { CountUp } from "@/components/count-up";
import { useKoreaNow } from "@/lib/use-clock";
import { useGalleryPreview } from "@/lib/use-gallery-preview";
import {
  DEBUT_DATE, MEMBERS, daysUntil, dateStringToUtcDay, formatDate, formatShortDate, formatTime, getKoreaDateString, isUpcoming,
} from "@/lib/timeline";

export default function HomePage() {
  const { events, loading, adminMode, openNew, openEdit, deleteEvent } = useStore();
  const { statuses } = useSoop();
  const gallery = useGalleryPreview();
  const { today, time: nowTime } = useKoreaNow();
  const daysActive = Math.max(0, dateStringToUtcDay(today) - dateStringToUtcDay(DEBUT_DATE));

  // 모든 칸은 관리자가 입력한 timeline 기록에서 자동으로 만들어져요. 새 테이블은 필요 없습니다.
  const { latestRelease, onThisDay, upcoming, milestones } = useMemo(() => {
    const past = events.filter((event) => event.date <= today);
    const latestRelease = past.find((event) => event.category === "음원") ?? null;
    const onThisDay = events.filter((event) => event.date.slice(5) === today.slice(5) && event.date.slice(0, 4) < today.slice(0, 4)).slice(0, 3);
    const upcoming = events.filter((event) => isUpcoming(event, today, nowTime)).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
    const marked = past.filter((event) => event.pinned || event.important);
    const pool = marked.length >= 2 ? marked : past;
    const milestones = pool.slice(0, 4).reverse();
    return { latestRelease, onThisDay, upcoming, milestones };
  }, [events, today, nowTime]);

  const liveMembers = MEMBERS.filter((member) => statuses[member.soopId]?.live);

  return (
    <div className="home">
      <section className="gp hero">
        <div className="hero-ring" aria-hidden="true" />
        <div className="hero-text">
          <h1 className="ttl o">HADES<span>TIMELINE</span></h1>
          <p className="o hero-sub">Our Story, Forever</p>
          <p className="m hero-copy">하데스와 함께한 모든 순간,<br />그리고 앞으로의 이야기</p>
          <Link href="/timeline" className="cta">타임라인 보기 →</Link>
          <div className="stats">
            <div className="stat"><span className="m">DAYS TOGETHER</span><b className="o">D+<CountUp value={daysActive} /></b></div>
            <div className="stat"><span className="m">ARCHIVES</span><b className="o">{loading ? "…" : <CountUp value={events.length} />}</b></div>
          </div>
        </div>
        <div className="hero-members">
          {MEMBERS.map((member, index) => (
            <Link key={member.slug} href={`/members/${member.slug}`} className="mc" style={{ "--c": member.color, marginTop: index % 2 ? 34 : index === 2 ? 0 : 14 } as CSSProperties}>
              <Image src={member.image} alt={member.name} fill sizes="140px" loading="eager" />
              <b>{member.name}</b>
            </Link>
          ))}
        </div>
      </section>

      <aside className="gp side-panel">
        <div>
          <div className="ph"><span>SOOP LIVE</span><Link href="/live" className="sb">더보기 &gt;</Link></div>
          <div className="live-row">
            {MEMBERS.map((member) => (
              <a key={member.slug} href={member.soopUrl} target="_blank" rel="noreferrer" className={statuses[member.soopId]?.live ? "is-live" : ""} aria-label={`${member.name} SOOP 방송국`}>
                <MemberAvatar member={member} size={44} dim={!statuses[member.soopId]?.live} />
              </a>
            ))}
          </div>
          <p className="live-note">{liveMembers.length ? `${liveMembers.map((member) => member.name).join(", ")} 방송 중` : "지금 방송 중인 멤버가 없어요"}</p>
        </div>
        <div className="side-sep">
          <div className="ph"><span>LATEST RELEASE</span><Link href="/timeline?cat=음원" className="sb">전체 보기 &gt;</Link></div>
          {latestRelease ? (
            <div className="release">
              {latestRelease.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="release-cover" src={latestRelease.imageUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              )}
              <div>
                <div className="gold o">{latestRelease.title}</div>
                <p className="m">{formatDate(latestRelease.date)}</p>
                {latestRelease.youtubeUrl && <a className="more-link" href={latestRelease.youtubeUrl} target="_blank" rel="noopener noreferrer">영상 보기 ▶</a>}
              </div>
            </div>
          ) : <p className="m">{loading ? "불러오는 중…" : "아직 등록된 발매 정보가 없어요."}</p>}
          {adminMode && (
            <div className="release-admin">
              {latestRelease && <button type="button" className="chip-btn" onClick={() => openEdit(latestRelease)}>수정</button>}
              <button type="button" className="chip-btn" onClick={() => openNew(getKoreaDateString(), "음원")}>+ 발매 정보 추가</button>
            </div>
          )}
        </div>
      </aside>

      <section className="gp">
        <div className="ph"><span>HADES 타임라인<span className="sb">하데스의 빛나는 순간들</span></span><Link href="/timeline" className="sb">전체 보기 &gt;</Link></div>
        {milestones.length ? (
          <ol className="strip">
            {milestones.map((event, index) => (
              <li key={event.id} className={index === milestones.length - 1 ? "last" : ""}>
                <i />
                <b className="o">{formatDate(event.date).slice(0, 7)}</b>
                <span>{event.title}</span>
              </li>
            ))}
          </ol>
        ) : <p className="m">{loading ? "불러오는 중…" : "고정하거나 중요 표시한 기록이 여기에 모여요."}</p>}
      </section>

      <section className="gp">
        <div className="ph"><span>다가오는 일정</span><Link href="/timeline" className="sb">더보기 &gt;</Link></div>
        {upcoming.length ? (
          <ul className="sched sched-scroll">
            {upcoming.map((event) => (
              <li key={event.id}>
                <span className="dtb o">{formatShortDate(event.date).replace(".", "\n")}</span>
                <span className="sched-body">
                  <b>{event.title}</b>
                  <small className="m">{event.time ? `${formatTime(event.time)} · ` : ""}{daysUntil(event.date, today) === 0 ? "오늘" : `D-${daysUntil(event.date, today)}`}</small>
                  {adminMode && (
                    <span className="sched-admin">
                      <button type="button" className="chip-btn" onClick={() => openEdit(event)}>수정</button>
                      <button type="button" className="chip-btn chip-danger" onClick={() => void deleteEvent(event)}>삭제</button>
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="m">{loading ? "불러오는 중…" : "예정된 일정이 없어요."}</p>}
        {adminMode && <button type="button" className="btn btn-sm" onClick={() => openNew(getKoreaDateString(), "일정")}>+ 일정 추가</button>}
      </section>

      <section className="gp">
        <div className="ph"><span>갤러리<span className="sb">하데스의 소중한 순간들</span></span><Link href="/gallery" className="sb">더보기 &gt;</Link></div>
        <div className="gal-row">
          {gallery.map((item) => (
            <Link key={item.id} href="/gallery" className="gal-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt={item.title ?? "갤러리 사진"} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            </Link>
          ))}
          {/* 사진이 5장보다 적으면 멤버 사진으로 채워서, 칸 크기가 항상 일정해요 */}
          {MEMBERS.slice(0, Math.max(0, 5 - gallery.length)).map((member) => (
            <span key={member.slug} className="gal-fallback" style={{ "--c": member.color } as CSSProperties}>
              <Image src={member.image} alt={member.name} fill sizes="200px" />
            </span>
          ))}
        </div>
      </section>

      {onThisDay.length > 0 ? (
        <section className="gp otd">
          <div className="ph"><span>ON THIS DAY</span><span className="sb">이날의 하데스</span></div>
          <ul>
            {onThisDay.map((event) => (
              <li key={event.id}><b className="o">{event.date.slice(0, 4)}</b><span>{event.title}</span></li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="sign o">ALWAYS WITH<br />HADES</div>
      )}
    </div>
  );
}

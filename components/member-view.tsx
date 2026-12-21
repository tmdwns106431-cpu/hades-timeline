"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useStore } from "@/lib/store";
import { useSoop } from "@/lib/use-soop";
import { EventCard } from "@/components/event-card";
import { MemberAvatar } from "@/components/member-avatar";
import { SoopVods } from "@/components/soop-vods";
import { MEMBERS, eventHasMember } from "@/lib/timeline";

export function MemberView({ slug }: { slug: string }) {
  const { events, loading } = useStore();
  const { statuses } = useSoop();
  const member = MEMBERS.find((item) => item.slug === slug);

  if (!member) {
    return (
      <div className="empty gp">
        <p>멤버를 찾을 수 없어요.</p>
        <Link href="/members" className="btn">멤버 목록으로</Link>
      </div>
    );
  }

  const list = events.filter((event) => eventHasMember(event, member.name));
  const status = statuses[member.soopId];

  return (
    <div style={{ "--c": member.color } as CSSProperties}>
      <section className="gp member-head">
        <MemberAvatar member={member} size={120} eager />
        <div>
          <p className="eyebrow o">MEMBER</p>
          <h1 className="ttl o">{member.name}</h1>
          <p className="m">{status?.live ? <em className="live-dot">● 방송 중{status.title ? ` · ${status.title}` : ""}</em> : "지금은 방송 중이 아니에요"}</p>
        </div>
        <a className="btn btn-p" href={member.soopUrl} target="_blank" rel="noreferrer">SOOP 방송국 가기</a>
      </section>
      <h2 className="month o">{member.name}의 기록 <span className="m">{loading ? "" : `${list.length}개`}</span></h2>
      <div className="two-col">
        {list.map((event) => <EventCard key={event.id} event={event} />)}
      </div>
      {!loading && list.length === 0 && <p className="empty gp">아직 {member.name}의 기록이 없어요.</p>}
      <SoopVods key={member.slug} member={member} />
      <p className="foot-links"><Link href="/members" className="more-link">← 멤버 목록</Link><Link href={`/timeline?member=${member.slug}`} className="more-link">타임라인에서 보기 →</Link></p>
    </div>
  );
}

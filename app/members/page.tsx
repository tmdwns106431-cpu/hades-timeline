"use client";

import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import { useStore } from "@/lib/store";
import { useSoop } from "@/lib/use-soop";
import { MEMBERS, eventHasMember } from "@/lib/timeline";

export default function MembersPage() {
  const { events } = useStore();
  const { statuses } = useSoop();
  return (
    <div>
      <section className="page-head">
        <p className="eyebrow o">THE MEMBERS</p>
        <h1 className="ttl o">멤버</h1>
        <p className="m">멤버를 누르면 그 멤버의 기록과 방송 정보가 열려요.</p>
      </section>
      <div className="member-grid">
        {MEMBERS.map((member) => {
          const count = events.filter((event) => eventHasMember(event, member.name)).length;
          const live = Boolean(statuses[member.soopId]?.live);
          return (
            <Link key={member.slug} href={`/members/${member.slug}`} className="member-card" style={{ "--c": member.color } as CSSProperties}>
              <span className="member-photo"><Image src={member.image} alt={member.name} fill sizes="(max-width: 700px) 45vw, 240px" loading="eager" /></span>
              <strong>{member.name}</strong>
              <span className="m">기록 {count}개{live ? " · " : ""}{live && <em className="live-dot">● 방송 중</em>}</span>
              <span className="more-link">기록 보기 →</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

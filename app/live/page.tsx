"use client";

import type { CSSProperties } from "react";
import { useSoop } from "@/lib/use-soop";
import { MemberAvatar } from "@/components/member-avatar";
import { MEMBERS } from "@/lib/timeline";

export default function LivePage() {
  const { statuses, checkedAt, loading } = useSoop();
  return (
    <div>
      <section className="page-head">
        <p className="eyebrow o">SOOP LIVE</p>
        <h1 className="ttl o">방송</h1>
        <p className="m">멤버들의 SOOP 방송 상태예요. 1분마다 자동으로 확인해요.</p>
      </section>
      <div className="live-list">
        {MEMBERS.map((member) => {
          const status = statuses[member.soopId];
          const live = Boolean(status?.live);
          return (
            <a key={member.slug} href={member.soopUrl} target="_blank" rel="noreferrer" className={`gp live-item${live ? " is-live" : ""}`} style={{ "--c": member.color } as CSSProperties}>
              <MemberAvatar member={member} size={56} dim={!live} />
              <span>
                <strong>{member.name}</strong>
                <small className="m">{loading ? "확인 중…" : live ? status?.title || "방송 중" : status?.live === null ? "상태를 확인하지 못했어요" : "방송 종료"}</small>
              </span>
              <span className={live ? "live-dot" : "m"}>{live ? "● LIVE" : "OFF"}</span>
            </a>
          );
        })}
      </div>
      {checkedAt && <p className="m count">마지막 확인: {new Date(checkedAt).toLocaleTimeString("ko-KR")}</p>}
    </div>
  );
}

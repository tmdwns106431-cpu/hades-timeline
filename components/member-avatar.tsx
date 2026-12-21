import Image from "next/image";
import type { CSSProperties } from "react";
import { MEMBERS, type Member } from "@/lib/timeline";

export function MemberAvatar({ member, size = 36, dim = false, eager = false }: { member: Member; size?: number; dim?: boolean; eager?: boolean }) {
  return (
    <span
      className={`av${dim ? " av-dim" : ""}`}
      style={{ width: size, height: size, "--c": member.color } as CSSProperties}
      title={member.name}
    >
      <Image src={member.image} alt={member.name} fill sizes={`${size * 2}px`} loading={eager ? "eager" : undefined} />
    </span>
  );
}

// 단체 기록용: 멤버 5명 아바타를 겹쳐서 보여줍니다.
export function GroupAvatars({ size = 28 }: { size?: number }) {
  return (
    <span className="av-stack" aria-label="HADES 단체">
      {MEMBERS.map((member) => (
        <MemberAvatar key={member.slug} member={member} size={size} />
      ))}
    </span>
  );
}

// 수상 기록을 트로피 진열장으로 보여줘요. 타임라인의 "수상" 탭에서 나와요.
import { formatDate, getMembers, type TimelineEvent } from "@/lib/timeline";

// 제목을 트로피에 새길 수 있게 최대 3줄로 나눠요
function lines(title: string): string[] {
  const out: string[] = [];
  for (const word of title.split(/\s+/)) {
    for (const part of word.match(/.{1,11}/g) ?? []) {
      const last = out[out.length - 1];
      if (last && `${last} ${part}`.length <= 11) out[out.length - 1] = `${last} ${part}`;
      else out.push(part);
    }
  }
  return out.length > 3 ? [...out.slice(0, 2), `${out[2].slice(0, 10)}…`] : out;
}

function Trophy({ title }: { title: string }) {
  const text = lines(title);
  return (
    <svg viewBox="35 0 230 382" aria-hidden="true" textAnchor="middle">
      <defs>
        <linearGradient id="tr-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a3154" /><stop offset="0.35" stopColor="#0b0914" /><stop offset="1" stopColor="#1b1430" /></linearGradient>
        <linearGradient id="tr-light" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#7b3cff" stopOpacity="0" /><stop offset="0.45" stopColor="#7b3cff" /><stop offset="0.65" stopColor="#ff5d7a" /><stop offset="1" stopColor="#ffb45c" stopOpacity="0" /></linearGradient>
        <linearGradient id="tr-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.5" stopColor="#d9ab45" /><stop offset="1" stopColor="#8a6420" /></linearGradient>
        <clipPath id="tr-clip"><path d="M150 10L255 80L232 300H68L45 80Z" /></clipPath>
      </defs>
      <path d="M150 10L255 80L232 300H68L45 80Z" fill="url(#tr-body)" />
      <g clipPath="url(#tr-clip)">
        <path d="M20 250L280 90V150L20 310Z" fill="url(#tr-light)" opacity="0.7" />
        <path d="M40 310L270 190V215L40 335Z" fill="url(#tr-light)" opacity="0.5" />
        <path d="M150 10L45 80L80 96Z" fill="#fff" opacity="0.22" />
      </g>
      <path d="M150 10L255 80L232 300H68L45 80ZM150 40L220 96L208 278H92L80 96ZM150 10V40M255 80L220 96M232 300L208 278M68 300L92 278M45 80L80 96" fill="none" stroke="#cbbcff" strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M150 66l6 16 16 6-16 6-6 16-6-16-16-6 16-6z" fill="url(#tr-gold)" />
      {text.map((line, i) => (
        <text key={i} x="150" y={178 - (text.length - 1) * 12 + i * 26} fontSize="18" fontWeight="800" fill="#fff">{line}</text>
      ))}
      <text x="150" y="255" fontSize="13" fontWeight="700" letterSpacing="5" fill="url(#tr-gold)">HADES</text>
      <path d="M62 302h176l12 20H50z" fill="url(#tr-gold)" />
      <rect x="44" y="322" width="212" height="40" rx="4" fill="#0e0b18" stroke="url(#tr-gold)" strokeWidth="2" />
      <text x="150" y="347" fontSize="12" letterSpacing="3" fill="url(#tr-gold)">TROPHY ROOM</text>
    </svg>
  );
}

export function TrophyCase({ awards }: { awards: TimelineEvent[] }) {
  if (awards.length === 0) return null;
  return (
    <section className="trophy-case gp" aria-label="수상 트로피 진열장">
      <p className="eyebrow o">TROPHY ROOM · {awards.length}</p>
      <ul>
        {awards.map((event) => (
          <li key={event.id}>
            <a href={`#e-${event.id}`}>
              <Trophy title={event.title} />
              <b>{event.title}</b>
              <span>{formatDate(event.date)}</span>
              <span>{getMembers(event).map((m) => m.name).join(" · ") || "HADES"}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

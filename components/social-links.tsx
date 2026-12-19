import { LINKS } from "@/lib/timeline";

const ITEMS = [
  {
    href: LINKS.cafe,
    label: "공식 팬카페",
    icon: <><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" /><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" /><path d="M8 3v2M12 3v2" /></>,
  },
  {
    href: LINKS.youtube,
    label: "하데스 공식 YouTube",
    icon: <><rect x="3" y="6" width="18" height="12" rx="3.5" /><path d="M10.5 9.5v5l4.2-2.5z" fill="currentColor" /></>,
  },
  {
    href: LINKS.debutPv,
    label: "HADES Debut PV",
    icon: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l5.8-3.5z" fill="currentColor" /></>,
  },
];

// 공식 링크 아이콘 (새 탭으로 열려요)
export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <div className={`soc ${className}`}>
      {ITEMS.map((item) => (
        <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} title={item.label}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{item.icon}</svg>
          <span className="soc-tip">{item.label}</span>
        </a>
      ))}
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { LoginModal } from "@/components/login-modal";
import { EventEditor } from "@/components/event-editor";
import { SocialLinks } from "@/components/social-links";
import { BirthdayFx } from "@/components/birthday-fx";
import { DebutPopup } from "@/components/debut-popup";

const ICONS: Record<string, React.ReactNode> = {
  "/": <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  "/timeline": <path d="M6 4v16M6 7h12M6 12h9M6 17h12" />,
  "/gallery": <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 16l5-5 4 4 3-3 6 6" /></>,
  "/members": <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.5 6 5.5" /></>,
  "/live": <><circle cx="12" cy="12" r="2.5" /><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 4.5a10.6 10.6 0 0 0 0 15M19.5 4.5a10.6 10.6 0 0 1 0 15" /></>,
};

const NAV = [
  { href: "/", label: "홈" },
  { href: "/timeline", label: "타임라인" },
  { href: "/gallery", label: "갤러리" },
  { href: "/members", label: "멤버" },
  { href: "/live", label: "방송" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { adminMode, sessionEmail, setLoginOpen, handleLogout, dbError, setDbError } = useStore();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const update = () => setShowTop(window.scrollY > 320);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // 마우스를 따라 패널/카드 위에 은은한 빛이 따라다니는 효과 (터치 기기에서는 꺼요)
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(".gp, .card");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <>
    <div className="bg-aurora" aria-hidden="true" />
    <div className="bg-grid" aria-hidden="true" />
    <div className="shell">
      <header className="site-hd">
        <Link href="/" className="brand" aria-label="HADES TIMELINE 홈">
          <Image src="/hades-logo.webp" alt="HADES TIMELINE" width={1400} height={467} sizes="150px" loading="eager" className="brand-logo" />
        </Link>
        <nav className="nvp" aria-label="주요 메뉴">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={`nv${active ? " a" : ""}`} aria-current={active ? "page" : undefined}>{item.label}</Link>
            );
          })}
        </nav>
        <div className="hd-right">
          <SocialLinks className="soc-hd" />
          {adminMode ? (
            <>
              <span className="pill" title={sessionEmail ?? ""}>관리자 모드</span>
              <button type="button" className="pill pill-btn" onClick={() => void handleLogout()}>로그아웃</button>
            </>
          ) : (
            <button type="button" className="pill pill-btn" onClick={() => setLoginOpen(true)}>관리자</button>
          )}
        </div>
      </header>

      {dbError && (
        <p className="alert" role="alert">
          {dbError} <button type="button" className="link-btn" onClick={() => setDbError("")}>닫기</button>
        </p>
      )}

      <BirthdayFx />
      <DebutPopup />

      <main>{children}</main>

      <footer className="site-ft">
        <span className="o">ALWAYS WITH HADES</span>
        <SocialLinks className="soc-ft" />
        <span>© HADES TIMELINE</span>
      </footer>

      <nav className="tabbar" aria-label="하단 메뉴">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={active ? "a" : ""} aria-current={active ? "page" : undefined}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[item.href]}</svg>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {showTop && (
        <button type="button" className="to-top" aria-label="맨 위로" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑</button>
      )}
      <LoginModal />
      <EventEditor />
    </div>
    </>
  );
}

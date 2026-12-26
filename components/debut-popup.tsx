"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { MEMBERS } from "@/lib/timeline";

// 데뷔 1주년 축하 팝업 (한국 시간 기준 하루 동안)
// 날짜를 바꾸려면 SHOW_ON 만 고치세요. 미리보기: 주소 끝에 ?fx=debut
const SHOW_ON = "2026-12-26";
const KEY = `hades-debut-popup-${SHOW_ON}`;

export function DebutPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const preview = new URLSearchParams(window.location.search).get("fx") === "debut";
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
      let closed = false;
      try { closed = localStorage.getItem(KEY) === "1"; } catch {}
      setOpen(preview || (today === SHOW_ON && !closed));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!open) return null;

  const close = () => {
    try { localStorage.setItem(KEY, "1"); } catch {}
    setOpen(false);
  };

  return (
    <div className="debut-back" onClick={close} onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="debut-box" role="dialog" aria-modal="true" aria-labelledby="debut-title" onClick={(e) => e.stopPropagation()}>
        <p className="debut-en" lang="en">Happy 1st Anniversary</p>
        <h2 id="debut-title">🎉 하데스 데뷔 1주년 축하해! 🎉</h2>
        <ul>
          {MEMBERS.map((m) => (
            <li key={m.slug} style={{ color: m.color }}>
              <Image src={m.image} alt="" width={76} height={76} style={{ borderColor: m.color }} />
              <b>{m.name}</b>
            </li>
          ))}
        </ul>
        <p>솜주먹 · 연초록 · 챈나 · 키마 · 띵귤, 함께해 줘서 고마워요 💜</p>
        <button type="button" onClick={close} autoFocus>닫기</button>
      </div>
    </div>
  );
}

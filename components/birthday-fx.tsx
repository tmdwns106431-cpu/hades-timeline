"use client";

import { useEffect, useState } from "react";

// 멤버 생일 효과 (한국 시간 기준, 매년 해당 날짜 하루 동안)
// 미리보기: 주소 끝에 ?fx=birthday 를 붙이면 날짜와 상관없이 확인할 수 있어요.
const BIRTHDAY = { month: 12, day: 24, name: "띵귤", slug: "ddinggyul" };

function isBirthday(): boolean {
  const forced = new URLSearchParams(window.location.search).get("fx");
  if (forced === "birthday") return true;
  if (forced === "off") return false;
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).formatToParts(new Date());
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return value("month") === BIRTHDAY.month && value("day") === BIRTHDAY.day;
}

export function BirthdayFx() {
  const [active, setActive] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const apply = () => setActive(isBirthday());
    const first = window.setTimeout(apply, 0);
    const timer = window.setInterval(apply, 30000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (active && enabled) root.dataset.bday = BIRTHDAY.slug;
    return () => { delete root.dataset.bday; };
  }, [active, enabled]);

  if (!active) return null;

  return (
      <div className="bday-banner" role="status">
        <span className="bday-en" lang="en">Happy Birthday, Singgyul</span>
        <span>🎂 {BIRTHDAY.name} 생일 축하해! 🎉</span>
        <button type="button" onClick={() => setEnabled(!enabled)} aria-pressed={enabled}>{enabled ? "효과 끄기" : "효과 켜기"}</button>
      </div>
  );
}

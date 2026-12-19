"use client";

import { useEffect, useState } from "react";
import { getKoreaDateString, getKoreaTimeString } from "@/lib/timeline";

// 한국 기준 오늘 날짜와 현재 시각. 화면을 열어 둔 채로 시간이 지나도 일정이 자동으로 빠지도록 30초마다 갱신해요.
export function useKoreaNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return { today: getKoreaDateString(now), time: getKoreaTimeString(now) };
}

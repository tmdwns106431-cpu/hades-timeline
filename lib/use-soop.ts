"use client";

import { useEffect, useState } from "react";

export type SoopStatus = { id: string; live: boolean | null; title?: string; checkedAt?: string };

// 서버 API(/api/soop-status)로 SOOP 방송 상태를 확인하고 60초마다 갱신합니다. (기존 방식 그대로)
// 이 훅을 쓰는 페이지(홈, 멤버, 방송)에서만 조회하고, 페이지를 떠나면 멈춥니다.
export function useSoop() {
  const [statuses, setStatuses] = useState<Record<string, SoopStatus>>({});
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight || document.hidden) return; // 탭이 숨겨져 있으면 조회하지 않아요
      inFlight = true;
      try {
        const response = await fetch("/api/soop-status", { cache: "no-store" });
        if (!response.ok) throw new Error(`SOOP 상태 조회 실패 (${response.status})`);
        const result = (await response.json()) as { statuses?: SoopStatus[]; checkedAt?: string };
        if (!cancelled && Array.isArray(result.statuses)) {
          const next: Record<string, SoopStatus> = {};
          result.statuses.forEach((status) => { next[status.id] = status; });
          setStatuses(next);
          setCheckedAt(result.checkedAt ?? new Date().toISOString());
        }
      } catch (error) {
        console.error("SOOP 방송 상태 조회 오류:", error);
      } finally {
        if (!cancelled) setLoading(false);
        inFlight = false;
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60_000);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return { statuses, checkedAt, loading };
}

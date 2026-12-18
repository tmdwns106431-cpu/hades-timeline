// SOOP 다시보기(VOD) 공통 도구
export type SoopVod = {
  id: number;
  title: string;
  date: string; // 한국시간 기준 YYYY-MM-DD
  thumb: string;
  duration: number; // 초
  url: string;
};

export const vodUrl = (id: number | string) => `https://vod.sooplive.com/player/${id}`;

export function formatDuration(seconds: number) {
  if (!seconds || seconds < 0) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

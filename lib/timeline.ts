// 타임라인 데이터 타입과 공통 도구. DB 컬럼(snake_case) <-> 화면용(camelCase) 변환은 기존 코드와 동일합니다.

export type TimelineEvent = {
  id: number;
  creator?: string | null;
  date: string;
  time?: string | null;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  imageKey?: string | null;
  youtubeUrl?: string | null;
  important: boolean;
  pinned: boolean;
  category: string;
  activityType?: string | null;
};

export type EventRow = {
  id: number;
  creator?: string | null;
  date: string;
  time?: string | null;
  title: string;
  description?: string | null;
  image_url?: string | null;
  image_key?: string | null;
  youtube_url?: string | null;
  important?: boolean | null;
  pinned?: boolean | null;
  category?: string | null;
  activity_type?: string | null;
};

export type Member = {
  name: string;
  slug: string;
  color: string;
  soopId: string;
  soopUrl: string;
  image: string;
};

// 멤버 정보 (색상, SOOP 방송국 아이디는 기존 코드 값 그대로)
export const MEMBERS: Member[] = [
  { name: "솜주먹", slug: "somjumeok", color: "#ff77bd", soopId: "ldrboo", soopUrl: "https://www.sooplive.com/station/ldrboo", image: "/members/somjumeok.png" },
  { name: "연초록", slug: "yeoncholok", color: "#a8ff9b", soopId: "whatcherry4", soopUrl: "https://www.sooplive.com/station/whatcherry4", image: "/members/yeoncholok.png" },
  { name: "챈나", slug: "chaenna", color: "#7979ff", soopId: "chaenna02", soopUrl: "https://www.sooplive.com/station/chaenna02", image: "/members/chaenna.png" },
  { name: "키마", slug: "kima", color: "#c18bff", soopId: "kymakyma", soopUrl: "https://www.sooplive.com/station/kymakyma", image: "/members/kima.png" },
  { name: "띵귤", slug: "ddinggyul", color: "#ffd85a", soopId: "singgyul", soopUrl: "https://www.sooplive.com/station/singgyul", image: "/members/ddinggyul.png" },
];

// 공식 링크: 주소가 바뀌면 여기만 고치면 돼요
export const LINKS = {
  cafe: "https://cafe.naver.com/moomoo",
  youtube: "https://www.youtube.com/@HADES_offi",
  debutPv: "https://youtu.be/J82aRVvDOwk",
} as const;

export const GROUP_COLOR = "#ffe08a";
export const DEBUT_DATE = "2025-09-05";
export const DEFAULT_CATEGORIES = ["개인", "단체", "일정", "수상", "데뷔", "음원", "콘텐츠", "방송", "기타"];
export const MONTH_NAMES = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];
export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function toEvent(row: EventRow): TimelineEvent {
  return {
    id: Number(row.id),
    creator: row.creator ?? null,
    date: row.date,
    time: row.time ?? "",
    title: row.title ?? "제목 없는 기록",
    description: row.description ?? "",
    // DB에 빈 문자열("")이 들어 있어도 "값 없음(null)"으로 통일해요
    imageUrl: row.image_url?.trim() || null,
    imageKey: row.image_key || null,
    youtubeUrl: row.youtube_url?.trim() || null,
    important: Boolean(row.important),
    pinned: Boolean(row.pinned),
    category: row.category ?? "기타",
    activityType: row.activity_type ?? "",
  };
}

export function toRow(event: Partial<TimelineEvent>) {
  return {
    date: event.date,
    time: event.time || null,
    title: event.title,
    description: event.description || null,
    image_url: event.imageUrl || null,
    image_key: event.imageKey || null,
    youtube_url: event.youtubeUrl || null,
    important: Boolean(event.important),
    pinned: Boolean(event.pinned),
    category: event.category || "기타",
    activity_type: event.activityType || null,
  };
}

export function youtubeId(url?: string | null) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.slice(1).split("/")[0];
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname === "/watch") return parsed.searchParams.get("v");
      const parts = parsed.pathname.split("/").filter(Boolean);
      const index = parts.findIndex((part) => ["embed", "shorts", "live"].includes(part));
      return index >= 0 ? parts[index + 1] : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function getKoreaDateString(date: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function getKoreaTimeString(date: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.hour}:${values.minute}`;
}

// 다가오는 일정인지 판단해요.
// - 오늘보다 뒤 날짜: 예정 / 오늘보다 앞 날짜: 지난 기록
// - 오늘: 시간이 없으면 하루 종일 예정, 시간이 있으면 그 시간이 아직 안 지났을 때만 예정
export function isUpcoming(event: { date: string; time?: string | null }, today: string, nowTime: string) {
  if (event.date > today) return true;
  if (event.date < today) return false;
  const time = (event.time ?? "").slice(0, 5);
  return !time || time >= nowTime;
}

export function formatTime(time?: string | null) {
  return time ? time.slice(0, 5) : "";
}

export function dateStringToUtcDay(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

export function formatDate(date: string) {
  if (!date) return "날짜 미정";
  const [year, month, day] = date.split("-").map(Number);
  return `${year}.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
}

export function formatShortDate(date: string) {
  if (!date) return "";
  const [, month, day] = date.split("-").map(Number);
  return `${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
}

// 제목/내용/활동유형에 들어 있는 멤버 이름을 모두 찾아요. (예전에는 첫 번째 멤버만 인식했어요)
// 아무 멤버 이름도 없으면 빈 목록 = 단체(HADES) 기록으로 봅니다.
export function getMembers(event: TimelineEvent): Member[] {
  const text = `${event.title} ${event.description ?? ""} ${event.activityType ?? ""}`;
  return MEMBERS.filter((member) => text.includes(member.name));
}

export function getMember(event: TimelineEvent): Member | null {
  return getMembers(event)[0] ?? null;
}

export function eventHasMember(event: TimelineEvent, name: string) {
  return getMembers(event).some((member) => member.name === name);
}

export function daysUntil(date: string, today: string) {
  return dateStringToUtcDay(date) - dateStringToUtcDay(today);
}

export function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

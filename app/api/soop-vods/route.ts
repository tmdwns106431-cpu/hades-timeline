import { NextResponse } from "next/server";
import { MEMBERS } from "@/lib/timeline";
import { vodUrl, type SoopVod } from "@/lib/soop";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// SOOP 방송국의 공개 다시보기 목록을 읽어 와요. (SOOP이 공식 문서로 제공하는 API가 아니라서, 응답 형식이 바뀌면 오류로 처리해요)
const PER_PAGE = 30;
const TTL_MS = 5 * 60_000;
const cache = new Map<string, { at: number; body: { vods: SoopVod[]; page: number; hasMore: boolean } }>();

type RawVod = {
  title_no?: number | string;
  title_name?: string;
  auth_no?: number | string;
  reg_date?: string;
  ucc?: { thumb?: string | null; total_file_duration?: number | string };
};

function normalize(raw: RawVod): SoopVod | null {
  const id = Number(raw.title_no);
  if (!Number.isFinite(id) || !raw.title_name) return null;
  if (raw.auth_no !== undefined && Number(raw.auth_no) !== 101) return null; // 전체 공개 영상만
  const date = String(raw.reg_date ?? "").slice(0, 10); // reg_date는 한국시간 "YYYY-MM-DD HH:MM:SS"
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const thumbRaw = raw.ucc?.thumb ?? "";
  const thumb = thumbRaw ? (thumbRaw.startsWith("//") ? `https:${thumbRaw}` : thumbRaw) : "";
  return { id, title: String(raw.title_name), date, thumb, duration: Number(raw.ucc?.total_file_duration) || 0, url: vodUrl(id) };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  const page = Math.max(1, Math.min(50, Number(searchParams.get("page") ?? 1) || 1));
  // 등록된 멤버의 방송국 아이디만 허용해요 (임의의 주소로 요청이 나가지 않도록)
  if (!MEMBERS.some((member) => member.soopId === id)) return NextResponse.json({ error: "unknown member" }, { status: 400 });

  const key = `${id}:${page}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return NextResponse.json(hit.body);

  for (const domain of ["chapi.sooplive.com", "chapi.sooplive.co.kr"]) {
    try {
      const response = await fetch(
        `https://${domain}/api/${encodeURIComponent(id)}/vods/review?page=${page}&per_page=${PER_PAGE}&orderby=reg_date&field=title%2Ccontents&created=false`,
        {
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            Referer: `https://www.sooplive.com/station/${id}`,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok) continue;
      const json = (await response.json()) as { data?: RawVod[] };
      if (!json || !Array.isArray(json.data)) continue;
      const body = {
        vods: json.data.map(normalize).filter((item): item is SoopVod => item !== null),
        page,
        hasMore: json.data.length >= PER_PAGE,
      };
      cache.set(key, { at: Date.now(), body });
      return NextResponse.json(body);
    } catch {
      // 다음 도메인을 시도해요
    }
  }
  return NextResponse.json({ error: "SOOP 다시보기를 불러오지 못했어요." }, { status: 502 });
}

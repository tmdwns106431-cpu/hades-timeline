"use client";

// 타임라인 화면. 필터 상태는 주소(URL)에 저장돼서, 필터를 건 채로 링크를 공유할 수 있고 뒤로가기도 자연스러워요.
// 예) /timeline?member=kima&cat=방송&status=past&view=grid
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { Calendar } from "@/components/calendar";
import { EventCard } from "@/components/event-card";
import { MemberAvatar } from "@/components/member-avatar";
import { SoopImport } from "@/components/soop-import";
import { TrophyCase } from "@/components/trophy-case";
import { MEMBERS, MONTH_NAMES, eventHasMember, isUpcoming, youtubeId, type TimelineEvent } from "@/lib/timeline";
import { useKoreaNow } from "@/lib/use-clock";

const PAGE_SIZE = 20;
const STATUS = [["all", "전체"], ["upcoming", "예정"], ["past", "지난 기록"]] as const;

export function TimelineView() {
  const { events, loading, categories, adminMode, openNew } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [advanced, setAdvanced] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const { today, time: nowTime } = useKoreaNow();

  const category = params.get("cat") ?? "전체";
  const memberSlug = params.get("member") ?? "";
  const status = params.get("status") ?? "all";
  const year = params.get("year") ?? "";
  const month = params.get("month") ?? "";
  const type = params.get("type") ?? "";
  const date = params.get("date") ?? "";
  const sortOrder = params.get("sort") ?? "latest";
  const view = params.get("view") === "grid" ? "grid" : "timeline";
  const importantOnly = params.get("important") === "1";
  const mediaOnly = params.get("media") === "1";
  const pinnedOnly = params.get("pinned") === "1";
  const member = MEMBERS.find((item) => item.slug === memberSlug) ?? null;

  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === "" || value === "전체" || (key === "status" && value === "all") || (key === "sort" && value === "latest") || (key === "view" && value === "timeline")) next.delete(key);
      else next.set(key, value);
    });
    if (patch.year !== undefined && patch.month === undefined) next.delete("month"); // 연도를 바꾸면 월 선택은 초기화
    const text = next.toString();
    router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
    setVisible(PAGE_SIZE);
  };
  const toggle = (key: string, on: boolean) => setParams({ [key]: on ? null : "1" });

  const years = useMemo(() => Array.from(new Set(events.map((event) => event.date.slice(0, 4)))).sort().reverse(), [events]);
  const types = useMemo(() => Array.from(new Set(events.map((event) => event.activityType?.trim()).filter((value): value is string => Boolean(value)))).sort((a, b) => a.localeCompare(b, "ko")), [events]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const list = events.filter((event) => {
      if (normalized && !`${event.title} ${event.description ?? ""} ${event.category} ${event.activityType ?? ""}`.toLowerCase().includes(normalized)) return false;
      if (category !== "전체" && event.category !== category) return false;
      if (member && !eventHasMember(event, member.name)) return false;
      if (status === "upcoming" && !isUpcoming(event, today, nowTime)) return false;
      if (status === "past" && isUpcoming(event, today, nowTime)) return false;
      if (year && !event.date.startsWith(year)) return false;
      if (month && event.date.slice(5, 7) !== month) return false;
      if (type && event.activityType !== type) return false;
      if (date && event.date !== date) return false;
      if (importantOnly && !event.important) return false;
      if (pinnedOnly && !event.pinned) return false;
      if (mediaOnly && !event.imageUrl && !youtubeId(event.youtubeUrl)) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sortOrder === "oldest") return a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "");
      if (sortOrder === "title") return a.title.localeCompare(b.title, "ko");
      return b.date.localeCompare(a.date) || (b.time ?? "").localeCompare(a.time ?? "");
    });
  }, [events, query, category, member, status, year, month, type, date, importantOnly, pinnedOnly, mediaOnly, sortOrder, today, nowTime]);

  // 활성 필터를 눌러서 하나씩 해제할 수 있는 알약 목록
  const pills: { key: string; label: string; clear: () => void }[] = [];
  if (query) pills.push({ key: "q", label: `검색 “${query}”`, clear: () => setQuery("") });
  if (status !== "all") pills.push({ key: "status", label: status === "upcoming" ? "예정" : "지난 기록", clear: () => setParams({ status: null }) });
  if (member) pills.push({ key: "member", label: member.name, clear: () => setParams({ member: null }) });
  if (category !== "전체") pills.push({ key: "cat", label: category, clear: () => setParams({ cat: null }) });
  if (year) pills.push({ key: "year", label: `${year}년`, clear: () => setParams({ year: null }) });
  if (month) pills.push({ key: "month", label: `${Number(month)}월`, clear: () => setParams({ month: null }) });
  if (type) pills.push({ key: "type", label: type, clear: () => setParams({ type: null }) });
  if (date) pills.push({ key: "date", label: date, clear: () => setParams({ date: null }) });
  if (importantOnly) pills.push({ key: "important", label: "중요만", clear: () => setParams({ important: null }) });
  if (pinnedOnly) pills.push({ key: "pinned", label: "고정만", clear: () => setParams({ pinned: null }) });
  if (mediaOnly) pills.push({ key: "media", label: "사진·영상", clear: () => setParams({ media: null }) });
  const filtersActive = pills.length > 0;
  const advancedCount = [year, month, type, importantOnly, pinnedOnly, mediaOnly].filter(Boolean).length;
  const reset = () => { setQuery(""); router.replace(view === "grid" ? `${pathname}?view=grid` : pathname, { scroll: false }); setVisible(PAGE_SIZE); };

  const pinned = useMemo(() => events.filter((event) => event.pinned), [events]);
  const shown = filtered.slice(0, visible);

  const groups = useMemo(() => {
    if (sortOrder === "title") return [{ key: "all", label: "", items: shown }];
    const map = new Map<string, TimelineEvent[]>();
    shown.forEach((event) => {
      const key = event.date.slice(0, 7);
      map.set(key, [...(map.get(key) ?? []), event]);
    });
    return Array.from(map, ([key, items]) => {
      const [y, m] = key.split("-").map(Number);
      return { key, label: `${y} ${MONTH_NAMES[m - 1]}`, items };
    });
  }, [shown, sortOrder]);

  // 연·월 이동 목록 (현재 필터 결과 기준)
  const jump = useMemo(() => {
    const byYear = new Map<string, Map<string, number>>();
    filtered.forEach((event) => {
      const y = event.date.slice(0, 4);
      const m = event.date.slice(5, 7);
      const months = byYear.get(y) ?? new Map<string, number>();
      months.set(m, (months.get(m) ?? 0) + 1);
      byYear.set(y, months);
    });
    return Array.from(byYear, ([y, months]) => ({ year: y, months: Array.from(months, ([m, count]) => ({ month: m, count })) }));
  }, [filtered]);

  const jumpTo = (key: string) => {
    const index = filtered.findIndex((event) => event.date.startsWith(key));
    if (index >= visible) setVisible(index + PAGE_SIZE);
    window.setTimeout(() => document.getElementById(`m-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 90);
  };

  // 기록 링크(#e-번호)로 들어오면 해당 기록으로 이동해서 잠깐 강조해요
  useEffect(() => {
    if (loading || !window.location.hash.startsWith("#e-")) return;
    const id = window.location.hash.slice(1);
    const index = filtered.findIndex((event) => `e-${event.id}` === id);
    const timer = window.setTimeout(() => {
      if (index >= visible) { setVisible(index + 1); return; }
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("flash");
      window.setTimeout(() => el.classList.remove("flash"), 2600);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [loading, filtered, visible]);

  return (
    <div>
      <section className="page-head">
        <p className="eyebrow o">TIMELINE ARCHIVE</p>
        <h1 className="ttl o">타임라인</h1>
        <p className="m">하데스의 모든 순간을 시간순으로 모았어요.</p>
      </section>

      <div className="cmd gp">
        <div className="cmd-main">
          <label className="search-box">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input type="search" aria-label="기록 검색" placeholder="제목, 내용 검색" value={query} onChange={(e) => { setQuery(e.target.value); setVisible(PAGE_SIZE); }} />
          </label>
          <div className="seg" role="group" aria-label="기간">
            {STATUS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={status === value} className={status === value ? "on" : ""} onClick={() => setParams({ status: value })}>{label}</button>
            ))}
          </div>
          <div className="member-filter" role="group" aria-label="멤버">
            {MEMBERS.map((item) => (
              <button key={item.slug} type="button" aria-pressed={member?.slug === item.slug} aria-label={item.name} title={item.name} className={member?.slug === item.slug ? "on" : ""} onClick={() => setParams({ member: member?.slug === item.slug ? null : item.slug })}>
                <MemberAvatar member={item} size={34} dim={Boolean(member) && member?.slug !== item.slug} />
              </button>
            ))}
          </div>
          <div className="cmd-right">
            <div className="seg seg-icons" role="group" aria-label="보기 방식">
              <button type="button" aria-label="타임라인으로 보기" title="타임라인" aria-pressed={view === "timeline"} className={view === "timeline" ? "on" : ""} onClick={() => setParams({ view: "timeline" })}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 4v16M6 7h12M6 12h9M6 17h12" /></svg>
              </button>
              <button type="button" aria-label="카드로 보기" title="카드" aria-pressed={view === "grid"} className={view === "grid" ? "on" : ""} onClick={() => setParams({ view: "grid" })}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>
              </button>
            </div>
            <select className="sel" aria-label="정렬" value={sortOrder} onChange={(e) => setParams({ sort: e.target.value })}>
              <option value="latest">최신순</option>
              <option value="oldest">오래된순</option>
              <option value="title">제목순</option>
            </select>
            <button type="button" className={`chip${advanced ? " on" : ""}`} aria-expanded={advanced} onClick={() => setAdvanced((v) => !v)}>
              상세 필터{advancedCount > 0 ? ` · ${advancedCount}` : ""}
            </button>
          </div>
        </div>

        <div className="tabs" role="tablist" aria-label="카테고리">
          {["전체", ...categories].map((item) => (
            <button key={item} type="button" role="tab" aria-selected={category === item} className={category === item ? "on" : ""} onClick={() => setParams({ cat: item })}>{item}</button>
          ))}
        </div>

        {advanced && (
          <div className="adv">
            <div className="adv-row">
              <span className="adv-label">연도</span>
              <div className="chips">
                <button type="button" className={`chip chip-sm${year === "" ? " on" : ""}`} onClick={() => setParams({ year: null })}>전체</button>
                {years.map((item) => <button key={item} type="button" className={`chip chip-sm${year === item ? " on" : ""}`} onClick={() => setParams({ year: year === item ? null : item })}>{item}</button>)}
              </div>
            </div>
            {year && (
              <div className="adv-row">
                <span className="adv-label">월</span>
                <div className="chips">
                  {MONTH_NAMES.map((name, index) => {
                    const value = String(index + 1).padStart(2, "0");
                    return <button key={value} type="button" className={`chip chip-sm${month === value ? " on" : ""}`} onClick={() => setParams({ month: month === value ? null : value })}>{name}</button>;
                  })}
                </div>
              </div>
            )}
            {types.length > 0 && (
              <div className="adv-row">
                <span className="adv-label">활동 유형</span>
                <select className="sel" aria-label="활동 유형" value={type} onChange={(e) => setParams({ type: e.target.value })}>
                  <option value="">전체</option>
                  {types.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
            )}
            <div className="adv-row">
              <span className="adv-label">모아보기</span>
              <div className="chips">
                <button type="button" aria-pressed={importantOnly} className={`chip chip-sm${importantOnly ? " on" : ""}`} onClick={() => toggle("important", importantOnly)}>중요만</button>
                <button type="button" aria-pressed={pinnedOnly} className={`chip chip-sm${pinnedOnly ? " on" : ""}`} onClick={() => toggle("pinned", pinnedOnly)}>고정만</button>
                <button type="button" aria-pressed={mediaOnly} className={`chip chip-sm${mediaOnly ? " on" : ""}`} onClick={() => toggle("media", mediaOnly)}>사진·영상</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {filtersActive && (
        <div className="pills" aria-label="적용된 필터">
          {pills.map((pill) => (
            <button key={pill.key} type="button" className="pill-x" onClick={pill.clear} aria-label={`${pill.label} 필터 해제`}>{pill.label}<span aria-hidden="true">×</span></button>
          ))}
          <button type="button" className="link-btn" onClick={reset}>모두 해제</button>
        </div>
      )}

      <div className="tl-grid">
        <div>
          {!filtersActive && pinned.length > 0 && (
            <section className="pinned">
              <p className="eyebrow o">PINNED</p>
              <div className="pinned-grid">{pinned.map((event) => <EventCard key={event.id} event={event} compact />)}</div>
            </section>
          )}

          {category === "수상" && <TrophyCase awards={filtered} />}

          <p className="count m">{loading ? "불러오는 중…" : `기록 ${filtered.length}개`}</p>

          {groups.map((group) => (
            <section key={group.key}>
              {group.label && <h2 id={`m-${group.key}`} className="month o">{group.label}</h2>}
              {view === "grid" ? (
                <div className="two-col">{group.items.map((event) => <EventCard key={event.id} event={event} />)}</div>
              ) : (
                <ol className="tl">
                  {group.items.map((event) => (
                    <li key={event.id} className="tl-item">
                      <time className="tl-date o">{event.date.slice(5).replace("-", ".")}</time>
                      <span className="tl-axis" aria-hidden="true"><i /></span>
                      <EventCard event={event} />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}

          {!loading && filtered.length === 0 && (
            <div className="empty gp">
              <p>조건에 맞는 기록이 없어요.</p>
              {filtersActive && <button type="button" className="btn" onClick={reset}>필터 모두 해제</button>}
            </div>
          )}
          {filtered.length > visible && (
            <button type="button" className="btn more" onClick={() => setVisible((v) => v + PAGE_SIZE)}>이전 기록 더 보기 ({filtered.length - visible}개 남음)</button>
          )}
        </div>

        <aside className="tl-side">
          {adminMode && (
            <div className="admin-box gp">
              <p className="eyebrow o">ADMIN</p>
              <button type="button" className="btn btn-p btn-block" onClick={() => openNew(date)}>+ 새 기록 추가</button>
              <button type="button" className="btn btn-block" onClick={() => openNew(date || today, "일정")}>+ 일정 추가</button>
              <button type="button" className="btn btn-block" onClick={() => setImportOpen(true)}>SOOP 다시보기 가져오기</button>
            </div>
          )}
          <div className="gp">
            <div className="ph"><span>CALENDAR</span></div>
            <Calendar events={events} selectedDate={date} onSelect={(value) => setParams({ date: value })} />
          </div>
          {jump.length > 0 && (
            <div className="gp jump">
              <div className="ph"><span>연·월 이동</span></div>
              {jump.map((group) => (
                <div key={group.year} className="jump-row">
                  <b className="o">{group.year}</b>
                  <div>
                    {group.months.map((item) => (
                      <button key={item.month} type="button" title={`${item.count}개`} onClick={() => jumpTo(`${group.year}-${item.month}`)}>{Number(item.month)}월</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
      {importOpen && <SoopImport onClose={() => setImportOpen(false)} />}
    </div>
  );
}

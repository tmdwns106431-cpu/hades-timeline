"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { MONTH_NAMES, WEEKDAYS, getKoreaDateString, getMember, getMonthKey, GROUP_COLOR, type TimelineEvent } from "@/lib/timeline";

export function Calendar({ events, selectedDate, onSelect }: { events: TimelineEvent[]; selectedDate: string; onSelect: (date: string) => void }) {
  const [calendarDate, setCalendarDate] = useState(() => {
    const [year, month] = getKoreaDateString().split("-").map(Number);
    return new Date(year, month - 1, 1);
  });
  const today = getKoreaDateString();
  const monthKey = getMonthKey(calendarDate);

  const byDate = useMemo(() => {
    const map = new Map<string, TimelineEvent[]>();
    events.filter((event) => event.date.startsWith(monthKey)).forEach((event) => {
      map.set(event.date, [...(map.get(event.date) ?? []), event]);
    });
    return map;
  }, [events, monthKey]);

  const cells = useMemo(() => {
    const first = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1);
    const offset = first.getDay();
    const days = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, index) => {
      const day = index - offset + 1;
      if (day < 1 || day > days) return null;
      return `${calendarDate.getFullYear()}-${String(calendarDate.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    });
  }, [calendarDate]);

  const move = (delta: number) => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + delta, 1));

  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="chip-btn" onClick={() => move(-1)} aria-label="이전 달">‹</button>
        <strong>{calendarDate.getFullYear()}년 {MONTH_NAMES[calendarDate.getMonth()]}</strong>
        <button type="button" className="chip-btn" onClick={() => move(1)} aria-label="다음 달">›</button>
      </div>
      <div className="cal-grid cal-week">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
      <div className="cal-grid">
        {cells.map((date, index) => {
          if (!date) return <span key={`e${index}`} />;
          const list = byDate.get(date) ?? [];
          const selected = selectedDate === date;
          return (
            <button
              key={date}
              type="button"
              className={`cal-day${selected ? " sel" : ""}${date === today ? " today" : ""}`}
              onClick={() => onSelect(selected ? "" : date)}
              aria-pressed={selected}
              aria-label={`${date}${list.length ? `, 기록 ${list.length}개` : ""}`}
            >
              {Number(date.slice(8))}
              <span className="cal-dots">
                {list.slice(0, 3).map((event) => (
                  <i key={event.id} style={{ "--c": getMember(event)?.color ?? GROUP_COLOR } as CSSProperties} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

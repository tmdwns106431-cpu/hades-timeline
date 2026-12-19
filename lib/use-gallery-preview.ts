"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type GalleryPreview = { id: number; title: string | null; url: string };

// 홈 갤러리 칸용: 갤러리의 최신(고정 우선) 사진 5장. 테이블이 없거나 오류면 조용히 빈 목록(멤버 사진으로 대체)
export function useGalleryPreview() {
  const [items, setItems] = useState<GalleryPreview[]>([]);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase
      .from("gallery")
      .select("id,title,image_url,thumb_url")
      .order("pinned", { ascending: false })
      .order("date", { ascending: false })
      .order("id", { ascending: false })
      .limit(5)
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        setItems(data.map((row) => ({ id: row.id as number, title: (row.title as string | null) ?? null, url: ((row.thumb_url as string | null) || (row.image_url as string)) })));
      });
    return () => { active = false; };
  }, []);
  return items;
}

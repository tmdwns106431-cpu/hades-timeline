// 갤러리는 타임라인과 별개로 관리해요. (Supabase 테이블 `gallery`, 사진 파일은 기존 버킷 `timeline-images`의 gallery/ 폴더)
export type GalleryItem = {
  id: number;
  date: string;
  title: string | null;
  description: string | null;
  category: string;
  member: string | null; // 멤버 이름. 비어 있으면 단체
  imageUrl: string;
  thumbUrl: string | null;
  imageKey: string | null;
  thumbKey: string | null;
  pinned: boolean;
};

export type GalleryRow = {
  id: number;
  date: string;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  member?: string | null;
  image_url: string;
  thumb_url?: string | null;
  image_key?: string | null;
  thumb_key?: string | null;
  pinned?: boolean | null;
};

export const GALLERY_CATEGORIES = ["방송 캡처", "공식 이미지", "행사", "일상", "기타"];
export const GALLERY_BUCKET = "timeline-images";
export const GALLERY_PAGE_SIZE = 24;

export function toGalleryItem(row: GalleryRow): GalleryItem {
  return {
    id: Number(row.id),
    date: row.date,
    title: row.title?.trim() || null,
    description: row.description?.trim() || null,
    category: row.category || "기타",
    member: row.member?.trim() || null,
    imageUrl: row.image_url,
    thumbUrl: row.thumb_url?.trim() || null,
    imageKey: row.image_key || null,
    thumbKey: row.thumb_key || null,
    pinned: Boolean(row.pinned),
  };
}

// 테이블을 아직 만들지 않았을 때의 오류인지 확인
export function isMissingTable(error: { code?: string; message?: string }) {
  return error.code === "42P01" || error.code === "PGRST205" || /does not exist|schema cache/i.test(error.message ?? "");
}

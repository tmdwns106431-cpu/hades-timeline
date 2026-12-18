"use client";

// 모든 페이지가 같이 쓰는 데이터/관리자 상태.
// 기존 app/page.tsx의 로그인, 기록 불러오기, 저장, 삭제, 고정/중요 토글 로직을 그대로 옮겼습니다.
// (같은 테이블 `timeline`, 같은 스토리지 버킷 `timeline-images`, 같은 Supabase Auth 방식)

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { compressImage } from "@/lib/image";
import {
  DEFAULT_CATEGORIES,
  getKoreaDateString,
  toEvent,
  toRow,
  type EventRow,
  type TimelineEvent,
} from "@/lib/timeline";

export type EventForm = {
  date: string;
  time: string;
  title: string;
  description: string;
  imageUrl: string;
  youtubeUrl: string;
  category: string;
  activityType: string;
  important: boolean;
  pinned: boolean;
};

const emptyForm = (date: string, category = "개인"): EventForm => ({
  date,
  time: "",
  title: "",
  description: "",
  imageUrl: "",
  youtubeUrl: "",
  category,
  activityType: "",
  important: false,
  pinned: false,
});

type Store = {
  events: TimelineEvent[];
  loading: boolean;
  dbError: string;
  setDbError: (message: string) => void;
  categories: string[];
  reload: () => Promise<void>;
  // 관리자
  adminMode: boolean;
  sessionEmail: string | null;
  loginOpen: boolean;
  setLoginOpen: (open: boolean) => void;
  loginEmail: string;
  setLoginEmail: (value: string) => void;
  loginPassword: string;
  setLoginPassword: (value: string) => void;
  loginError: string;
  handleLogin: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
  handleLogout: () => Promise<void>;
  // 기록 편집
  editorOpen: boolean;
  setEditorOpen: (open: boolean) => void;
  editingId: number | null;
  form: EventForm;
  setForm: React.Dispatch<React.SetStateAction<EventForm>>;
  photoFile: File | null;
  setPhotoFile: (file: File | null) => void;
  saving: boolean;
  openNew: (date?: string, category?: string) => void;
  openEdit: (event: TimelineEvent) => void;
  saveEvent: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
  deleteEvent: (event: TimelineEvent) => Promise<void>;
  toggleFlag: (event: TimelineEvent, flag: "pinned" | "important") => Promise<void>;
  importEvents: (items: Array<Partial<TimelineEvent>>) => Promise<boolean>;
};

const StoreContext = createContext<Store | null>(null);

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore는 StoreProvider 안에서만 사용할 수 있어요.");
  return value;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [adminMode, setAdminMode] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [form, setForm] = useState<EventForm>(() => emptyForm(getKoreaDateString()));

  // 기록 조회: 쿼리는 기존과 동일 (timeline 전체, 날짜/시간 내림차순)
  const fetchEvents = useCallback(async (): Promise<{ events: TimelineEvent[]; error: string }> => {
    if (!supabase) {
      return { events: [], error: "Supabase 환경변수가 설정되지 않았어요. .env.local의 NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_ANON_KEY를 확인해 주세요." };
    }
    const { data, error } = await supabase.from("timeline").select("*").order("date", { ascending: false }).order("time", { ascending: false });
    if (error) return { events: [], error: `기록을 불러오지 못했어요: ${error.message}` };
    return { events: ((data ?? []) as EventRow[]).map(toEvent), error: "" };
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setDbError("");
    const result = await fetchEvents();
    setEvents(result.events);
    setDbError(result.error);
    setLoading(false);
  }, [fetchEvents]);

  useEffect(() => {
    let active = true;
    void fetchEvents().then((result) => {
      if (!active) return;
      setEvents(result.events);
      setDbError(result.error);
      setLoading(false);
    });
    if (!supabase) return () => { active = false; };
    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user.email ?? null);
      setAdminMode(Boolean(data.session));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user.email ?? null);
      setAdminMode(Boolean(session));
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchEvents]);

  const categories = useMemo(() => {
    const existing = events.map((event) => event.category).filter(Boolean);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...existing]));
  }, [events]);

  const openNew = (date?: string, category?: string) => {
    setEditingId(null);
    setPhotoFile(null);
    setForm(emptyForm(date || getKoreaDateString(), category));
    setEditorOpen(true);
  };

  const openEdit = (event: TimelineEvent) => {
    setEditingId(event.id);
    setPhotoFile(null);
    setForm({
      date: event.date,
      time: event.time ?? "",
      title: event.title,
      description: event.description ?? "",
      imageUrl: event.imageUrl ?? "",
      youtubeUrl: event.youtubeUrl ?? "",
      category: event.category || "기타",
      activityType: event.activityType ?? "",
      important: event.important,
      pinned: event.pinned,
    });
    setEditorOpen(true);
  };

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError("");
    if (!supabase) { setLoginError("Supabase 설정을 먼저 확인해 주세요."); return; }
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPassword });
    if (error) setLoginError(error.message);
    else { setLoginOpen(false); setLoginPassword(""); }
  }

  async function handleLogout() {
    if (supabase) await supabase.auth.signOut();
    setAdminMode(false);
    setSessionEmail(null);
  }

  async function saveEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) { setDbError("Supabase 설정을 확인해 주세요."); return; }
    if (!sessionEmail) { setLoginError("관리자 로그인이 필요해요."); setLoginOpen(true); return; }
    setSaving(true);
    setDbError("");
    try {
      let imageUrl = form.imageUrl.trim() || null;
      let imageKey: string | null = null;
      if (photoFile) {
        if (!photoFile.type.startsWith("image/")) throw new Error("이미지 파일만 올릴 수 있어요.");
        if (photoFile.size > 15 * 1024 * 1024) throw new Error("사진 용량이 너무 커요. 15MB 이하로 올려 주세요.");
        const upload = await compressImage(photoFile);
        const safeName = upload.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const path = `${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from("timeline-images").upload(path, upload, { upsert: false, contentType: upload.type });
        if (uploadError) throw uploadError;
        const { data: publicData } = supabase.storage.from("timeline-images").getPublicUrl(path);
        imageUrl = publicData.publicUrl;
        imageKey = path;
      }
      const payload = toRow({ ...form, imageUrl, imageKey });
      if (editingId !== null) {
        const updatePayload = { ...payload };
        if (!photoFile) { delete (updatePayload as Record<string, unknown>).image_key; }
        const { data: updatedRows, error } = await supabase
          .from("timeline")
          .update(updatePayload)
          .eq("id", editingId)
          .select("id");
        if (error) throw error;
        if (!updatedRows || updatedRows.length === 0) {
          throw new Error("수정된 기록이 없습니다. 관리자 계정의 UPDATE 권한(RLS 정책) 또는 기록 ID를 확인해 주세요.");
        }
      } else {
        const { error } = await supabase.from("timeline").insert(payload);
        if (error) throw error;
      }
      setEditorOpen(false);
      setPhotoFile(null);
      await loadEvents();
    } catch (error) {
      console.error("타임라인 저장 오류 상세:", error);
      let errorMessage = "알 수 없는 오류";
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error && typeof error === "object" && "message" in error) {
        errorMessage = String((error as { message?: unknown }).message ?? "알 수 없는 오류");
      } else if (typeof error === "string") {
        errorMessage = error;
      } else {
        try { errorMessage = JSON.stringify(error) || "알 수 없는 오류"; } catch { /* keep fallback */ }
      }
      setDbError(`저장에 실패했어요: ${errorMessage}`);
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(event: TimelineEvent) {
    if (!supabase || !sessionEmail) { setLoginOpen(true); return; }
    if (!window.confirm(`'${event.title}' 기록을 삭제할까요?`)) return;
    const { error } = await supabase.from("timeline").delete().eq("id", event.id);
    if (error) setDbError(`삭제에 실패했어요: ${error.message}`);
    else {
      if (event.imageKey) await supabase.storage.from("timeline-images").remove([event.imageKey]);
      await loadEvents();
    }
  }

  async function toggleFlag(event: TimelineEvent, flag: "pinned" | "important") {
    if (!supabase || !sessionEmail) { setLoginOpen(true); return; }
    const { error } = await supabase.from("timeline").update({ [flag]: !event[flag] }).eq("id", event.id);
    if (error) setDbError(`변경에 실패했어요: ${error.message}`);
    else setEvents((prev) => prev.map((item) => (item.id === event.id ? { ...item, [flag]: !item[flag] } : item)));
  }

  // 관리자가 SOOP 다시보기 등을 여러 개 한꺼번에 기록으로 추가할 때 사용 (저장 방식은 saveEvent의 새 기록 추가와 같아요)
  async function importEvents(items: Array<Partial<TimelineEvent>>) {
    if (!supabase || !sessionEmail) { setLoginOpen(true); return false; }
    const { error } = await supabase.from("timeline").insert(items.map((item) => toRow(item)));
    if (error) { setDbError(`가져오기에 실패했어요: ${error.message}`); return false; }
    await loadEvents();
    return true;
  }

  const value: Store = {
    events, loading, dbError, setDbError, categories, reload: loadEvents,
    adminMode, sessionEmail, loginOpen, setLoginOpen, loginEmail, setLoginEmail, loginPassword, setLoginPassword, loginError, handleLogin, handleLogout,
    editorOpen, setEditorOpen, editingId, form, setForm, photoFile, setPhotoFile, saving, openNew, openEdit, saveEvent, deleteEvent, toggleFlag, importEvents,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

-- 갤러리 테이블 만들기 (Supabase 대시보드 > SQL Editor에서 한 번만 실행하세요)
-- 기존 timeline 테이블과 스토리지 버킷은 건드리지 않고, 새 테이블만 추가해요.

create table if not exists public.gallery (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  date        date        not null default current_date,
  title       text,
  description text,
  category    text        not null default '기타',
  member      text,                       -- 멤버 이름 (비어 있으면 단체)
  image_url   text        not null,
  thumb_url   text,
  image_key   text,
  thumb_key   text,
  pinned      boolean     not null default false
);

create index if not exists gallery_date_idx on public.gallery (pinned desc, date desc, id desc);

alter table public.gallery enable row level security;

-- 누구나 볼 수 있어요
create policy "gallery_read" on public.gallery for select using (true);

-- 쓰기는 로그인한 관리자만. 아래는 "로그인한 계정이면 가능"이에요.
-- timeline 테이블에 이미 관리자 이메일로 제한하는 정책이 있다면, 같은 조건으로 바꿔 쓰는 걸 추천해요.
--   예: using ((auth.jwt() ->> 'email') = '관리자@이메일')  /  with check ((auth.jwt() ->> 'email') = '관리자@이메일')
create policy "gallery_insert" on public.gallery for insert to authenticated with check (true);
create policy "gallery_update" on public.gallery for update to authenticated using (true) with check (true);
create policy "gallery_delete" on public.gallery for delete to authenticated using (true);

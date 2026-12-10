-- ============================================================================
-- YA English Academy — Supabase Database & Storage Setup Script
-- Paste this entire script into your Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. Enable UUID generator (already enabled on most Supabase projects)
create extension if not exists pgcrypto;

-- 2. USERS TABLE (Students & Teacher Admins)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  login_id text unique not null,
  password text not null,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  batch text check (batch in ('SSC', 'HSC')),
  created_at timestamptz not null default now()
);

-- 3. SCHEDULES TABLE (Teacher's Batch Class Timings)
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  batch text not null,
  day_date text not null,
  time_slot text not null,
  topic text not null,
  room_or_mode text not null,
  updated_at timestamptz not null default now()
);

-- 4. STUDY MATERIALS TABLE (PDFs, Lecture Sheets, Docs)
create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  batch text not null check (batch in ('SSC', 'HSC', 'All')),
  file_type text not null check (file_type in ('PDF', 'Sheet', 'Doc')),
  file_url text not null,
  uploaded_at timestamptz not null default now()
);

-- 5. ALLOW STATIC FRONTEND ACCESS (Anon Key)
-- Because this lightweight static portal uses a custom login_id table
-- instead of Supabase Auth emails, disable RLS on these 3 tables so the
-- browser client can read/write directly using your Anon Key.
alter table public.users disable row level security;
alter table public.schedules disable row level security;
alter table public.study_materials disable row level security;

grant all on table public.users to anon, authenticated;
grant all on table public.schedules to anon, authenticated;
grant all on table public.study_materials to anon, authenticated;

-- 6. PUBLIC STORAGE BUCKET: academy-docs
insert into storage.buckets (id, name, public)
values ('academy-docs', 'academy-docs', true)
on conflict (id) do update set public = true;

-- Storage policies for academy-docs (safe to re-run)
drop policy if exists "YA Docs Public Read" on storage.objects;
create policy "YA Docs Public Read"
  on storage.objects for select
  to public
  using (bucket_id = 'academy-docs');

drop policy if exists "YA Docs Anon Upload" on storage.objects;
create policy "YA Docs Anon Upload"
  on storage.objects for insert
  to public
  with check (bucket_id = 'academy-docs');

drop policy if exists "YA Docs Anon Update" on storage.objects;
create policy "YA Docs Anon Update"
  on storage.objects for update
  to public
  using (bucket_id = 'academy-docs');

drop policy if exists "YA Docs Anon Delete" on storage.objects;
create policy "YA Docs Anon Delete"
  on storage.objects for delete
  to public
  using (bucket_id = 'academy-docs');

-- 7. INSERT DEFAULT TEACHER ADMIN ACCOUNT
-- IMPORTANT: Change this default password inside the Teacher Admin Dashboard after first login!
insert into public.users (login_id, password, full_name, role, batch)
values ('admin_ya', 'admin123', 'YA Academy Admin', 'admin', null)
on conflict (login_id) do nothing;

-- Study Compass: database setup for Supabase.
-- Run this once in your Supabase project: Dashboard > SQL Editor > New query > paste > Run.
-- It is safe to run again: it replaces the functions, trigger and policies.

-- 1. One row per account. Made automatically when someone signs up (see the trigger below).
--    Clients can read it but never change it, so nobody can link themselves to another child.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('student', 'parent')),
  name text not null check (char_length(name) between 1 and 80),
  email text not null,
  grade int check (grade in (5, 7, 10)),
  -- Parents only: the student account they follow.
  linked_student_id uuid references public.profiles (id) on delete set null,
  -- Students only: the code a parent needs, together with the student's email, to link.
  family_code text unique,
  created_at timestamptz not null default now()
);

-- 2. Each account's saved app data (subjects, work, quizzes, settings...) as one JSON document.
create table if not exists public.app_data (
  owner_id uuid primary key references public.profiles (id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 4000000),
  updated_at timestamptz not null default now()
);

-- The student a signed-in parent is linked to (null for students).
create or replace function public.my_linked_student()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select linked_student_id from public.profiles where id = auth.uid();
$$;

-- An 8-character code from a crypto-random UUID, without look-alike letters (no I, L, O, 0, 1).
create or replace function public.make_family_code()
returns text
language plpgsql volatile
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := uuid_send(gen_random_uuid());
  picks constant int[] := array[0, 1, 2, 3, 4, 5, 10, 11];
  code text := '';
  i int;
begin
  foreach i in array picks loop
    code := code || substr(alphabet, 1 + (get_byte(bytes, i) % length(alphabet)), 1);
  end loop;
  return code;
end;
$$;

-- Lets the sign-up page check a parent's link details before making the account.
-- Answers only true or false, and only when the email AND the code match.
create or replace function public.check_family_link(child_email text, code text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where role = 'student'
      and email = lower(trim(child_email))
      and family_code = upper(replace(replace(trim(code), '-', ''), ' ', ''))
  );
$$;

-- Makes the profiles row from the details the sign-up page sends.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  new_role text := meta ->> 'role';
  child uuid;
begin
  if new_role is null or new_role not in ('student', 'parent') then
    raise exception 'Choose student or parent when signing up';
  end if;
  if new_role = 'parent' then
    select id into child from public.profiles
    where role = 'student'
      and email = lower(trim(meta ->> 'child_email'))
      and family_code = upper(replace(replace(trim(meta ->> 'family_code'), '-', ''), ' ', ''));
    if child is null then
      raise exception 'Child email and family code do not match a student account';
    end if;
  end if;
  insert into public.profiles (id, role, name, email, grade, linked_student_id, family_code)
  values (
    new.id,
    new_role,
    left(coalesce(nullif(trim(meta ->> 'name'), ''), 'Student'), 80),
    lower(new.email),
    case when new_role = 'student' then coalesce(nullif(meta ->> 'grade', '')::int, 7) end,
    child,
    case when new_role = 'student' then public.make_family_code() end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Row Level Security: everyone sees only their own rows, plus a parent sees their linked child's.
alter table public.profiles enable row level security;
alter table public.app_data enable row level security;

drop policy if exists "Read own and linked profile" on public.profiles;
create policy "Read own and linked profile" on public.profiles
  for select to authenticated
  using (id = auth.uid() or id = public.my_linked_student());

drop policy if exists "Read own and linked data" on public.app_data;
create policy "Read own and linked data" on public.app_data
  for select to authenticated
  using (owner_id = auth.uid() or owner_id = public.my_linked_student());

drop policy if exists "Add own and linked data" on public.app_data;
create policy "Add own and linked data" on public.app_data
  for insert to authenticated
  with check (owner_id = auth.uid() or owner_id = public.my_linked_student());

drop policy if exists "Update own and linked data" on public.app_data;
create policy "Update own and linked data" on public.app_data
  for update to authenticated
  using (owner_id = auth.uid() or owner_id = public.my_linked_student())
  with check (owner_id = auth.uid() or owner_id = public.my_linked_student());

-- Table access for signed-in users (Row Level Security above still limits which rows).
-- Logged-out visitors get nothing, and profiles stay read-only to the browser.
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.app_data from anon, authenticated;
grant select on table public.profiles to authenticated;
grant select, insert, update on table public.app_data to authenticated;

-- Only the functions the app needs are callable from the browser.
revoke all on function public.make_family_code() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.my_linked_student() from public, anon;
grant execute on function public.my_linked_student() to authenticated;
revoke all on function public.check_family_link(text, text) from public;
grant execute on function public.check_family_link(text, text) to anon, authenticated;

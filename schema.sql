-- IMAGL OFFICIAL Digital Community schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (id uuid primary key references auth.users(id) on delete cascade, display_name text, bio text default '', avatar_url text, role text not null default 'user', created_at timestamptz default now());
alter table public.profiles add column if not exists role text not null default 'user';
create table if not exists public.stories (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null, title text not null, body text not null, name text, category text default 'General', display_name text, is_anonymous boolean default false, contact_email text, youtube_permission boolean default false, allow_publication boolean default false, status text not null default 'pending' check(status in ('pending','accepted','rejected')), created_at timestamptz default now());
create table if not exists public.posts (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, content text not null check(length(content) between 1 and 1000), status text not null default 'approved' check(status in ('pending','approved','rejected')), created_at timestamptz default now());
create table if not exists public.post_likes (post_id uuid references public.posts(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade, created_at timestamptz default now(), primary key(post_id,user_id));
create table if not exists public.comments (id uuid primary key default gen_random_uuid(), post_id uuid references public.posts(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade, content text not null check(length(content) between 1 and 1000), created_at timestamptz default now());
create table if not exists public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, title text not null check(char_length(title) between 1 and 160), body text not null check(char_length(body) between 1 and 2000), is_read boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.questions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, question text not null check(length(question) between 1 and 2000), status text default 'new', created_at timestamptz default now());

-- Upgrade the earlier IMAGL tables created by the first website version.
alter table public.stories add column if not exists id uuid default gen_random_uuid();
alter table public.stories add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.stories add column if not exists name text;
alter table public.stories add column if not exists category text default 'General';
alter table public.stories add column if not exists display_name text;
alter table public.stories add column if not exists is_anonymous boolean default false;
alter table public.stories add column if not exists youtube_permission boolean default false;
alter table public.stories add column if not exists allow_publication boolean default false;
alter table public.stories alter column name drop not null;
alter table public.stories alter column contact_email drop not null;
alter table public.stories add column if not exists created_at timestamptz default now();
alter table public.posts add column if not exists id uuid default gen_random_uuid();
alter table public.posts add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.posts add column if not exists status text default 'approved';
alter table public.posts add column if not exists created_at timestamptz default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.stories'::regclass and contype='p') then alter table public.stories add constraint stories_pkey primary key(id); end if;
  if not exists (select 1 from pg_constraint where conrelid='public.posts'::regclass and contype='p') then alter table public.posts add constraint posts_pkey primary key(id); end if;
end $$;

create or replace function public.is_imagl_admin() returns boolean language sql stable set search_path=public as $ select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false); $;

-- Create a profile automatically after signup.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'display_name','')); return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security; alter table public.stories enable row level security; alter table public.posts enable row level security; alter table public.post_likes enable row level security; alter table public.comments enable row level security; alter table public.notifications enable row level security; alter table public.questions enable row level security;

-- Profiles: public display names/bios; users update only their own profile.
drop policy if exists profiles_read on public.profiles; create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_update_self on public.profiles; create policy profiles_update_self on public.profiles for update using(auth.uid()=id) with check(auth.uid()=id);
-- Stories: anonymous or signed-in submissions are pending; only approved stories are public. Admin sees/moderates all.
drop policy if exists stories_public_read on public.stories; create policy stories_public_read on public.stories for select using(status='accepted' or auth.uid()=user_id or public.is_imagl_admin());
drop policy if exists stories_submit on public.stories; create policy stories_submit on public.stories for insert with check(status='pending' and (user_id is null or user_id=auth.uid()));
drop policy if exists stories_admin_update on public.stories; create policy stories_admin_update on public.stories for update using(public.is_imagl_admin()) with check(public.is_imagl_admin());
-- Posts: signed-in users may create; public sees approved; admin moderates.
drop policy if exists posts_read on public.posts; create policy posts_read on public.posts for select using(status='approved' or user_id=auth.uid() or public.is_imagl_admin());
drop policy if exists posts_insert on public.posts; create policy posts_insert on public.posts for insert with check(auth.uid()=user_id);
drop policy if exists posts_admin_update on public.posts; create policy posts_admin_update on public.posts for update using(public.is_imagl_admin()) with check(public.is_imagl_admin());
-- Likes and comments.
drop policy if exists likes_read on public.post_likes; create policy likes_read on public.post_likes for select using(true);
drop policy if exists likes_insert_self on public.post_likes; create policy likes_insert_self on public.post_likes for insert with check(auth.uid()=user_id);
drop policy if exists likes_delete_self on public.post_likes; create policy likes_delete_self on public.post_likes for delete using(auth.uid()=user_id);
drop policy if exists comments_read on public.comments; create policy comments_read on public.comments for select using(true);
drop policy if exists comments_insert_self on public.comments; create policy comments_insert_self on public.comments for insert with check(auth.uid()=user_id);
drop policy if exists comments_delete_self_or_admin on public.comments; create policy comments_delete_self_or_admin on public.comments for delete using(auth.uid()=user_id or public.is_imagl_admin());
-- Private user data.
drop policy if exists notifications_self on public.notifications; create policy notifications_self on public.notifications for select to authenticated using((select auth.uid())=user_id);
drop policy if exists notifications_update_self on public.notifications; create policy notifications_update_self on public.notifications for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists notifications_admin_insert on public.notifications; create policy notifications_admin_insert on public.notifications for insert to authenticated with check(public.is_imagl_admin());
drop policy if exists questions_insert_self on public.questions; create policy questions_insert_self on public.questions for insert with check(auth.uid()=user_id);
drop policy if exists questions_admin_read on public.questions; create policy questions_admin_read on public.questions for select using(public.is_imagl_admin());

-- NOTE: never expose service_role key. Set admin role only from a trusted server / Supabase dashboard Auth user app_metadata, not from a public form.

-- IMAGL social-media upgrade for existing installations.
-- Safe to run more than once in Supabase SQL Editor.
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.posts add column if not exists image_url text;
alter table public.posts add column if not exists id uuid default gen_random_uuid();
alter table public.posts add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.posts add column if not exists status text not null default 'approved';
alter table public.posts add column if not exists created_at timestamptz not null default now();
alter table public.stories add column if not exists id uuid default gen_random_uuid();
alter table public.stories add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.stories add column if not exists title text;
alter table public.stories add column if not exists body text;
alter table public.stories add column if not exists name text;
alter table public.stories add column if not exists contact_email text;
alter table public.stories add column if not exists category text default 'General';
alter table public.stories add column if not exists display_name text;
alter table public.stories add column if not exists is_anonymous boolean default false;
alter table public.stories add column if not exists youtube_permission boolean default false;
alter table public.stories add column if not exists allow_publication boolean not null default false;
alter table public.stories add column if not exists status text not null default 'pending';
alter table public.stories add column if not exists voice_path text;
alter table public.stories add column if not exists created_at timestamptz not null default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.posts'::regclass and contype='p') then alter table public.posts add constraint posts_pkey primary key(id); end if;
  if not exists (select 1 from pg_constraint where conrelid='public.stories'::regclass and contype='p') then alter table public.stories add constraint stories_pkey primary key(id); end if;
end $$;
create or replace function public.is_imagl_admin() returns boolean language sql stable set search_path=public as $ select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false); $;
drop policy if exists stories_public_read on public.stories;
create policy stories_public_read on public.stories for select using ((status='accepted' and allow_publication=true) or auth.uid()=user_id or public.is_imagl_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voice-stories', 'voice-stories', false, 25165824, array['audio/webm','audio/mp4','audio/mpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists voice_upload_self on storage.objects;
create policy voice_upload_self on storage.objects for insert to authenticated with check (bucket_id = 'voice-stories' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists voice_read_owner_admin on storage.objects;
create policy voice_read_owner_admin on storage.objects for select to authenticated using (bucket_id = 'voice-stories' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_imagl_admin()));

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_not_self check (follower_id <> following_id)
);
create index if not exists follows_following_idx on public.follows(following_id);
create table if not exists public.community_stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  image_url text not null,
  caption text not null default '' check (length(caption) <= 300),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index if not exists community_stories_expiry_idx on public.community_stories(expires_at desc);

alter table public.follows enable row level security;
alter table public.community_stories enable row level security;
drop policy if exists follows_public_read on public.follows;
create policy follows_public_read on public.follows for select using (true);
drop policy if exists follows_insert_self on public.follows;
create policy follows_insert_self on public.follows for insert to authenticated with check (auth.uid() = follower_id and follower_id <> following_id);
drop policy if exists follows_delete_self on public.follows;
create policy follows_delete_self on public.follows for delete to authenticated using (auth.uid() = follower_id);
drop policy if exists community_stories_read_active on public.community_stories;
create policy community_stories_read_active on public.community_stories for select using (expires_at > now() or auth.uid() = user_id);
drop policy if exists community_stories_insert_self on public.community_stories;
create policy community_stories_insert_self on public.community_stories for insert to authenticated with check (auth.uid() = user_id and expires_at <= now() + interval '25 hours');
drop policy if exists community_stories_delete_self on public.community_stories;
create policy community_stories_delete_self on public.community_stories for delete to authenticated using (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-media', 'community-media', true, 8388608, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists community_media_public_read on storage.objects;
create policy community_media_public_read on storage.objects for select using (bucket_id = 'community-media');
drop policy if exists community_media_upload_self on storage.objects;
create policy community_media_upload_self on storage.objects for insert to authenticated with check (bucket_id = 'community-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists community_media_update_self on storage.objects;
create policy community_media_update_self on storage.objects for update to authenticated using (bucket_id = 'community-media' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'community-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists community_media_delete_self on storage.objects;
create policy community_media_delete_self on storage.objects for delete to authenticated using (bucket_id = 'community-media' and (storage.foldername(name))[1] = auth.uid()::text);

revoke all on public.follows, public.community_stories from anon, authenticated;
grant select on public.follows, public.community_stories to anon, authenticated;
grant insert, delete on public.follows, public.community_stories to authenticated;


-- Client-facing security hardening. Public may read, but only signed-in owners may post/follow/upload stories.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_imagl_admin() from public, anon, authenticated;
grant execute on function public.is_imagl_admin() to anon, authenticated;
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

drop policy if exists "Allow public to submit posts" on public.posts;
drop policy if exists imagl_guest_posts_insert_v1 on public.posts;
drop policy if exists posts_insert on public.posts;
drop policy if exists "Signed-in users create own posts" on public.posts;
create policy "Signed-in users create own posts" on public.posts
for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own posts" on public.posts;
create policy "Users delete own posts" on public.posts
for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists profiles_update_self on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
for update to authenticated using ((select auth.uid()) = id)
with check ((select auth.uid()) = id and role = 'user');

drop policy if exists follows_insert_self on public.follows;
create policy follows_insert_self on public.follows
for insert to authenticated with check ((select auth.uid()) = follower_id and follower_id <> following_id);
drop policy if exists follows_delete_self on public.follows;
create policy follows_delete_self on public.follows
for delete to authenticated using ((select auth.uid()) = follower_id);

drop policy if exists community_stories_read_active on public.community_stories;
create policy community_stories_read_active on public.community_stories
for select using (expires_at > now() or (select auth.uid()) = user_id);
drop policy if exists community_stories_insert_self on public.community_stories;
create policy community_stories_insert_self on public.community_stories
for insert to authenticated with check ((select auth.uid()) = user_id and expires_at > now() and expires_at <= now() + interval '25 hours');
drop policy if exists community_stories_delete_self on public.community_stories;
create policy community_stories_delete_self on public.community_stories
for delete to authenticated using ((select auth.uid()) = user_id);


-- Reaction and comment permissions: public reads, signed-in owner writes.
revoke all on public.posts, public.comments, public.profiles, public.reports, public.stories, public.post_likes from anon;
grant select on public.posts, public.comments, public.profiles, public.stories, public.post_likes to anon;
grant insert on public.stories to anon;

drop policy if exists comments_guest_insert on public.comments;
drop policy if exists comments_insert_self on public.comments;
create policy comments_insert_self on public.comments
for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists comments_delete_self_or_admin on public.comments;
create policy comments_delete_self_or_admin on public.comments
for delete to authenticated using ((select auth.uid()) = user_id or public.is_imagl_admin());
revoke update on public.comments from authenticated;

drop policy if exists post_likes_insert on public.post_likes;
create policy post_likes_insert on public.post_likes
for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists post_likes_read on public.post_likes;
create policy post_likes_read on public.post_likes
for select to anon, authenticated using (true);
drop policy if exists post_likes_update on public.post_likes;
drop policy if exists post_likes_delete_self on public.post_likes;
create policy post_likes_delete_self on public.post_likes
for delete to authenticated using ((select auth.uid()) = user_id);
revoke update on public.post_likes from anon, authenticated;
grant insert, delete on public.post_likes to authenticated;


-- Consolidate public story reads and keep submissions pending admin review.
drop policy if exists imagl_public_posts_read_v1 on public.posts;
drop policy if exists "Story owners and admins can read stories" on public.stories;
drop policy if exists stories_public_read on public.stories;
create policy stories_public_read on public.stories
for select to public using (
  (status = 'accepted' and allow_publication = true)
  or (select auth.uid()) = user_id
  or (select public.is_imagl_admin())
  or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);
drop policy if exists "Stories can be submitted by anyone" on public.stories;
create policy "Stories can be submitted by anyone" on public.stories
for insert to public with check (status = 'pending' and (user_id is null or (select auth.uid()) = user_id));
drop policy if exists "Admins update story status" on public.stories;
create policy "Admins update story status" on public.stories
for update to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
drop policy if exists "Admins read reports" on public.reports;
create policy "Admins read reports" on public.reports
for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
drop policy if exists "Users report posts" on public.reports;
create policy "Users report posts" on public.reports
for insert to authenticated with check ((select auth.uid()) = reporter_id);

revoke all on table public.notifications from anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (is_read) on table public.notifications to authenticated;
grant insert (user_id, title, body) on table public.notifications to authenticated;


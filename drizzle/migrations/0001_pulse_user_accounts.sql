create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  avatar_path text not null default '' check (char_length(avatar_path) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users read their own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Users create their own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "Users edit their own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Every new account gets its profile; a failure here must never block sign-up.
create or replace function public.create_pulse_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    insert into public.profiles (id, display_name)
    values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60))
    on conflict (id) do nothing;
  exception when others then
    raise warning 'create_pulse_profile failed: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke execute on function public.create_pulse_profile() from public, anon, authenticated;
create trigger pulse_profile_on_signup
  after insert on auth.users
  for each row execute function public.create_pulse_profile();

create table public.favorites (
  user_id uuid not null default auth.uid(),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null default '' check (char_length(title) <= 200),
  channel text not null default '' check (char_length(channel) <= 200),
  cover_url text not null default '' check (char_length(cover_url) <= 500),
  created_at timestamptz not null default now(),
  primary key (user_id, youtube_id)
);
create index favorites_user_created_idx on public.favorites (user_id, created_at desc);
grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;
alter table public.favorites enable row level security;
create policy "Users read their favourites" on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add favourites" on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users remove favourites" on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

create table public.watch_history (
  user_id uuid not null default auth.uid(),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null default '' check (char_length(title) <= 200),
  channel text not null default '' check (char_length(channel) <= 200),
  cover_url text not null default '' check (char_length(cover_url) <= 500),
  watched_at timestamptz not null default now(),
  primary key (user_id, youtube_id)
);
create index watch_history_user_watched_idx on public.watch_history (user_id, watched_at desc);
grant select, insert, update, delete on public.watch_history to authenticated;
grant all on public.watch_history to service_role;
alter table public.watch_history enable row level security;
create policy "Users read their history" on public.watch_history for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add to their history" on public.watch_history for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update their history" on public.watch_history for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users clear their history" on public.watch_history for delete to authenticated using (user_id = (select auth.uid()));

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);
create index collections_user_created_idx on public.collections (user_id, created_at);
grant select, insert, update, delete on public.collections to authenticated;
grant all on public.collections to service_role;
alter table public.collections enable row level security;
create policy "Users read their collections" on public.collections for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create collections" on public.collections for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users rename their collections" on public.collections for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their collections" on public.collections for delete to authenticated using (user_id = (select auth.uid()));

create table public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null default '' check (char_length(title) <= 200),
  channel text not null default '' check (char_length(channel) <= 200),
  cover_url text not null default '' check (char_length(cover_url) <= 500),
  added_at timestamptz not null default now(),
  primary key (collection_id, youtube_id)
);
create index collection_items_user_idx on public.collection_items (user_id, added_at desc);
grant select, insert, delete on public.collection_items to authenticated;
grant all on public.collection_items to service_role;
alter table public.collection_items enable row level security;
create policy "Users read their collection videos" on public.collection_items for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add videos to their collections" on public.collection_items for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.collections c where c.id = collection_id and c.user_id = (select auth.uid()))
  );
create policy "Users remove videos from their collections" on public.collection_items for delete to authenticated using (user_id = (select auth.uid()));
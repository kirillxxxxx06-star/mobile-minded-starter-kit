create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- The owner's address becomes the administrator once its email is confirmed.
create or replace function public.grant_pulse_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and lower(new.email) = 'kirillxxxxx06@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_pulse_admin() from public, anon, authenticated;
create trigger pulse_admin_on_confirm
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_pulse_admin();

create table public.rating_entries (
  id uuid primary key default gen_random_uuid(),
  place integer not null check (place between 1 and 10),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (char_length(title) between 1 and 200),
  channel text not null default '' check (char_length(channel) <= 200),
  description text not null default '' check (char_length(description) <= 5000),
  cover_url text not null default '' check (char_length(cover_url) <= 500),
  award integer not null check (award between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rating_entries_place_key unique (place) deferrable initially deferred
);
grant select, insert, update, delete on public.rating_entries to authenticated;
grant all on public.rating_entries to service_role;
alter table public.rating_entries enable row level security;
create policy "Admins read the draft rating" on public.rating_entries for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add to the draft rating" on public.rating_entries for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit the draft rating" on public.rating_entries for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete from the draft rating" on public.rating_entries for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.touch_rating_entry()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger rating_entries_touch before update on public.rating_entries
  for each row execute function public.touch_rating_entry();

create table public.published_ratings (
  id uuid primary key default gen_random_uuid(),
  entries jsonb not null,
  published_by uuid,
  published_at timestamptz not null default now()
);
create index published_ratings_published_at_idx on public.published_ratings (published_at desc);
grant select on public.published_ratings to anon;
grant select, insert on public.published_ratings to authenticated;
grant all on public.published_ratings to service_role;
alter table public.published_ratings enable row level security;
create policy "Anyone reads published ratings" on public.published_ratings for select to anon using (true);
create policy "Signed-in users read published ratings" on public.published_ratings for select to authenticated using (true);
create policy "Admins publish ratings" on public.published_ratings for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- Sets the places of the draft to the order of the given ids; runs as the caller, so only an admin's rows move.
create or replace function public.set_rating_order(_ids uuid[])
returns void
language plpgsql
set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if (select count(*) from public.rating_entries) <> coalesce(array_length(_ids, 1), 0)
     or exists (select 1 from public.rating_entries where id <> all (_ids)) then
    raise exception 'order must list every entry once';
  end if;
  update public.rating_entries e set place = o.ord
    from unnest(_ids) with ordinality as o(id, ord)
    where e.id = o.id;
end;
$$;
revoke execute on function public.set_rating_order(uuid[]) from public, anon;
grant execute on function public.set_rating_order(uuid[]) to authenticated, service_role;

-- Saves the draft as the rating the app shows; runs as the caller, so the insert policy decides.
create or replace function public.publish_rating()
returns uuid
language plpgsql
set search_path = public
as $$
declare
  _id uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.published_ratings (entries, published_by)
  select coalesce(jsonb_agg(jsonb_build_object(
      'place', place, 'youtubeId', youtube_id, 'title', title, 'channel', channel,
      'description', description, 'coverUrl', cover_url, 'award', award) order by place), '[]'::jsonb),
    auth.uid()
  from public.rating_entries
  returning id into _id;
  return _id;
end;
$$;
revoke execute on function public.publish_rating() from public, anon;
grant execute on function public.publish_rating() to authenticated, service_role;

insert into public.rating_entries (place, youtube_id, title, channel, award) values
  (1, 'fJ9rUzIMcZQ', 'Queen – Bohemian Rhapsody', 'Queen Official', 1),
  (2, 'aqz-KE-bpKQ', 'Big Buck Bunny — короткометражный фильм', 'Blender', 2),
  (3, 'hT_nvWreIhg', 'OneRepublic – Counting Stars', 'OneRepublic', 3),
  (4, 'YQHsXMglC9A', 'Adele – Hello', 'Adele', 4),
  (5, 'OPf0YbXqDm0', 'Mark Ronson – Uptown Funk ft. Bruno Mars', 'Mark Ronson', 5),
  (6, 'JGwWNGJdvx8', 'Ed Sheeran – Shape of You', 'Ed Sheeran', 6),
  (7, 'kJQP7kiw5Fk', 'Luis Fonsi – Despacito ft. Daddy Yankee', 'Luis Fonsi', 7),
  (8, 'RgKAFK5djSk', 'Wiz Khalifa – See You Again ft. Charlie Puth', 'Wiz Khalifa', 8),
  (9, '9bZkp7q19f0', 'PSY – Gangnam Style', 'officialpsy', 9),
  (10, 'jNQXAC9IVRw', 'Me at the zoo — первое видео YouTube', 'jawed', 10);

insert into public.published_ratings (entries)
select jsonb_agg(jsonb_build_object(
  'place', place, 'youtubeId', youtube_id, 'title', title, 'channel', channel,
  'description', description, 'coverUrl', cover_url, 'award', award) order by place)
from public.rating_entries;
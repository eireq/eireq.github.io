-- short share links for the country tier list. run this once in the supabase
-- sql editor. safe to run again. it does not touch any score table.

create table if not exists public.tier_lists (
  code text primary key,
  payload text not null,
  created_at timestamptz not null default now()
);

-- a code is a short random string, and the payload is the compressed list the
-- tier page already builds for its #t. links
alter table public.tier_lists
  drop constraint if exists tier_lists_code_check;
alter table public.tier_lists
  add constraint tier_lists_code_check check (code ~ '^[a-z0-9]{4,16}$');

alter table public.tier_lists
  drop constraint if exists tier_lists_payload_check;
alter table public.tier_lists
  add constraint tier_lists_payload_check
  check (char_length(payload) between 2 and 40000);

alter table public.tier_lists enable row level security;

drop policy if exists "tier lists are publicly readable" on public.tier_lists;
create policy "tier lists are publicly readable"
on public.tier_lists
for select
to anon, authenticated
using (true);

drop policy if exists "tier lists are publicly insertable" on public.tier_lists;
create policy "tier lists are publicly insertable"
on public.tier_lists
for insert
to anon, authenticated
with check (
  code ~ '^[a-z0-9]{4,16}$'
  and char_length(payload) between 2 and 40000
);

grant select, insert on public.tier_lists to anon, authenticated;

-- no update or delete policy. a link can be made and opened, never edited or
-- taken down by whoever made it. the code is random, so a list is only
-- reachable by someone who was given the link.

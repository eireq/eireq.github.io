-- short share links for a lingo language. run this once in the supabase sql
-- editor. safe to run again. it does not touch any score table.
--
-- the shape copies public.tier_lists deliberately: a language is stored once
-- and the url carries only the code, so a share link fits in a message and no
-- account is needed.

create table if not exists public.lingo_languages (
  code text primary key,
  payload text not null,
  created_at timestamptz not null default now()
);

-- a code is a short random string, and the payload is the base64url language
alter table public.lingo_languages
  drop constraint if exists lingo_languages_code_check;
alter table public.lingo_languages
  add constraint lingo_languages_code_check check (code ~ '^[a-z0-9]{4,16}$');

-- a language is bigger than a tier list: it carries named words and phrases,
-- and every word can hold up to 80 characters
alter table public.lingo_languages
  drop constraint if exists lingo_languages_payload_check;
alter table public.lingo_languages
  add constraint lingo_languages_payload_check
  check (char_length(payload) between 2 and 40000);

alter table public.lingo_languages enable row level security;

drop policy if exists "lingo languages are publicly readable" on public.lingo_languages;
create policy "lingo languages are publicly readable"
on public.lingo_languages
for select
to anon, authenticated
using (true);

drop policy if exists "lingo languages are publicly insertable" on public.lingo_languages;
create policy "lingo languages are publicly insertable"
on public.lingo_languages
for insert
to anon, authenticated
with check (
  code ~ '^[a-z0-9]{4,16}$'
  and char_length(payload) between 2 and 40000
);

grant select, insert on public.lingo_languages to anon, authenticated;

-- no update or delete policy, matching tier_lists. a link can be made and
-- opened, never edited or taken down by whoever made it. the code is random,
-- so a language is only reachable by someone who was given the link.

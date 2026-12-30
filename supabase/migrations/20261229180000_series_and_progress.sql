-- Episodic series + evidence-based word tracking.
--
-- 1. chinese_series: a serial story with a fixed plot plan. Episodes are rows in
--    chinese_stories with series_id + episode_number.
-- 2. chinese_vocab_items gains reading evidence. A word is KNOWN when known_at is
--    set: read untapped in 3 finished episodes, held in flashcards for 21+ days,
--    or marked known by hand. Tapping a word clears it.
-- 3. New status 'seen': met in a story but not yet known.
-- 4. Backfill: the old app marked every untapped word 'known' after one story.
--    Re-derive that from the stories actually read.
--
-- Scoped to chinese_* only; other apps' tables are untouched.

begin;
set local lock_timeout = '5s'; -- give up rather than block other apps on this database

-- 1. Series ---------------------------------------------------------------

create table public.chinese_series (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  language        text not null,
  title           text not null,
  title_english   text not null,
  source          text,                          -- the classic it retells; null = original
  premise         text not null,                 -- English hook shown to the reader
  world           text not null,                 -- characters + tone, for the writer
  plan            jsonb not null,                -- [{summary, beats, cut, words[]}]
  total_episodes  integer not null check (total_episodes > 0),
  level           real not null check (level between 1 and 6),
  status          text not null default 'active' check (status in ('active', 'finished', 'dropped')),
  draft           jsonb,                         -- episode in progress between writing stages
  preparing_since timestamptz,                   -- lock so two tabs don't write the same episode
  created_at      timestamptz not null default now(),
  last_read_at    timestamptz not null default now()
);

create index chinese_series_user_lang_idx on public.chinese_series (user_id, language, last_read_at desc);

alter table public.chinese_series enable row level security;
create policy "own rows" on public.chinese_series for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.chinese_series from anon;
grant select, insert, update, delete on public.chinese_series to authenticated;

alter table public.chinese_stories
  add column series_id         uuid references public.chinese_series(id) on delete cascade,
  add column episode_number    integer,
  add column annotation        jsonb,            -- {lines:[{tokens,translation}], gloss, recap}
  add column planned_words     text[] not null default '{}',
  add column tapped_words      text[] not null default '{}',
  add column unique_word_count integer,
  add constraint chinese_stories_series_episode_key unique (series_id, episode_number),
  add constraint chinese_stories_episode_pair_check check ((series_id is null) = (episode_number is null));

create index if not exists chinese_stories_user_lang_idx on public.chinese_stories (user_id, language);

-- 2. Reading evidence -----------------------------------------------------

alter table public.chinese_vocab_items
  add column clean_reads    integer not null default 0,  -- finished episodes read past it untapped, since the last tap
  add column taps           integer not null default 0,
  add column known_at       timestamptz,
  add column first_sentence text,
  add column first_story_id uuid references public.chinese_stories(id) on delete set null;

create index chinese_vocab_items_first_story_idx on public.chinese_vocab_items (first_story_id);

-- 3 + 4. Backfill ---------------------------------------------------------

with reads as (
  select v.id, s.read_at, row_number() over (partition by v.id order by s.read_at) as nth
  from public.chinese_vocab_items v
  join public.chinese_stories s
    on s.user_id = v.user_id and s.language = v.language and s.is_read
   and position(lower(v.word) in lower(s.content)) > 0
  where v.status = 'known'
), evidence as (
  select v.id, count(r.nth)::int as n, max(r.read_at) filter (where r.nth = 3) as third_read
  from public.chinese_vocab_items v left join reads r on r.id = v.id
  where v.status = 'known'
  group by v.id
)
update public.chinese_vocab_items v
set clean_reads = greatest(e.n, 1),
    known_at    = case when e.n >= 3 then coalesce(e.third_read, v.last_review, v.created_at, now()) end,
    status      = case when e.n >= 3 then 'known' else 'seen' end
from evidence e where e.id = v.id;

update public.chinese_vocab_items
set known_at = coalesce(last_review, created_at, now())
where status = 'review' and stability >= 21;

-- Functions ---------------------------------------------------------------
-- All run as the caller, so row level security still applies.

-- Claim a series for one writing stage. Null means another tab is writing it now.
-- A claim older than 90 seconds belongs to a request that died, so it can be taken over.
create function public.chinese_claim_series(p_series_id uuid)
returns jsonb
language sql security invoker set search_path = ''
as $$
  update public.chinese_series set preparing_since = now()
  where id = p_series_id and user_id = (select auth.uid())
    and (preparing_since is null or preparing_since < now() - interval '90 seconds')
  returning jsonb_build_object('draft', draft);
$$;

-- Save a finished episode and capture every word in it, in one transaction.
create function public.chinese_publish_episode(p_series_id uuid, p_episode jsonb, p_words jsonb)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_user  uuid := (select auth.uid());
  v_lang  text;
  v_story uuid;
  v_new   integer;
begin
  select language into v_lang from public.chinese_series where id = p_series_id and user_id = v_user for update;
  if v_lang is null then raise exception 'Series not found'; end if;

  select count(*) into v_new
  from (select distinct w ->> 'word' as word from jsonb_array_elements(p_words) w) x
  where not exists (
    select 1 from public.chinese_vocab_items v
    where v.user_id = v_user and v.language = v_lang and v.word = x.word
      and (v.clean_reads > 0 or v.taps > 0 or v.status <> 'seen'));

  insert into public.chinese_stories
    (user_id, language, title, content, difficulty_level, new_word_count, series_id, episode_number,
     annotation, planned_words, debug_prompt)
  values
    (v_user, v_lang, p_episode ->> 'title', p_episode ->> 'content', (p_episode ->> 'level')::int, v_new,
     p_series_id, (p_episode ->> 'number')::int, p_episode -> 'annotation',
     array(select jsonb_array_elements_text(p_episode -> 'planned_words')), p_episode ->> 'debug_prompt')
  returning id into v_story;

  insert into public.chinese_vocab_items
    (user_id, language, word, pinyin, definition, first_sentence, first_story_id, status)
  select distinct on (w ->> 'word')
    v_user, v_lang, w ->> 'word', w ->> 'reading', w ->> 'meaning', w ->> 'sentence', v_story, 'seen'
  from jsonb_array_elements(p_words) w
  on conflict (user_id, word, language) do update set
    pinyin         = coalesce(chinese_vocab_items.pinyin, excluded.pinyin),
    definition     = coalesce(chinese_vocab_items.definition, excluded.definition),
    first_sentence = coalesce(chinese_vocab_items.first_sentence, excluded.first_sentence),
    first_story_id = coalesce(chinese_vocab_items.first_story_id, excluded.first_story_id);

  update public.chinese_series set draft = null, preparing_since = null where id = p_series_id;
  return v_story;
end $$;

-- The reader tapped a word: they don't know it (any more).
create function public.chinese_record_tap(
  p_story_id uuid, p_word text, p_reading text, p_meaning text, p_sentence text)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  v_user  uuid := (select auth.uid());
  v_story public.chinese_stories;
begin
  select * into v_story from public.chinese_stories where id = p_story_id and user_id = v_user for update;
  if v_story.id is null then raise exception 'Story not found'; end if;
  if p_word = any (v_story.tapped_words) then return; end if;

  update public.chinese_stories set tapped_words = array_append(tapped_words, p_word) where id = p_story_id;

  insert into public.chinese_vocab_items
    (user_id, language, word, pinyin, definition, first_sentence, first_story_id, status, taps, next_review)
  values (v_user, v_story.language, p_word, p_reading, p_meaning, p_sentence, p_story_id, 'learning', 1, now())
  on conflict (user_id, word, language) do update set
    taps           = chinese_vocab_items.taps + 1,
    clean_reads    = 0,
    known_at       = null,
    next_review    = now(),
    status         = case when chinese_vocab_items.status in ('review', 'relearning') then chinese_vocab_items.status else 'learning' end,
    pinyin         = coalesce(chinese_vocab_items.pinyin, excluded.pinyin),
    definition     = coalesce(chinese_vocab_items.definition, excluded.definition),
    first_sentence = coalesce(chinese_vocab_items.first_sentence, excluded.first_sentence);
end $$;

-- Finish an episode: every untapped word gains one clean read. Safe to call twice.
create function public.chinese_finish_episode(p_story_id uuid, p_words text[])
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_user   uuid := (select auth.uid());
  v_story  public.chinese_stories;
  v_words  text[] := array(select distinct unnest(p_words));
  v_tapped text[];
  v_known  text[];
begin
  select * into v_story from public.chinese_stories where id = p_story_id and user_id = v_user for update;
  if v_story.id is null then raise exception 'Story not found'; end if;
  v_tapped := array(select unnest(v_story.tapped_words) intersect select unnest(v_words));

  if not v_story.is_read then
    insert into public.chinese_vocab_items (user_id, language, word, status, first_story_id)
    select v_user, v_story.language, w, 'seen', p_story_id from unnest(v_words) w
    on conflict (user_id, word, language) do nothing;

    with up as (
      update public.chinese_vocab_items v
      set clean_reads = v.clean_reads + 1,
          known_at    = case when v.clean_reads + 1 >= 3 then coalesce(v.known_at, now()) else v.known_at end,
          status      = case when v.clean_reads + 1 >= 3 and v.status in ('seen', 'new', 'learning') then 'known' else v.status end
      where v.user_id = v_user and v.language = v_story.language
        and v.word = any (v_words) and not v.word = any (v_tapped)
      returning v.word, v.known_at)
    select coalesce(array_agg(word), '{}') into v_known from up where known_at = now();

    update public.chinese_stories
    set is_read = true, read_at = now(), tapped_word_count = cardinality(v_tapped), unique_word_count = cardinality(v_words)
    where id = p_story_id;

    update public.chinese_series
    set last_read_at = now(),
        status = case when v_story.episode_number >= total_episodes then 'finished' else status end
    where id = v_story.series_id;
  end if;

  return jsonb_build_object(
    'already_read', v_story.is_read,
    'unique_words', cardinality(v_words),
    'tapped', to_jsonb(v_tapped),
    'newly_known', to_jsonb(coalesce(v_known, '{}')));
end $$;

revoke execute on function public.chinese_claim_series(uuid) from public, anon;
grant execute on function public.chinese_claim_series(uuid) to authenticated;
revoke execute on function public.chinese_publish_episode(uuid, jsonb, jsonb) from public, anon;
revoke execute on function public.chinese_record_tap(uuid, text, text, text, text) from public, anon;
revoke execute on function public.chinese_finish_episode(uuid, text[]) from public, anon;
grant execute on function public.chinese_publish_episode(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.chinese_record_tap(uuid, text, text, text, text) to authenticated;
grant execute on function public.chinese_finish_episode(uuid, text[]) to authenticated;

commit;

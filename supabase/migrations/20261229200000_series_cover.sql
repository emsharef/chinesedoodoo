-- Which picture a series carries on its cover (see lib/covers.ts).
begin;
set local lock_timeout = '5s';
alter table public.chinese_series add column cover text not null default 'lantern';
commit;

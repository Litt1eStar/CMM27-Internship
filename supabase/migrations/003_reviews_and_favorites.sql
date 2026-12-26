-- =====================================================================
-- 003: senior reviews (from the yearly survey) and student favourites.
-- Run once, after 002, in the SQL Editor (or psql). Only adds things, so the
-- site that is already live keeps working.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- Reviews. Anonymous: the reviewer's student ID is never stored.
-- ---------------------------------------------------------------------
create table public.company_reviews (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id) on delete restrict,
  source_key        text not null unique,  -- survey timestamp; makes the import repeatable
  position          text not null,
  work_description  text,
  tools             text,
  start_time        time,
  end_time          time,
  daily_pay         text not null check (daily_pay in ('NONE', 'UNDER_300', 'EXACT_300', 'OVER_300')),
  benefits          text,
  company_size      text,
  apply_methods     text,
  news_channels     text,
  reply_time        text,
  liked             text,
  disliked          text,
  preparation       text,
  rating_overall    smallint not null check (rating_overall between 1 and 5),
  rating_system     smallint check (rating_system between 1 and 5),
  rating_mentoring  smallint check (rating_mentoring between 1 and 5),
  rating_hours      smallint check (rating_hours between 1 and 5),
  rating_benefits   smallint check (rating_benefits between 1 and 5),
  rating_role_match smallint check (rating_role_match between 1 and 5),
  rating_difficulty smallint check (rating_difficulty between 1 and 5),
  rating_workload   smallint check (rating_workload between 1 and 5),
  rating_cost       smallint check (rating_cost between 1 and 5),
  rating_commute    smallint check (rating_commute between 1 and 5),
  recommended       boolean not null,
  is_hidden         boolean not null default false,
  hidden_by         uuid references public.users(id),
  hidden_at         timestamptz,
  created_at        timestamptz not null default now(),

  constraint company_reviews_hidden_consistent check (
    is_hidden = (hidden_by is not null) and is_hidden = (hidden_at is not null)
  )
);

create index company_reviews_company_idx on public.company_reviews (company_id);

-- ---------------------------------------------------------------------
-- Favourites
-- ---------------------------------------------------------------------
create table public.company_favorites (
  user_id    uuid not null references public.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, company_id)
);

create index company_favorites_company_idx on public.company_favorites (company_id);

create function public.company_favorites_students_only()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from public.users where id = new.user_id and role = 'STUDENT') then
    raise exception 'NOT_A_STUDENT: only students can save companies';
  end if;
  return new;
end;
$$;

create trigger company_favorites_students_only
  before insert or update on public.company_favorites
  for each row execute function public.company_favorites_students_only();

-- ---------------------------------------------------------------------
-- Directory: same columns in the same order, plus a summary of visible reviews
-- ---------------------------------------------------------------------
create or replace view public.company_directory with (security_invoker = true) as
select c.id, c.name, c.url, c.work_mode, c.source_type, c.note,
       c.business_type_id, bt.name_th as business_type,
       c.created_by, u.full_name as created_by_name,
       c.created_at, c.updated_at,
       r.review_count, r.avg_overall, r.recommend_count,
       r.paid_count > 0 as is_paid,
       r.recommend_count * 2 > r.review_count as is_recommended
from public.companies c
join public.business_types bt on bt.id = c.business_type_id
left join public.users u on u.id = c.created_by
cross join lateral (
  select count(*)::int                                          as review_count,
         round(avg(v.rating_overall), 1)                        as avg_overall,
         (count(*) filter (where v.recommended))::int           as recommend_count,
         (count(*) filter (where v.daily_pay <> 'NONE'))::int   as paid_count
  from public.company_reviews v
  where v.company_id = c.id and not v.is_hidden
) r;

-- ---------------------------------------------------------------------
-- Lock down: only the service role can touch data.
-- ---------------------------------------------------------------------
alter table public.company_reviews   enable row level security;
alter table public.company_favorites enable row level security;
revoke all on public.company_reviews, public.company_favorites, public.company_directory
  from anon, authenticated;
revoke execute on function public.company_favorites_students_only() from public, anon, authenticated;

commit;

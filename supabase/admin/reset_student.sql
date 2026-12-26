-- =====================================================================
-- Reset ONE student back to the start (ยังไม่เตรียมตัว).
--
-- What it does, for the student ID you set below:
--   * Resume, Portfolio, submitted and confirmed are cleared; status becomes NOT_STARTED.
--   * Their timeline keeps only the INITIALIZED entry (set to NOT_STARTED); every later
--     entry is deleted, as if those steps never happened. This cannot be undone.
--   * The account link (Google sign-in), name, email and student ID are not touched.
--
-- Progress is normally forward-only and the timeline immutable. This script switches the two
-- guards off only inside its own single statement: if anything fails, the whole thing rolls
-- back and the guards stay on.
--
-- How to run (Supabase SQL Editor or psql):
--   1. Run PART 1 alone to check you have the right student.
--   2. In PART 2, set v_student_id and change v_confirm from 'no' to 'yes'. Run PART 2.
--   3. Run PART 3 to see the result.
--   Never commit this file with 'yes' or a real student ID.
-- =====================================================================

-- ---------------------------------------------------------------------
-- PART 1: look before you reset (read-only). Put the student ID in the quotes.
-- ---------------------------------------------------------------------
select u.student_id, u.full_name, u.email, u.current_status,
       u.is_resume_ready, u.is_portfolio_ready, (u.auth_user_id is not null) as is_linked,
       (select count(*) from public.status_timeline_logs l where l.user_id = u.id) as timeline_rows
from public.users u
where u.student_id = '00000000000';

-- ---------------------------------------------------------------------
-- PART 2: the reset.
-- ---------------------------------------------------------------------
do $$
declare
  v_student_id text := '00000000000';  -- the 11-digit student ID to reset
  v_confirm    text := 'no';           -- change to 'yes' to really run it
  v_user       public.users%rowtype;
  v_deleted    int;
begin
  if v_confirm is distinct from 'yes' then
    raise exception 'Refusing to reset: set v_confirm to ''yes'' in PART 2';
  end if;

  select * into v_user from public.users where student_id = v_student_id for update;
  if not found then
    raise exception 'No user with student ID %', v_student_id;
  end if;
  if v_user.role <> 'STUDENT' then
    raise exception 'User % is not a student', v_student_id;
  end if;

  -- Guards off, only inside this statement.
  alter table public.users disable trigger users_forward_only;
  alter table public.status_timeline_logs disable trigger status_timeline_logs_no_update;

  update public.users
     set is_resume_ready    = false,
         is_portfolio_ready = false,
         current_status     = 'NOT_STARTED',
         updated_at         = now()
   where id = v_user.id;
  -- (users_timeline only logs forward steps, so this update writes no timeline row.)

  delete from public.status_timeline_logs
   where user_id = v_user.id and event <> 'INITIALIZED';
  get diagnostics v_deleted = row_count;

  update public.status_timeline_logs
     set new_status = 'NOT_STARTED'
   where user_id = v_user.id and event = 'INITIALIZED' and new_status <> 'NOT_STARTED';

  -- Guards back on.
  alter table public.status_timeline_logs enable trigger status_timeline_logs_no_update;
  alter table public.users enable trigger users_forward_only;

  raise notice 'Reset % (%): was %, removed % timeline entries',
    v_student_id, coalesce(v_user.full_name, 'not signed in'), v_user.current_status, v_deleted;
end $$;

-- ---------------------------------------------------------------------
-- PART 3: check the result and that both guards are back on.
-- ---------------------------------------------------------------------
select u.student_id, u.current_status, u.is_resume_ready, u.is_portfolio_ready,
       (select string_agg(l.event::text, ', ' order by l.changed_at)
          from public.status_timeline_logs l where l.user_id = u.id) as timeline
from public.users u
where u.student_id = '00000000000';

select tgname, tgenabled = 'O' as enabled
from pg_trigger
where tgname in ('users_forward_only', 'status_timeline_logs_no_update');

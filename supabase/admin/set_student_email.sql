-- =====================================================================
-- Let ONE student link when the name check rejects them.
--
-- First make sure in person that the student really owns this ID. Then put
-- their KMUTT email on the record: they are linked automatically the next
-- time they sign in, without typing an ID.
--
--   1. Set the student ID and email below, and change v_confirm to 'yes'.
--   2. Run it in the Supabase SQL Editor.
--   Never commit this file with 'yes', a real student ID or a real email.
-- =====================================================================
do $$
declare
  v_student_id text := '00000000000';
  v_email      text := 'firstname.surn@mail.kmutt.ac.th';
  v_confirm    text := 'no';
  v_user       public.users%rowtype;
begin
  if v_confirm is distinct from 'yes' then
    raise exception 'Refusing to run: set v_confirm to ''yes''';
  end if;
  v_email := lower(btrim(v_email));
  if v_email !~ '^[^@[:space:]]+@mail\.kmutt\.ac\.th$' then
    raise exception 'Not a KMUTT student email: %', v_email;
  end if;

  select * into v_user from public.users
   where student_id = v_student_id and role = 'STUDENT' for update;
  if not found then
    raise exception 'No student with ID %', v_student_id;
  end if;
  if v_user.auth_user_id is not null then
    raise exception 'This ID is already linked to %. Unlink it first (advisor page).', v_user.email;
  end if;

  update public.users set email = v_email where id = v_user.id;
  raise notice 'Saved. % can now sign in with %', v_user.full_name, v_email;
end $$;

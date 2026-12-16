-- Only server-side administration may change identity and access level.
-- The own-profile RLS policy alone restricts rows, not which fields can change.
revoke update, delete, truncate on public.students from public, anon, authenticated;
grant update (name, phone, last_seen) on public.students to authenticated;

-- An old session must never be able to recreate a deleted profile. Keep the
-- parent protected until this operation has checked and removed the profile.
alter table public.students
  add constraint students_auth_user_id_fkey
  foreign key (auth_user_id) references auth.users(id) on delete restrict;

-- The server derives the actor from the verified login. Recheck both identities
-- under lock so a concurrent promotion or first login cancels stale confirmation.
create or replace function public.delete_student_account(
  p_actor_auth_id uuid,
  p_student_id uuid,
  p_confirmation_email text,
  p_expected_signed_in boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target record;
  confirmed text := lower(btrim(p_confirmation_email));
begin
  perform 1 from public.students s
  where s.auth_user_id = p_actor_auth_id and s.access_level = 3
  for share;
  if not found then
    return jsonb_build_object('success', false, 'reason', 'forbidden');
  end if;

  select s.email, s.access_level, s.auth_user_id, u.email as auth_email,
         u.last_sign_in_at is not null as signed_in
    into target
    from public.students s join auth.users u on u.id = s.auth_user_id
    where s.id = p_student_id
    for update of s, u;
  if not found then
    return jsonb_build_object('success', false, 'reason', 'not_found');
  end if;
  if target.auth_user_id = p_actor_auth_id or target.access_level not in (1, 2) then
    return jsonb_build_object('success', false, 'reason', 'protected');
  end if;
  if coalesce(confirmed, '') = ''
     or lower(target.email) is distinct from confirmed
     or lower(target.auth_email) is distinct from confirmed
     or target.signed_in is distinct from p_expected_signed_in then
    return jsonb_build_object('success', false, 'reason', 'changed');
  end if;

  -- Never remove shared content or overwrite authorship for a former admin.
  if exists (select 1 from storage.objects where owner_id = target.auth_user_id::text)
     or exists (select 1 from public.exam_questions
                where created_by = p_student_id or updated_by = p_student_id) then
    return jsonb_build_object('success', false, 'reason', 'linked_content');
  end if;

  -- Existing FKs handle lesson progress, module grants, attempts and sessions.
  -- A failure in either delete aborts the entire transaction.
  delete from public.students where id = p_student_id and auth_user_id = target.auth_user_id;
  if not found then raise exception 'Profile deletion failed'; end if;
  delete from auth.users where id = target.auth_user_id;
  if not found then raise exception 'Login deletion failed'; end if;

  return jsonb_build_object('success', true, 'student_id', p_student_id);
end;
$$;

revoke all on function public.delete_student_account(uuid, uuid, text, boolean)
  from public, anon, authenticated;
grant execute on function public.delete_student_account(uuid, uuid, text, boolean)
  to service_role;
notify pgrst, 'reload schema';

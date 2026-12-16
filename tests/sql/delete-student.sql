-- Run only through scripts/test-delete-student-db.sh in its disposable cluster.
\set ON_ERROR_STOP on
begin;
create function pg_temp.check_true(ok boolean, scenario text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'Failed: %', scenario; end if;
end;
$$;
create function pg_temp.expect_refusal(actor uuid, target uuid, email text, signed_in boolean, reason text)
returns void language sql as $$
  select pg_temp.check_true(
    public.delete_student_account(actor, target, email, signed_in)
      @> jsonb_build_object('success', false, 'reason', reason),
    'Expected refusal: ' || reason)
$$;

\set rpc 'public.delete_student_account(uuid,uuid,text,boolean)'
select pg_temp.check_true(not has_function_privilege('anon', :'rpc', 'execute')
  and not has_function_privilege('authenticated', :'rpc', 'execute')
  and has_function_privilege('service_role', :'rpc', 'execute'), 'service only');

insert into auth.users(email, last_sign_in_at) values
  ('admin@test.invalid', now()), ('admin2@test.invalid', now()),
  ('sam@test.invalid', now()), ('sam2@test.invalid', now()), ('invite@test.invalid', null);
insert into public.students(auth_user_id, email, access_level)
select id, email, case when email like 'admin%' then 3 when last_sign_in_at is null then 1 else 2 end
from auth.users;
select id as actor, auth_user_id as actor_auth from public.students where email = 'admin@test.invalid' \gset
select id as admin2 from public.students where email = 'admin2@test.invalid' \gset
select id as target, auth_user_id as target_auth from public.students where email = 'sam@test.invalid' \gset
select id as other, auth_user_id as other_auth from public.students where email = 'sam2@test.invalid' \gset
select id as invite, auth_user_id as invite_auth from public.students where email = 'invite@test.invalid' \gset

-- Check column privileges before any dependent records can block an id change.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = :'other_auth';
update public.students set name = 'Still editable';
do $$begin
  begin
    update public.students set access_level = 3;
    raise exception 'Student could grant admin rights';
  exception when insufficient_privilege then null; end;
  begin
    update public.students set id = gen_random_uuid();
    raise exception 'Student could change profile id';
  exception when insufficient_privilege then null; end;
end;$$;
select pg_temp.check_true((select id = :'other' and name = 'Still editable' and access_level = 2
  from public.students), 'own profile can still be edited');
reset role;

-- Give the two similarly named students the same course and independent history.
insert into auth.sessions(user_id) values (:'target_auth'), (:'target_auth'), (:'other_auth');
insert into public.progress(student_id, lesson_id, watched)
values (:'target', 1, true), (:'other', 1, true);
insert into public.lesson_action_progress(student_id, lesson_id, action_index, completed)
select student_id, lesson_id, 0, true from public.progress;
insert into public.student_module_access(student_id, module_id, granted_by)
select student_id, 1, :'actor' from public.progress;
insert into public.exam_results(student_id, exam_id, score, passed)
select student_id, 1, 100, true from public.progress;
insert into public.exam_attempts(student_id, exam_id, module_id)
select student_id, 1, 1 from public.progress;
select question_id as question, id as option from public.exam_answer_options where is_correct limit 1 \gset
insert into public.exam_attempt_questions(attempt_id, question_id, order_index, question_snapshot,
  options_snapshot, correct_option_id, correct_option_snapshot)
select id, :question, 1, 'Q', '[]', :option, 'A' from public.exam_attempts;
insert into public.exam_attempt_answers(attempt_id, question_id, selected_option_id, is_correct,
  question_snapshot, selected_option_snapshot, correct_option_snapshot)
select id, :question, :option, true, 'Q', 'A', 'A' from public.exam_attempts;

set local request.jwt.claim.role = 'service_role';
set local role service_role;
select pg_temp.expect_refusal(:'other_auth', :'target', 'sam@test.invalid', true, 'forbidden');
select pg_temp.expect_refusal(:'actor_auth', :'actor', 'admin@test.invalid', true, 'protected');
select pg_temp.expect_refusal(:'actor_auth', :'admin2', 'admin2@test.invalid', true, 'protected');
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam2@test.invalid', true, 'changed');
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam@test.invalid', false, 'changed');
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam@test.invalid', null, 'changed');
select pg_temp.expect_refusal(:'actor_auth', :'invite', 'invite@test.invalid', true, 'changed');
reset role;

update auth.users set email = 'new@test.invalid' where id = :'target_auth';
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam@test.invalid', true, 'changed');
select pg_temp.expect_refusal(:'actor_auth', :'target', 'new@test.invalid', true, 'changed');
update auth.users set email = 'sam@test.invalid' where id = :'target_auth';
insert into storage.objects(owner_id) values (:'target_auth');
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam@test.invalid', true, 'linked_content');
delete from storage.objects where owner_id = :'target_auth';
update public.exam_questions set created_by = :'target' where id = :question;
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam@test.invalid', true, 'linked_content');
update public.exam_questions set created_by = null, updated_by = :'target' where id = :question;
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam@test.invalid', true, 'linked_content');
update public.exam_questions set updated_by = null where id = :question;

-- Force the second delete to fail after the profile and course cascades ran.
create table public.login_guard(user_id uuid references auth.users(id) on delete restrict);
insert into public.login_guard values (:'target_auth');
do $$begin
  begin
    perform public.delete_student_account(
      (select auth_user_id from public.students where email = 'admin@test.invalid'),
      (select id from public.students where email = 'sam@test.invalid'), 'sam@test.invalid', true);
    raise exception 'Expected foreign key violation';
  exception when foreign_key_violation then null; end;
end;$$;
select pg_temp.check_true((select count(*) = 2 from auth.sessions where user_id = :'target_auth')
  and exists (select from public.students where id = :'target')
  and exists (select from public.progress where student_id = :'target' and watched)
  and (select count(*) = 2 from public.exam_attempt_answers), 'rollback restored history and sessions');
drop table public.login_guard;

set local role service_role;
select pg_temp.check_true(public.delete_student_account(:'actor_auth', :'target', '  SaM@Test.Invalid ', true)
  @> jsonb_build_object('success', true, 'student_id', :'target'::uuid), 'delete exact active account');
select pg_temp.expect_refusal(:'actor_auth', :'target', 'sam@test.invalid', true, 'not_found');
select pg_temp.check_true(public.delete_student_account(:'actor_auth', :'invite', 'invite@test.invalid', false)
  @> jsonb_build_object('success', true, 'student_id', :'invite'::uuid), 'delete unused invitation');
reset role;

select pg_temp.check_true((select count(*) = 3 from auth.users)
  and (select count(*) = 3 and bool_and(id in (:'actor', :'admin2', :'other')) from public.students)
  and (select count(*) = 1 and bool_and(user_id = :'other_auth') from auth.sessions)
  and (select count(*) = 1 and bool_and(student_id = :'other' and watched) from public.progress)
  and (select count(*) = 1 and bool_and(student_id = :'other' and completed) from public.lesson_action_progress)
  and (select count(*) = 1 and bool_and(student_id = :'other' and granted_by = :'actor') from public.student_module_access)
  and (select count(*) = 1 and bool_and(student_id = :'other' and passed) from public.exam_results)
  and (select count(*) = 1 and bool_and(student_id = :'other') from public.exam_attempts)
  and (select count(*) = 1 from public.exam_attempt_questions)
  and (select count(*) = 1 from public.exam_attempt_answers), 'only the intended accounts and their records disappeared');

-- An old signed token must not restore a full-access student on bootstrap.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = :'target_auth';
select pg_temp.check_true(not exists (select from public.students)
  and not exists (select from public.progress), 'former student cannot see profiles or progress');
do $$begin
  begin
    insert into public.students(auth_user_id, email, access_level) values (auth.uid(), 'sam@test.invalid', 2);
    raise exception 'Stale session restored deleted profile';
  exception when foreign_key_violation or insufficient_privilege then null; end;
end;$$;
rollback;

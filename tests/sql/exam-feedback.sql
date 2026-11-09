-- Run in a disposable database after applying migrations and the deep question bank.
\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email) values
  ('81000000-0000-0000-0000-000000000001', 'review-owner@exam.test'),
  ('81000000-0000-0000-0000-000000000002', 'review-other@exam.test');
insert into public.students (id, auth_user_id, email, access_level) values
  ('82000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001', 'review-owner@exam.test', 2),
  ('82000000-0000-0000-0000-000000000002', '81000000-0000-0000-0000-000000000002', 'review-other@exam.test', 2);
insert into public.progress (student_id, lesson_id, watched)
select '82000000-0000-0000-0000-000000000001', l.id, true from public.lessons l
where l.is_published;

-- Create submissions from the recorded snapshots, independent of the shuffle.
create function pg_temp.exam_answers(attempt uuid, wrong_count integer)
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object(
    'questionId', aq.question_id,
    'selectedOptionId', case when aq.order_index <= wrong_count then (
      select (item.value ->> 'id')::bigint
      from jsonb_array_elements(aq.options_snapshot) item
      where (item.value ->> 'id')::bigint <> aq.correct_option_id
      limit 1
    ) else aq.correct_option_id end
  ))
  from public.exam_attempt_questions aq where aq.attempt_id = attempt;
$$;

do $$
begin
  if has_function_privilege('anon', 'public.get_module_exam_review(bigint,uuid,boolean)', 'EXECUTE')
    or has_table_privilege('authenticated', 'public.exam_question_feedback', 'SELECT') then
    raise exception 'The question feedback is directly accessible';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '81000000-0000-0000-0000-000000000001', true);

do $$
declare
  module_row record;
  started jsonb;
  attempt uuid;
  reviewed jsonb;
  checked_modules integer := 0;
  reviewed_count integer;
begin
  for module_row in
    select m.id, m.slug from public.modules m
    join public.exams e on e.module_id = m.id and e.is_published
    where m.is_published order by m.order_index
  loop
    started := public.start_module_exam(module_row.id);
    attempt := (started #>> '{attempt,attemptId}')::uuid;
    if attempt is null or jsonb_array_length(started #> '{attempt,questions}') is distinct from 10
      or exists (
        select 1 from jsonb_array_elements(started #> '{attempt,questions}') q
        where q ?| array['explanation','correctOptionText','feedback']
      )
      or public.get_module_exam_review(module_row.id, attempt) is not null then
      raise exception 'Invalid pre-submission payload for %', module_row.slug;
    end if;

    if public.submit_module_exam(attempt, pg_temp.exam_answers(attempt, 5))->>'score' is distinct from '50' then
      raise exception 'Unexpected failed result for %', module_row.slug;
    end if;
    reviewed := public.get_module_exam_review(module_row.id, attempt);
    select count(*) into reviewed_count
    from jsonb_array_elements(reviewed->'questions') q
    where q->>'feedback' is not null and q->>'correctOptionText' is null;
    if reviewed_count <> 10 or (reviewed->>'passed')::boolean is distinct from false then
      raise exception 'Failed attempt lacks feedback or exposes the correction key for %', module_row.slug;
    end if;

    reviewed := public.get_module_exam_review(module_row.id, null, false);
    if reviewed->>'attemptId' is distinct from attempt::text or reviewed->>'questions' is not null then
      raise exception 'Invalid latest-result summary for %', module_row.slug;
    end if;
    checked_modules := checked_modules + 1;
  end loop;

  if checked_modules <> 5 then raise exception 'Expected five exam modules, got %', checked_modules; end if;

  -- Retry the last module and verify the correction and owner checks.
  started := public.start_module_exam(module_row.id);
  attempt := (started #>> '{attempt,attemptId}')::uuid;
  if public.submit_module_exam(attempt, pg_temp.exam_answers(attempt, 1))->>'passed' is distinct from 'true' then
    raise exception 'The retry did not pass';
  end if;
  reviewed := public.get_module_exam_review(module_row.id, attempt);
  if (select count(*) from jsonb_array_elements(reviewed->'questions') q
      where q->>'correctOptionText' is not null and q->>'feedback' is not null) <> 1 then
    raise exception 'Expected one correction with feedback after passing';
  end if;

  perform set_config('request.jwt.claim.sub', '81000000-0000-0000-0000-000000000002', true);
  if public.get_module_exam_review(module_row.id, attempt) is not null
    or public.serialize_exam_attempt(attempt) is not null then
    raise exception 'Another student can access the attempt';
  end if;
end;
$$;

rollback;

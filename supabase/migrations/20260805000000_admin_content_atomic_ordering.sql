-- Atomic admin curriculum ordering.
-- Each RPC validates the complete current set while holding a table lock, then
-- moves rows through temporary negative positions before assigning final order.

create or replace function public.admin_reorder_modules_atomic(
  p_ordered_ids bigint[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_total integer;
begin
  if not public.is_platform_admin() then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;

  lock table public.modules in share row exclusive mode;

  select count(*) into v_total from public.modules;
  if p_ordered_ids is null
    or cardinality(p_ordered_ids) <> v_total
    or (select count(distinct value) from unnest(p_ordered_ids) value) <> v_total
    or exists (
      select 1 from unnest(p_ordered_ids) value
      where not exists (select 1 from public.modules m where m.id = value)
    )
  then
    raise exception 'Module order is stale. Refresh and try again.';
  end if;

  update public.modules m
  set order_index = -1000000 - ordered.ordinality
  from unnest(p_ordered_ids) with ordinality ordered(id, ordinality)
  where m.id = ordered.id;

  update public.modules m
  set order_index = ordered.ordinality
  from unnest(p_ordered_ids) with ordinality ordered(id, ordinality)
  where m.id = ordered.id;
end;
$$;

create or replace function public.admin_reorder_lessons_atomic(
  p_module_id bigint,
  p_ordered_ids bigint[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_total integer;
begin
  if not public.is_platform_admin() then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;

  lock table public.lessons in share row exclusive mode;

  select count(*) into v_total
  from public.lessons
  where module_id = p_module_id;

  if p_ordered_ids is null
    or cardinality(p_ordered_ids) <> v_total
    or (select count(distinct value) from unnest(p_ordered_ids) value) <> v_total
    or exists (
      select 1 from unnest(p_ordered_ids) value
      where not exists (
        select 1 from public.lessons l
        where l.id = value and l.module_id = p_module_id
      )
    )
  then
    raise exception 'Lesson order is stale. Refresh and try again.';
  end if;

  update public.lessons l
  set order_index = -1000000 - ordered.ordinality
  from unnest(p_ordered_ids) with ordinality ordered(id, ordinality)
  where l.id = ordered.id and l.module_id = p_module_id;

  update public.lessons l
  set order_index = ordered.ordinality
  from unnest(p_ordered_ids) with ordinality ordered(id, ordinality)
  where l.id = ordered.id and l.module_id = p_module_id;
end;
$$;

create or replace function public.admin_move_lesson_atomic(
  p_lesson_id bigint,
  p_target_module_id bigint,
  p_insert_before_lesson_id bigint default null
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_source_module_id bigint;
  v_source_ids bigint[];
  v_target_ids bigint[];
  v_insert_position integer;
begin
  if not public.is_platform_admin() then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;

  lock table public.lessons in share row exclusive mode;

  select module_id into v_source_module_id
  from public.lessons
  where id = p_lesson_id;

  if v_source_module_id is null
    or not exists (select 1 from public.modules where id = p_target_module_id)
  then
    raise exception 'Lesson or target module no longer exists.';
  end if;

  select coalesce(array_agg(id order by order_index), '{}'::bigint[])
  into v_source_ids
  from public.lessons
  where module_id = v_source_module_id;

  if v_source_module_id = p_target_module_id then
    v_target_ids := v_source_ids;
  else
    select coalesce(array_agg(id order by order_index), '{}'::bigint[])
    into v_target_ids
    from public.lessons
    where module_id = p_target_module_id;
  end if;

  v_source_ids := array_remove(v_source_ids, p_lesson_id);
  v_target_ids := array_remove(v_target_ids, p_lesson_id);

  if p_insert_before_lesson_id is null then
    v_target_ids := array_append(v_target_ids, p_lesson_id);
  else
    v_insert_position := array_position(v_target_ids, p_insert_before_lesson_id);
    if v_insert_position is null then
      raise exception 'Target lesson is stale. Refresh and try again.';
    end if;
    v_target_ids :=
      coalesce(v_target_ids[1:v_insert_position - 1], '{}'::bigint[])
      || array[p_lesson_id]::bigint[]
      || coalesce(v_target_ids[v_insert_position:cardinality(v_target_ids)], '{}'::bigint[]);
  end if;

  if v_source_module_id = p_target_module_id then
    update public.lessons l
    set order_index = -1000000 - ordered.ordinality
    from unnest(v_target_ids) with ordinality ordered(id, ordinality)
    where l.id = ordered.id;
  else
    update public.lessons l
    set order_index = -1000000 - ordered.ordinality
    from unnest(v_source_ids) with ordinality ordered(id, ordinality)
    where l.id = ordered.id;

    update public.lessons l
    set module_id = p_target_module_id,
        order_index = -2000000 - ordered.ordinality
    from unnest(v_target_ids) with ordinality ordered(id, ordinality)
    where l.id = ordered.id;
  end if;

  if v_source_module_id <> p_target_module_id then
    update public.lessons l
    set module_id = v_source_module_id,
        order_index = ordered.ordinality
    from unnest(v_source_ids) with ordinality ordered(id, ordinality)
    where l.id = ordered.id;
  end if;

  update public.lessons l
  set module_id = p_target_module_id,
      order_index = ordered.ordinality
  from unnest(v_target_ids) with ordinality ordered(id, ordinality)
  where l.id = ordered.id;
end;
$$;

revoke all on function public.admin_reorder_modules_atomic(bigint[]) from public, anon;
revoke all on function public.admin_reorder_lessons_atomic(bigint, bigint[]) from public, anon;
revoke all on function public.admin_move_lesson_atomic(bigint, bigint, bigint) from public, anon;
grant execute on function public.admin_reorder_modules_atomic(bigint[]) to authenticated;
grant execute on function public.admin_reorder_lessons_atomic(bigint, bigint[]) to authenticated;
grant execute on function public.admin_move_lesson_atomic(bigint, bigint, bigint) to authenticated;

notify pgrst, 'reload schema';

create function public.get_ai_usage_snapshot(p_user_id uuid)
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_now timestamptz := pg_catalog.statement_timestamp();
  v_day timestamptz := pg_catalog.date_trunc('day', v_now, 'UTC');
  v_times jsonb;
  v_global bigint;
begin
  if p_user_id is null then raise exception 'Missing user'; end if;
  select coalesce(jsonb_agg(floor(extract(epoch from requested_at)*1000)::bigint), '[]'::jsonb)
    into v_times from public.ai_request_usage
    where user_id = p_user_id and requested_at >= least(v_day, v_now - interval '1 minute');
  select count(*) into v_global from public.ai_request_usage where requested_at >= v_day;
  return jsonb_build_object('now', floor(extract(epoch from v_now)*1000)::bigint, 'timestamps', v_times, 'globalUsed', v_global);
end;
$$;
revoke all on function public.get_ai_usage_snapshot(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_ai_usage_snapshot(uuid) to service_role;

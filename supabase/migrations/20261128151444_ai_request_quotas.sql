create table public.ai_request_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  requested_at timestamptz not null default clock_timestamp()
);
alter table public.ai_request_usage enable row level security;
revoke all on table public.ai_request_usage from public, anon, authenticated, service_role;
grant select, insert on table public.ai_request_usage to service_role;
create index ai_request_usage_time_idx on public.ai_request_usage(requested_at);
create index ai_request_usage_user_time_idx on public.ai_request_usage(user_id, requested_at);

create function public.reserve_ai_request(p_user_id uuid)
returns text
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_day timestamptz;
begin
  if p_user_id is null then
    raise exception 'Missing user';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(614273922105::bigint);
  v_now := pg_catalog.clock_timestamp();
  v_day := pg_catalog.date_trunc('day', v_now, 'UTC');
  if (select count(*) from public.ai_request_usage where user_id = p_user_id and requested_at > v_now - interval '1 minute') >= 5 then
    return 'minute';
  end if;
  if (select count(*) from public.ai_request_usage where user_id = p_user_id and requested_at >= v_day) >= 30 then
    return 'user_day';
  end if;
  if (select count(*) from public.ai_request_usage where requested_at >= v_day) >= 500 then
    return 'global_day';
  end if;
  insert into public.ai_request_usage(user_id, requested_at) values (p_user_id, v_now);
  return 'allowed';
end;
$$;
revoke all on function public.reserve_ai_request(uuid) from public, anon, authenticated, service_role;
grant execute on function public.reserve_ai_request(uuid) to service_role;

-- Somente em ambiente de teste isolado; alterações revertidas.
begin;
insert into auth.users(id) values ('b1600000-0000-4000-8000-000000000051'),('b1600000-0000-4000-8000-000000000052');
do $$ begin
 if has_function_privilege('anon','public.reserve_ai_request(uuid)','EXECUTE') or has_function_privilege('authenticated','public.reserve_ai_request(uuid)','EXECUTE') or has_table_privilege('authenticated','public.ai_request_usage','SELECT') then raise exception 'unexpected public access'; end if;
end $$;
set local role service_role;
do $$ declare i integer; a uuid := 'b1600000-0000-4000-8000-000000000051'; b uuid := 'b1600000-0000-4000-8000-000000000052'; begin
 for i in 1..5 loop if public.reserve_ai_request(a) <> 'allowed' then raise exception 'reservation failed'; end if; end loop;
 if public.reserve_ai_request(a) <> 'minute' then raise exception 'minute limit failed'; end if;
 if public.reserve_ai_request(b) <> 'allowed' then raise exception 'user separation failed'; end if;
 -- This fixture assumes UTC time is at least two minutes past midnight.
 insert into public.ai_request_usage(user_id,requested_at) select b, clock_timestamp()-interval '2 minutes' from generate_series(1,29);
 if public.reserve_ai_request(b) <> 'user_day' then raise exception 'daily limit failed'; end if;
end $$;
reset role;
rollback;
select 'quota tests passed; rolled back' as result;

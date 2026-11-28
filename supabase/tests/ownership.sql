-- Execute somente em ambiente de teste, com privilégios administrativos.
-- Todos os dados temporários são revertidos ao final.
begin;
insert into auth.users (id) values ('b1600000-0000-4000-8000-000000000001'),('b1600000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','b1600000-0000-4000-8000-000000000001',true);
insert into public.profiles(full_name) values ('RLS test A');
insert into public.projects(title) values ('RLS test A');
do $$ begin
 if (select count(*) from public.projects where title='RLS test A')<>1 then raise exception 'Owner read failed'; end if;
 begin
  insert into public.projects(user_id,title) values ('b1600000-0000-4000-8000-000000000002','Forbidden');
  raise exception 'Cross-owner insert unexpectedly allowed';
 exception when insufficient_privilege then null; end;
 begin
  update public.projects set user_id='b1600000-0000-4000-8000-000000000002' where title='RLS test A';
  raise exception 'Ownership transfer unexpectedly allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','b1600000-0000-4000-8000-000000000002',true);
do $$ begin
 if exists(select 1 from public.projects where title='RLS test A') or exists(select 1 from public.profiles where full_name='RLS test A') then raise exception 'Cross-owner read allowed'; end if;
 update public.projects set title='Forbidden' where title='RLS test A';
 if found then raise exception 'Cross-owner update allowed'; end if;
 delete from public.projects where title='RLS test A';
 if found then raise exception 'Cross-owner delete allowed'; end if;
end $$;
reset role;
do $$ begin
 if has_table_privilege('anon','public.projects','SELECT') or has_table_privilege('anon','public.profiles','SELECT') then raise exception 'Anon read grant'; end if;
end $$;
rollback;
select 'RLS checks passed; transaction rolled back' as result;

begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data)
values ('b2500000-0000-4000-8000-000000000001', 'registrazione-test@example.test',
  '{"nome_utente":"sara_conti"}');

select throws_ok($$
  insert into auth.users (id, email, raw_user_meta_data)
  values ('b2500000-0000-4000-8000-000000000002', 'duplicate-test@example.test',
    '{"nome_utente":"SARA_CONTI"}');
$$, '23505', null, 'il trigger applica il vincolo anche con un’email diversa');

set local role anon;
select is(public.nome_utente_in_uso('SARA_CONTI'), true, 'il confronto segue il vincolo case insensitive');
select is(public.nome_utente_in_uso('altro_utente'), false, 'un nome libero non è un duplicato');
select is(public.nome_utente_in_uso('sara conti!'), false, 'un nome non valido non produce una ricerca');
select ok(not has_table_privilege('anon', 'public.utente', 'SELECT'), 'anon non può leggere i profili');

reset role;
select * from finish();
rollback;

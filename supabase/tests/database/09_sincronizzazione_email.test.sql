-- Sincronizzazione dell'indirizzo confermato da Supabase Auth.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into public.girone (nome) values ('Profilo Test');
insert into public.squadra (nome, citta, girone_id)
select 'Squadra Profilo Test', 'Salerno', id from public.girone where nome = 'Profilo Test';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3'::uuid, 'profilo-a@example.test', 'profilo_a'),
  ('e0649702-7117-48d8-a339-eafbf326ee49'::uuid, 'profilo-b@example.test', 'profilo_b')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Squadra Profilo Test';

update auth.users set email_change = 'profilo-nuovo@example.test'
where id = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3';

select is((select email::text from public.utente where id = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3'),
  'profilo-a@example.test', 'un indirizzo in attesa non cambia il profilo');

update auth.users set email = 'profilo-nuovo@example.test'
where id = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3';

select is((select email::text from public.utente where id = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3'),
  'profilo-nuovo@example.test', 'il cambio confermato aggiorna il profilo');
select is((select email::text from public.utente where id = 'e0649702-7117-48d8-a339-eafbf326ee49'),
  'profilo-b@example.test', 'il profilo dell’altro utente resta invariato');
select is(has_function_privilege('authenticated', 'privato.sincronizza_email_utente()', 'execute'),
  false, 'la funzione del trigger non è invocabile dal client');

set local role authenticated;
set local request.jwt.claims = '{"sub":"b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3"}';
select throws_ok($$update public.utente set email = 'diretto@example.test'
  where id = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3'$$,
  '42501', null, 'il client non può cambiare direttamente l’email');
reset role;

select * from finish();
rollback;

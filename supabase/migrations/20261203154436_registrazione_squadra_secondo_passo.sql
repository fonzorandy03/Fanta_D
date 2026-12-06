-- USFD01 crea il profilo al primo passo. USFD31 salva la squadra al secondo.
-- Il trigger di TK_FD_25 salva NULL se signUp non passa ancora la squadra.
alter table public.utente
  alter column squadra_cuore_id drop not null;

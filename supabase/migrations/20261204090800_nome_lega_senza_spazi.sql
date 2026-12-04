-- US_FD_23 - Nome della lega
-- La regola sui caratteri e sulla lunghezza è già nella tabella lega
-- (migrazione di TK_FD_25). Qui si vietano solo gli spazi iniziali e finali:
-- l'app e la funzione "leghe" li tolgono prima di salvare.
alter table public.lega
  add constraint lega_nome_senza_spazi_esterni check (nome = btrim(nome));

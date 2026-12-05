-- US_FD_01: verifica puntuale del nome dopo un errore generico di Auth.
create function public.nome_utente_in_uso(p_nome_utente text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case when p_nome_utente ~ '^[A-Za-z0-9._]{3,20}$'
    then exists (
      select 1 from public.utente u where lower(u.nome_utente) = lower(p_nome_utente)
    )
    else false
  end;
$$;

revoke all on function public.nome_utente_in_uso(text) from public, anon, authenticated;
grant execute on function public.nome_utente_in_uso(text) to anon, authenticated;

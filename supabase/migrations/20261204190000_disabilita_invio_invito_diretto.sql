-- L'invito viene registrato solo dal flusso della funzione Edge leghe.
revoke execute on function public.invia_invito(uuid, varchar)
  from public, anon, authenticated, service_role;

import { gestisciEliminazioneUtente } from './eliminaUtente.ts';

const idAdmin = '00000000-0000-4000-8000-000000000016';
const idUtente = '00000000-0000-4000-8000-000000000026';
const config = { url: 'https://fantad.test', chiavePubblica: 'pubblica-test', chiaveServer: 'server-test' };

function verifica(actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`Atteso ${expected}, ricevuto ${actual}`);
}

function richiesta(id = idUtente, autorizzato = true) {
  return new Request(config.url + '/functions/v1/admin', {
    method: 'POST',
    headers: autorizzato ? { Authorization: 'Bearer sessione-test' } : {},
    body: JSON.stringify({ idUtente: id }),
  });
}

function servizio({
  sessione = Response.json({ id: idAdmin }),
  amministratore = true,
  ruoli = [[]] as unknown[][],
  esito = Response.json({ id: idUtente }),
} = {}) {
  const chiamate: string[] = [];
  let verificaRuolo = 0;
  const invia: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    chiamate.push(url.pathname);
    const intestazioni = new Headers(init?.headers);
    switch (url.pathname) {
      case '/auth/v1/user':
        verifica(intestazioni.get('Authorization'), 'Bearer sessione-test');
        return sessione;
      case '/rest/v1/rpc/e_amministratore':
        verifica(intestazioni.get('apikey'), config.chiavePubblica);
        verifica(intestazioni.get('Authorization'), 'Bearer sessione-test');
        return Response.json(amministratore);
      case '/rest/v1/partecipazione':
        verifica(url.searchParams.get('utente_id'), 'eq.' + idUtente);
        verifica(url.searchParams.get('ruolo'), 'eq.presidente');
        verifica(intestazioni.get('Authorization'), 'Bearer ' + config.chiaveServer);
        return Response.json(ruoli[verificaRuolo++]);
      case '/auth/v1/admin/users/' + idUtente:
        verifica(init?.method, 'DELETE');
        verifica(intestazioni.get('Authorization'), 'Bearer ' + config.chiaveServer);
        verifica(JSON.parse(String(init?.body)).should_soft_delete, false);
        return esito;
      default:
        throw new Error('Chiamata inattesa: ' + url.pathname);
    }
  };
  return { invia, chiamate };
}

Deno.test('ospite e identificativo non valido sono rifiutati prima di chiamare Supabase', async () => {
  const { invia, chiamate } = servizio();
  verifica((await gestisciEliminazioneUtente(richiesta(idUtente, false), config, invia)).status, 401);
  verifica((await gestisciEliminazioneUtente(richiesta('non-valido'), config, invia)).status, 400);
  verifica(chiamate.length, 0);
});

Deno.test('un JWT rifiutato da Auth non può arrivare alla verifica del ruolo', async () => {
  const { invia, chiamate } = servizio({ sessione: new Response(null, { status: 401 }) });
  verifica((await gestisciEliminazioneUtente(richiesta(), config, invia)).status, 401);
  verifica(chiamate.length, 1);
});

Deno.test('un utente standard e un amministratore sul proprio account non avviano la rimozione', async () => {
  const standard = servizio({ amministratore: false });
  verifica((await gestisciEliminazioneUtente(richiesta(), config, standard.invia)).status, 403);
  verifica(standard.chiamate.length, 2);

  const admin = servizio();
  const risposta = await gestisciEliminazioneUtente(richiesta(idAdmin.toUpperCase()), config, admin.invia);
  verifica(risposta.status, 409);
  verifica((await risposta.json()).codice, 'account_proprio');
  verifica(admin.chiamate.length, 2);
});

Deno.test('la presidenza impedisce la cancellazione prima della chiamata privilegiata', async () => {
  const { invia, chiamate } = servizio({ ruoli: [[{ id: 'presidenza' }]] });
  const risposta = await gestisciEliminazioneUtente(richiesta(), config, invia);
  verifica(risposta.status, 409);
  verifica((await risposta.json()).codice, 'utente_presidente');
  verifica(chiamate.length, 3);
});

Deno.test('un amministratore può eliminare un altro utente senza presidenze', async () => {
  const { invia, chiamate } = servizio();
  const risposta = await gestisciEliminazioneUtente(richiesta(), config, invia);
  verifica(risposta.status, 200);
  verifica((await risposta.json()).ok, true);
  verifica(chiamate.length, 4);
});

Deno.test('un profilo già rimosso rende sicuro il nuovo tentativo', async () => {
  const { invia } = servizio({ esito: Response.json({ error_code: 'user_not_found' }, { status: 404 }) });
  const risposta = await gestisciEliminazioneUtente(richiesta(), config, invia);
  verifica(risposta.status, 200);
  verifica((await risposta.json()).ok, true);
});

Deno.test('distingue il blocco concorrente per presidenza dagli altri errori di Auth', async () => {
  const nuovoPresidente = servizio({ ruoli: [[], [{ id: 'presidenza' }]], esito: new Response(null, { status: 500 }) });
  const erroreAuth = servizio({ ruoli: [[], []], esito: new Response(null, { status: 500 }) });

  const bloccata = await gestisciEliminazioneUtente(richiesta(), config, nuovoPresidente.invia);
  verifica(bloccata.status, 409);
  verifica((await bloccata.json()).codice, 'utente_presidente');

  const fallita = await gestisciEliminazioneUtente(richiesta(), config, erroreAuth.invia);
  verifica(fallita.status, 503);
  verifica((await fallita.json()).codice, 'eliminazione_fallita');
});

// US_FD_25: visualizzazione delle mie leghe (TC_2.4_1 e TC_2.4_2), lato Edge Function.
// Control, Service e DAO sono quelli veri: si simulano solo le risposte HTTP di Supabase.
// Si esegue da questa cartella con: deno test --allow-env
import assert from 'node:assert/strict';

import { ConsultazioneLegheControl } from './ConsultazioneLegheControl.ts';

Deno.env.set('SUPABASE_URL', 'http://supabase.test');
Deno.env.set('SUPABASE_ANON_KEY', 'chiave-pubblica-di-prova');

const LUCA = '11111111-1111-1111-1111-111111111111';
const SARA = '22222222-2222-2222-2222-222222222222';
const PRESIDENTE = '33333333-3333-3333-3333-333333333333';

function riga(utenteId: string, ruolo: string, id: string, nome: string, partecipanti: number) {
  return {
    utente_id: utenteId,
    ruolo,
    lega: { id, nome, girone: { nome: 'Girone Test' }, partecipazione: [{ count: partecipanti }] },
  };
}

// Righe di partecipazione che la RLS fa leggere a luca_bianchi: le sue e quelle degli
// altri membri delle sue leghe. "Lega del Cilento" non è tra queste.
const VISIBILI_A_LUCA = [
  riga(LUCA, 'fanta_allenatore', 'aaaaaaaa-0000-0000-0000-000000000001', "Lega dell'Irpinia", 2),
  riga(PRESIDENTE, 'presidente', 'aaaaaaaa-0000-0000-0000-000000000001', "Lega dell'Irpinia", 2),
  riga(LUCA, 'fanta_allenatore', 'aaaaaaaa-0000-0000-0000-000000000002', 'Lega degli amici', 2),
  riga(PRESIDENTE, 'presidente', 'aaaaaaaa-0000-0000-0000-000000000002', 'Lega degli amici', 2),
];

type Utente = { id: string; visibili: ReturnType<typeof riga>[] };

/** Esegue la richiesta con un Supabase finto e riporta anche le chiamate ricevute. */
async function chiamaLegheMie(utente: Utente, intestazioni: HeadersInit) {
  const chiamate: string[] = [];
  const fetchOriginale = globalThis.fetch;

  globalThis.fetch = (input, init) => {
    const richiesta = new Request(input, init);
    const url = new URL(richiesta.url);
    chiamate.push(url.pathname);
    assert.equal(richiesta.headers.get('Authorization'), 'Bearer token-di-prova');

    if (url.pathname === '/auth/v1/user') {
      return Promise.resolve(Response.json({ id: utente.id }));
    }
    if (url.pathname === '/rest/v1/partecipazione') {
      const filtro = url.searchParams.get('utente_id');
      const righe = utente.visibili.filter((r) => !filtro || filtro === `eq.${r.utente_id}`);
      return Promise.resolve(Response.json(righe.map(({ ruolo, lega }) => ({ ruolo, lega }))));
    }
    return Promise.resolve(new Response(null, { status: 404 }));
  };

  try {
    const risposta = await new ConsultazioneLegheControl().gestisci(
      new Request('http://supabase.test/functions/v1/leghe/mie', {
        method: 'POST',
        headers: intestazioni,
      }),
    );
    return { stato: risposta.status, corpo: await risposta.json(), chiamate };
  } finally {
    globalThis.fetch = fetchOriginale;
  }
}

const CON_JWT = { Authorization: 'Bearer token-di-prova' };

Deno.test("TC_2.4_1: la lista contiene esattamente le due leghe dell'utente", async () => {
  const { stato, corpo } = await chiamaLegheMie({ id: LUCA, visibili: VISIBILI_A_LUCA }, CON_JWT);

  assert.equal(stato, 200);
  assert.deepEqual(
    corpo.leghe.map((lega: { nome: string }) => lega.nome).sort(),
    ['Lega degli amici', "Lega dell'Irpinia"],
  );
});

Deno.test('TC_2.4_2: senza partecipazioni risponde 200 con lista vuota', async () => {
  const { stato, corpo } = await chiamaLegheMie({ id: SARA, visibili: [] }, CON_JWT);

  assert.equal(stato, 200);
  assert.deepEqual(corpo, { leghe: [] });
});

Deno.test('Extra: senza JWT risponde 401', async () => {
  const { stato, corpo, chiamate } = await chiamaLegheMie(
    { id: LUCA, visibili: VISIBILI_A_LUCA },
    {},
  );

  assert.equal(stato, 401);
  assert.equal(corpo.leghe, undefined);
  assert.deepEqual(chiamate, []);
});

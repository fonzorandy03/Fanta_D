// Edge Function "account" (SDD, Gestione Account): punto d'ingresso per la squadra del cuore (UC-FD-04).
// withSupabase verifica il JWT, gestisce CORS e preflight e fornisce un client limitato dalle regole RLS
// dell'utente chiamante: la service_role non si usa mai qui.
import { withSupabase } from 'npm:@supabase/server@1';

import { AccountController } from './controller.ts';
import { AccountDAO } from './dao.ts';
import {
  AccountService,
  MSG_ERRORE_CARICAMENTO,
  MSG_ERRORE_SALVATAGGIO,
  MSG_SQUADRA_NON_SELEZIONATA,
} from './service.ts';

type Richiesta = { azione: 'caricaSquadre' } | { azione: 'salva'; idSquadra: number | null };

/** Legge il corpo della richiesta; restituisce null se non è una richiesta prevista. */
async function leggiRichiesta(req: Request): Promise<Richiesta | null> {
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return null;
  }
  if (typeof corpo !== 'object' || corpo === null) return null;
  const { azione, idSquadra } = corpo as { azione?: unknown; idSquadra?: unknown };
  if (azione === 'caricaSquadre') return { azione };
  if (azione === 'salva') {
    // Qualsiasi valore che non sia un id intero vale come "nessuna squadra selezionata" (4.a1).
    const id = typeof idSquadra === 'number' && Number.isInteger(idSquadra) ? idSquadra : null;
    return { azione, idSquadra: id };
  }
  return null;
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const utenteId = ctx.userClaims?.id;
    if (!utenteId) {
      return Response.json({ errore: 'Utente non autenticato' }, { status: 401 });
    }

    const richiesta = await leggiRichiesta(req);
    if (!richiesta) {
      return Response.json({ errore: 'Richiesta non valida' }, { status: 400 });
    }

    const controller = new AccountController(new AccountService(new AccountDAO(ctx.supabase)));

    if (richiesta.azione === 'caricaSquadre') {
      try {
        return Response.json(await controller.caricaSquadre(utenteId));
      } catch {
        return Response.json({ errore: MSG_ERRORE_CARICAMENTO }, { status: 500 });
      }
    }

    const esito = await controller.salva(utenteId, richiesta.idSquadra);
    if (esito.ok) return Response.json({ ok: true });
    // 4.a1 è un errore dell'input (400), 5.a1 un problema tecnico (500)
    const stato = esito.errore === MSG_SQUADRA_NON_SELEZIONATA ? 400 : 500;
    return Response.json(
      { errore: stato === 400 ? esito.errore : MSG_ERRORE_SALVATAGGIO },
      { status: stato },
    );
  }),
};

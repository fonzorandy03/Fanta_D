import { aggiornaCredenziali, aggiornaNomeUtente, leggiProfilo, type Profilo } from '@/account/dao/profiloDao';
import { ERRORE_EMAIL, ERRORE_PASSWORD, validaProfilo, type DatiProfilo } from '@/account/validazione/profilo';

type EsitoProfilo =
  | { ok: true; dati: Profilo }
  | { ok: false; errore: string; dati?: Profilo; ricarica?: boolean; parziale?: boolean };

function messaggioSalvataggio(errore: unknown): string {
  const codice = typeof errore === 'object' && errore !== null && 'code' in errore
    ? errore.code : undefined;
  switch (codice) {
    case '23505':
    case 'email_exists':
    case 'user_already_exists':
      return 'Email o nome utente già in uso';
    case 'email_address_invalid':
      return ERRORE_EMAIL;
    case 'weak_password':
      return ERRORE_PASSWORD;
    case 'same_password':
      return 'La nuova password deve essere diversa da quella attuale';
    case 'reauthentication_needed':
      return 'Accedi di nuovo per modificare la password';
    default:
      return 'Impossibile salvare il profilo. Riprova più tardi.';
  }
}

async function caricaProfilo(idAtteso?: string): Promise<EsitoProfilo> {
  try {
    return { ok: true, dati: await leggiProfilo(idAtteso) };
  } catch {
    return { ok: false, errore: 'Impossibile caricare il profilo. Riprova più tardi.' };
  }
}

export const GestioneProfiloControl = {
  caricaProfilo,

  async salvaProfilo(dati: DatiProfilo, idAtteso?: string): Promise<EsitoProfilo> {
    const { nomeUtente, password } = dati;
    const email = dati.email.toLowerCase();
    const erroreValidazione = validaProfilo({ nomeUtente, email, password });
    if (erroreValidazione) return { ok: false, errore: erroreValidazione };

    const iniziale = await caricaProfilo(idAtteso);
    if (!iniziale.ok) return iniziale;

    const profilo = iniziale.dati;
    const nuovoNome = nomeUtente !== profilo.nomeUtente;
    const nuovaEmail = email !== profilo.email.toLowerCase()
      && email !== profilo.emailInAttesa?.toLowerCase();
    let nomeSalvato = false;

    try {
      if (nuovoNome) {
        await aggiornaNomeUtente(profilo.id, nomeUtente);
        nomeSalvato = true;
      }
      if (!nuovaEmail && !password) return { ok: true, dati: { ...profilo, nomeUtente } };
      const credenziali = await aggiornaCredenziali(profilo.id, {
        ...(nuovaEmail ? { email } : {}),
        ...(password ? { password } : {}),
      });
      return { ok: true, dati: { id: profilo.id, nomeUtente, ...credenziali } };
    } catch (errore) {
      const attuale = await caricaProfilo(profilo.id);
      return {
        ok: false,
        errore: messaggioSalvataggio(errore),
        dati: attuale.ok ? attuale.dati : undefined,
        ricarica: !attuale.ok,
        parziale: nomeSalvato,
      };
    }
  },
};

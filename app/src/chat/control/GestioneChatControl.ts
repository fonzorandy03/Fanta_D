import * as dao from '@/chat/dao/chatDao';
import type { Messaggio } from '@/chat/dao/chatDao';

export const LIMITE_MESSAGGIO = 1000;

type Esito<T> = { ok: true; dati: T } | { ok: false; errore: string };

const erroriApertura = new Map([
  ['chat_utente_non_trovato', 'Nessun utente trovato con questo nome.'],
  ['chat_destinatario_proprio', 'Scegli un altro utente per iniziare una chat.'],
  ['chat_accesso_negato', 'Questa chat non è disponibile.'],
]);

export const GestioneChatControl = {
  async apriConversazione(nomeUtente: string): Promise<Esito<string>> {
    const nome = nomeUtente.trim();
    if (!/^[a-z0-9._]{3,20}$/i.test(nome)) return { ok: false, errore: 'Inserisci un nome utente valido.' };
    try {
      return { ok: true, dati: await dao.apriConversazione(nome) };
    } catch (errore) {
      const codice = errore instanceof Error ? errore.message : '';
      return { ok: false, errore: erroriApertura.get(codice) ?? 'Non è stato possibile aprire la chat. Riprova.' };
    }
  },

  async elencoConversazioni(pagina = 0): Promise<Esito<Awaited<ReturnType<typeof dao.elencoConversazioni>>>> {
    try {
      return { ok: true, dati: await dao.elencoConversazioni(pagina) };
    } catch {
      return { ok: false, errore: 'Non è stato possibile caricare le conversazioni. Riprova.' };
    }
  },

  async leggiConversazione(id: string): Promise<Esito<Awaited<ReturnType<typeof dao.leggiConversazione>>>> {
    try {
      return { ok: true, dati: await dao.leggiConversazione(id) };
    } catch {
      return { ok: false, errore: 'Non è stato possibile aprire la chat. Riprova.' };
    }
  },

  async leggiMessaggi(id: string, primaDi?: number): Promise<Esito<Awaited<ReturnType<typeof dao.leggiMessaggi>>>> {
    try {
      return { ok: true, dati: await dao.leggiMessaggi(id, primaDi) };
    } catch {
      return { ok: false, errore: 'Non è stato possibile caricare i messaggi. Riprova.' };
    }
  },

  async inviaMessaggio(id: string, testo: string, chiave: string): Promise<Esito<Messaggio>> {
    const contenuto = testo.trim();
    if (!contenuto) return { ok: false, errore: 'Scrivi un messaggio.' };
    if (Array.from(contenuto).length > LIMITE_MESSAGGIO) {
      return { ok: false, errore: 'Il messaggio non può superare 1000 caratteri.' };
    }
    try {
      return { ok: true, dati: await dao.inviaMessaggio(id, contenuto, chiave) };
    } catch {
      return { ok: false, errore: 'Non è stato possibile inviare il messaggio. Riprova.' };
    }
  },

  osservaMessaggi: dao.osservaMessaggi,
};

export function unisciMessaggi(elenco: Messaggio[], nuovi: Messaggio[]): Messaggio[] {
  const perId = new Map(elenco.map((elemento) => [elemento.id, elemento]));
  nuovi.forEach((elemento) => perId.set(elemento.id, elemento));
  return [...perId.values()].sort((a, b) => b.id - a.id);
}

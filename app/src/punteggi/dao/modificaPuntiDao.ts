// Modifica manuale dei punti di un Fanta-Allenatore (UC-FD-08, FD-RF-27):
// la funzione modifica_punti salva il valore e restituisce la classifica già
// ricalcolata e riordinata, nello stesso formato di classifica_lega.
import {
  client,
  daRispostaClassifica,
  type ClassificaDiLega,
  type RispostaClassifica,
} from '@/punteggi/dao/classificaDao';

export async function modificaPunti(
  idLega: string,
  idUtente: string,
  punti: number,
): Promise<ClassificaDiLega> {
  const { data, error } = await client().rpc('modifica_punti', {
    p_lega_id: idLega,
    p_utente_id: idUtente,
    p_punteggio: punti,
  });

  if (error) throw error;

  return daRispostaClassifica(data as RispostaClassifica);
}

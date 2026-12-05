export type DatiProfilo = {
  nomeUtente: string;
  email: string;
  password?: string;
};

const NOME_UTENTE = /^[A-Za-z0-9._]{3,20}$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,50}$/;

export const ERRORE_EMAIL = 'Email in formato errato';
export const ERRORE_PASSWORD =
  'La password deve contenere da 8 a 50 caratteri, con almeno una maiuscola, una minuscola e un numero';

export function validaProfilo({ nomeUtente, email, password }: DatiProfilo) {
  if (!NOME_UTENTE.test(nomeUtente)) {
    return 'Il nome utente deve contenere da 3 a 20 caratteri tra lettere, numeri, punto e underscore';
  }
  if (email.length > 100 || !EMAIL.test(email)) return ERRORE_EMAIL;
  if (password && !PASSWORD.test(password)) return ERRORE_PASSWORD;
}

export type DatiRegistrazione = {
  nomeUtente: string;
  email: string;
  password: string;
  confermaPassword: string;
};

export type ErroriRegistrazione = Partial<Record<keyof DatiRegistrazione, string>>;

const NOME_UTENTE = /^[A-Za-z0-9._]{3,20}$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,50}$/;

export function validaRegistrazione(dati: DatiRegistrazione): ErroriRegistrazione {
  const errori: ErroriRegistrazione = {};

  if (!NOME_UTENTE.test(dati.nomeUtente) || /\s/.test(dati.nomeUtente)) {
    errori.nomeUtente =
      'Il nome utente deve contenere da 3 a 20 caratteri tra lettere, numeri, punto e underscore';
  }

  if (dati.email.length > 100 || !EMAIL.test(dati.email) || /\s/.test(dati.email)) {
    errori.email = 'Email in formato errato';
  }

  if (!PASSWORD.test(dati.password) || /[\r\n\u2028\u2029]/.test(dati.password)) {
    errori.password =
      'La password deve contenere da 8 a 50 caratteri, con almeno una maiuscola, una minuscola e un numero';
  }

  if (dati.password !== dati.confermaPassword) {
    errori.confermaPassword = 'Le password non coincidono';
  }

  return errori;
}

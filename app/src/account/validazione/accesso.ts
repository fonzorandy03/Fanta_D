export type ErroriAccesso = Partial<Record<'email' | 'password', string>>;

const FORMATO_EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function validaAccesso(email: string, password: string): ErroriAccesso {
  const errori: ErroriAccesso = {};

  if (!FORMATO_EMAIL.test(email.trim())) {
    errori.email = 'Email in formato errato';
  }

  if (!password) {
    errori.password = 'Inserisci la password';
  }

  return errori;
}

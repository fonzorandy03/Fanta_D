const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function validaEmailInvito(valore: string): string | undefined {
  const email = valore.trim();
  return email.length <= 100 && EMAIL.test(email) ? email.toLowerCase() : undefined;
}

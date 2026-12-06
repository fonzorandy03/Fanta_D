import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

// L'id di una lega è un uuid, quindi una stringa.
type LegaCorrente = {
  idLega: string | null;
  impostaLega: (idLega: string | null) => void;
};

const ContestoLegaCorrente = createContext<LegaCorrente | null>(null);

export function LegaCorrenteProvider({ children }: PropsWithChildren) {
  const [idLega, impostaLega] = useState<string | null>(null);

  return (
    <ContestoLegaCorrente.Provider value={{ idLega, impostaLega }}>
      {children}
    </ContestoLegaCorrente.Provider>
  );
}

export function useLegaCorrente() {
  const contesto = useContext(ContestoLegaCorrente);
  if (!contesto) throw new Error('LegaCorrenteProvider mancante');
  return contesto;
}

/** Ricorda la lega aperta: è quella a cui portano Schede, Classifica e "Accesso rapido". */
export function useRicordaLega(idLega: string | undefined) {
  const { impostaLega } = useLegaCorrente();

  useEffect(() => {
    if (idLega) impostaLega(idLega);
  }, [idLega, impostaLega]);
}

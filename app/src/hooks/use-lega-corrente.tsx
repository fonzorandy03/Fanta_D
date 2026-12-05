import { createContext, useContext, useState, type PropsWithChildren } from 'react';

type LegaCorrente = {
  idLega: number | null;
  impostaLega: (idLega: number | null) => void;
};

const ContestoLegaCorrente = createContext<LegaCorrente | null>(null);

export function LegaCorrenteProvider({ children }: PropsWithChildren) {
  const [idLega, impostaLega] = useState<number | null>(null);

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

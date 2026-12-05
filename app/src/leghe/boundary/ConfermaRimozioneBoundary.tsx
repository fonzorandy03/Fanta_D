import { FoglioConferma } from '@/components/ui';
import type { PartecipanteLega } from '@/leghe/dao/partecipazioneDao';

type Proprieta = {
  partecipante?: PartecipanteLega;
  conferma: () => void;
  annulla: () => void;
  caricamento: boolean;
  errore?: string;
};

export function ConfermaRimozioneBoundary({ partecipante, conferma, annulla, caricamento, errore }: Proprieta) {
  return (
    <FoglioConferma
      visibile={partecipante !== undefined}
      titolo={`Rimuovere ${partecipante?.nomeUtente ?? ''} dalla lega?`}
      testo="La persona non farà più parte della lega."
      etichettaConferma="Conferma"
      onConferma={conferma}
      onAnnulla={annulla}
      pericoloso
      caricamento={caricamento}
      errore={errore}
    />
  );
}

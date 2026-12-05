// HomeBoundary (RAD, mockup FD-MU-6): per ora contiene solo la sezione "Le mie leghe".
import { SchermataScorrevole, SezioneLeMieLeghe } from '@/leghe/boundary/SezioneLeMieLeghe';

export default function HomeBoundary() {
  return (
    <SchermataScorrevole>
      <SezioneLeMieLeghe />
    </SchermataScorrevole>
  );
}

// HomeBoundary (RAD, mockup FD-MU-6): dashboard (FD-RF-33) e sezione "Le mie leghe".
import { SchermataScorrevole, SezioneLeMieLeghe } from '@/leghe/boundary/SezioneLeMieLeghe';
import { SezioneDashboard } from '@/punteggi/boundary/SezioneDashboard';

export default function HomeBoundary() {
  return (
    <SchermataScorrevole>
      <SezioneDashboard />
      <SezioneLeMieLeghe />
    </SchermataScorrevole>
  );
}

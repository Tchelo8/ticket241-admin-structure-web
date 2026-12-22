import { DoorOpen, Receipt, TrendingUp, Users } from '@/components/icons';
import { StatsCard } from '@/components/admin/StatsCard';
import { fcfa, nombre } from '@/lib/format';
import type { ActiviteAgregee } from '@/lib/statistiques';

/**
 * Activité de billetterie calculée par ticket-service (GET /api/tickets/event/{id}/statistics) :
 * entrées à la porte, rythme des ventes et prix moyen réellement payé.
 */
export function ActiviteBilletterie({
  activite,
  chargement,
  incomplet,
}: {
  activite: ActiviteAgregee | null;
  chargement: boolean;
  /** Vrai si les statistiques de certains événements n'ont pas pu être lues */
  incomplet?: boolean;
}) {
  const v = (x: string) => (chargement || !activite ? '…' : x);
  const taux = activite?.tauxEntree;

  return (
    <section aria-label="Activité de billetterie" data-testid="activite-billetterie">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
        <StatsCard
          title="Billets entrés"
          value={v(nombre(activite?.entres))}
          subtitle={activite ? `sur ${nombre(activite.vendus)} billets vendus` : 'Scannés à l’entrée'}
          icon={DoorOpen}
        />
        <StatsCard
          title="Taux d’entrée"
          value={v(taux === null || taux === undefined ? '—' : `${taux} %`)}
          subtitle={taux === null ? 'Aucun billet vendu' : 'Billets entrés / billets vendus'}
          icon={Users}
        />
        <StatsCard
          title="Ventes sur 24 h"
          value={v(nombre(activite?.ventes24h))}
          subtitle={activite ? `${nombre(activite.ventes7j)} sur 7 jours · ${nombre(activite.ventes30j)} sur 30 jours` : undefined}
          icon={TrendingUp}
        />
        <StatsCard
          title="Prix moyen payé"
          value={v(activite?.prixMoyen === null || activite?.prixMoyen === undefined ? '—' : fcfa(activite.prixMoyen))}
          subtitle="Chiffre d’affaires / billets vendus"
          icon={Receipt}
        />
      </div>
      {incomplet && !chargement && (
        <p className="mt-2 text-[13px] text-acc2" role="status">
          Les statistiques de certains événements n’ont pas pu être chargées : ces chiffres sont incomplets.
        </p>
      )}
    </section>
  );
}

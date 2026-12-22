import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Coins, Landmark, Percent, Wallet } from '@/components/icons';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatsCard } from '@/components/admin/StatsCard';
import { Chargement, Erreur, NonDisponible, Pastille, Section, StatutEvenement, Tableau, Td, Th, Vide } from '@/components/admin/Ecran';
import { obtenirUtilisateur, recuperer } from '@/lib/Transmission';
import { LIBELLES_MODE_PAIEMENT } from '@/lib/facturation';
import { fcfa, nombre } from '@/lib/format';
import type { EvenementStructure } from '@/lib/backoffice';
import { retenueTicket241, type LigneFinances as Ligne, type Statistiques } from '@/lib/finances';

/**
 * Finances de la structure : ventes, commission ou forfait Ticket241 et montant à reverser, calculés
 * pour chaque événement à partir de GET /api/events/structure/{id} et GET /api/tickets/event/{id}/statistics.
 * Non fourni par le serveur (à créer, payment-service n'expose aucune route HTTP) : solde et virements
 * (GET /api/payouts/structures/{id}), transactions de paiement (GET /api/payments/structures/{id}),
 * moyens de paiement de la structure (GET/POST /api/payouts/structures/{id}/methods), factures et relevés.
 */
export default function FinancesPage() {
  const structureId = obtenirUtilisateur<{ structureId?: number }>()?.structureId;

  const evenements = useQuery({
    queryKey: ['finances-evenements', structureId],
    enabled: !!structureId,
    queryFn: async () => {
      const r = await recuperer<{ content: EvenementStructure[] }>(`/api/events/structure/${structureId}?page=0&size=100`, {
        afficherErreur: false,
      });
      if (!r.succes || !r.donnees) throw new Error(r.erreur ?? 'Impossible de charger vos événements.');
      return r.donnees.content.filter((e) => (e.eventStatus ?? '').toUpperCase() !== 'DRAFT');
    },
  });

  const liste = useMemo(() => evenements.data ?? [], [evenements.data]);
  const stats = useQuery({
    queryKey: ['finances-statistiques', liste.map((e) => e.id).join(',')],
    enabled: liste.length > 0,
    queryFn: async () => {
      const reponses = await Promise.all(
        liste.map((e) => recuperer<Statistiques>(`/api/tickets/event/${e.id}/statistics`, { afficherErreur: false })),
      );
      const m: Record<number, Statistiques> = {};
      reponses.forEach((r, i) => {
        if (r.succes && r.donnees) m[liste[i].id] = r.donnees;
      });
      return m;
    },
  });

  const lignes: Ligne[] = useMemo(
    () => liste.map((e) => {
      const s = stats.data?.[e.id] ?? null;
      return { e, s, retenue: retenueTicket241(e, s) };
    }),
    [liste, stats.data],
  );

  const totaux = useMemo(() => {
    const ventes = lignes.reduce((a, l) => a + Number(l.s?.totalRevenue ?? 0), 0);
    const connues = lignes.filter((l) => l.retenue !== null);
    const retenue = connues.reduce((a, l) => a + Number(l.retenue), 0);
    return {
      ventes,
      retenue,
      net: connues.reduce((a, l) => a + Number(l.s?.totalRevenue ?? 0) - Number(l.retenue), 0),
      incomplet: connues.length < lignes.length,
    };
  }, [lignes]);

  const chargement = evenements.isLoading || stats.isLoading;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="t-page-title">Finances</h1>
        <p className="mt-1 text-ink2">Vos ventes, ce que Ticket241 retient, et ce qui vous revient, événement par événement.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatsCard title="Ventes" value={chargement ? '…' : fcfa(totaux.ventes)} subtitle="Prix des billets vendus, hors frais de paiement" icon={Coins} />
        <StatsCard title="Retenue Ticket241" value={chargement ? '…' : fcfa(totaux.retenue)} subtitle="Commission et TVA, ou forfait retiré des ventes" icon={Percent} />
        <StatsCard
          title="À vous reverser"
          value={chargement ? '…' : fcfa(totaux.net)}
          subtitle={totaux.incomplet ? 'Estimation : un forfait reste à fixer' : 'Estimation avant virement'}
          icon={Wallet}
        />
      </div>

      <Tabs defaultValue="revenus" className="space-y-4">
        <TabsList>
          <TabsTrigger value="revenus">Revenus par événement</TabsTrigger>
          <TabsTrigger value="virements">Virements</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="moyens">Moyens de paiement</TabsTrigger>
          <TabsTrigger value="factures">Factures et relevés</TabsTrigger>
        </TabsList>

        <TabsContent value="revenus">
          <Section sansMarge>
            {!structureId ? (
              <Erreur message="Structure introuvable dans la session : reconnectez-vous." />
            ) : chargement ? (
              <Chargement />
            ) : evenements.error ? (
              <Erreur message={(evenements.error as Error).message} onReessayer={() => evenements.refetch()} />
            ) : lignes.length === 0 ? (
              <Vide icone={Coins} titre="Aucun événement publié" texte="Les revenus apparaissent dès qu’un événement est publié." />
            ) : (
              <Tableau minWidth={940}>
                <thead>
                  <tr>
                    <Th>Événement</Th>
                    <Th>Statut</Th>
                    <Th className="text-right">Billets</Th>
                    <Th className="text-right">Ventes</Th>
                    <Th>Facturation</Th>
                    <Th className="text-right">Retenue</Th>
                    <Th className="text-right">À reverser</Th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map(({ e, s, retenue }) => {
                    const b = e.billing;
                    return (
                      <tr key={e.id} className="table-row-hover">
                        <Td>
                          <Link to={`/admin/events/${e.slug}`} className="font-semibold text-ink no-underline hover:text-acc">
                            {e.name}
                          </Link>
                        </Td>
                        <Td>
                          <StatutEvenement statut={e.eventStatus} />
                        </Td>
                        <Td className="t-num text-right">{s ? nombre(s.soldTickets) : '—'}</Td>
                        <Td className="t-num text-right">{s ? fcfa(s.totalRevenue) : '—'}</Td>
                        <Td>
                          {b?.billingMode === 'FLAT_FEE' ? (
                            b.flatFeeAmount ? (
                              <span className="t-num text-[13.5px]">
                                Forfait {fcfa(b.flatFeeAmount)}
                                {b.flatFeePaymentMode && ` · ${LIBELLES_MODE_PAIEMENT[b.flatFeePaymentMode]}`}
                                {b.flatFeePaymentMode === 'UPFRONT' && (b.flatFeePaid ? ' (réglé)' : ' (non réglé)')}
                              </span>
                            ) : (
                              <Pastille ton="magenta">Forfait à fixer</Pastille>
                            )
                          ) : (
                            <Pastille ton="neutre">Par billet</Pastille>
                          )}
                        </Td>
                        <Td className="t-num text-right">{retenue === null ? '—' : fcfa(retenue)}</Td>
                        <Td className="t-num text-right font-semibold">
                          {retenue === null || !s ? '—' : fcfa(Number(s.totalRevenue) - retenue)}
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Tableau>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="virements">
          <NonDisponible texte="Le suivi des virements Ticket241 vers votre structure n’est pas encore fourni par le serveur." />
        </TabsContent>
        <TabsContent value="transactions">
          <NonDisponible texte="Le détail des paiements des acheteurs n’est pas encore fourni par le serveur." />
        </TabsContent>
        <TabsContent value="moyens">
          <div className="space-y-3">
            <NonDisponible texte="L’enregistrement de vos coordonnées de versement (mobile money, banque) n’est pas encore géré par le serveur." />
            <p className="flex items-center gap-2 text-[13.5px] text-ink2">
              <Landmark className="h-4 w-4" /> En attendant, transmettez vos coordonnées à l’équipe Ticket241.
            </p>
          </div>
        </TabsContent>
        <TabsContent value="factures">
          <NonDisponible texte="Les factures et relevés ne sont pas encore générés par le serveur." />
        </TabsContent>
      </Tabs>
    </div>
  );
}

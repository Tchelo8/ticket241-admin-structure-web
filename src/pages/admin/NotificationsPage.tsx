import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronLeft, ChevronRight, Mail, MessageSquare, Smartphone } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Chargement, Erreur, NonDisponible, Pastille, Section, Vide } from '@/components/admin/Ecran';
import { recuperer } from '@/lib/Transmission';

/** Ligne de l'historique (notification-service, NotificationHistory). */
interface Envoi {
  id: number;
  notificationType: string | null;
  channel: string | null;
  recipient: string | null;
  title: string | null;
  body: string | null;
  status: string | null;
  sentAt: string | null;
}

interface PageEnvois {
  content: Envoi[];
  totalElements: number;
  totalPages: number;
  number: number;
}

const TYPES: Record<string, string> = {
  USER_REGISTRATION: 'Inscription',
  OTP_VERIFICATION: 'Code de vérification',
  PASSWORD_RESET: 'Mot de passe',
  ACCOUNT_ACTIVATED: 'Compte activé',
  TICKET_PURCHASED: 'Billets achetés',
  TICKET_CONFIRMED: 'Billets confirmés',
  TICKET_CANCELLED: 'Billet annulé',
  TICKET_REFUNDED: 'Billet remboursé',
};

/** Types dont le contenu contient un code : on n'en affiche que le titre. */
const CONTENU_MASQUE = new Set(['OTP_VERIFICATION', 'PASSWORD_RESET']);

const STATUTS: Record<string, { libelle: string; ton: 'cyan' | 'magenta' | 'neutre' }> = {
  SENT: { libelle: 'Envoyé', ton: 'cyan' },
  DELIVERED: { libelle: 'Distribué', ton: 'cyan' },
  FAILED: { libelle: 'Échec', ton: 'magenta' },
  PENDING: { libelle: 'En attente', ton: 'neutre' },
};

const ICONES: Record<string, typeof Mail> = { EMAIL: Mail, SMS: Smartphone, PUSH: Bell };

const TAILLE = 20;

/**
 * Notifications de l'organisateur : historique réel des messages envoyés à son compte
 * (GET /api/auth/me pour l'identifiant du compte, puis GET /api/notifications/history/{id}).
 * Non fourni par le serveur (à créer) : notifications internes « non lues » (ventes, validation…) avec
 * marquage lu (GET/PATCH /api/notifications/inbox), et support (tickets et messages :
 * GET/POST /api/support/tickets, POST /api/support/tickets/{id}/messages).
 */
export default function NotificationsPage() {
  const [page, setPage] = useState(0);

  const compte = useQuery({
    queryKey: ['mon-compte'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const r = await recuperer<{ id: number }>('/api/auth/me', { afficherErreur: false });
      if (!r.succes || !r.donnees?.id) throw new Error(r.erreur ?? 'Compte introuvable.');
      return r.donnees;
    },
  });

  const historique = useQuery({
    queryKey: ['historique-notifications', compte.data?.id, page],
    enabled: !!compte.data?.id,
    queryFn: async () => {
      const r = await recuperer<PageEnvois>(`/api/notifications/history/${compte.data!.id}?page=${page}&size=${TAILLE}`, {
        afficherErreur: false,
      });
      if (!r.succes || !r.donnees) throw new Error(r.erreur ?? 'Historique indisponible.');
      return r.donnees;
    },
  });

  const erreur = (compte.error ?? historique.error) as Error | null;
  const envois = historique.data?.content ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="t-page-title">Notifications</h1>
        <p className="mt-1 text-ink2">Les messages envoyés à votre compte, et le support Ticket241.</p>
      </div>

      <Tabs defaultValue="historique" className="space-y-4">
        <TabsList>
          <TabsTrigger value="historique">
            <Bell className="h-4 w-4" /> Messages reçus
          </TabsTrigger>
          <TabsTrigger value="support">
            <MessageSquare className="h-4 w-4" /> Support
          </TabsTrigger>
        </TabsList>

        <TabsContent value="historique">
          <Section sansMarge>
            {compte.isLoading || historique.isLoading ? (
              <Chargement />
            ) : erreur ? (
              <Erreur
                message={erreur.message}
                onReessayer={() => {
                  compte.refetch();
                  historique.refetch();
                }}
              />
            ) : envois.length === 0 ? (
              <Vide icone={Bell} titre="Aucun message pour le moment" texte="Les e-mails et SMS envoyés à votre compte par Ticket241 apparaîtront ici." />
            ) : (
              <>
                <ul className="divide-y divide-line">
                  {envois.map((n) => {
                    const Icone = ICONES[(n.channel ?? '').toUpperCase()] ?? Bell;
                    const statut = STATUTS[(n.status ?? '').toUpperCase()];
                    const type = (n.notificationType ?? '').toUpperCase();
                    return (
                      <li key={n.id} className="flex items-start gap-4 px-5 py-4">
                        <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-md bg-accs text-acc">
                          <Icone className="h-[18px] w-[18px]" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{n.title || TYPES[type] || 'Message'}</span>
                            {statut && <Pastille ton={statut.ton}>{statut.libelle}</Pastille>}
                          </div>
                          {n.body && !CONTENU_MASQUE.has(type) && (
                            <p className="mt-1 line-clamp-2 text-[14px] text-ink2">{n.body.replace(/<[^>]+>/g, ' ')}</p>
                          )}
                          <p className="t-num mt-1 text-[12.5px] text-ink2">
                            {[TYPES[type], n.channel, n.recipient].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <time className="t-num whitespace-nowrap text-[12.5px] text-ink2">
                          {n.sentAt ? new Date(n.sentAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                        </time>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13.5px] text-ink2">
                  <span className="t-num">
                    {historique.data!.totalElements} message(s) · page {page + 1} / {Math.max(1, historique.data!.totalPages)}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                      <ChevronLeft /> Précédente
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page + 1 >= (historique.data!.totalPages || 1)}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Suivante <ChevronRight />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="support">
          <NonDisponible texte="Les demandes de support en ligne ne sont pas encore gérées par le serveur. Contactez l’équipe Ticket241 par téléphone ou par e-mail." />
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  Plus,
  QrCode,
  Search,
  Shield,
  Users,
} from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StatsCard } from '@/components/admin/StatsCard';
import { Chargement, Erreur, NonDisponible, Pastille, Section, Tableau, Td, Th, Vide } from '@/components/admin/Ecran';
import { envoyer, obtenirUtilisateur, recuperer } from '@/lib/Transmission';
import { statut, type EvenementStructure } from '@/lib/backoffice';
import { normaliserTelephone } from '@/lib/inscription';

/** Compte rattaché à la structure (GET /api/auth/structure/{id}/users). */
interface Membre {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  enabled: boolean;
  roles: string[];
  createdAt?: string;
}

/** Comptage des entrées (GET /api/tickets/event/{id}/entries). */
interface Entrees {
  admitted: number;
  expected: number;
  remaining: number;
  rate: number;
  byCategory: { categoryId: number; categoryName: string; admitted: number; expected: number }[];
  byGate: { location: string; count: number }[];
  refusalsByResult: Record<string, number>;
  conflicts: number;
  manualEntries: number;
  lastScanAt: string | null;
}

/** Ligne du journal des scans (GET /api/tickets/event/{id}/scans). */
interface Scan {
  id: number;
  ticketNumber: string | null;
  validatorId: string | null;
  validationLocation: string | null;
  result: string;
  source: string | null;
  scannedAt: string;
  manualEntry?: boolean | null;
}

const RESULTATS: Record<string, { libelle: string; ton: 'cyan' | 'magenta' | 'neutre' | 'contour' }> = {
  SUCCESS: { libelle: 'Entrée', ton: 'cyan' },
  SYNCED: { libelle: 'Entrée (hors ligne)', ton: 'cyan' },
  ALREADY_USED: { libelle: 'Déjà utilisé', ton: 'magenta' },
  CONFLICT_ALREADY_USED: { libelle: 'Entré deux fois', ton: 'magenta' },
  WRONG_EVENT: { libelle: 'Autre événement', ton: 'neutre' },
  WRONG_ORGANIZER: { libelle: 'Autre organisateur', ton: 'neutre' },
  NOT_PAID: { libelle: 'Non payé', ton: 'magenta' },
  NOT_FOUND: { libelle: 'Inconnu', ton: 'magenta' },
  INVALID_FORMAT: { libelle: 'Code illisible', ton: 'contour' },
  EVENT_CANCELLED: { libelle: 'Événement annulé', ton: 'neutre' },
  EVENT_ENDED: { libelle: 'Événement terminé', ton: 'neutre' },
  TOO_EARLY: { libelle: 'Trop tôt', ton: 'contour' },
  OFFLINE_REFUSED: { libelle: 'Refus hors ligne', ton: 'neutre' },
  MANUAL_LIMIT: { libelle: 'Limite de saisies', ton: 'contour' },
};

const libelleResultat = (r: string) => RESULTATS[r]?.libelle ?? r.replace(/_/g, ' ').toLowerCase();

const estAgent = (m: Membre) => (m.roles ?? []).includes('ROLE_AGENT') && !(m.roles ?? []).includes('ROLE_STRUCTURE_ADMIN');

const libelleRole = (m: Membre) =>
  (m.roles ?? []).includes('ROLE_STRUCTURE_ADMIN') ? 'Administrateur' : estAgent(m) ? 'Contrôleur d’entrée' : (m.roles ?? []).join(', ');

const AGENT_VIDE = { firstName: '', lastName: '', email: '', phone: '', password: '' };

/**
 * Accès et contrôle : équipe et contrôleurs d'entrée (auth-service), entrées en direct et journal des scans
 * (ticket-service), événement par événement.
 * Non fourni par le serveur (à créer) : identifiant des comptes dans GET /api/auth/structure/{id}/users (ou
 * GET /api/auth/accounts/by-phone ouvert à l'admin de la structure pour ses agents), sans lequel les routes
 * /api/auth/accounts/{id}/suspend|reactivate|delete ne sont pas appelables d'ici ; ajout d'un membre qui ne soit
 * pas contrôleur (gestionnaire, comptable…) ; affectation d'un contrôleur à certains événements seulement.
 */
export default function AccessControlPage() {
  const qc = useQueryClient();
  const structureId = obtenirUtilisateur<{ structureId?: number }>()?.structureId;
  const [recherche, setRecherche] = useState('');
  const [evenementId, setEvenementId] = useState('');
  const [filtreResultat, setFiltreResultat] = useState('');
  const [pageScans, setPageScans] = useState(0);
  const [ajout, setAjout] = useState(false);
  const [agent, setAgent] = useState(AGENT_VIDE);
  const [envoi, setEnvoi] = useState(false);
  const [refusAgent, setRefusAgent] = useState<string | null>(null);

  const equipe = useQuery({
    queryKey: ['equipe', structureId],
    enabled: !!structureId,
    queryFn: async () => {
      const r = await recuperer<{ count: number; users: Membre[] }>(`/api/auth/structure/${structureId}/users`, { afficherErreur: false });
      if (!r.succes || !r.donnees) throw new Error(r.erreur ?? 'Impossible de charger l’équipe.');
      return r.donnees.users;
    },
  });

  const evenements = useQuery({
    queryKey: ['controle-evenements', structureId],
    enabled: !!structureId,
    queryFn: async () => {
      const r = await recuperer<{ content: EvenementStructure[] }>(`/api/events/structure/${structureId}?page=0&size=100`, { afficherErreur: false });
      if (!r.succes || !r.donnees) throw new Error(r.erreur ?? 'Impossible de charger vos événements.');
      return r.donnees.content
        .filter((e) => ['published', 'completed'].includes(statut(e)))
        .sort((a, b) => +new Date(b.startDate) - +new Date(a.startDate));
    },
  });

  // Par défaut : le prochain événement publié, sinon le plus récent
  const evenementChoisi = useMemo(() => {
    if (evenementId) return evenementId;
    const liste = evenements.data ?? [];
    const prochain = [...liste].filter((e) => new Date(e.startDate) >= new Date()).sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate))[0];
    return String((prochain ?? liste[0])?.id ?? '');
  }, [evenementId, evenements.data]);

  const entrees = useQuery({
    queryKey: ['entrees', evenementChoisi],
    enabled: !!evenementChoisi,
    refetchInterval: 30_000,
    queryFn: async () => {
      const r = await recuperer<Entrees>(`/api/tickets/event/${evenementChoisi}/entries`, { afficherErreur: false });
      if (!r.succes || !r.donnees) throw new Error(r.erreur ?? 'Comptage des entrées indisponible.');
      return r.donnees;
    },
  });

  const scans = useQuery({
    queryKey: ['scans', evenementChoisi, filtreResultat, pageScans],
    enabled: !!evenementChoisi,
    queryFn: async () => {
      const filtre = filtreResultat ? `&result=${encodeURIComponent(filtreResultat)}` : '';
      const r = await recuperer<{ content: Scan[]; totalElements: number; totalPages: number }>(
        `/api/tickets/event/${evenementChoisi}/scans?page=${pageScans}&size=50${filtre}`,
        { afficherErreur: false },
      );
      if (!r.succes || !r.donnees) throw new Error(r.erreur ?? 'Journal des scans indisponible.');
      return r.donnees;
    },
  });

  const membres = equipe.data ?? [];
  const filtres = membres.filter((m) =>
    [`${m.firstName} ${m.lastName}`, m.email, m.phone].some((v) => (v ?? '').toLowerCase().includes(recherche.trim().toLowerCase())),
  );
  const agents = membres.filter(estAgent);
  const refus = Object.values(entrees.data?.refusalsByResult ?? {}).reduce((a, n) => a + n, 0);

  const creerAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!structureId) return;
    setEnvoi(true);
    setRefusAgent(null);
    // Corps exact de CreateAgentDto ; numéro normalisé comme à l'inscription et à la connexion
    const r = await envoyer(
      `/api/auth/structure/${structureId}/agents`,
      {
        firstName: agent.firstName.trim(),
        lastName: agent.lastName.trim(),
        email: agent.email.trim(),
        phone: normaliserTelephone(agent.phone),
        password: agent.password,
      },
      { messageSucces: 'Contrôleur créé : il doit valider le code reçu par e-mail.', afficherErreur: false },
    );
    setEnvoi(false);
    if (!r.succes) {
      // 400 : détail par champ ; 409 : numéro ou e-mail déjà utilisé ; 403 : pas admin de cette structure
      const details = r.erreursChamps ? Object.values(r.erreursChamps).join(' · ') : '';
      setRefusAgent([r.erreur ?? 'Création impossible.', details].filter(Boolean).join(' : '));
      return;
    }
    setAjout(false);
    setAgent(AGENT_VIDE);
    qc.invalidateQueries({ queryKey: ['equipe', structureId] });
  };

  const selecteurEvenement = (
    <select
      value={evenementChoisi}
      onChange={(e) => {
        setEvenementId(e.target.value);
        setPageScans(0);
      }}
      aria-label="Événement"
      className="h-10 min-w-[260px] rounded-sm border border-line2 bg-card px-3 text-[14px] text-ink"
    >
      {(evenements.data ?? []).length === 0 && <option value="">Aucun événement publié</option>}
      {(evenements.data ?? []).map((e) => (
        <option key={e.id} value={e.id}>
          {e.name} — {format(new Date(e.startDate), 'd MMM yyyy', { locale: fr })}
        </option>
      ))}
    </select>
  );

  if (!structureId) {
    return <Erreur message="Structure introuvable dans la session : reconnectez-vous." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accs">
            <Shield className="h-5 w-5 text-acc" />
          </div>
          <div>
            <h1 className="t-page-title">Accès & contrôle</h1>
            <p className="text-sm text-ink2 md:text-base">Votre équipe, vos contrôleurs d’entrée et les entrées de vos événements.</p>
          </div>
        </div>
        <Button
          onClick={() => {
            setRefusAgent(null);
            setAjout(true);
          }}
        >
          <Plus /> Ajouter un contrôleur
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatsCard title="Équipe" value={equipe.isLoading ? '…' : `${membres.filter((m) => m.enabled).length}/${membres.length}`} subtitle="Comptes actifs" icon={Users} />
        <StatsCard title="Contrôleurs" value={equipe.isLoading ? '…' : agents.length} subtitle={`${agents.filter((a) => a.enabled).length} actif(s)`} icon={QrCode} />
        <StatsCard
          title="Entrées"
          value={entrees.data ? `${entrees.data.admitted}/${entrees.data.expected}` : entrees.isLoading ? '…' : '—'}
          subtitle={entrees.data ? `${entrees.data.rate} % des billets vendus` : 'Événement choisi'}
          icon={CheckCircle}
        />
        <StatsCard
          title="Refus"
          value={entrees.data ? refus : entrees.isLoading ? '…' : '—'}
          subtitle={entrees.data ? `${entrees.data.conflicts} conflit(s) hors ligne · ${entrees.data.manualEntries} saisie(s) manuelle(s)` : 'Événement choisi'}
          icon={AlertTriangle}
        />
      </div>

      <Tabs defaultValue="equipe" className="space-y-4">
        <TabsList>
          <TabsTrigger value="equipe">
            <Users className="h-4 w-4" /> Équipe
          </TabsTrigger>
          <TabsTrigger value="direct">
            <Activity className="h-4 w-4" /> Entrées en direct
          </TabsTrigger>
          <TabsTrigger value="historique">
            <History className="h-4 w-4" /> Journal des scans
          </TabsTrigger>
        </TabsList>

        <TabsContent value="equipe" className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink2" />
            <Input placeholder="Rechercher un membre…" value={recherche} onChange={(e) => setRecherche(e.target.value)} className="pl-9" aria-label="Rechercher un membre" />
          </div>
          <Section sansMarge>
            {equipe.isLoading ? (
              <Chargement />
            ) : equipe.error ? (
              <Erreur message={(equipe.error as Error).message} onReessayer={() => equipe.refetch()} />
            ) : filtres.length === 0 ? (
              <Vide icone={Users} titre={recherche ? 'Aucun membre trouvé' : 'Aucun membre'} />
            ) : (
              <Tableau minWidth={720}>
                <thead>
                  <tr>
                    <Th>Nom</Th>
                    <Th>Contact</Th>
                    <Th>Rôle</Th>
                    <Th>Compte</Th>
                    <Th>Depuis</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtres.map((m) => (
                    <tr key={m.phone} className="table-row-hover">
                      <Td className="font-semibold">{`${m.firstName ?? ''} ${m.lastName ?? ''}`.trim() || m.phone}</Td>
                      <Td>
                        <div className="text-[13.5px]">{m.email}</div>
                        <div className="t-num text-[12.5px] text-ink2">{m.phone}</div>
                      </Td>
                      <Td>{libelleRole(m)}</Td>
                      <Td>{m.enabled ? <Pastille ton="cyan">Actif</Pastille> : <Pastille ton="magenta">En attente / inactif</Pastille>}</Td>
                      <Td className="t-num">{m.createdAt ? format(new Date(m.createdAt), 'd MMM yyyy', { locale: fr }) : '—'}</Td>
                    </tr>
                  ))}
                </tbody>
              </Tableau>
            )}
          </Section>
          <p className="text-[13.5px] text-ink2">
            Les contrôleurs se connectent à l’application Ticket Scan et peuvent contrôler les billets de tous les événements de
            votre structure. La suspension d’un compte se fait pour l’instant par l’équipe Ticket241.
          </p>
        </TabsContent>

        <TabsContent value="direct" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {selecteurEvenement}
            <span className="text-[13px] text-ink2">Actualisé toutes les 30 secondes.</span>
          </div>
          {!evenementChoisi ? (
            <Section>
              <Vide icone={Activity} titre="Aucun événement publié" texte="Les entrées apparaissent dès qu’un événement publié est contrôlé." />
            </Section>
          ) : entrees.isLoading ? (
            <Chargement />
          ) : entrees.error ? (
            <Section>
              <Erreur message={(entrees.error as Error).message} onReessayer={() => entrees.refetch()} />
            </Section>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Section titre="Par catégorie">
                {(entrees.data!.byCategory ?? []).length === 0 ? (
                  <p className="text-[14px] text-ink2">Aucun billet vendu.</p>
                ) : (
                  <ul className="space-y-3">
                    {entrees.data!.byCategory.map((c) => (
                      <li key={c.categoryId}>
                        <div className="t-num mb-1 flex justify-between text-[14px]">
                          <span className="font-semibold">{c.categoryName}</span>
                          <span>
                            {c.admitted} / {c.expected}
                          </span>
                        </div>
                        <div className="t-meter" aria-hidden>
                          <span style={{ width: `${c.expected ? Math.min(100, (c.admitted / c.expected) * 100) : 0}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
              <Section titre="Portes et refus">
                <div className="space-y-4 text-[14px]">
                  <div>
                    <div className="t-label mb-2">Entrées par porte</div>
                    {(entrees.data!.byGate ?? []).length === 0 ? (
                      <p className="text-ink2">Aucune entrée.</p>
                    ) : (
                      entrees.data!.byGate.map((g) => (
                        <div key={g.location} className="t-num flex justify-between border-b border-line py-1.5">
                          <span>{g.location}</span>
                          <span className="font-semibold">{g.count}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div>
                    <div className="t-label mb-2">Refus par motif</div>
                    {Object.keys(entrees.data!.refusalsByResult ?? {}).length === 0 ? (
                      <p className="text-ink2">Aucun refus.</p>
                    ) : (
                      Object.entries(entrees.data!.refusalsByResult).map(([code, n]) => (
                        <div key={code} className="t-num flex justify-between border-b border-line py-1.5">
                          <span>{libelleResultat(code)}</span>
                          <span className="font-semibold">{n}</span>
                        </div>
                      ))
                    )}
                  </div>
                  {entrees.data!.lastScanAt && (
                    <p className="text-ink2">Dernier scan : {format(new Date(entrees.data!.lastScanAt), 'd MMM yyyy à HH:mm:ss', { locale: fr })}</p>
                  )}
                </div>
              </Section>
            </div>
          )}
        </TabsContent>

        <TabsContent value="historique" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {selecteurEvenement}
            <select
              value={filtreResultat}
              onChange={(e) => {
                setFiltreResultat(e.target.value);
                setPageScans(0);
              }}
              aria-label="Résultat"
              className="h-10 rounded-sm border border-line2 bg-card px-3 text-[14px] text-ink"
            >
              <option value="">Tous les résultats</option>
              {Object.entries(RESULTATS).map(([code, r]) => (
                <option key={code} value={code}>
                  {r.libelle}
                </option>
              ))}
            </select>
          </div>
          <Section sansMarge>
            {!evenementChoisi ? (
              <Vide icone={History} titre="Aucun événement publié" />
            ) : scans.isLoading ? (
              <Chargement />
            ) : scans.error ? (
              <Erreur message={(scans.error as Error).message} onReessayer={() => scans.refetch()} />
            ) : (scans.data?.content ?? []).length === 0 ? (
              <Vide icone={History} titre="Aucun scan enregistré" texte="Les contrôles faits avec Ticket Scan apparaîtront ici." />
            ) : (
              <>
                <Tableau minWidth={760}>
                  <thead>
                    <tr>
                      <Th>Date et heure</Th>
                      <Th>Billet</Th>
                      <Th>Résultat</Th>
                      <Th>Porte</Th>
                      <Th>Mode</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {scans.data!.content.map((s) => (
                      <tr key={s.id} className="table-row-hover">
                        <Td className="t-num whitespace-nowrap">{format(new Date(s.scannedAt), 'dd/MM/yyyy HH:mm:ss', { locale: fr })}</Td>
                        <Td className="t-num">{s.ticketNumber ?? '—'}</Td>
                        <Td>
                          <Pastille ton={RESULTATS[s.result]?.ton ?? 'neutre'}>{libelleResultat(s.result)}</Pastille>
                        </Td>
                        <Td>{s.validationLocation || 'Non précisée'}</Td>
                        <Td className="text-[13.5px] text-ink2">
                          {s.source === 'OFFLINE_SYNC' ? 'Hors ligne' : 'En ligne'}
                          {s.manualEntry ? ' · saisie manuelle' : ''}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Tableau>
                <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13.5px] text-ink2">
                  <span className="t-num">
                    {scans.data!.totalElements} scan(s) · page {pageScans + 1} / {Math.max(1, scans.data!.totalPages)}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={pageScans === 0} onClick={() => setPageScans((p) => p - 1)}>
                      <ChevronLeft /> Précédente
                    </Button>
                    <Button variant="outline" size="sm" disabled={pageScans + 1 >= (scans.data!.totalPages || 1)} onClick={() => setPageScans((p) => p + 1)}>
                      Suivante <ChevronRight />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Section>
          <NonDisponible
            titre="Affectation par événement non disponible"
            texte="Un contrôleur peut contrôler tous les événements de votre structure : le serveur ne gère pas encore l’affectation à certains événements seulement."
          />
        </TabsContent>
      </Tabs>

      <Dialog open={ajout} onOpenChange={setAjout}>
        <DialogContent className="max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Ajouter un contrôleur d’entrée</DialogTitle>
            <DialogDescription>
              Il pourra contrôler les billets de vos événements avec l’application Ticket Scan. Son compte s’active quand il valide
              le code reçu par e-mail.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={creerAgent} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                ['firstName', 'Prénom', 'text'],
                ['lastName', 'Nom', 'text'],
                ['email', 'E-mail', 'email'],
                ['phone', 'Téléphone', 'tel'],
              ] as const
            ).map(([cle, libelle, type]) => (
              <div key={cle}>
                <Label htmlFor={`agent-${cle}`}>
                  {libelle} <span className="text-acc2">*</span>
                </Label>
                <Input id={`agent-${cle}`} type={type} className="mt-1.5" required value={agent[cle]} onChange={(e) => setAgent({ ...agent, [cle]: e.target.value })} />
              </div>
            ))}
            <div className="sm:col-span-2">
              <Label htmlFor="agent-password">
                Mot de passe provisoire <span className="text-acc2">*</span>
              </Label>
              <Input
                id="agent-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                className="mt-1.5"
                required
                value={agent.password}
                onChange={(e) => setAgent({ ...agent, password: e.target.value })}
              />
            </div>
            {refusAgent && (
              <p role="alert" className="rounded-sm border border-acc2/40 bg-acc2s px-3 py-2.5 text-[14px] text-ink sm:col-span-2">
                {refusAgent}
              </p>
            )}
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setAjout(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={envoi}>
                {envoi && <Loader2 className="animate-spin" />} Créer le contrôleur
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

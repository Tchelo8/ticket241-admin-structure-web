import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Chargement, Erreur, Tableau, Td, Th } from "@/components/admin/Ecran";
import { PastilleCriticite, PastilleResultat } from "@/components/admin/historique/Pastilles";
import { historique, messageErreurHistorique } from "@/lib/historique";
import {
  dateHeureLibreville,
  libelleAction,
  libelleAuteur,
  libelleCategorie,
  libelleChamp,
  libelleCible,
  libelleService,
  montantAudit,
  valeurLisible,
  type FicheAudit,
} from "@/lib/audit-catalogue";

/**
 * Fiche d'une action de l'historique (GET /api/notifications/audit/{eventId}), dans un panneau latéral :
 * avant / après lisible et détails. Le serveur ne renvoie à l'organisateur ni le contexte technique (IP…) ni le
 * chaînage, et désigne l'équipe Ticket241 sans nom ; ces blocs ne s'affichent donc pas ici. Tout le texte reçu est
 * affiché comme du texte (React l'échappe) : rien n'est interprété comme du HTML.
 */
export function FicheHistoriquePanneau({ eventId, onFermer }: { eventId: string | null; onFermer: () => void }) {
  const q = useQuery({
    queryKey: ["historique", "fiche", eventId],
    enabled: !!eventId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const r = await historique.fiche(eventId!);
      if (r.codeStatut === 404) throw new Error("Cette ligne n’existe pas ou n’est pas accessible.");
      if (!r.succes || !r.donnees) throw new Error(messageErreurHistorique(r, "La fiche n’a pas pu être chargée."));
      return r.donnees;
    },
  });

  return (
    <Sheet open={!!eventId} onOpenChange={(o) => !o && onFermer()}>
      <SheetContent side="right" className="w-full overflow-y-auto border-line bg-card sm:max-w-[620px]">
        <SheetHeader className="pr-8 text-left">
          <SheetTitle className="t-section-title">{q.data ? libelleAction(q.data.action) : "Détail de l’action"}</SheetTitle>
          <SheetDescription className="text-ink2">
            {q.data ? `${q.data.action} · ${dateHeureLibreville(q.data.occurredAt, true)} (heure de Libreville)` : "Historique de la structure"}
          </SheetDescription>
        </SheetHeader>
        <div className="mt-5">
          {q.isLoading ? (
            <Chargement />
          ) : q.error ? (
            <Erreur message={(q.error as Error).message} onReessayer={() => q.refetch()} />
          ) : q.data ? (
            <ContenuFiche f={q.data} />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Ligne({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(110px,34%)_1fr] gap-3 border-t border-line py-2.5 first:border-t-0">
      <dt className="t-label pt-0.5">{libelle}</dt>
      <dd className="min-w-0 break-words text-[14.5px]">{children}</dd>
    </div>
  );
}

function Bloc({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-[15px] font-semibold">{titre}</h3>
      {children}
    </section>
  );
}

export function ContenuFiche({ f }: { f: FicheAudit }) {
  const changements = Object.entries(f.changes ?? {});
  const details = Object.entries(f.details ?? {});
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <PastilleCriticite criticite={f.criticality} />
        <PastilleResultat resultat={f.outcome} />
      </div>

      <dl className="mt-4">
        <Ligne libelle="Quand">{dateHeureLibreville(f.occurredAt, true)}</Ligne>
        <Ligne libelle="Auteur">{libelleAuteur(f.actor)}</Ligne>
        {f.actor.roles && f.actor.roles.length > 0 && <Ligne libelle="Rôles">{f.actor.roles.join(", ")}</Ligne>}
        <Ligne libelle="Cible">{libelleCible(f.target)}</Ligne>
        {f.target?.id && <Ligne libelle="Identifiant de la cible"><span className="t-num break-all">{f.target.id}</span></Ligne>}
        {f.structureId !== undefined && f.structureId !== null && (
          <Ligne libelle="Structure">Votre structure (n° {f.structureId})</Ligne>
        )}
        {f.eventRef && <Ligne libelle="Événement">n° {f.eventRef}</Ligne>}
        {f.amount && <Ligne libelle="Montant">{montantAudit(f.amount)}</Ligne>}
        <Ligne libelle="Catégorie">{libelleCategorie(f.category)}</Ligne>
        <Ligne libelle="Service">{libelleService(f.sourceService)}</Ligne>
        {f.reason && (
          <Ligne libelle="Motif">
            <span className="whitespace-pre-line">{f.reason}</span>
          </Ligne>
        )}
      </dl>

      {changements.length > 0 && (
        <Bloc titre="Avant / après">
          <div className="rounded-md border border-line">
            <Tableau minWidth={300}>
              <thead>
                <tr>
                  <Th>Champ</Th>
                  <Th>Avant</Th>
                  <Th>Après</Th>
                </tr>
              </thead>
              <tbody>
                {changements.map(([cle, valeurs]) => (
                  <tr key={cle}>
                    <Td className="font-semibold">{libelleChamp(cle)}</Td>
                    <Td className="text-ink2 line-through decoration-ink3/60">{valeurLisible(valeurs?.[0], cle)}</Td>
                    <Td className="font-semibold">{valeurLisible(valeurs?.[1], cle)}</Td>
                  </tr>
                ))}
              </tbody>
            </Tableau>
          </div>
        </Bloc>
      )}

      {details.length > 0 && (
        <Bloc titre="Détails">
          <dl>
            {details.map(([cle, valeur]) => (
              <Ligne key={cle} libelle={libelleChamp(cle)}>
                {valeurLisible(valeur, cle)}
              </Ligne>
            ))}
          </dl>
        </Bloc>
      )}

      {f.context && (
        <Bloc titre="Contexte technique">
          <dl>
            {f.context.clientIp && <Ligne libelle="Adresse IP"><span className="t-num">{f.context.clientIp}</span></Ligne>}
            {f.context.userAgent && <Ligne libelle="Navigateur">{f.context.userAgent}</Ligne>}
            {f.context.deviceId && <Ligne libelle="Appareil"><span className="break-all">{f.context.deviceId}</span></Ligne>}
            {f.context.requestId && <Ligne libelle="Identifiant de requête"><span className="t-num break-all">{f.context.requestId}</span></Ligne>}
          </dl>
        </Bloc>
      )}

      {f.chain && (
        <Bloc titre="Chaînage">
          <dl>
            <Ligne libelle="Séquence">
              <span className="t-num">{f.chain.sequence}</span> dans la chaîne {f.sourceService}
            </Ligne>
            <Ligne libelle="Empreinte">
              <span className="t-num break-all text-[12.5px]">{f.chain.hash}</span>
            </Ligne>
            <Ligne libelle="Reçu le">{dateHeureLibreville(f.receivedAt, true)}</Ligne>
            {f.chain.sanitized && <Ligne libelle="Nettoyage">Des données sensibles ont été masquées à la réception.</Ligne>}
          </dl>
          <p className="mt-2 text-[12.5px] text-ink3">Identifiant : {f.eventId}</p>
        </Bloc>
      )}
    </div>
  );
}

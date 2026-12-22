import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, History } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chargement, Erreur, Tableau, Td, Th, Vide } from "@/components/admin/Ecran";
import { PastilleCriticite, PastilleResultat } from "@/components/admin/historique/Pastilles";
import { useIsMobile } from "@/hooks/use-mobile";
import { historique, messageErreurHistorique, TAILLE_PAGE_HISTORIQUE } from "@/lib/historique";
import {
  dateHeureLibreville,
  libelleAction,
  libelleAuteur,
  libelleCible,
  libelleService,
  type FiltresAudit,
  type LigneAudit,
} from "@/lib/audit-catalogue";

/**
 * Historique de la structure (GET /api/notifications/audit, limité par le serveur à la structure), la plus récente d'abord.
 * Pagination « par clé » : le serveur renvoie un curseur pour la page suivante ; on garde la pile des curseurs
 * pour revenir en arrière. Pas de nombre total (il coûterait un comptage sur des millions de lignes).
 * Donner une « key » qui change avec les filtres pour revenir à la première page.
 * Sur téléphone (moins de 768 px), chaque ligne devient une carte : pas de tableau à faire défiler de côté.
 */
export function TableauHistorique({
  filtres,
  onOuvrir,
  compact = false,
  taille = TAILLE_PAGE_HISTORIQUE,
  texteVide = "Aucune action enregistrée pour ces critères.",
}: {
  filtres: FiltresAudit;
  onOuvrir: (ligne: LigneAudit) => void;
  compact?: boolean;
  taille?: number;
  texteVide?: string;
}) {
  // pile[i] = curseur qui ouvre la page i (undefined pour la première)
  const [pile, setPile] = useState<(string | undefined)[]>([undefined]);
  const mobile = useIsMobile();
  const page = pile.length - 1;
  const curseur = pile[page];

  const q = useQuery({
    queryKey: ["historique", "liste", filtres, curseur, taille],
    staleTime: 30_000,
    queryFn: async () => {
      const r = await historique.liste(filtres, curseur, taille);
      if (!r.succes || !r.donnees) throw new Error(messageErreurHistorique(r, "L’historique n’a pas pu être chargé."));
      return r.donnees;
    },
  });

  if (q.isLoading) return <Chargement texte="Chargement de l’historique…" />;
  if (q.error) return <Erreur message={(q.error as Error).message} onReessayer={() => q.refetch()} />;
  const lignes = q.data?.items ?? [];
  if (lignes.length === 0 && page === 0) {
    return <Vide icone={History} titre="Aucune action" texte={texteVide} />;
  }

  return (
    <>
      {mobile ? (
        <ul className="divide-y divide-line border-t border-line" aria-label="Actions enregistrées">
          {lignes.map((l) => (
            <li key={l.eventId} className="px-4 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOuvrir(l)}
                  className="min-w-0 text-left text-[15px] font-semibold text-ink hover:text-acc focus-visible:outline focus-visible:outline-2 focus-visible:outline-acc"
                  aria-label={`Voir le détail : ${libelleAction(l.action)}`}
                >
                  {libelleAction(l.action)}
                </button>
                <PastilleCriticite criticite={l.criticality} />
              </div>
              <div className="t-num mt-1 text-[13px] text-ink2">{dateHeureLibreville(l.occurredAt)}</div>
              <div className="mt-1 text-[13.5px]">{libelleAuteur(l.actor)}</div>
              {l.target && <div className="text-[13.5px] text-ink2">{libelleCible(l.target)}</div>}
              <div className="mt-1.5">
                <PastilleResultat resultat={l.outcome} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Tableau minWidth={compact ? 640 : 900}>
          <thead>
            <tr>
              <Th>Date (Libreville)</Th>
              <Th>Action</Th>
              <Th>Auteur</Th>
              {!compact && <Th>Cible</Th>}
              <Th>Criticité</Th>
              <Th>Résultat</Th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.eventId} className="table-row-hover">
                <Td className="t-num whitespace-nowrap text-[13.5px]">{dateHeureLibreville(l.occurredAt)}</Td>
                <Td>
                  <button
                    type="button"
                    onClick={() => onOuvrir(l)}
                    className="text-left font-semibold text-ink underline-offset-2 hover:text-acc hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-acc"
                    aria-label={`Voir le détail : ${libelleAction(l.action)}`}
                  >
                    {libelleAction(l.action)}
                  </button>
                  <div className="text-[12px] text-ink3">
                    {l.action} · {libelleService(l.sourceService)}
                  </div>
                </Td>
                <Td className="max-w-[220px] text-[13.5px]">
                  <span className="line-clamp-2">{libelleAuteur(l.actor)}</span>
                </Td>
                {!compact && (
                  <Td className="max-w-[240px] text-[13.5px]">
                    <span className="line-clamp-2">{libelleCible(l.target)}</span>
                  </Td>
                )}
                <Td>
                  <PastilleCriticite criticite={l.criticality} />
                </Td>
                <Td>
                  <PastilleResultat resultat={l.outcome} />
                </Td>
              </tr>
            ))}
          </tbody>
        </Tableau>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13.5px] text-ink2">
        <span className="t-num">
          Page {page + 1}
          {q.isFetching ? " · actualisation…" : ""}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPile((p) => p.slice(0, -1))}>
            <ChevronLeft /> Plus récentes
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!q.data?.hasMore || !q.data.nextCursor}
            onClick={() => setPile((p) => [...p, q.data?.nextCursor])}
          >
            Plus anciennes <ChevronRight />
          </Button>
        </div>
      </div>
    </>
  );
}

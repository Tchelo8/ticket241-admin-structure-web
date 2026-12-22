import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EnTetePage, Section } from "@/components/admin/Ecran";
import { FicheHistoriquePanneau } from "@/components/admin/historique/FicheHistoriquePanneau";
import { TableauHistorique } from "@/components/admin/historique/TableauHistorique";
import { useIsMobile } from "@/hooks/use-mobile";
import { useSession } from "@/hooks/use-structure";
import { recuperer } from "@/lib/Transmission";
import { actionsParCategorie, type FiltresAudit } from "@/lib/audit-catalogue";
import { CATEGORIES_ORGANISATEUR } from "@/lib/historique";

const CHAMP = "h-10 w-full rounded-sm border border-line2 bg-card px-3 text-[14px] text-ink";

interface EvenementOption {
  id: number;
  name: string;
}

/**
 * Historique de la structure : qui a modifié ou annulé un événement, créé un contrôleur, fait une saisie manuelle
 * ou eu un conflit d'entrée… (piste d'audit de notification-service). Le serveur limite la liste à la structure
 * du compte connecté ; l'écran ne propose que la période, le type d'action et l'événement. Pas d'export.
 */
const HistoriquePage = () => {
  const session = useSession();
  const [saisie, setSaisie] = useState<FiltresAudit>({});
  const [filtres, setFiltres] = useState<FiltresAudit>({});
  const [ouverte, setOuverte] = useState<string | null>(null);
  const groupes = actionsParCategorie(CATEGORIES_ORGANISATEUR);
  // Sur téléphone, les filtres sont repliés par défaut
  const mobile = useIsMobile();
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const actifs = Object.values(filtres).filter(Boolean).length;

  // Événements de la structure, pour le filtre « Événement » (même route que la liste des événements)
  const evenements = useQuery({
    queryKey: ["historique", "evenements", session?.structureId],
    enabled: !!session?.structureId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const r = await recuperer<{ content: EvenementOption[] }>(`/api/events/structure/${session!.structureId}?page=0&size=100`, {
        afficherErreur: false,
      });
      if (!r.succes || !r.donnees) throw new Error("Événements indisponibles.");
      return r.donnees.content ?? [];
    },
  });

  const maj = (cle: keyof FiltresAudit) => (e: { target: { value: string } }) => setSaisie((x) => ({ ...x, [cle]: e.target.value }));

  return (
    <div>
      <EnTetePage
        titre="Historique"
        description="Les actions sensibles faites sur votre structure : événements modifiés ou annulés, contrôleurs créés, saisies manuelles et conflits à l’entrée… Heures en heure de Libreville."
      />

      <Section
        titre="Filtres"
        action={
          mobile && (
            <Button variant="outline" size="sm" aria-expanded={filtresOuverts} onClick={() => setFiltresOuverts((o) => !o)}>
              <Filter /> {filtresOuverts ? "Masquer" : `Afficher${actifs ? ` (${actifs} actif${actifs > 1 ? "s" : ""})` : ""}`}
            </Button>
          )
        }
      >
        {(!mobile || filtresOuverts) && (
          <form
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            aria-label="Filtres de l’historique"
            onSubmit={(e) => {
              e.preventDefault();
              setFiltres(saisie);
              setFiltresOuverts(false);
            }}
          >
            <div>
              <Label htmlFor="historique-du" className="text-[13px] text-ink2">
                Du
              </Label>
              <Input id="historique-du" type="date" className="mt-1 h-10" value={saisie.from ?? ""} onChange={maj("from")} />
            </div>
            <div>
              <Label htmlFor="historique-au" className="text-[13px] text-ink2">
                Au (inclus)
              </Label>
              <Input id="historique-au" type="date" className="mt-1 h-10" value={saisie.to ?? ""} onChange={maj("to")} />
            </div>
            <div>
              <Label htmlFor="historique-action" className="text-[13px] text-ink2">
                Type d’action
              </Label>
              <select id="historique-action" className={`${CHAMP} mt-1`} value={saisie.action ?? ""} onChange={maj("action")}>
                <option value="">Toutes les actions</option>
                {groupes.map((g) => (
                  <optgroup key={g.categorie} label={g.libelle}>
                    {g.actions.map((a) => (
                      <option key={a.code} value={a.code}>
                        {a.libelle}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="historique-evenement" className="text-[13px] text-ink2">
                Événement
              </Label>
              <select
                id="historique-evenement"
                className={`${CHAMP} mt-1`}
                value={saisie.eventRef ?? ""}
                onChange={maj("eventRef")}
                disabled={evenements.isLoading}
              >
                <option value="">{evenements.error ? "Liste indisponible : tous" : "Tous les événements"}</option>
                {(evenements.data ?? []).map((e) => (
                  <option key={e.id} value={String(e.id)}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
              <Button type="submit">
                <Filter /> Appliquer
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSaisie({});
                  setFiltres({});
                }}
              >
                <X /> Réinitialiser
              </Button>
            </div>
          </form>
        )}
      </Section>

      <Section className="mt-5" sansMarge>
        <TableauHistorique
          key={JSON.stringify(filtres)}
          filtres={filtres}
          onOuvrir={(l) => setOuverte(l.eventId)}
          texteVide="Aucune action enregistrée pour ces critères. Les nouvelles actions apparaissent ici au fil de l’eau."
        />
      </Section>

      <FicheHistoriquePanneau eventId={ouverte} onFermer={() => setOuverte(null)} />
    </div>
  );
};

export default HistoriquePage;

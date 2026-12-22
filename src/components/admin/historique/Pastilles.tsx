/**
 * Pastilles de la piste d'audit (charte Ticket241) : criticité et résultat.
 * Critique = magenta plein, élevée = contour, moyenne = neutre ; refusé / échoué = magenta.
 */
import { Pastille } from "@/components/admin/Ecran";
import { libelleCriticite, libelleResultat } from "@/lib/audit-catalogue";

const TON_CRITICITE: Record<string, "magenta" | "contour" | "neutre"> = {
  CRITICAL: "magenta",
  HIGH: "contour",
  MEDIUM: "neutre",
};

export function PastilleCriticite({ criticite }: { criticite: string }) {
  return (
    <Pastille ton={TON_CRITICITE[criticite] ?? "neutre"}>
      <span className="sr-only">Criticité : </span>
      {libelleCriticite(criticite)}
    </Pastille>
  );
}

export function PastilleResultat({ resultat }: { resultat: string }) {
  return (
    <Pastille ton={resultat === "SUCCESS" ? "cyan" : "magenta"}>
      <span className="sr-only">Résultat : </span>
      {libelleResultat(resultat)}
    </Pastille>
  );
}

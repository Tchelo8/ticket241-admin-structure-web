/**
 * Historique de la structure = piste d'audit de notification-service, vue par l'organisateur (via la gateway,
 * sous JWT) :
 *  - GET /api/notifications/audit              liste paginée (par clé : « cursor »)
 *  - GET /api/notifications/audit/{eventId}    fiche complète (avant / après)
 * Le SERVEUR limite tout à la structure du compte connecté (jamais celle demandée par l'écran), sans les
 * connexions ni les paiements, sans contexte technique ; il n'y a pas d'export. Chaque consultation est tracée.
 */
import { recuperer, type ReponseAPI } from "@/lib/Transmission";
import { parametresAudit, type FicheAudit, type FiltresAudit, type PageAudit, type CategorieAudit } from "@/lib/audit-catalogue";

const silencieux = { afficherSucces: false, afficherErreur: false };
const BASE = "/api/notifications/audit";

export const TAILLE_PAGE_HISTORIQUE = 30;

/** Catégories qu'un organisateur peut voir (le serveur refuse AUTH et PAYMENT ; AUDIT n'a jamais de structure). */
export const CATEGORIES_ORGANISATEUR: CategorieAudit[] = [
  "ACCOUNT", "STRUCTURE", "COMMISSION", "EVENT", "ORDER", "TICKET", "SCAN", "REFUND", "MESSAGE", "DATA",
];

export const historique = {
  liste: (filtres: FiltresAudit, curseur?: string, taille = TAILLE_PAGE_HISTORIQUE) =>
    recuperer<PageAudit>(`${BASE}${parametresAudit(filtres, { cursor: curseur, size: String(taille) })}`, silencieux),
  fiche: (eventId: string) => recuperer<FicheAudit>(`${BASE}/${encodeURIComponent(eventId)}`, silencieux),
};

export const messageErreurHistorique = (r: ReponseAPI<unknown>, defaut: string) => {
  if (r.codeStatut === 403) return r.erreur ?? "Votre compte n’a pas accès à l’historique de la structure.";
  return r.erreur ?? defaut;
};

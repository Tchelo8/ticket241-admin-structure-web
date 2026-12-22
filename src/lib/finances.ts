import type { EvenementStructure } from "./backoffice";

/** Statistiques de billetterie d'un événement (ticket-service), champs utilisés ici. */
export interface Statistiques {
  soldTickets: number;
  totalRevenue: number;
  totalCommission: number;
  totalCommissionVat: number;
}

export interface LigneFinances {
  e: EvenementStructure;
  s: Statistiques | null;
  /** Ce que Ticket241 retient sur les ventes (null = pas encore connu, ex. forfait à fixer) */
  retenue: number | null;
}

/**
 * Montant retenu par Ticket241 sur les ventes d'un événement :
 *  - commission par billet : commission + TVA figées sur les billets vendus (statistiques de ticket-service) ;
 *  - forfait retiré des ventes : le forfait, plafonné au montant des ventes ;
 *  - forfait payé d'avance : rien n'est retenu sur les ventes.
 */
export const retenueTicket241 = (e: EvenementStructure, s: Statistiques | null): number | null => {
  const b = e.billing;
  const ventes = Number(s?.totalRevenue ?? 0);
  if (b?.billingMode === 'FLAT_FEE') {
    if (b.flatFeePaymentMode === 'UPFRONT') return 0;
    if (!b.flatFeeAmount) return null;
    return Math.min(Number(b.flatFeeAmount), ventes);
  }
  return s ? Number(s.totalCommission ?? 0) + Number(s.totalCommissionVat ?? 0) : null;
};


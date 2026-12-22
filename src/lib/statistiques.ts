/**
 * Statistiques de billetterie d'un événement : GET /api/tickets/event/{id}/statistics (TicketStatisticsDto
 * de ticket-service), réservé à l'admin de la structure organisatrice et à Ticket241.
 */
export interface StatistiquesBilletterie {
  eventId: number;
  eventName?: string | null;
  totalTickets?: number | null;
  /** Payés, pas encore entrés */
  paidTickets?: number | null;
  /** Vendus valables : payés + entrés */
  soldTickets?: number | null;
  /** Entrés (scannés à l'entrée) */
  admittedTickets?: number | null;
  reservedTickets?: number | null;
  cancelledTickets?: number | null;
  usedTickets?: number | null;
  expiredTickets?: number | null;
  /** Chiffre d'affaires de la structure (prix organisateur des billets vendus, hors frais de paiement) */
  totalRevenue?: number | null;
  averageTicketPrice?: number | null;
  totalCommission?: number | null;
  totalCommissionVat?: number | null;
  checkedInCount?: number | null;
  /** Entrés / vendus, en %, plafonné à 100 */
  checkInRate?: number | null;
  ticketsLast24h?: number | null;
  ticketsLast7days?: number | null;
  ticketsLast30days?: number | null;
}

export interface ActiviteAgregee {
  /** Nombre d'événements dont les statistiques ont été reçues */
  evenements: number;
  vendus: number;
  entres: number;
  /** Entrés / vendus en %, arrondi à l'unité ; null sans billet vendu */
  tauxEntree: number | null;
  chiffreAffaires: number;
  /** Chiffre d'affaires / billets vendus ; null sans billet vendu */
  prixMoyen: number | null;
  ventes24h: number;
  ventes7j: number;
  ventes30j: number;
}

const n = (v: number | null | undefined) => Number(v ?? 0) || 0;

/**
 * Additionne les statistiques de plusieurs événements. Le taux d'entrée et le prix moyen sont recalculés
 * sur l'ensemble (pas de moyenne de pourcentages).
 */
export const agregerStatistiques = (liste: (StatistiquesBilletterie | null | undefined)[]): ActiviteAgregee => {
  const recues = liste.filter((s): s is StatistiquesBilletterie => !!s);
  const vendus = recues.reduce((a, s) => a + n(s.soldTickets), 0);
  const entres = recues.reduce((a, s) => a + n(s.admittedTickets ?? s.usedTickets), 0);
  const chiffreAffaires = recues.reduce((a, s) => a + n(s.totalRevenue), 0);
  return {
    evenements: recues.length,
    vendus,
    entres,
    tauxEntree: vendus > 0 ? Math.min(100, Math.round((entres / vendus) * 100)) : null,
    chiffreAffaires,
    prixMoyen: vendus > 0 ? Math.round(chiffreAffaires / vendus) : null,
    ventes24h: recues.reduce((a, s) => a + n(s.ticketsLast24h), 0),
    ventes7j: recues.reduce((a, s) => a + n(s.ticketsLast7days), 0),
    ventes30j: recues.reduce((a, s) => a + n(s.ticketsLast30days), 0),
  };
};

/** Commission Ticket241 (et sa TVA) figée sur les billets vendus d'un événement. */
export const commissionDe = (s: StatistiquesBilletterie) => n(s.totalCommission) + n(s.totalCommissionVat);

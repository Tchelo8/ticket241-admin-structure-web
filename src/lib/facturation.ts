/**
 * Facturation Ticket241 d'un événement : commission par billet (selon le contrat de la structure)
 * ou forfait pour l'événement. La structure choisit le mode ; le MONTANT du forfait est fixé par
 * Ticket241 (super-admin), événement par événement. Aucun taux de commission n'est connu ici.
 */
import { fcfa } from "@/lib/format";

export type ModeFacturation = "PER_TICKET" | "FLAT_FEE";
export type ModePaiementForfait = "UPFRONT" | "DEDUCTED_FROM_SALES";

/** Champ `billing` d'EventResponseDto : renvoyé seulement à ceux qui gèrent l'événement. */
export interface FacturationEvenement {
  billingMode: ModeFacturation;
  flatFeePaymentMode: ModePaiementForfait | null;
  flatFeeWarningAccepted: boolean;
  flatFeeAmount: number | null;
  flatFeePaid: boolean;
  flatFeePaidAt: string | null;
  /** Forfait choisi, montant pas encore fixé par Ticket241 */
  awaitingFlatFeeAmount: boolean;
  /** Ce qui empêche encore la publication côté forfait (null si rien) */
  flatFeeBlockingReason: string | null;
  /** false une fois l'événement publié : le mode de facturation ne change plus */
  billingEditable: boolean;
}

/** Alerte à accepter pour choisir le forfait (même texte que le refus d'event-service). */
export const ALERTE_FORFAIT =
  "Le montant du forfait est fixé par Ticket241 pour cet événement. Si vos ventes sont inférieures au forfait, " +
  "la totalité de vos ventes sera retenue jusqu'à ce montant, et vous ne recevrez rien.";

export const ATTENTE_FORFAIT = "En attente de la fixation du forfait par Ticket241";

export const MENTION_PAIEMENT_MANUEL = "disponible en paiement manuel tant que le paiement en ligne n'est pas actif";

export const LIBELLES_MODE_PAIEMENT: Record<ModePaiementForfait, string> = {
  UPFRONT: "Payé d’avance",
  DEDUCTED_FROM_SALES: "Retiré des ventes",
};

/** Le choix du formulaire peut être envoyé : forfait = mode de paiement choisi + alerte acceptée. */
export const choixFacturationValide = (
  mode: ModeFacturation,
  paiement: ModePaiementForfait | "" | null | undefined,
  alerteAcceptee: boolean | undefined,
) => mode !== "FLAT_FEE" || (!!paiement && alerteAcceptee === true);

/** Champs de facturation envoyés à event-service à la création ou à la modification. */
export const champsFacturation = (
  mode: ModeFacturation,
  paiement: ModePaiementForfait | "" | null | undefined,
  alerteAcceptee: boolean | undefined,
): {
  billingMode: ModeFacturation;
  flatFeePaymentMode?: ModePaiementForfait;
  flatFeeWarningAccepted?: boolean;
} =>
  mode === "FLAT_FEE"
    ? {
        billingMode: "FLAT_FEE",
        ...(paiement ? { flatFeePaymentMode: paiement } : {}),
        flatFeeWarningAccepted: alerteAcceptee === true,
      }
    : { billingMode: "PER_TICKET" };

/** État du forfait à signaler sur l'événement (attente du montant, paiement d'avance attendu), ou null. */
export const etatForfait = (b?: FacturationEvenement | null): string | null => {
  if (!b || b.billingMode !== "FLAT_FEE") return null;
  if (b.awaitingFlatFeeAmount) return ATTENTE_FORFAIT;
  return b.flatFeeBlockingReason ?? null;
};

/** Résumé lisible de la facturation (« Forfait · 20 000 FCFA · Payé d’avance (réglé) »). */
export const resumeFacturation = (b?: FacturationEvenement | null): string => {
  if (!b || b.billingMode !== "FLAT_FEE") return "Commission par billet (selon votre contrat)";
  const montant = b.flatFeeAmount ? fcfa(b.flatFeeAmount) : "montant à fixer par Ticket241";
  const paiement = b.flatFeePaymentMode ? LIBELLES_MODE_PAIEMENT[b.flatFeePaymentMode] : "mode de paiement à choisir";
  const regle = b.flatFeePaymentMode === "UPFRONT" ? (b.flatFeePaid ? " (réglé)" : " (non réglé)") : "";
  return `Forfait · ${montant} · ${paiement}${regle}`;
};

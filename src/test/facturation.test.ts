import { describe, expect, it } from "vitest";
import {
  ALERTE_FORFAIT,
  ATTENTE_FORFAIT,
  champsFacturation,
  choixFacturationValide,
  etatForfait,
  resumeFacturation,
  type FacturationEvenement,
} from "@/lib/facturation";

const forfait = (over: Partial<FacturationEvenement> = {}): FacturationEvenement => ({
  billingMode: "FLAT_FEE",
  flatFeePaymentMode: "UPFRONT",
  flatFeeWarningAccepted: true,
  flatFeeAmount: null,
  flatFeePaid: false,
  flatFeePaidAt: null,
  awaitingFlatFeeAmount: true,
  flatFeeBlockingReason: ATTENTE_FORFAIT,
  billingEditable: true,
  ...over,
});

describe("Facturation d'un événement", () => {
  it("le forfait exige un mode de paiement et l'alerte acceptée", () => {
    expect(choixFacturationValide("PER_TICKET", "", false)).toBe(true);
    expect(choixFacturationValide("FLAT_FEE", "", true)).toBe(false);
    expect(choixFacturationValide("FLAT_FEE", "UPFRONT", false)).toBe(false);
    expect(choixFacturationValide("FLAT_FEE", "DEDUCTED_FROM_SALES", true)).toBe(true);
  });

  it("n'envoie jamais de montant de forfait (fixé par Ticket241)", () => {
    expect(champsFacturation("PER_TICKET", "UPFRONT", true)).toEqual({ billingMode: "PER_TICKET" });
    expect(champsFacturation("FLAT_FEE", "DEDUCTED_FROM_SALES", true)).toEqual({
      billingMode: "FLAT_FEE",
      flatFeePaymentMode: "DEDUCTED_FROM_SALES",
      flatFeeWarningAccepted: true,
    });
    expect(Object.keys(champsFacturation("FLAT_FEE", "UPFRONT", true))).not.toContain("flatFeeAmount");
  });

  it("signale l'attente du montant fixé par Ticket241", () => {
    expect(etatForfait(forfait())).toBe("En attente de la fixation du forfait par Ticket241");
    expect(etatForfait(forfait({ awaitingFlatFeeAmount: false, flatFeeAmount: 20000, flatFeeBlockingReason: null }))).toBeNull();
    expect(etatForfait({ ...forfait(), billingMode: "PER_TICKET" })).toBeNull();
    expect(etatForfait(undefined)).toBeNull();
  });

  it("résume la facturation", () => {
    expect(resumeFacturation(undefined)).toBe("Commission par billet (selon votre contrat)");
    expect(resumeFacturation(forfait())).toContain("montant à fixer par Ticket241");
    expect(resumeFacturation(forfait({ flatFeeAmount: 20000, flatFeePaid: true }))).toContain("(réglé)");
  });

  it("l'alerte reprend le texte validé", () => {
    expect(ALERTE_FORFAIT).toBe(
      "Le montant du forfait est fixé par Ticket241 pour cet événement. Si vos ventes sont inférieures au forfait, " +
        "la totalité de vos ventes sera retenue jusqu'à ce montant, et vous ne recevrez rien.",
    );
  });
});

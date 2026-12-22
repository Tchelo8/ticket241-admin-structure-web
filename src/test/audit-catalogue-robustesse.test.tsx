import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ContenuFiche } from "@/components/admin/historique/FicheHistoriquePanneau";
import {
  actionConnue,
  libelleAction,
  libelleAuteur,
  libelleCategorie,
  libelleChamp,
  libelleCible,
  libelleRupture,
  libelleService,
  valeurLisible,
  type FicheAudit,
} from "@/lib/audit-catalogue";

// Relecture sécurité : les valeurs reçues (avant / après, détails, types) servent de clés dans les tables de
// libellés. Une valeur comme « __proto__ » ou « constructor » ne doit jamais ramener une propriété héritée
// d'Object (un objet ou une fonction rendus par React font planter la fiche entière).
const PIEGES = ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"];

describe("tables de libellés : seules les clés propres comptent", () => {
  it("renvoie toujours du texte, jamais une propriété héritée", () => {
    for (const p of PIEGES) {
      expect(valeurLisible(p)).toBe(p);
      expect(typeof libelleChamp(p)).toBe("string");
      expect(libelleAction(p)).toBe(p);
      expect(libelleCategorie(p)).toBe(p);
      expect(libelleService(p)).toBe(p);
      expect(libelleRupture(p)).toBe(p);
      expect(libelleAuteur({ type: p, label: "x" })).toBe(`${p} · x`);
      expect(libelleCible({ type: p, id: "1" })).toBe(`${p} · n° 1`);
      expect(actionConnue(p)).toBe(false);
    }
    expect(actionConnue("EVENT.CANCELLED")).toBe(true);
    expect(valeurLisible("CANCELLED")).toBe("Annulé");
  });

  it("la fiche affiche des valeurs piégées comme du texte, sans planter", () => {
    const fiche = {
      eventId: "5d0c3f6e-1a2b-4c3d-8e9f-0123456789ab",
      occurredAt: "2026-12-21T10:00:00Z",
      receivedAt: "2026-12-21T10:00:01Z",
      sourceService: "ticket-service",
      action: "SCAN.MANUAL_ENTRY",
      category: "SCAN",
      criticality: "HIGH",
      outcome: "SUCCESS",
      actor: { type: "AGENT", label: "+241 07 •• •• 12" },
      target: { type: "TICKET", id: "7f0e" },
      changes: { constructor: ["__proto__", "<img src=x onerror=alert(1)>"] },
      details: { gate: "__proto__", note: "toString" },
    } as unknown as FicheAudit;
    render(
      <MemoryRouter>
        <ContenuFiche f={fiche} />
      </MemoryRouter>,
    );
    expect(screen.getAllByText("__proto__").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
  });
});

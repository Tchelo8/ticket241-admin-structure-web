import { describe, expect, it } from "vitest";
import { calculerKPIs } from "@/pages/admin/StatisticsPage";

// Relecture étape 1 : la commission affichée vient des statistiques de ticket-service (commission + TVA
// figées sur les billets payés), jamais d'un taux écrit dans l'application.
type Evt = Parameters<typeof calculerKPIs>[0][number];

const evt = (id: number, sold: number, price: number): Evt =>
  ({
    id,
    name: `Évt ${id}`,
    slug: `evt-${id}`,
    category: "CONCERT",
    startDate: "2027-01-01T20:00:00",
    venueName: "Salle",
    totalSeats: 100,
    availableSeats: 100 - sold,
    reservedSeats: 0,
    soldSeats: sold,
    minPrice: price,
    maxPrice: price,
    ticketCategories: [
      {
        id: id * 10,
        name: "Standard",
        price,
        totalSeats: 100,
        availableSeats: 100 - sold,
        reservedSeats: 0,
        soldSeats: sold,
        displayOrder: 0,
        isActive: true,
        maxTicketsPerOrder: 10,
        hasAvailableSeats: true,
      },
    ],
    isActive: true,
    isSoldOut: false,
    isPastEvent: false,
  }) as Evt;

describe("calculerKPIs", () => {
  it("prend la commission réelle des statistiques, sans taux", () => {
    const k = calculerKPIs([evt(1, 10, 1000), evt(2, 2, 5000)], { 1: 300, 2: 0 });
    expect(k.caBrut).toBe(20000);
    expect(k.commission).toBe(300);
    expect(k.caNet).toBe(19700);
  });

  it("n'invente rien tant que la commission d'un événement est inconnue", () => {
    expect(calculerKPIs([evt(1, 10, 1000)], null).commission).toBeNull();
    const k = calculerKPIs([evt(1, 10, 1000), evt(2, 1, 1000)], { 1: 300 });
    expect(k.commission).toBeNull();
    expect(k.caNet).toBeNull();
    expect(k.caBrut).toBe(11000);
  });
});

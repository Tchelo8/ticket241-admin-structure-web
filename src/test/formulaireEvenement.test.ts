import { beforeEach, describe, expect, it, vi } from "vitest";

// L'API est simulée : on vérifie quelle route est appelée et avec quelles données
vi.mock("@/lib/Transmission", () => ({
  evenements: {
    creer: vi.fn(async () => ({ succes: true, donnees: { uuid: "nouveau" } })),
    modifier: vi.fn(async () => ({ succes: true, donnees: { uuid: "evt-uuid" } })),
  },
}));

import { evenements } from "@/lib/Transmission";
import {
  construirePayloadCreation,
  construirePayloadModification,
  enregistrerEvenement,
  evenementVersFormulaire,
  facturationModifiable,
  type EvenementAModifier,
} from "@/lib/formulaireEvenement";
import type { EventFormData } from "@/types/event";

const evenement = (over: Partial<EvenementAModifier> = {}): EvenementAModifier => ({
  id: 12,
  uuid: "evt-uuid",
  slug: "concert-jazz-123",
  name: "Concert Jazz",
  fullDescription: "Un concert de jazz au cœur de Libreville",
  categoryId: 3,
  startDate: "2027-01-20T20:00:00",
  endDate: null,
  doorsOpenTime: "2027-01-20T19:00:00",
  venueName: "Palais des Sports",
  venueAddress: "Boulevard Triomphal",
  cityId: 1,
  venueAccessInfo: "Entrée nord",
  organizerName: "Jean Mba",
  organizerPhone: "+24107000000",
  coverImageUrl: "https://res.cloudinary.com/x/affiche.jpg",
  eventStatus: "DRAFT",
  isFeatured: false,
  isPromoted: false,
  isOnline: false,
  onlineMeetingUrl: null,
  isPublic: true,
  minAge: 18,
  termsAndConditions: "Pas de remboursement après le début",
  cancellationPolicy: null,
  refundDeadlineDays: 5,
  maxTicketsPerUser: 4,
  validationMode: "AUTO",
  structureName: "Jazz Club",
  ticketCategories: [
    { id: 2, uuid: "cat-vip", name: "VIP", price: 25000, totalSeats: 50, displayOrder: 1, isActive: true, maxTicketsPerOrder: 2, colorCode: "#FFD700" },
    { id: 1, uuid: "cat-std", name: "STANDARD", price: 5000, totalSeats: 300, displayOrder: 0, isActive: true, maxTicketsPerOrder: 10 },
  ],
  billing: {
    billingMode: "FLAT_FEE",
    flatFeePaymentMode: "DEDUCTED_FROM_SALES",
    flatFeeWarningAccepted: true,
    flatFeeAmount: null,
    flatFeePaid: false,
    flatFeePaidAt: null,
    awaitingFlatFeeAmount: true,
    flatFeeBlockingReason: "En attente de la fixation du forfait par Ticket241",
    billingEditable: true,
  },
  ...over,
});

/** Données du formulaire telles qu'après préremplissage (valeurs complètes) */
const formulaire = (e: EvenementAModifier, over: Partial<EventFormData> = {}): EventFormData =>
  ({ organizationName: "Jazz Club", ...evenementVersFormulaire(e), ...over }) as EventFormData;

describe("Modification d'un événement (admin structure)", () => {
  beforeEach(() => {
    vi.mocked(evenements.creer).mockClear();
    vi.mocked(evenements.modifier).mockClear();
  });

  it("préremplit le formulaire, catégories de billets et facturation comprises", () => {
    const f = evenementVersFormulaire(evenement());
    expect(f).toMatchObject({
      title: "Concert Jazz",
      category: 3,
      date: "2027-01-20",
      time: "20:00",
      doorOpeningTime: "19:00",
      city: "1",
      venueName: "Palais des Sports",
      address: "Boulevard Triomphal",
      locationDetails: "Entrée nord",
      imageUrl: "https://res.cloudinary.com/x/affiche.jpg",
      organizerPhone: "+24107000000",
      minimumAge: 18,
      refundDays: 5,
      maxTicketsPerUser: 4,
      isPublic: true,
      isPublished: false,
      validationMode: "AUTO",
      billingMode: "FLAT_FEE",
      flatFeePaymentMode: "DEDUCTED_FROM_SALES",
      flatFeeWarningAccepted: true,
      organizationName: "Jazz Club",
      totalSeats: 350,
    });
    // Catégories triées par ordre d'affichage, places totales côté formulaire
    expect(f.ticketCategories?.map((c) => [c.name, c.price, c.availableSeats, c.maxPerPerson])).toEqual([
      ["STANDARD", 5000, 300, 10],
      ["VIP", 25000, 50, 2],
    ]);
  });

  it("un ancien événement sans facturation ni isPublic reprend les valeurs par défaut", () => {
    const f = evenementVersFormulaire(evenement({ billing: null, isPublic: null, validationMode: null }));
    expect(f.billingMode).toBe("PER_TICKET");
    expect(f.flatFeePaymentMode).toBe("");
    expect(f.flatFeeWarningAccepted).toBe(false);
    expect(f.isPublic).toBe(true);
    expect(f.validationMode).toBe("AUTO");
  });

  it("enregistrer une modification appelle PUT sur l'uuid et jamais la création (pas de doublon)", async () => {
    const e = evenement();
    const data = formulaire(e, { title: "Concert Jazz (nouvelle date)" });
    const reponse = await enregistrerEvenement({
      evenementUuid: "evt-uuid",
      data,
      ticketCategories: data.ticketCategories,
      structureId: 7,
      facturationModifiable: true,
    });
    expect(reponse.succes).toBe(true);
    expect(evenements.creer).not.toHaveBeenCalled();
    expect(evenements.modifier).toHaveBeenCalledTimes(1);
    const [uuid, payload] = vi.mocked(evenements.modifier).mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(uuid).toBe("evt-uuid");
    expect(payload).toMatchObject({
      name: "Concert Jazz (nouvelle date)",
      fullDescription: "Un concert de jazz au cœur de Libreville",
      categoryId: 3,
      startDate: "2027-01-20T20:00:00",
      doorsOpenTime: "2027-01-20T19:00:00",
      venueName: "Palais des Sports",
      venueAddress: "Boulevard Triomphal",
      cityId: 1,
      venueAccessInfo: "Entrée nord",
      organizerPhone: "+24107000000",
      isPublic: true,
      isOnline: false,
      minAge: 18,
      refundDeadlineDays: 5,
      maxTicketsPerUser: 4,
      billingMode: "FLAT_FEE",
      flatFeePaymentMode: "DEDUCTED_FROM_SALES",
      flatFeeWarningAccepted: true,
    });
  });

  it("n'envoie ni catégories, ni places, ni structure, ni statut/mise en avant (refusés ou ignorés par le back)", () => {
    const e = evenement({ isFeatured: true, isPromoted: true, eventStatus: "PUBLISHED" });
    const payload = construirePayloadModification(formulaire(e), { facturationModifiable: false }) as Record<string, unknown>;
    for (const cle of ["ticketCategories", "totalSeats", "structureId", "status", "eventStatus", "isFeatured", "isPromoted", "flatFeeAmount", "validationMode"]) {
      expect(payload).not.toHaveProperty(cle);
    }
  });

  it("facturation verrouillée après publication : aucun champ de facturation envoyé", () => {
    const e = evenement({
      eventStatus: "PUBLISHED",
      billing: { ...evenement().billing!, billingEditable: false },
    });
    expect(facturationModifiable(e)).toBe(false);
    const payload = construirePayloadModification(formulaire(e), { facturationModifiable: facturationModifiable(e) });
    expect(payload).not.toHaveProperty("billingMode");
    expect(payload).not.toHaveProperty("flatFeePaymentMode");
    expect(payload).not.toHaveProperty("flatFeeWarningAccepted");
  });

  it("facturation modifiable en brouillon et en attente, même sans champ billing", () => {
    expect(facturationModifiable({ billing: null, eventStatus: "DRAFT" })).toBe(true);
    expect(facturationModifiable({ billing: null, eventStatus: "PENDING_APPROVAL" })).toBe(true);
    expect(facturationModifiable({ billing: null, eventStatus: "PUBLISHED" })).toBe(false);
  });

  it("repasser à la commission par billet en brouillon efface le forfait", () => {
    const e = evenement();
    const payload = construirePayloadModification(
      formulaire(e, { billingMode: "PER_TICKET", flatFeePaymentMode: "", flatFeeWarningAccepted: false }),
      { facturationModifiable: true },
    );
    expect(payload.billingMode).toBe("PER_TICKET");
    expect(payload).not.toHaveProperty("flatFeePaymentMode");
  });

  it("l'image n'est envoyée que si une nouvelle image a été téléversée", () => {
    const data = formulaire(evenement());
    expect(construirePayloadModification(data, { facturationModifiable: true })).not.toHaveProperty("coverImageUrl");
    expect(
      construirePayloadModification(data, { coverImageUrl: "https://res.cloudinary.com/x/nouvelle.jpg", facturationModifiable: true })
        .coverImageUrl,
    ).toBe("https://res.cloudinary.com/x/nouvelle.jpg");
  });

  it("la date de début n'est renvoyée que si elle a changé (le back exige une date future)", () => {
    const data = formulaire(evenement());
    // Inchangée : pas envoyée (sinon un événement déjà commencé ne pourrait plus être modifié)
    expect(
      construirePayloadModification(data, { facturationModifiable: false, debutInitial: "2027-01-20T20:00:00" }),
    ).not.toHaveProperty("startDate");
    // Changée : envoyée
    expect(
      construirePayloadModification(
        formulaire(evenement(), { date: "2027-02-03", time: "21:30" }),
        { facturationModifiable: false, debutInitial: "2027-01-20T20:00:00" },
      ).startDate,
    ).toBe("2027-02-03T21:30:00");
  });

  it("les textes facultatifs vidés sont envoyés vides pour être effacés", () => {
    const payload = construirePayloadModification(
      formulaire(evenement(), { locationDetails: "", termsAndConditions: "", minimumAge: 0 }),
      { facturationModifiable: true },
    );
    expect(payload.venueAccessInfo).toBe("");
    expect(payload.termsAndConditions).toBe("");
    expect(payload.minAge).toBe(0);
  });

  it("sans uuid, c'est une création (POST) avec les catégories de billets", async () => {
    const e = evenement();
    const data = formulaire(e);
    await enregistrerEvenement({ data, ticketCategories: data.ticketCategories, structureId: 7 });
    expect(evenements.modifier).not.toHaveBeenCalled();
    expect(evenements.creer).toHaveBeenCalledTimes(1);
    const payload = vi.mocked(evenements.creer).mock.calls[0][0] as ReturnType<typeof construirePayloadCreation>;
    expect(payload.structureId).toBe(7);
    expect(payload.totalSeats).toBe(350);
    expect(payload.ticketCategories).toHaveLength(2);
  });

  it("une création sans structure n'appelle pas l'API", async () => {
    const data = formulaire(evenement());
    const reponse = await enregistrerEvenement({ data, ticketCategories: data.ticketCategories, structureId: null });
    expect(reponse.succes).toBe(false);
    expect(evenements.creer).not.toHaveBeenCalled();
    expect(evenements.modifier).not.toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// jsdom n'a pas ResizeObserver (utilisé par les interrupteurs Radix)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

// API simulée : catégories, villes, création et modification
vi.mock("@/lib/Transmission", () => ({
  evenements: {
    categories: vi.fn(async () => ({ succes: true, donnees: [{ id: 3, uuid: "c3", name: "CONCERT", displayName: "Concert", iconUrl: null }] })),
    creer: vi.fn(async () => ({ succes: true, donnees: { uuid: "nouveau" } })),
    modifier: vi.fn(async () => ({ succes: true, donnees: { uuid: "evt-uuid" } })),
  },
  recuperer: vi.fn(async () => ({ succes: true, donnees: [{ id: 1, uuid: "v1", name: "Libreville", country: "Gabon", countryCode: "GA", eventCount: 1 }] })),
  obtenirUtilisateur: vi.fn(() => ({ structureId: 7 })),
}));
vi.mock("@/lib/Cloudinary", () => ({ uploaderImageAvecProgression: vi.fn() }));

import { evenements } from "@/lib/Transmission";
import { EventForm } from "@/components/admin/EventForm";
import { evenementVersFormulaire, type EvenementAModifier } from "@/lib/formulaireEvenement";

const evenement: EvenementAModifier = {
  id: 12,
  uuid: "evt-uuid",
  slug: "concert-jazz-123",
  name: "Concert Jazz",
  fullDescription: "Un concert de jazz au cœur de Libreville",
  categoryId: 3,
  startDate: "2027-01-20T20:00:00",
  venueName: "Palais des Sports",
  venueAddress: "Boulevard Triomphal",
  cityId: 1,
  organizerName: "Jean Mba",
  organizerPhone: "+24107000000",
  coverImageUrl: "https://res.cloudinary.com/x/affiche.jpg",
  eventStatus: "PUBLISHED",
  isPublic: true,
  isOnline: false,
  refundDeadlineDays: 7,
  maxTicketsPerUser: 10,
  validationMode: "AUTO",
  structureName: "Jazz Club",
  ticketCategories: [{ id: 1, uuid: "cat-std", name: "STANDARD", price: 5000, totalSeats: 300, displayOrder: 0, isActive: true, maxTicketsPerOrder: 10 }],
  billing: {
    billingMode: "PER_TICKET",
    flatFeePaymentMode: null,
    flatFeeWarningAccepted: false,
    flatFeeAmount: null,
    flatFeePaid: false,
    flatFeePaidAt: null,
    awaitingFlatFeeAmount: false,
    flatFeeBlockingReason: null,
    billingEditable: false,
  },
};

describe("EventForm en modification", () => {
  beforeEach(() => {
    vi.mocked(evenements.creer).mockClear();
    vi.mocked(evenements.modifier).mockClear();
  });

  it("enregistrer appelle la modification (PUT) et jamais la création", async () => {
    const onSubmit = vi.fn();
    render(
      <MemoryRouter>
        <EventForm
          evenementUuid="evt-uuid"
          facturationModifiable={false}
          defaultValues={evenementVersFormulaire(evenement)}
          onSubmit={onSubmit}
          submitLabel="Enregistrer les modifications"
          organizationName="Jazz Club"
        />
      </MemoryRouter>,
    );

    // Catégories de billets préremplies, en lecture seule (pas de formulaire d'ajout)
    expect(screen.getByText("STANDARD")).toBeInTheDocument();
    expect(screen.queryByText("Ajouter une catégorie")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Enregistrer les modifications/ }));

    await waitFor(() => expect(evenements.modifier).toHaveBeenCalledTimes(1));
    expect(evenements.creer).not.toHaveBeenCalled();
    const [uuid, payload] = vi.mocked(evenements.modifier).mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(uuid).toBe("evt-uuid");
    expect(payload).toMatchObject({ name: "Concert Jazz", categoryId: 3, cityId: 1 });
    // Date de début inchangée : pas renvoyée (le back refuse une date passée, @Future)
    expect(payload).not.toHaveProperty("startDate");
    // Événement publié : la facturation n'est pas renvoyée
    expect(payload).not.toHaveProperty("billingMode");
    expect(payload).not.toHaveProperty("ticketCategories");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it("si la modification échoue, la page n'est pas quittée", async () => {
    vi.mocked(evenements.modifier).mockResolvedValueOnce({ succes: false, donnees: null, erreur: "Refusé" });
    const onSubmit = vi.fn();
    render(
      <MemoryRouter>
        <EventForm
          evenementUuid="evt-uuid"
          facturationModifiable={false}
          defaultValues={evenementVersFormulaire(evenement)}
          onSubmit={onSubmit}
          submitLabel="Enregistrer les modifications"
        />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Enregistrer les modifications/ }));
    await waitFor(() => expect(evenements.modifier).toHaveBeenCalledTimes(1));
    expect(evenements.creer).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("EventForm en création", () => {
  beforeEach(() => {
    vi.mocked(evenements.creer).mockClear();
    vi.mocked(evenements.modifier).mockClear();
  });

  // Formulaire de création prérempli (mêmes valeurs que l'événement ci-dessus, sans uuid)
  const rendreCreation = (onSubmit: () => void) =>
    render(
      <MemoryRouter>
        <EventForm
          defaultValues={evenementVersFormulaire(evenement)}
          onSubmit={onSubmit}
          submitLabel="Créer l'événement"
        />
      </MemoryRouter>,
    );

  it("si la création échoue, onSubmit n'est pas appelé (pas de succès annoncé, la page reste)", async () => {
    vi.mocked(evenements.creer).mockResolvedValueOnce({ succes: false, donnees: null, erreur: "Refusé" });
    const onSubmit = vi.fn();
    rendreCreation(onSubmit);
    fireEvent.click(screen.getByRole("button", { name: /Créer l'événement/ }));
    await waitFor(() => expect(evenements.creer).toHaveBeenCalledTimes(1));
    expect(evenements.modifier).not.toHaveBeenCalled();
    // laisse le temps à la fin de handleFormSubmit
    await new Promise((r) => setTimeout(r, 50));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("si la création réussit, onSubmit est appelé une fois", async () => {
    const onSubmit = vi.fn();
    rendreCreation(onSubmit);
    fireEvent.click(screen.getByRole("button", { name: /Créer l'événement/ }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(evenements.creer).toHaveBeenCalledTimes(1);
    expect(evenements.modifier).not.toHaveBeenCalled();
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { retenueTicket241 } from "@/lib/finances";
import type { EvenementStructure } from "@/lib/backoffice";
import AccessControlPage from "@/pages/admin/AccessControlPage";
import NotificationsPage from "@/pages/admin/NotificationsPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import FinancesPage from "@/pages/admin/FinancesPage";

/** Réponses simulées de la gateway, en mémorisant les appels. */
const simulerFetch = (repondre: (url: string, init?: RequestInit) => unknown) => {
  const appels: { url: string; method: string; body?: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      appels.push({ url, method: init?.method ?? "GET", body: init?.body as string | undefined });
      return new Response(JSON.stringify(repondre(url, init) ?? {}), { status: 200, headers: { "Content-Type": "application/json" } });
    }),
  );
  return appels;
};

const session = () => localStorage.setItem("user_data", JSON.stringify({ structureId: 7, firstName: "Paul", roles: ["ROLE_STRUCTURE_ADMIN"] }));

const afficher = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );

const evt = (billing?: Partial<NonNullable<EvenementStructure["billing"]>>): EvenementStructure =>
  ({
    id: 1,
    uuid: "u-1",
    slug: "concert",
    name: "Concert",
    startDate: "2027-01-01T20:00:00",
    venueName: "Salle",
    cityName: "Libreville",
    coverImageUrl: null,
    soldSeats: 10,
    availableSeats: 90,
    viewCount: 0,
    eventStatus: "PUBLISHED",
    billing: billing
      ? ({ billingMode: "FLAT_FEE", flatFeePaymentMode: "DEDUCTED_FROM_SALES", flatFeeAmount: 20000, flatFeePaid: false, ...billing } as EvenementStructure["billing"])
      : null,
  }) as EvenementStructure;

const stats = { soldTickets: 10, totalRevenue: 100000, totalCommission: 5000, totalCommissionVat: 900 };

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("Finances — retenue Ticket241", () => {
  it("par billet : commission + TVA figées sur les billets vendus", () => {
    expect(retenueTicket241(evt(), stats)).toBe(5900);
    expect(retenueTicket241(evt(), null)).toBeNull();
  });

  it("forfait retiré des ventes : plafonné au montant des ventes", () => {
    expect(retenueTicket241(evt({}), stats)).toBe(20000);
    expect(retenueTicket241(evt({ flatFeeAmount: 150000 }), stats)).toBe(100000);
  });

  it("forfait payé d'avance : rien n'est retenu sur les ventes ; forfait à fixer : inconnu", () => {
    expect(retenueTicket241(evt({ flatFeePaymentMode: "UPFRONT" }), stats)).toBe(0);
    expect(retenueTicket241(evt({ flatFeeAmount: null }), stats)).toBeNull();
  });

  it("l'écran affiche les ventes réelles de chaque événement publié", async () => {
    session();
    const appels = simulerFetch((url) =>
      url.includes("/statistics") ? stats : { content: [evt(), { ...evt(), id: 2, eventStatus: "DRAFT", name: "Brouillon" }] },
    );
    afficher(<FinancesPage />);
    expect(await screen.findByText("Concert")).toBeInTheDocument();
    expect(screen.queryByText("Brouillon")).not.toBeInTheDocument();
    expect(appels.map((a) => a.url)).toContain("http://localhost:8080/api/tickets/event/1/statistics");
  });
});

describe("Accès et contrôle — routes réelles", () => {
  it("liste l'équipe du serveur et crée un contrôleur d'entrée", async () => {
    session();
    const appels = simulerFetch((url, init) => {
      if (init?.method === "POST") return { message: "ok" };
      if (url.includes("/users"))
        return { count: 1, users: [{ firstName: "Léa", lastName: "Moussavou", email: "lea@t.ga", phone: "+24177000002", enabled: true, roles: ["ROLE_AGENT"] }] };
      return { content: [] };
    });
    afficher(<AccessControlPage />);
    expect(await screen.findByText("Léa Moussavou")).toBeInTheDocument();
    expect(screen.getByText("Contrôleur d’entrée")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Ajouter un contrôleur/ }));
    for (const [libelle, valeur] of [
      ["Prénom", "Marc"],
      ["Nom", "Essono"],
      ["E-mail", "marc@t.ga"],
      ["Téléphone", "+241 77 00 00 03"],
      ["Mot de passe provisoire", "secret1"],
    ]) {
      fireEvent.change(screen.getByLabelText(new RegExp(`^${libelle}`)), { target: { value: valeur } });
    }
    fireEvent.click(screen.getByRole("button", { name: /Créer le contrôleur/ }));
    await waitFor(() => expect(appels.some((a) => a.method === "POST")).toBe(true));
    const post = appels.find((a) => a.method === "POST")!;
    expect(post.url).toBe("http://localhost:8080/api/auth/structure/7/agents");
    // Corps exact de CreateAgentDto : rien de plus, rien de moins
    expect(JSON.parse(post.body!)).toEqual({ firstName: "Marc", lastName: "Essono", phone: "+24177000003", email: "marc@t.ga", password: "secret1" });
  });
});

describe("Notifications et mot de passe — plus de données de démonstration", () => {
  it("affiche l'historique réel du compte connecté", async () => {
    session();
    const appels = simulerFetch((url) =>
      url.endsWith("/api/auth/me")
        ? { id: 42 }
        : { content: [{ id: 1, notificationType: "TICKET_PURCHASED", channel: "EMAIL", title: "Vos billets", body: "Merci", status: "SENT", sentAt: "2026-12-01T10:00:00" }], totalElements: 1, totalPages: 1, number: 0 },
    );
    afficher(<NotificationsPage />);
    expect(await screen.findByText("Vos billets")).toBeInTheDocument();
    expect(appels.map((a) => a.url)).toContain("http://localhost:8080/api/notifications/history/42?page=0&size=20");
  });

  it("le mot de passe oublié n'annonce plus un envoi qui n'existe pas", () => {
    afficher(<ForgotPasswordPage />);
    expect(screen.getByText(/pas encore disponible/)).toBeInTheDocument();
    expect(screen.queryByText("Lien envoyé")).not.toBeInTheDocument();
  });
});

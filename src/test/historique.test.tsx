import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import HistoriquePage from "@/pages/admin/HistoriquePage";
import { CATALOGUE_AUDIT, libelleAction } from "@/lib/audit-catalogue";
import { CATEGORIES_ORGANISATEUR } from "@/lib/historique";

// Aucun appel réel : fetch est simulé, chaque appel est mémorisé.
type Reponse = { status?: number; body?: unknown };
const simulerFetch = (repondre: (url: string) => Reponse) => {
  const appels: { url: string; method: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      appels.push({ url, method: init?.method ?? "GET" });
      const { status = 200, body = {} } = repondre(url);
      return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    }),
  );
  return appels;
};

const LIGNE = {
  eventId: "5d0c3f6e-1a2b-4c3d-8e9f-0123456789ab",
  occurredAt: "2026-12-21T13:05:00Z",
  sourceService: "ticket-service",
  action: "SCAN.MANUAL_ENTRY",
  category: "SCAN",
  criticality: "HIGH",
  outcome: "SUCCESS",
  actor: { type: "AGENT", id: "56", label: "+241 07 •• •• 56" },
  target: { type: "TICKET", id: "7f0e0000-0000-4000-8000-000000000001" },
  structureId: 7,
  eventRef: "42",
  hasChanges: false,
};
const LIGNE_EQUIPE = {
  ...LIGNE,
  eventId: "6e0c3f6e-1a2b-4c3d-8e9f-0123456789ab",
  action: "STRUCTURE.VERIFIED",
  category: "STRUCTURE",
  criticality: "CRITICAL",
  actor: { type: "ADMIN", label: "Équipe Ticket241" },
  target: { type: "STRUCTURE", id: "7", label: "Les Racines" },
  hasChanges: true,
};
const FICHE = {
  ...LIGNE_EQUIPE,
  receivedAt: "2026-12-21T13:05:01Z",
  changes: { isVerified: [false, true] },
};

const reponses = (url: string): Reponse => {
  if (url.includes("/api/events/structure/7")) return { body: { content: [{ id: 42, name: "Festival Akanda" }, { id: 43, name: "Nuit du rire" }] } };
  if (/\/audit\/[0-9a-f-]{36}$/.test(url)) return { body: FICHE };
  if (url.includes("/api/notifications/audit")) return { body: { items: [LIGNE, LIGNE_EQUIPE], size: 30, hasMore: false } };
  return { body: {} };
};

const afficher = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/admin/historique"]}>
        <HistoriquePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

beforeEach(() =>
  localStorage.setItem("user_data", JSON.stringify({ structureId: 7, firstName: "Paul", roles: ["ROLE_STRUCTURE_ADMIN"] })),
);
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("espace organisateur — Historique", () => {
  it("affiche l'historique avec des libellés français, sans export ni filtre de structure", async () => {
    const appels = simulerFetch(reponses);
    afficher();
    expect(await screen.findByRole("button", { name: "Voir le détail : Entrée par saisie manuelle" })).toBeInTheDocument();
    expect(screen.getByText("Équipe Ticket241")).toBeInTheDocument();
    expect(screen.getByText("Contrôleur · +241 07 •• •• 56")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Exporter/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Structure")).not.toBeInTheDocument();
    const liste = appels.find((a) => a.url.includes("/api/notifications/audit?"))!;
    // La structure n'est jamais envoyée : le serveur l'impose
    expect(liste.url).toBe("http://localhost:8080/api/notifications/audit?size=30");
  });

  it("envoie la période, le type d'action et l'événement choisis", async () => {
    const appels = simulerFetch(reponses);
    afficher();
    await screen.findByRole("button", { name: "Voir le détail : Entrée par saisie manuelle" });
    await screen.findByRole("option", { name: "Festival Akanda" });
    fireEvent.change(screen.getByLabelText("Du"), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText("Au (inclus)"), { target: { value: "2026-12-21" } });
    fireEvent.change(screen.getByLabelText("Type d’action"), { target: { value: "EVENT.CANCELLED" } });
    fireEvent.change(screen.getByLabelText("Événement"), { target: { value: "42" } });
    fireEvent.click(screen.getByRole("button", { name: /Appliquer/ }));
    await waitFor(() =>
      expect(appels.map((a) => a.url)).toContain(
        "http://localhost:8080/api/notifications/audit?from=2026-12-01&to=2026-12-21&action=EVENT.CANCELLED&eventRef=42&size=30",
      ),
    );
  });

  it("ne propose pas les actions de connexion ni de paiement", async () => {
    simulerFetch(reponses);
    afficher();
    const select = await screen.findByLabelText("Type d’action");
    const options = within(select).getAllByRole("option").map((o) => (o as HTMLOptionElement).value).filter(Boolean);
    expect(options.length).toBeGreaterThan(30);
    for (const code of options) {
      expect(CATEGORIES_ORGANISATEUR).toContain(CATALOGUE_AUDIT[code].categorie);
    }
    expect(options).not.toContain("AUTH.LOGIN_SUCCEEDED");
    expect(options).not.toContain("PAYMENT.SUCCEEDED");
    expect(options).toContain("SCAN.CONFLICT");
  });

  it("ouvre la fiche d'une action avec l'avant / après", async () => {
    const appels = simulerFetch(reponses);
    afficher();
    fireEvent.click(await screen.findByRole("button", { name: `Voir le détail : ${libelleAction("STRUCTURE.VERIFIED")}` }));
    const panneau = await screen.findByRole("dialog");
    expect(await within(panneau).findByText("Avant / après")).toBeInTheDocument();
    expect(within(panneau).getByText("Vérifiée")).toBeInTheDocument();
    expect(within(panneau).getByText("Non")).toBeInTheDocument();
    expect(within(panneau).getByText("Oui")).toBeInTheDocument();
    expect(within(panneau).queryByText("Contexte technique")).not.toBeInTheDocument();
    expect(appels.some((a) => a.url.endsWith("/api/notifications/audit/6e0c3f6e-1a2b-4c3d-8e9f-0123456789ab"))).toBe(true);
  });

  it("explique un refus du serveur et une liste vide", async () => {
    simulerFetch((url) =>
      url.includes("/api/notifications/audit") ? { status: 403, body: { message: "Vous ne pouvez consulter que l'historique de votre structure" } } : reponses(url),
    );
    const { unmount } = afficher();
    expect(await screen.findByText("Vous ne pouvez consulter que l'historique de votre structure")).toBeInTheDocument();
    unmount();
    simulerFetch((url) => (url.includes("/api/notifications/audit") ? { body: { items: [], size: 30, hasMore: false } } : reponses(url)));
    afficher();
    expect(await screen.findByText("Aucune action")).toBeInTheDocument();
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AccessControlPage from "@/pages/admin/AccessControlPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import VerifyOtpPage from "@/pages/auth/VerifyOtpPage";

// Relecture : refus du serveur sur les parcours critiques (aucun appel réel, fetch simulé).
type Reponse = { status?: number; body?: unknown };
const simulerFetch = (repondre: (url: string, init?: RequestInit) => Reponse) => {
  const appels: { url: string; method: string; body?: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      appels.push({ url, method: init?.method ?? "GET", body: init?.body as string | undefined });
      const { status = 200, body = {} } = repondre(url, init);
      return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    }),
  );
  return appels;
};

const afficher = (ui: React.ReactNode, chemin = "/") =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[chemin]}>
        <Routes>
          <Route path="*" element={ui} />
          <Route path="/verification" element={<VerifyOtpPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

const saisir = (libelle: string | RegExp, valeur: string) => fireEvent.change(screen.getByLabelText(libelle), { target: { value: valeur } });

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("Ajout d'un contrôleur — refus du serveur", () => {
  const remplir = () => {
    fireEvent.click(screen.getByRole("button", { name: /Ajouter un contrôleur/ }));
    for (const [libelle, valeur] of [
      ["Prénom", "Marc"],
      ["Nom", "Essono"],
      ["E-mail", "marc@t.ga"],
      ["Téléphone", "77 00 00 03"],
      ["Mot de passe provisoire", "secret1"],
    ]) {
      fireEvent.change(screen.getByLabelText(new RegExp(`^${libelle}`)), { target: { value: valeur } });
    }
    fireEvent.click(screen.getByRole("button", { name: /Créer le contrôleur/ }));
  };

  it("affiche le détail des champs refusés (400) et garde la fenêtre ouverte", async () => {
    localStorage.setItem("user_data", JSON.stringify({ structureId: 7, roles: ["ROLE_STRUCTURE_ADMIN"] }));
    simulerFetch((url, init) =>
      init?.method === "POST"
        ? { status: 400, body: { message: "Erreur de validation", errors: { phone: "Le numéro de téléphone doit avoir au moins 8 caractères" } } }
        : url.includes("/users")
          ? { body: { count: 0, users: [] } }
          : { body: { content: [] } },
    );
    afficher(<AccessControlPage />);
    remplir();
    const alerte = await screen.findByRole("alert");
    expect(alerte).toHaveTextContent("Erreur de validation : Le numéro de téléphone doit avoir au moins 8 caractères");
    expect(screen.getByRole("button", { name: /Créer le contrôleur/ })).toBeInTheDocument();
  });

  it("affiche le conflit (409 : numéro déjà utilisé)", async () => {
    localStorage.setItem("user_data", JSON.stringify({ structureId: 7, roles: ["ROLE_STRUCTURE_ADMIN"] }));
    const appels = simulerFetch((url, init) =>
      init?.method === "POST"
        ? { status: 409, body: { message: "Un compte existe déjà avec ce numéro" } }
        : url.includes("/users")
          ? { body: { count: 0, users: [] } }
          : { body: { content: [] } },
    );
    afficher(<AccessControlPage />);
    remplir();
    expect(await screen.findByRole("alert")).toHaveTextContent("Un compte existe déjà avec ce numéro");
    expect(JSON.parse(appels.find((a) => a.method === "POST")!.body!).phone).toBe("77000003");
  });
});

describe("Inscription d'un organisateur — refus détaillé", () => {
  it("montre le champ refusé par le serveur (400) et n'ouvre pas la vérification", async () => {
    const appels = simulerFetch(() => ({ status: 400, body: { message: "Erreur de validation", errors: { email: "L'Email doit être valide" } } }));
    afficher(<RegisterPage />, "/inscription");
    saisir("Numéro de la structure", "12");
    saisir("Code d’invitation", "AB12CD");
    saisir("Prénom", "Paul");
    saisir("Nom", "Ndong");
    saisir("E-mail", "paul@gala.ga");
    saisir("Numéro de téléphone", "+241 77 10 20 30");
    saisir("Mot de passe", "secret1");
    saisir("Confirmer le mot de passe", "secret1");
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Erreur de validation : L'Email doit être valide");
    expect(appels).toHaveLength(1);
    expect(JSON.parse(appels[0].body!)).toEqual({
      structureId: 12,
      structureInvitationCode: "AB12CD",
      firstName: "Paul",
      lastName: "Ndong",
      email: "paul@gala.ga",
      phone: "+24177102030",
      password: "secret1",
    });
    await waitFor(() => expect(screen.queryByText(/Saisissez le code à 6 chiffres/)).not.toBeInTheDocument());
  });
});

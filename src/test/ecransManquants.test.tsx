import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
  corpsInscription,
  estCompteNonVerifie,
  issueConnexion,
  normaliserTelephone,
  schemaInscription,
} from "@/lib/inscription";
import { agregerStatistiques } from "@/lib/statistiques";
import RegisterPage from "@/pages/auth/RegisterPage";
import VerifyOtpPage from "@/pages/auth/VerifyOtpPage";
import LoginPage from "@/pages/auth/LoginPage";
import EventDetailPage from "@/pages/admin/EventDetailPage";
import { ActiviteBilletterie } from "@/components/admin/ActiviteBilletterie";

// Aucun appel réel : fetch est simulé, chaque appel est mémorisé.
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

/** Pages d'authentification avec leurs routes, pour suivre les redirections. */
const parcours = (depart: string, etat?: unknown) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[{ pathname: depart, state: etat }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/inscription" element={<RegisterPage />} />
          <Route path="/verification" element={<VerifyOtpPage />} />
          <Route path="/admin" element={<p>Tableau de bord (test)</p>} />
          <Route path="/admin/events/:slug" element={<EventDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

const saisir = (libelle: string | RegExp, valeur: string) => fireEvent.change(screen.getByLabelText(libelle), { target: { value: valeur } });

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("Inscription d'un organisateur — règles", () => {
  it("normalise le téléphone de la même façon partout", () => {
    expect(normaliserTelephone(" +241 77-10.20 30 ")).toBe("+24177102030");
    expect(normaliserTelephone("077 10 20 30")).toBe("077102030");
  });

  it("construit exactement le corps attendu par auth-service", () => {
    const saisie = schemaInscription.parse({
      structureId: "12",
      structureInvitationCode: " AB12CD ",
      firstName: " Paul ",
      lastName: "Ndong",
      email: "paul@gala.ga",
      phone: "+241 77 10 20 30",
      password: "secret1",
      confirmation: "secret1",
    });
    expect(corpsInscription(saisie)).toEqual({
      structureId: 12,
      structureInvitationCode: "AB12CD",
      firstName: "Paul",
      lastName: "Ndong",
      email: "paul@gala.ga",
      phone: "+24177102030",
      password: "secret1",
    });
  });

  it("refuse des mots de passe différents et un numéro de structure non numérique", () => {
    const r = schemaInscription.safeParse({
      structureId: "douze",
      structureInvitationCode: "X",
      firstName: "a",
      lastName: "b",
      email: "a@b.ga",
      phone: "77102030",
      password: "secret1",
      confirmation: "autre12",
    });
    expect(r.success).toBe(false);
    const chemins = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(chemins).toEqual(expect.arrayContaining(["structureId", "confirmation"]));
  });

  it("reconnaît les réponses de connexion sans jeton", () => {
    expect(issueConnexion({ token: "t", roles: ["ROLE_STRUCTURE_ADMIN"] })).toBe("ok");
    expect(issueConnexion({ token: null, roles: ["ROLE_ADMIN"] })).toBe("super-admin");
    expect(issueConnexion({ token: null, mfaRequired: true })).toBe("super-admin");
    expect(issueConnexion({ token: null, roles: ["ROLE_STRUCTURE_ADMIN"] })).toBe("sans-jeton");
    expect(estCompteNonVerifie(403, "Compte non vérifié. Validez le code OTP…")).toBe(true);
    expect(estCompteNonVerifie(401, "Numéro de téléphone ou mot de passe incorrect")).toBe(false);
  });
});

describe("Inscription d'un organisateur — écrans", () => {
  it("crée le compte puis ouvre la saisie du code", async () => {
    const appels = simulerFetch(() => ({ status: 201, body: { token: null, phone: "+24177102030", message: "Inscription réussie" } }));
    parcours("/inscription");
    saisir("Numéro de la structure", "12");
    saisir("Code d’invitation", "AB12CD");
    saisir("Prénom", "Paul");
    saisir("Nom", "Ndong");
    saisir("E-mail", "paul@gala.ga");
    saisir("Numéro de téléphone", "+241 77 10 20 30");
    saisir("Mot de passe", "secret1");
    saisir("Confirmer le mot de passe", "secret1");
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));

    expect(await screen.findByText(/Saisissez le code à 6 chiffres envoyé à/)).toBeInTheDocument();
    expect(screen.getByText("paul@gala.ga")).toBeInTheDocument();
    expect(appels).toHaveLength(1);
    expect(appels[0].url).toBe("http://localhost:8080/api/auth/structure/register");
    expect(appels[0].method).toBe("POST");
    expect(JSON.parse(appels[0].body!)).toMatchObject({ structureId: 12, structureInvitationCode: "AB12CD", phone: "+24177102030" });
    expect(screen.getByLabelText("Numéro de téléphone")).toHaveValue("+24177102030");
  });

  it("affiche le refus du serveur (code d'invitation)", async () => {
    simulerFetch(() => ({ status: 403, body: { message: "Code d'invitation invalide ou expiré" } }));
    parcours("/inscription");
    saisir("Numéro de la structure", "12");
    saisir("Code d’invitation", "FAUX");
    saisir("Prénom", "Paul");
    saisir("Nom", "Ndong");
    saisir("E-mail", "paul@gala.ga");
    saisir("Numéro de téléphone", "77102030");
    saisir("Mot de passe", "secret1");
    saisir("Confirmer le mot de passe", "secret1");
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Code d'invitation invalide ou expiré");
  });

  it("valide le code puis renvoie à la connexion avec un message", async () => {
    const appels = simulerFetch(() => ({ body: { token: "jwt", message: "Compte vérifié avec succès" } }));
    parcours("/verification", { phone: "+24177102030", email: "paul@gala.ga" });
    saisir("Code de vérification", "12a3456");
    expect(screen.getByLabelText("Code de vérification")).toHaveValue("123456");
    fireEvent.click(screen.getByRole("button", { name: "Activer mon compte" }));
    expect(await screen.findByText(/Compte activé\. Connectez-vous/)).toBeInTheDocument();
    expect(appels[0].url).toBe("http://localhost:8080/api/auth/structure/verify-otp");
    expect(JSON.parse(appels[0].body!)).toEqual({ phone: "+24177102030", code: "123456" });
    // Le jeton renvoyé par la vérification n'ouvre pas de session : la connexion se fait depuis la page dédiée
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("renvoie un code depuis la page de vérification", async () => {
    const appels = simulerFetch(() => ({ body: { message: "Un nouveau code de vérification a été envoyé" } }));
    parcours("/verification");
    saisir("Numéro de téléphone", "77102030");
    fireEvent.click(screen.getByRole("button", { name: "Renvoyer le code" }));
    expect(await screen.findByText(/Un nouveau code vient d’être envoyé/)).toBeInTheDocument();
    expect(appels[0].url).toBe("http://localhost:8080/api/auth/resend-otp");
    expect(JSON.parse(appels[0].body!)).toEqual({ phone: "77102030" });
  });
});

describe("Connexion de l'espace organisateur", () => {
  const seConnecter = () => {
    saisir("Numéro de téléphone", "+241 77 10 20 30");
    saisir("Mot de passe", "secret1");
    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
  };

  it("n'ouvre pas de session sans jeton et oriente un compte super-admin", async () => {
    simulerFetch(() => ({ body: { token: null, roles: ["ROLE_ADMIN"], mfaRequired: true } }));
    parcours("/login");
    seConnecter();
    expect(await screen.findByRole("alert")).toHaveTextContent("utilisez l’espace administrateur Ticket241");
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("propose la saisie du code pour un compte non activé", async () => {
    simulerFetch(() => ({ status: 403, body: { message: "Compte non vérifié. Validez le code OTP reçu par email" } }));
    parcours("/login");
    seConnecter();
    const alerte = await screen.findByRole("alert");
    fireEvent.click(within(alerte).getByRole("link", { name: "Saisir mon code de vérification" }));
    expect(await screen.findByLabelText("Code de vérification")).toBeInTheDocument();
    expect(screen.getByLabelText("Numéro de téléphone")).toHaveValue("+24177102030");
  });

  it("ouvre la session avec le numéro normalisé", async () => {
    const appels = simulerFetch(() => ({
      body: { token: "jwt", phone: "+24177102030", firstName: "Paul", lastName: "Ndong", structureId: 7, roles: ["ROLE_STRUCTURE_ADMIN"] },
    }));
    parcours("/login");
    seConnecter();
    expect(await screen.findByText("Tableau de bord (test)")).toBeInTheDocument();
    expect(JSON.parse(appels[0].body!)).toEqual({ phone: "+24177102030", password: "secret1" });
    expect(localStorage.getItem("access_token")).toBe("jwt");
  });
});

describe("Annulation d'un événement (fiche)", () => {
  const evenement = {
    id: 5,
    uuid: "u-5",
    slug: "gala",
    name: "Gala",
    startDate: "2027-02-01T20:00:00",
    venueName: "Salle",
    cityName: "Libreville",
    eventStatus: "PUBLISHED",
    totalSeats: 100,
    soldSeats: 3,
    availableSeats: 97,
    minPrice: 5000,
    maxPrice: 5000,
    ticketCategories: [{ id: 1, name: "Standard", price: 5000, totalSeats: 100, soldSeats: 3, displayOrder: 0, isActive: true }],
  };

  it("exige un motif et l'accord explicite, puis appelle /cancel avec le motif", async () => {
    let annule = false;
    const appels = simulerFetch((url) => {
      if (url.endsWith("/cancel")) {
        annule = true;
        return { body: { ...evenement, eventStatus: "CANCELLED" } };
      }
      return { body: { ...evenement, eventStatus: annule ? "CANCELLED" : "PUBLISHED" } };
    });
    parcours("/admin/events/gala");
    fireEvent.click(await screen.findByRole("button", { name: /Annuler l’événement/ }));

    const dialogue = await screen.findByRole("alertdialog");
    expect(dialogue).toHaveTextContent("ne rembourse pas");
    expect(dialogue).toHaveTextContent("3 billets vendus");
    const confirmer = within(dialogue).getByRole("button", { name: "Annuler l’événement" });
    expect(confirmer).toBeDisabled();
    fireEvent.change(within(dialogue).getByLabelText("Motif de l’annulation"), { target: { value: "Salle indisponible" } });
    expect(confirmer).toBeDisabled();
    fireEvent.click(within(dialogue).getByRole("checkbox"));
    expect(confirmer).toBeEnabled();
    fireEvent.click(confirmer);

    await waitFor(() => expect(appels.some((a) => a.url.endsWith("/api/events/u-5/cancel"))).toBe(true));
    const appel = appels.find((a) => a.url.endsWith("/cancel"))!;
    expect(appel.method).toBe("POST");
    expect(JSON.parse(appel.body!)).toEqual({ reason: "Salle indisponible" });
    await waitFor(() => expect(screen.queryByRole("button", { name: /Annuler l’événement/ })).not.toBeInTheDocument());
  });

  it("ne propose pas l'annulation d'un brouillon", async () => {
    simulerFetch(() => ({ body: { ...evenement, eventStatus: "DRAFT" } }));
    parcours("/admin/events/gala");
    expect(await screen.findByRole("button", { name: /Publier/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Annuler l’événement/ })).not.toBeInTheDocument();
  });
});

describe("Statistiques de billetterie (ticket-service)", () => {
  it("additionne les événements et recalcule taux d'entrée et prix moyen", () => {
    const a = agregerStatistiques([
      { eventId: 1, soldTickets: 100, admittedTickets: 40, totalRevenue: 1_000_000, ticketsLast24h: 5, ticketsLast7days: 20, ticketsLast30days: 60 },
      { eventId: 2, soldTickets: 50, admittedTickets: 50, totalRevenue: 250_000, ticketsLast24h: 1, ticketsLast7days: 2, ticketsLast30days: 3 },
      null,
    ]);
    expect(a).toEqual({
      evenements: 2,
      vendus: 150,
      entres: 90,
      tauxEntree: 60,
      chiffreAffaires: 1_250_000,
      prixMoyen: 8333,
      ventes24h: 6,
      ventes7j: 22,
      ventes30j: 63,
    });
    expect(agregerStatistiques([]).tauxEntree).toBeNull();
  });

  it("affiche les indicateurs et signale des chiffres incomplets", () => {
    render(
      <ActiviteBilletterie
        activite={agregerStatistiques([{ eventId: 1, soldTickets: 10, admittedTickets: 4, totalRevenue: 50_000, ticketsLast24h: 2 }])}
        chargement={false}
        incomplet
      />,
    );
    expect(screen.getByText("40 %")).toBeInTheDocument();
    expect(screen.getByText("sur 10 billets vendus")).toBeInTheDocument();
    expect(screen.getByText(/5\s000\sFCFA/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("incomplets");
  });
});

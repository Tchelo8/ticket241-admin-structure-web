import { afterEach, describe, expect, it, vi } from "vitest";

// Pas de vrai toast pendant le test
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

import { evenements } from "@/lib/Transmission";

describe("Suppression d'un événement (admin structure)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("appelle DELETE /api/events/delete/{uuid} (route d'EventController), pas /api/events/{slug}", async () => {
    const appel = vi.fn(async () =>
      new Response(JSON.stringify({ message: "Événement supprimé", uuid: "evt-uuid" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", appel);

    const reponse = await evenements.supprimer("evt-uuid");

    expect(reponse.succes).toBe(true);
    expect(appel).toHaveBeenCalledTimes(1);
    const [url, init] = appel.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/api\/events\/delete\/evt-uuid$/);
    expect(init.method).toBe("DELETE");
  });

  it("un refus du back (billets vendus) n'est pas un succès", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({ status: 400, message: "Impossible de supprimer un événement avec des tickets vendus" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    ));

    const reponse = await evenements.supprimer("evt-uuid");

    expect(reponse.succes).toBe(false);
  });
});

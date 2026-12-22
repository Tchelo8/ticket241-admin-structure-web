/**
 * Création du compte d'un administrateur de structure (espace organisateur).
 *
 * Parcours : Ticket241 crée la structure et génère un code d'invitation (super-admin) → l'organisateur saisit
 * le numéro de sa structure, le code et son identité (POST /api/auth/structure/register) → il reçoit un code à
 * 6 chiffres par e-mail et le valide (POST /api/auth/structure/verify-otp) → il se connecte.
 */
import { z } from "zod";
import type { InscriptionStructureDto } from "./Transmission";

/**
 * Numéro tel qu'envoyé au serveur : espaces, tirets, points et parenthèses retirés, « + » initial gardé.
 * Même règle à l'inscription, à la vérification du code et à la connexion : le serveur compare les numéros
 * à l'identique.
 */
export const normaliserTelephone = (saisie: string) => {
  const t = saisie.trim().replace(/[\s.\-()]/g, "");
  return t.startsWith("+") ? "+" + t.slice(1).replace(/\+/g, "") : t.replace(/\+/g, "");
};

const telephone = z
  .string()
  .trim()
  .min(1, "Le numéro de téléphone est requis")
  .regex(/^\+?[0-9\s.\-()]+$/, "Format de numéro invalide")
  .refine((v) => normaliserTelephone(v).replace("+", "").length >= 8, "Le numéro doit contenir au moins 8 chiffres");

export const schemaInscription = z
  .object({
    structureId: z
      .string()
      .trim()
      .min(1, "Le numéro de la structure est requis")
      .regex(/^[0-9]+$/, "Le numéro de la structure ne contient que des chiffres"),
    structureInvitationCode: z.string().trim().min(1, "Le code d’invitation est requis"),
    firstName: z.string().trim().min(1, "Le prénom est requis"),
    lastName: z.string().trim().min(1, "Le nom est requis"),
    email: z.string().trim().min(1, "L’e-mail est requis").email("Adresse e-mail invalide"),
    phone: telephone,
    password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
    confirmation: z.string(),
  })
  .refine((d) => d.password === d.confirmation, {
    message: "Les deux mots de passe ne sont pas identiques",
    path: ["confirmation"],
  });

export type SaisieInscription = z.infer<typeof schemaInscription>;

/** Corps exact de POST /api/auth/structure/register (RegisterStructureAdminDto). */
export const corpsInscription = (d: SaisieInscription): InscriptionStructureDto => ({
  structureId: Number(d.structureId),
  structureInvitationCode: d.structureInvitationCode.trim(),
  firstName: d.firstName.trim(),
  lastName: d.lastName.trim(),
  email: d.email.trim(),
  phone: normaliserTelephone(d.phone),
  password: d.password,
});

export const schemaVerification = z.object({
  phone: telephone,
  code: z.string().regex(/^[0-9]{6}$/, "Le code contient 6 chiffres"),
});

export type SaisieVerification = z.infer<typeof schemaVerification>;

/** Le compte est-il utilisable dans l'espace organisateur ? (réponse de connexion) */
export const issueConnexion = (r: { token?: string | null; roles?: string[] | null; mfaRequired?: boolean } | null) => {
  if (!r) return "erreur" as const;
  if (r.token) return "ok" as const;
  if (r.mfaRequired || r.roles?.includes("ROLE_ADMIN")) return "super-admin" as const;
  return "sans-jeton" as const;
};

/** Le serveur refuse la connexion d'un compte dont le code e-mail n'a pas encore été validé (403). */
export const estCompteNonVerifie = (codeStatut?: number, erreur?: string) =>
  codeStatut === 403 && /non v[ée]rifi/i.test(erreur ?? "");

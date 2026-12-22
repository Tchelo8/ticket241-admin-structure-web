/**
 * Piste d'audit — catalogue des actions et mise en forme. COPIE IDENTIQUE dans le super-admin
 * (ticket241-super-command) et l'espace organisateur (AdminStructure Ticket241) : modifier les deux ensemble.
 *
 * Le catalogue reprend les 70 codes du contrat v1 (notification-service, docs/audit/contrat-v1.md) avec un libellé
 * français par code — les mêmes mots que AuditActionLabels.java côté serveur (e-mails, export CSV). Un code absent
 * du catalogue (nouvelle action côté serveur) s'affiche tel quel : rien ne casse.
 * Les dates arrivent en UTC et sont TOUJOURS affichées en heure de Libreville.
 */

export type CategorieAudit =
  | "AUTH" | "ACCOUNT" | "STRUCTURE" | "COMMISSION" | "EVENT" | "ORDER" | "TICKET"
  | "SCAN" | "PAYMENT" | "REFUND" | "MESSAGE" | "DATA" | "AUDIT";
export type CriticiteAudit = "CRITICAL" | "HIGH" | "MEDIUM";
export type ResultatAudit = "SUCCESS" | "FAILURE" | "DENIED";

export interface EntreeCatalogue {
  libelle: string;
  categorie: CategorieAudit;
  criticite: CriticiteAudit;
  service: string;
}

export const CATALOGUE_AUDIT: Record<string, EntreeCatalogue> = {
  "AUTH.ADMIN_LOGIN_SUCCEEDED": { libelle: "Connexion d’un super-admin", categorie: "AUTH", criticite: "CRITICAL", service: "auth-service" },
  "AUTH.ADMIN_LOGIN_FAILED": { libelle: "Connexion d’un super-admin refusée", categorie: "AUTH", criticite: "CRITICAL", service: "auth-service" },
  "AUTH.MFA_ENROLLED": { libelle: "Double authentification activée", categorie: "AUTH", criticite: "CRITICAL", service: "auth-service" },
  "AUTH.MFA_BLOCKED": { libelle: "Double authentification bloquée (codes faux)", categorie: "AUTH", criticite: "CRITICAL", service: "auth-service" },
  "AUTH.ADMIN_ON_PASSWORD_ROUTE": { libelle: "Super-admin sur une connexion par mot de passe", categorie: "AUTH", criticite: "CRITICAL", service: "auth-service" },
  "ACCOUNT.ADMIN_CREATED": { libelle: "Compte super-admin créé", categorie: "ACCOUNT", criticite: "CRITICAL", service: "auth-service" },
  "AUTH.LOGIN_SUCCEEDED": { libelle: "Connexion d’un organisateur ou d’un contrôleur", categorie: "AUTH", criticite: "HIGH", service: "auth-service" },
  "AUTH.LOCKOUT": { libelle: "Compte ou adresse IP bloqué après des échecs", categorie: "AUTH", criticite: "HIGH", service: "auth-service" },
  "AUTH.REFRESH_REUSE_DETECTED": { libelle: "Réutilisation d’un jeton de session révoqué", categorie: "AUTH", criticite: "CRITICAL", service: "auth-service" },
  "AUTH.SESSION_REVOKED": { libelle: "Session fermée", categorie: "AUTH", criticite: "MEDIUM", service: "auth-service" },
  "ACCOUNT.SUSPENDED": { libelle: "Compte suspendu", categorie: "ACCOUNT", criticite: "CRITICAL", service: "auth-service" },
  "ACCOUNT.DELETED": { libelle: "Compte supprimé", categorie: "ACCOUNT", criticite: "CRITICAL", service: "auth-service" },
  "ACCOUNT.REACTIVATED": { libelle: "Compte réactivé", categorie: "ACCOUNT", criticite: "CRITICAL", service: "auth-service" },
  "ACCOUNT.SELF_DELETED": { libelle: "Compte supprimé par son titulaire", categorie: "ACCOUNT", criticite: "HIGH", service: "auth-service" },
  "ACCOUNT.STRUCTURE_ADMIN_REGISTERED": { libelle: "Administrateur de structure inscrit", categorie: "ACCOUNT", criticite: "HIGH", service: "auth-service" },
  "ACCOUNT.AGENT_CREATED": { libelle: "Contrôleur d’entrée créé", categorie: "ACCOUNT", criticite: "HIGH", service: "auth-service" },
  "ACCOUNT.PROFILE_UPDATED": { libelle: "Profil modifié", categorie: "ACCOUNT", criticite: "MEDIUM", service: "auth-service" },
  "DATA.ACCOUNT_LOOKUP": { libelle: "Recherche d’un compte par téléphone", categorie: "DATA", criticite: "HIGH", service: "auth-service" },
  "COMMISSION.SETTINGS_UPDATED": { libelle: "Réglages de commission modifiés", categorie: "COMMISSION", criticite: "CRITICAL", service: "event-service" },
  "COMMISSION.CONTRACT_UPDATED": { libelle: "Contrat de commission modifié", categorie: "COMMISSION", criticite: "CRITICAL", service: "event-service" },
  "COMMISSION.OVERRIDE_UPDATED": { libelle: "Commission particulière modifiée", categorie: "COMMISSION", criticite: "CRITICAL", service: "event-service" },
  "COMMISSION.FLAT_FEE_SET": { libelle: "Forfait d’un événement fixé", categorie: "COMMISSION", criticite: "CRITICAL", service: "event-service" },
  "COMMISSION.FLAT_FEE_PAID": { libelle: "Forfait d’un événement payé", categorie: "COMMISSION", criticite: "CRITICAL", service: "event-service" },
  "STRUCTURE.VERIFIED": { libelle: "Structure vérifiée", categorie: "STRUCTURE", criticite: "CRITICAL", service: "event-service" },
  "STRUCTURE.DELETED": { libelle: "Structure supprimée", categorie: "STRUCTURE", criticite: "CRITICAL", service: "event-service" },
  "STRUCTURE.INVITATION_CODE_GENERATED": { libelle: "Code d’invitation généré", categorie: "STRUCTURE", criticite: "CRITICAL", service: "event-service" },
  "STRUCTURE.CREATED": { libelle: "Structure créée", categorie: "STRUCTURE", criticite: "HIGH", service: "event-service" },
  "STRUCTURE.UPDATED": { libelle: "Structure modifiée", categorie: "STRUCTURE", criticite: "HIGH", service: "event-service" },
  "EVENT.PUBLISHED": { libelle: "Événement publié", categorie: "EVENT", criticite: "HIGH", service: "event-service" },
  "EVENT.APPROVED": { libelle: "Événement validé par Ticket241", categorie: "EVENT", criticite: "HIGH", service: "event-service" },
  "EVENT.UPDATED": { libelle: "Événement modifié", categorie: "EVENT", criticite: "HIGH", service: "event-service" },
  "EVENT.CANCELLED": { libelle: "Événement annulé", categorie: "EVENT", criticite: "CRITICAL", service: "event-service" },
  "EVENT.DELETED": { libelle: "Événement supprimé", categorie: "EVENT", criticite: "HIGH", service: "event-service" },
  "EVENT.CREATED": { libelle: "Événement créé", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "EVENT.FEATURED": { libelle: "Mise en avant d’un événement", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "CATALOG.CATEGORY_CREATED": { libelle: "Catégorie d’événement créée", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "CATALOG.CATEGORY_UPDATED": { libelle: "Catégorie d’événement modifiée", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "CATALOG.CATEGORY_ACTIVATION_CHANGED": { libelle: "Catégorie d’événement activée ou désactivée", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "CATALOG.CITY_CREATED": { libelle: "Ville créée", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "CATALOG.CITY_UPDATED": { libelle: "Ville modifiée", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "CATALOG.CITY_ACTIVATION_CHANGED": { libelle: "Ville activée ou désactivée", categorie: "EVENT", criticite: "MEDIUM", service: "event-service" },
  "ORDER.PAID": { libelle: "Commande payée", categorie: "ORDER", criticite: "CRITICAL", service: "ticket-service" },
  "TICKET.TRANSFERRED": { libelle: "Billet transféré", categorie: "TICKET", criticite: "CRITICAL", service: "ticket-service" },
  "TICKET.CANCELLED": { libelle: "Billet annulé", categorie: "TICKET", criticite: "HIGH", service: "ticket-service" },
  "ORDER.GUEST_CLAIMED": { libelle: "Commande invitée rattachée à un compte", categorie: "ORDER", criticite: "HIGH", service: "ticket-service" },
  "DATA.GUEST_ACCESS_GRANTED": { libelle: "Accès aux billets d’un invité accordé", categorie: "DATA", criticite: "HIGH", service: "ticket-service" },
  "DATA.TICKETS_DOWNLOADED_BY_STAFF": { libelle: "Billets d’une commande téléchargés par l’équipe", categorie: "DATA", criticite: "HIGH", service: "ticket-service" },
  "SCAN.MANUAL_ENTRY": { libelle: "Entrée par saisie manuelle", categorie: "SCAN", criticite: "HIGH", service: "ticket-service" },
  "SCAN.MANUAL_LIMIT": { libelle: "Limite de saisies manuelles atteinte", categorie: "SCAN", criticite: "HIGH", service: "ticket-service" },
  "SCAN.CONFLICT": { libelle: "Conflit de contrôle hors ligne", categorie: "SCAN", criticite: "HIGH", service: "ticket-service" },
  "SCAN.WRONG_ORGANIZER": { libelle: "Contrôleur d’une autre structure", categorie: "SCAN", criticite: "HIGH", service: "ticket-service" },
  "TICKET.MARKED_SUSPICIOUS": { libelle: "Billet signalé suspect", categorie: "TICKET", criticite: "HIGH", service: "ticket-service" },
  "SCAN.OFFLINE_BATCH_SYNCED": { libelle: "Contrôles hors ligne synchronisés", categorie: "SCAN", criticite: "MEDIUM", service: "ticket-service" },
  "PAYMENT.SUCCEEDED": { libelle: "Paiement réussi", categorie: "PAYMENT", criticite: "CRITICAL", service: "payment-service" },
  "PAYMENT.FAILED": { libelle: "Paiement échoué", categorie: "PAYMENT", criticite: "CRITICAL", service: "payment-service" },
  "PAYMENT.EXPIRED": { libelle: "Paiement expiré", categorie: "PAYMENT", criticite: "CRITICAL", service: "payment-service" },
  "PAYMENT.CALLBACK_REJECTED": { libelle: "Notification de paiement rejetée", categorie: "PAYMENT", criticite: "CRITICAL", service: "payment-service" },
  "PAYMENT.REFUND_ALERT": { libelle: "Alerte : débit sans billets", categorie: "PAYMENT", criticite: "CRITICAL", service: "payment-service" },
  "REFUND.REQUESTED": { libelle: "Remboursement demandé", categorie: "REFUND", criticite: "CRITICAL", service: "payment-service" },
  "REFUND.EXECUTED": { libelle: "Remboursement exécuté", categorie: "REFUND", criticite: "CRITICAL", service: "payment-service" },
  "PAYMENT.INITIATED": { libelle: "Paiement lancé", categorie: "PAYMENT", criticite: "HIGH", service: "payment-service" },
  "MESSAGE.ADMIN_SENT": { libelle: "Message envoyé par un administrateur", categorie: "MESSAGE", criticite: "HIGH", service: "notification-service" },
  "AUDIT.VIEWED": { libelle: "Piste d’audit consultée", categorie: "AUDIT", criticite: "HIGH", service: "notification-service" },
  "AUDIT.EXPORTED": { libelle: "Piste d’audit exportée", categorie: "AUDIT", criticite: "HIGH", service: "notification-service" },
  "MESSAGE.TICKET_EMAIL_RESENT": { libelle: "E-mail des billets renvoyé", categorie: "MESSAGE", criticite: "MEDIUM", service: "notification-service" },
  "MESSAGE.TEST_EMAIL_SENT": { libelle: "E-mail de test envoyé", categorie: "MESSAGE", criticite: "MEDIUM", service: "notification-service" },
  "PREFERENCES.UPDATED_BY_ADMIN": { libelle: "Préférences modifiées par un administrateur", categorie: "MESSAGE", criticite: "MEDIUM", service: "notification-service" },
  "AUDIT.PURGED": { libelle: "Purge de la piste d’audit", categorie: "AUDIT", criticite: "HIGH", service: "notification-service" },
  "AUDIT.ALERT_RECIPIENTS_UPDATED": { libelle: "Destinataires des alertes modifiés", categorie: "AUDIT", criticite: "HIGH", service: "notification-service" },
  "AUDIT.INTEGRITY_BROKEN": { libelle: "Rupture d’intégrité de la piste", categorie: "AUDIT", criticite: "CRITICAL", service: "notification-service" },
};

export const LIBELLES_CATEGORIE: Record<CategorieAudit, string> = {
  AUTH: "Connexions et sessions",
  ACCOUNT: "Comptes",
  STRUCTURE: "Structures",
  COMMISSION: "Commissions et forfaits",
  EVENT: "Événements et catalogue",
  ORDER: "Commandes",
  TICKET: "Billets",
  SCAN: "Contrôle d’entrée",
  PAYMENT: "Paiements",
  REFUND: "Remboursements",
  MESSAGE: "Messages",
  DATA: "Accès aux données",
  AUDIT: "Piste d’audit",
};

export const LIBELLES_CRITICITE: Record<CriticiteAudit, string> = {
  CRITICAL: "Critique",
  HIGH: "Élevée",
  MEDIUM: "Moyenne",
};

export const LIBELLES_RESULTAT: Record<ResultatAudit, string> = {
  SUCCESS: "Réussi",
  FAILURE: "Échoué",
  DENIED: "Refusé",
};

export const LIBELLES_SERVICE: Record<string, string> = {
  "auth-service": "Comptes et connexions",
  "event-service": "Événements et structures",
  "ticket-service": "Billetterie",
  "payment-service": "Paiements",
  "notification-service": "Notifications et audit",
};

export const LIBELLES_TYPE_AUTEUR: Record<string, string> = {
  USER: "Client",
  STRUCTURE_ADMIN: "Organisateur",
  AGENT: "Contrôleur",
  ADMIN: "Super-admin",
  GUEST: "Invité",
  SYSTEM: "Système",
  PROVIDER: "Prestataire",
};

export const LIBELLES_TYPE_CIBLE: Record<string, string> = {
  ACCOUNT: "Compte",
  STRUCTURE: "Structure",
  EVENT: "Événement",
  TICKET: "Billet",
  ORDER: "Commande",
  PAYMENT: "Paiement",
  CATEGORY: "Catégorie",
  CITY: "Ville",
  CONTRACT: "Contrat",
  ALERT_RECIPIENT: "Destinataire d’alertes",
  AUDIT_CHAIN: "Chaîne d’audit",
};

/**
 * Entrée d'une table de libellés, seulement si la clé lui appartient en propre. Les clés viennent des données
 * reçues (valeurs avant / après, détails, types) : « __proto__ » ou « constructor » ne doivent jamais ramener une
 * propriété héritée d'Object (un objet ou une fonction rendus par React font planter l'écran).
 */
const propre = <T,>(table: Record<string, T>, cle: string | null | undefined): T | undefined =>
  cle !== null && cle !== undefined && Object.prototype.hasOwnProperty.call(table, cle) ? table[cle] : undefined;

/** Vrai si le code fait partie du catalogue (ex. « ?action= » reçu dans l'adresse). */
export const actionConnue = (code: string | null | undefined): boolean => propre(CATALOGUE_AUDIT, code) !== undefined;

/** Libellé français d'un code d'action, ou le code lui-même s'il est inconnu. */
export const libelleAction = (code: string | null | undefined): string =>
  propre(CATALOGUE_AUDIT, code)?.libelle || code || "—";

export const libelleCategorie = (c: string | null | undefined) =>
  propre<string>(LIBELLES_CATEGORIE, c) || c || "—";
export const libelleCriticite = (c: string | null | undefined) =>
  propre<string>(LIBELLES_CRITICITE, c) || c || "—";
export const libelleResultat = (r: string | null | undefined) =>
  propre<string>(LIBELLES_RESULTAT, r) || r || "—";
export const libelleService = (s: string | null | undefined) => propre(LIBELLES_SERVICE, s) || s || "—";

/** Actions proposées dans un filtre, groupées par catégorie (catégories autorisées seulement). */
export const actionsParCategorie = (autorisees?: CategorieAudit[]) => {
  const groupes = new Map<CategorieAudit, { code: string; libelle: string }[]>();
  for (const [code, e] of Object.entries(CATALOGUE_AUDIT)) {
    if (autorisees && !autorisees.includes(e.categorie)) continue;
    const g = groupes.get(e.categorie) ?? [];
    g.push({ code, libelle: e.libelle });
    groupes.set(e.categorie, g);
  }
  return [...groupes.entries()]
    .map(([categorie, actions]) => ({
      categorie,
      libelle: LIBELLES_CATEGORIE[categorie],
      actions: actions.sort((a, b) => a.libelle.localeCompare(b.libelle, "fr")),
    }))
    .sort((a, b) => a.libelle.localeCompare(b.libelle, "fr"));
};

// ============================================================
// DATES (heure de Libreville)
// ============================================================

export const FUSEAU_LIBREVILLE = "Africa/Libreville";

const formatDateHeure = new Intl.DateTimeFormat("fr-FR", {
  timeZone: FUSEAU_LIBREVILLE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const formatDateHeureSecondes = new Intl.DateTimeFormat("fr-FR", {
  timeZone: FUSEAU_LIBREVILLE,
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** « 21 déc. 2026, 14:05 » en heure de Libreville. */
export const dateHeureLibreville = (iso?: string | null, avecSecondes = false): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return (avecSecondes ? formatDateHeureSecondes : formatDateHeure).format(d);
};

/** Date du jour (AAAA-MM-JJ) à Libreville, décalée de « jours » (valeurs par défaut des filtres de période). */
export const jourLibreville = (jours = 0, maintenant = new Date()): string => {
  const d = new Date(maintenant.getTime() + jours * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU_LIBREVILLE, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
};

// ============================================================
// CHAMPS « AVANT / APRÈS » ET DÉTAILS
// ============================================================

const LIBELLES_CHAMP: Record<string, string> = {
  accepted: "Acceptés", accountStatus: "Statut du compte", active: "Actif", allowRefund: "Remboursement autorisé",
  archiveHash: "Empreinte de l’archive", batchSize: "Taille du lot", billingMode: "Mode de facturation",
  blockMinutes: "Durée du blocage (min)", breakReason: "Cause de la rupture", brokenSequence: "Séquence en rupture",
  brokenService: "Chaîne concernée", callerIp: "Adresse IP de l’appelant", category: "Catégorie",
  categoryId: "Catégorie", channel: "Canal", cityId: "Ville", commissionAmount: "Commission",
  commissionFixedAmount: "Commission fixe", commissionMaxAmount: "Commission maximale",
  commissionMinAmount: "Commission minimale", commissionRate: "Taux de commission",
  commissionVatEnabled: "TVA sur commission", commissionVatRate: "Taux de TVA", conflictCode: "Code du conflit",
  conflicts: "Conflits", contact: "Contact", contactGerant: "Contact du gérant", contractCode: "Contrat",
  country: "Pays", countryCode: "Code pays", creditedAmount: "Montant crédité", defaultFixedAmount: "Commission fixe par défaut",
  defaultMaxAmount: "Commission maximale par défaut", defaultMinAmount: "Commission minimale par défaut",
  defaultRate: "Taux par défaut", description: "Description", deviceId: "Appareil", displayName: "Nom affiché",
  doorsOpenTime: "Ouverture des portes", email: "E-mail", emailEnabled: "E-mails", endDate: "Fin",
  eventId: "Ligne consultée", eventStatus: "Statut de l’événement", expiresAt: "Expire le", failedStep: "Étape refusée",
  failureCode: "Code d’échec", failureCount: "Échecs", fees: "Frais", filters: "Filtres", firstName: "Prénom",
  flatFeeAmount: "Forfait", flatFeePaid: "Forfait payé", flatFeePaymentMode: "Paiement du forfait", found: "Trouvé",
  gate: "Porte", gerant: "Gérant", holder: "Titulaire", iconUrl: "Icône", isActive: "Actif", isFeatured: "Mis en avant",
  isOnline: "En ligne", isPublic: "Public", isVerified: "Vérifiée", label: "Libellé", lastName: "Nom",
  latitude: "Latitude", lieu: "Lieu", limit: "Limite", location: "Adresse", loginRoute: "Page de connexion",
  logoUrl: "Logo", longitude: "Longitude", marketingEnabled: "Offres", maxTicketsPerUser: "Billets par personne",
  mfaStep: "Étape de double authentification", name: "Nom", newQrIssued: "Nouveau QR code", nom: "Nom",
  operation: "Opération", operator: "Opérateur", orderId: "Commande", payerPhone: "Téléphone du payeur",
  paymentFeeRate: "Frais de paiement", paymentReference: "Référence de paiement", periodEnd: "Fin de période",
  postalCode: "Code postal", providerReference: "Référence du prestataire", pushEnabled: "Notifications push",
  recipient: "Destinataire", refundDeadlineDays: "Délai de remboursement (jours)", region: "Région",
  rejectReason: "Motif du rejet", rejected: "Rejetés", result: "Résultat", revokedReason: "Motif de fermeture",
  revokedSessions: "Sessions fermées", route: "Route", rowCount: "Lignes", saleEndDate: "Fin des ventes",
  saleStartDate: "Début des ventes", scope: "Portée", searchedPhone: "Numéro recherché", smsEnabled: "SMS",
  soldTickets: "Billets vendus", startDate: "Début", status: "Statut", structureId: "Structure",
  structureLeftWithoutAdmin: "Structure sans administrateur", subject: "Objet", suspendedUntil: "Suspendu jusqu’au",
  ticketCount: "Billets", ticketNumber: "Numéro de billet", ticketPrices: "Prix des billets", ticketStatus: "Statut du billet",
  totalSeats: "Places", type: "Type", typeContrat: "Type de contrat", validatedBy: "Validé par",
  venueAddress: "Adresse du lieu", venueName: "Lieu", windowMinutes: "Fenêtre (min)",
  from: "Du", to: "Au", service: "Service", action: "Action", criticality: "Criticité", outcome: "Résultat",
  actorId: "Auteur", targetType: "Type de cible", targetId: "Cible", eventRef: "Événement",
};

/** Nom lisible d'un champ (clé de « changes » ou de « details »). */
export const libelleChamp = (cle: string): string =>
  propre(LIBELLES_CHAMP, cle) ?? cle.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

const VALEURS: Record<string, string> = {
  ACTIVE: "Actif", SUSPENDED: "Suspendu", DELETED: "Supprimé", PUBLISHED: "Publié", CANCELLED: "Annulé",
  DRAFT: "Brouillon", PENDING_APPROVAL: "En validation", COMPLETED: "Terminé", POSTPONED: "Reporté",
  SOLD_OUT: "Complet", PAID: "Payé", USED: "Utilisé", TRANSFERRED: "Transféré", PER_TICKET: "Par billet",
  FLAT_FEE: "Forfait", ADDED: "Ajout", REMOVED: "Retrait", UPDATED: "Modification", INITIALIZED: "Initialisation",
  EMAIL: "E-mail", SMS: "SMS", PUSH: "Notification push",
  ...LIBELLES_CRITICITE, ...LIBELLES_RESULTAT, ...LIBELLES_CATEGORIE,
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 4 });

/** Valeur lisible (texte affiché tel quel par React : aucune interprétation HTML). */
export const valeurLisible = (valeur: unknown, cle?: string): string => {
  if (valeur === null || valeur === undefined || valeur === "") return "—";
  if (typeof valeur === "boolean") return valeur ? "Oui" : "Non";
  if (typeof valeur === "number") return nombre.format(valeur);
  if (typeof valeur === "string") {
    if (cle === "action") return libelleAction(valeur);
    if (ISO_DATE.test(valeur)) return dateHeureLibreville(valeur);
    return propre(VALEURS, valeur) ?? valeur;
  }
  if (Array.isArray(valeur)) return valeur.map((v) => valeurLisible(v)).join(", ");
  if (typeof valeur === "object") {
    return Object.entries(valeur as Record<string, unknown>)
      .map(([k, v]) => `${libelleChamp(k)} : ${valeurLisible(v, k)}`)
      .join(" · ");
  }
  return String(valeur);
};

// ============================================================
// RÉPONSES DE notification-service (GET /api/notifications/audit…)
// ============================================================

export interface AuteurAudit {
  type: string;
  id?: string;
  label?: string;
  roles?: string[];
  structureId?: number;
}

export interface CibleAudit {
  type: string;
  id?: string;
  label?: string;
}

export interface LigneAudit {
  eventId: string;
  occurredAt: string;
  sourceService: string;
  action: string;
  category: string;
  criticality: string;
  outcome: string;
  actor: AuteurAudit;
  target?: CibleAudit;
  structureId?: number;
  eventRef?: string;
  amount?: { value: string; currency: string };
  reason?: string;
  hasChanges: boolean;
}

export interface FicheAudit extends Omit<LigneAudit, "hasChanges"> {
  receivedAt: string;
  changes?: Record<string, [unknown, unknown]>;
  details?: Record<string, unknown>;
  /** Super-admin seulement */
  context?: { clientIp?: string; userAgent?: string; deviceId?: string; requestId?: string };
  /** Super-admin seulement */
  chain?: { sequence: number; prevHash: string; hash: string; sanitized: boolean };
}

export interface PageAudit {
  items: LigneAudit[];
  size: number;
  hasMore: boolean;
  nextCursor?: string;
}

export interface FiltresAudit {
  from?: string;
  to?: string;
  service?: string;
  category?: string;
  action?: string;
  criticality?: string;
  outcome?: string;
  actorId?: string;
  targetType?: string;
  targetId?: string;
  structureId?: string;
  eventRef?: string;
}

export const CLES_FILTRES: (keyof FiltresAudit)[] = [
  "from", "to", "service", "category", "action", "criticality", "outcome", "actorId", "targetType", "targetId",
  "structureId", "eventRef",
];

/** Paramètres d'URL des filtres non vides (+ pagination), encodés. */
export const parametresAudit = (filtres: FiltresAudit, extra: Record<string, string | undefined> = {}): string => {
  const p = new URLSearchParams();
  for (const cle of CLES_FILTRES) {
    const v = filtres[cle]?.trim();
    if (v) p.set(cle, v);
  }
  for (const [cle, v] of Object.entries(extra)) if (v) p.set(cle, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

/** « Super-admin · +241 07 •• •• 01 » ; « Organisateur · compte n° 31 ». */
export const libelleAuteur = (a?: AuteurAudit | null): string => {
  if (!a) return "—";
  // Vue organisateur : l'agent Ticket241 n'est pas identifié, le serveur n'envoie que « Équipe Ticket241 »
  if (a.type === "ADMIN" && !a.id && a.label) return a.label;
  const type = propre(LIBELLES_TYPE_AUTEUR, a.type) ?? a.type;
  const qui = a.label || (a.id ? `compte n° ${a.id}` : "");
  return qui ? `${type} · ${qui}` : type;
};

/** « Événement · Festival Akanda » ; « Compte · n° 77 ». */
export const libelleCible = (c?: CibleAudit | null): string => {
  if (!c) return "—";
  const type = propre(LIBELLES_TYPE_CIBLE, c.type) ?? c.type;
  const quoi = c.label || (c.id ? (c.id.length > 18 ? `${c.id.slice(0, 8)}…` : `n° ${c.id}`) : "");
  return quoi ? `${type} · ${quoi}` : type;
};

/** Montant « 15 000 FCFA ». */
export const montantAudit = (m?: { value: string; currency: string } | null): string => {
  if (!m) return "—";
  const n = Number(m.value);
  const devise = m.currency === "XAF" ? "FCFA" : m.currency;
  return Number.isNaN(n) ? `${m.value}\u00a0${devise}` : `${nombre.format(n)}\u00a0${devise}`;
};

export interface ChaineIntegrite {
  sourceService: string;
  recordsChecked: number;
  lastSequence: number;
  valid: boolean;
  firstBrokenSequence?: number;
  breakCode?: string;
  lastAnchorAt?: string;
}

export interface EtatIntegrite {
  status: "OK" | "BROKEN" | "PENDING" | "ERROR";
  checkedAt?: string;
  refreshing: boolean;
  chains: ChaineIntegrite[];
  lastAnchorAt?: string;
  message?: string;
}

/** Cause d'une rupture, en clair. */
export const libelleRupture = (code?: string | null): string => {
  if (!code) return "—";
  if (code.startsWith("COLUMN_MISMATCH:")) return `Colonne modifiée (${code.slice(16)})`;
  return (
    propre<string>({
      SEQUENCE_GAP: "Ligne manquante (numérotation interrompue)",
      PREV_HASH_MISMATCH: "Lien rompu avec la ligne précédente",
      HASH_MISMATCH: "Contenu modifié",
      CONTENT_HASH_MISMATCH: "Contenu modifié",
      PAYLOAD_UNREADABLE: "Contenu illisible",
      CHAIN_STATE_MISMATCH: "Fin de chaîne modifiée ou lignes supprimées",
      CHAIN_STATE_MISSING: "État de la chaîne absent",
    }, code) ?? code
  );
};

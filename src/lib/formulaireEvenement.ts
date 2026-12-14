/**
 * Formulaire d'événement : passage du formulaire aux DTO d'event-service, et retour.
 *
 * - Création  : POST /api/events (CreateEventDto), catégories de billets comprises.
 * - Modification : PUT /api/events/{uuid} (UpdateEventDto). Les champs absents (ou null) restent
 *   inchangés côté back. UpdateEventDto ne contient PAS de catégories de billets ni de nombre de
 *   places : elles ne se modifient pas par cette route. Le statut, la mise en avant et la promotion
 *   sont réservés au super-admin (403 sinon) : ils ne sont jamais envoyés d'ici.
 *
 * Une modification n'appelle JAMAIS la création (sinon l'événement serait dupliqué).
 */
import type { EventFormData, TicketCategory } from '@/types/event';
import { champsFacturation, type FacturationEvenement } from '@/lib/facturation';
import {
  evenements,
  type CreateEventDto,
  type ReponseAPI,
  type UpdateEventDto,
} from '@/lib/Transmission';

/** Catégorie de billet telle que renvoyée par event-service (TicketCategoryResponseDto) */
export interface CategorieBilletAPI {
  id: number;
  uuid?: string | null;
  name: string;
  description?: string | null;
  price: number;
  totalSeats: number;
  soldSeats?: number | null;
  reservedSeats?: number | null;
  displayOrder?: number | null;
  isActive?: boolean | null;
  maxTicketsPerOrder?: number | null;
  benefits?: string | null;
  colorCode?: string | null;
}

/** Événement tel que renvoyé par GET /api/events/admin/slug/{slug} (EventResponseDto de gestion) */
export interface EvenementAModifier {
  id: number;
  uuid: string | null;
  slug: string;
  name: string;
  fullDescription: string | null;
  categoryId?: number | null;
  startDate: string;
  endDate?: string | null;
  doorsOpenTime?: string | null;
  venueName: string;
  venueAddress?: string | null;
  cityId?: number | null;
  venueAccessInfo?: string | null;
  organizerName?: string | null;
  organizerPhone?: string | null;
  coverImageUrl?: string | null;
  eventStatus?: string | null;
  isFeatured?: boolean | null;
  isPromoted?: boolean | null;
  isOnline?: boolean | null;
  onlineMeetingUrl?: string | null;
  isPublic?: boolean | null;
  minAge?: number | null;
  termsAndConditions?: string | null;
  cancellationPolicy?: string | null;
  refundDeadlineDays?: number | null;
  maxTicketsPerUser?: number | null;
  validationMode?: string | null;
  structureName?: string | null;
  ticketCategories?: CategorieBilletAPI[] | null;
  /** Facturation : renvoyée seulement à ceux qui gèrent l'événement */
  billing?: FacturationEvenement | null;
}

export const formaterTelephone = (tel: string): string => {
  const propre = tel.replace(/\s/g, '');
  if (propre.startsWith('+')) return propre;
  if (propre.startsWith('241')) return `+${propre}`;
  return `+241${propre}`;
};

// "2026-06-01" + "20:00" → "2026-06-01T20:00:00"
export const combinerDateHeure = (date?: string, heure?: string): string | undefined => {
  if (!date || !heure) return undefined;
  return `${date}T${heure}:00`;
};

// "2026-06-01T20:00:00" → { date: "2026-06-01", heure: "20:00" }
const separerDateHeure = (valeur?: string | null): { date: string; heure: string } => {
  if (!valeur || valeur.length < 16) return { date: '', heure: '' };
  return { date: valeur.slice(0, 10), heure: valeur.slice(11, 16) };
};

/** Catégories activées, dans le format attendu par CreateEventDto */
const categoriesPourCreation = (ticketCategories: TicketCategory[]) =>
  ticketCategories
    .filter((cat) => cat.isEnabled)
    .map((cat, index) => ({
      name:               cat.name,
      price:              cat.price,
      totalSeats:         cat.availableSeats,
      maxTicketsPerOrder: cat.maxPerPerson,
      displayOrder:       cat.displayOrder ?? index,
      ...(cat.description ? { description: cat.description } : {}),
      ...(cat.benefits    ? { benefits: cat.benefits }       : {}),
      ...(cat.colorCode   ? { colorCode: cat.colorCode }     : {}),
    }));

/** Capacité totale = somme des places des catégories activées (seules celles-ci sont envoyées) */
export const capaciteDesCategories = (ticketCategories: TicketCategory[]) =>
  ticketCategories.filter((cat) => cat.isEnabled).reduce((acc, cat) => acc + cat.availableSeats, 0);

/** Corps de POST /api/events (création) */
export const construirePayloadCreation = (
  data: EventFormData,
  ticketCategories: TicketCategory[],
  structureId: number,
  coverImageUrl?: string,
): CreateEventDto => ({
  // Obligatoires
  name:               data.title,
  fullDescription:    data.description,
  categoryId:         data.category,
  startDate:          combinerDateHeure(data.date, data.time) ?? '',
  venueName:          data.venueName,
  venueAddress:       data.address,
  cityId:             Number(data.city),
  totalSeats:         capaciteDesCategories(ticketCategories),
  maxTicketsPerUser:  data.maxTicketsPerUser,
  structureId,
  organizerName:      data.organizerName,
  organizerPhone:     formaterTelephone(data.organizerPhone),
  isPublic:           data.isPublic,
  isOnline:           data.isOnline,
  allowRefund:        true,
  refundDeadlineDays: data.refundDays ?? 7,
  validationMode:     data.validationMode,

  // Facturation Ticket241 (le montant du forfait est fixé ensuite par Ticket241)
  ...champsFacturation(data.billingMode, data.flatFeePaymentMode, data.flatFeeWarningAccepted),

  // Optionnels — inclus seulement si renseignés
  ...(coverImageUrl
    ? { coverImageUrl }
    : {}),
  ...(data.endDate && data.endTime
    ? { endDate: combinerDateHeure(data.endDate, data.endTime) }
    : {}),
  ...(data.doorOpeningTime
    ? { doorsOpenTime: combinerDateHeure(data.date, data.doorOpeningTime) }
    : {}),
  ...(data.locationDetails
    ? { venueAccessInfo: data.locationDetails }
    : {}),
  ...(data.isOnline && data.onlineLink
    ? { onlineMeetingUrl: data.onlineLink }
    : {}),
  ...(data.minimumAge && data.minimumAge > 0
    ? { minAge: data.minimumAge }
    : {}),
  ...(data.termsAndConditions
    ? { termsAndConditions: data.termsAndConditions }
    : {}),
  ...(data.cancellationPolicy
    ? { cancellationPolicy: data.cancellationPolicy }
    : {}),

  // Catégories de tickets
  ticketCategories: categoriesPourCreation(ticketCategories),
});

/**
 * Corps de PUT /api/events/{uuid} (modification).
 * - Les textes facultatifs sont envoyés même vides ("") pour pouvoir être effacés
 *   (le back ignore seulement les null).
 * - L'image n'est envoyée que si une nouvelle image a été téléversée.
 * - La facturation n'est envoyée que si elle est encore modifiable (brouillon / en attente) :
 *   sinon rien n'est envoyé et elle reste inchangée.
 * - Jamais de catégories de billets, de structure, de statut, de mise en avant ni de promotion.
 * - La date de début n'est envoyée que si elle a changé (debutInitial = valeur chargée) : le back
 *   exige une date future (@Future), ce qui bloquerait toute modification d'un événement déjà commencé.
 */
export const construirePayloadModification = (
  data: EventFormData,
  options: { coverImageUrl?: string; facturationModifiable: boolean; debutInitial?: string },
): UpdateEventDto => {
  const debut = combinerDateHeure(data.date, data.time);
  return {
    name:               data.title,
    fullDescription:    data.description,
    categoryId:         Number(data.category),
    ...(debut && debut !== options.debutInitial ? { startDate: debut } : {}),
    venueName:          data.venueName,
    venueAddress:       data.address,
    cityId:             Number(data.city),
    venueAccessInfo:    data.locationDetails ?? '',
    organizerName:      data.organizerName,
    organizerPhone:     formaterTelephone(data.organizerPhone),
    isPublic:           data.isPublic,
    isOnline:           data.isOnline,
    onlineMeetingUrl:   data.isOnline ? (data.onlineLink ?? '') : '',
    minAge:             Number(data.minimumAge ?? 0),
    termsAndConditions: data.termsAndConditions ?? '',
    cancellationPolicy: data.cancellationPolicy ?? '',
    refundDeadlineDays: data.refundDays ?? 7,
    maxTicketsPerUser:  data.maxTicketsPerUser,
    // Pas de validationMode : UpdateEventDto ne l'a pas (il ne se choisit qu'à la création)

    ...(options.facturationModifiable
      ? champsFacturation(data.billingMode, data.flatFeePaymentMode, data.flatFeeWarningAccepted)
      : {}),

    ...(options.coverImageUrl ? { coverImageUrl: options.coverImageUrl } : {}),
    ...(data.endDate && data.endTime
      ? { endDate: combinerDateHeure(data.endDate, data.endTime) }
      : {}),
    ...(data.doorOpeningTime
      ? { doorsOpenTime: combinerDateHeure(data.date, data.doorOpeningTime) }
      : {}),
  };
};

/** La facturation se modifie tant que l'événement est en brouillon ou en attente (règle d'event-service) */
export const facturationModifiable = (e: Pick<EvenementAModifier, 'billing' | 'eventStatus'>): boolean => {
  if (typeof e.billing?.billingEditable === 'boolean') return e.billing.billingEditable;
  const s = (e.eventStatus ?? '').toUpperCase();
  return s === 'DRAFT' || s === 'PENDING_APPROVAL';
};

/** Catégories de billets de l'événement, dans le format du formulaire (affichage seulement en modification) */
export const categoriesVersFormulaire = (categories?: CategorieBilletAPI[] | null): TicketCategory[] =>
  [...(categories ?? [])]
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map((c, index) => ({
      id:             String(c.uuid ?? c.id ?? index),
      name:           c.name,
      description:    c.description ?? '',
      price:          Number(c.price ?? 0),
      availableSeats: Number(c.totalSeats ?? 0),   // côté formulaire, availableSeats = places totales
      maxPerPerson:   Number(c.maxTicketsPerOrder ?? 10),
      isEnabled:      c.isActive !== false,
      benefits:       c.benefits ?? '',
      colorCode:      c.colorCode ?? '',
      displayOrder:   c.displayOrder ?? index,
    }));

/** Préremplissage du formulaire à partir de l'événement existant */
export const evenementVersFormulaire = (e: EvenementAModifier): Partial<EventFormData> => {
  const debut = separerDateHeure(e.startDate);
  const fin = separerDateHeure(e.endDate);
  const ouverture = separerDateHeure(e.doorsOpenTime);
  const billing = e.billing;
  const forfait = billing?.billingMode === 'FLAT_FEE';
  const ticketCategories = categoriesVersFormulaire(e.ticketCategories);

  return {
    title:              e.name ?? '',
    description:        e.fullDescription ?? '',
    category:           Number(e.categoryId ?? 0),
    date:               debut.date,
    time:               debut.heure,
    endDate:            fin.date,
    endTime:            fin.heure,
    doorOpeningTime:    ouverture.heure,
    doorClosingTime:    '',
    venueName:          e.venueName ?? '',
    city:               e.cityId != null ? String(e.cityId) : '',
    address:            e.venueAddress ?? '',
    locationDetails:    e.venueAccessInfo ?? '',
    imageUrl:           e.coverImageUrl ?? '',
    imageFile:          null,
    ...(e.structureName ? { organizationName: e.structureName } : {}),
    organizerName:      e.organizerName ?? '',
    organizerPhone:     e.organizerPhone ?? '',
    ticketCategories,
    totalSeats:         capaciteDesCategories(ticketCategories),
    maxTicketsPerUser:  e.maxTicketsPerUser ?? 10,
    isPublished:        (e.eventStatus ?? '').toUpperCase() === 'PUBLISHED',
    isFeatured:         e.isFeatured === true,
    isPromoted:         e.isPromoted === true,
    // Valeurs par défaut d'event-service si le champ est absent (anciens événements)
    isPublic:           e.isPublic !== false,
    isOnline:           e.isOnline === true,
    onlineLink:         e.onlineMeetingUrl ?? '',
    minimumAge:         e.minAge ?? 0,
    refundDays:         e.refundDeadlineDays ?? 7,
    termsAndConditions: e.termsAndConditions ?? '',
    cancellationPolicy: e.cancellationPolicy ?? '',
    validationMode:     e.validationMode === 'MANUAL' ? 'MANUAL' : 'AUTO',
    billingMode:        forfait ? 'FLAT_FEE' : 'PER_TICKET',
    flatFeePaymentMode: forfait ? (billing?.flatFeePaymentMode ?? '') : '',
    flatFeeWarningAccepted: forfait && billing?.flatFeeWarningAccepted === true,
  };
};

/**
 * Enregistre le formulaire : modification si un uuid d'événement est fourni (PUT, jamais POST),
 * création sinon (POST, structureId obligatoire).
 */
export const enregistrerEvenement = async (params: {
  /** uuid de l'événement à modifier ; absent = création */
  evenementUuid?: string;
  data: EventFormData;
  ticketCategories: TicketCategory[];
  structureId?: number | null;
  coverImageUrl?: string;
  facturationModifiable?: boolean;
  /** Modification : date de début chargée ("YYYY-MM-DDTHH:mm:00"), pour ne la renvoyer que si elle change */
  debutInitial?: string;
}): Promise<ReponseAPI> => {
  const { evenementUuid, data, ticketCategories, structureId, coverImageUrl } = params;

  if (evenementUuid) {
    return evenements.modifier(
      evenementUuid,
      construirePayloadModification(data, {
        coverImageUrl,
        facturationModifiable: params.facturationModifiable ?? false,
        debutInitial: params.debutInitial,
      }),
    );
  }

  if (!structureId) {
    return { succes: false, donnees: null, erreur: 'Structure inconnue' };
  }
  return evenements.creer(construirePayloadCreation(data, ticketCategories, structureId, coverImageUrl));
};

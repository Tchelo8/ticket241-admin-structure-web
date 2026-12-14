import { Link, useNavigate, useParams } from 'react-router-dom';
import { EventForm } from '@/components/admin/EventForm';
import { ArrowLeft } from "@/components/icons";
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { recuperer } from '@/lib/Transmission';
import {
  evenementVersFormulaire,
  facturationModifiable,
  type EvenementAModifier,
} from '@/lib/formulaireEvenement';

/**
 * Modification d'un événement de la structure.
 * Chargement : GET /api/events/admin/slug/{slug} (sans compter de vue, brouillons compris,
 * réservé à l'admin de la structure ou au super-admin). Enregistrement : PUT /api/events/{uuid}
 * via EventForm en mode modification (jamais de création).
 */
export default function EditEventPage() {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();

  const [event, setEvent] = useState<EvenementAModifier | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let annule = false;
    if (!slug) {
      setLoading(false);
      return;
    }
    setLoading(true);
    recuperer<EvenementAModifier>(`/api/events/admin/slug/${slug}`)
      .then(({ succes, donnees }) => {
        if (!annule) setEvent(succes && donnees ? donnees : null);
      })
      .finally(() => {
        if (!annule) setLoading(false);
      });
    return () => { annule = true; };
  }, [slug]);

  if (loading) {
    return <div className="py-24 text-center text-ink3">Chargement de l’événement…</div>;
  }

  if (!event || !event.uuid) {
    return (
      <div>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold mb-2">Événement non trouvé</h1>
          <p className="text-muted-foreground mb-6">
            L'événement que vous recherchez n'existe pas ou a été supprimé.
          </p>
          <Button onClick={() => navigate('/admin/events')}>
            Retour aux événements
          </Button>
        </div>
      </div>
    );
  }

  // Le toast de succès est affiché par evenements.modifier ; EventForm n'appelle onSubmit qu'en cas de succès
  const handleSubmit = () => {
    navigate(`/admin/events/${event.slug}`);
  };

  return (
    <div>
      <Link to={`/admin/events/${event.slug}`} className="flex w-fit items-center gap-[7px] text-sm text-ink2 no-underline hover:text-ink">
        <ArrowLeft className="h-4 w-4" />
        Retour à l’événement
      </Link>
      <h1 className="t-page-title mt-4">Modifier l’événement</h1>
      <p className="mt-1.5 text-[15px] text-ink2">Mettez à jour les informations de « {event.name} ».</p>

      <div className="mt-6">
      <EventForm
        key={event.uuid}
        evenementUuid={event.uuid}
        facturationModifiable={facturationModifiable(event)}
        defaultValues={evenementVersFormulaire(event)}
        onSubmit={handleSubmit}
        submitLabel="Enregistrer les modifications"
        organizationName={event.structureName ?? 'Ticket241 Events'}
      />
      </div>
    </div>
  );
}

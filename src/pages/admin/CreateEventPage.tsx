import { Link, useNavigate } from 'react-router-dom';
import { EventForm } from '@/components/admin/EventForm';
import { ArrowLeft } from "@/components/icons";

export default function CreateEventPage() {
  const navigate = useNavigate();

  // EventForm n'appelle onSubmit qu'une fois la création confirmée par le back (POST /api/events) ;
  // le toast « Événement créé avec succès ! » est affiché par evenements.creer, et le toast d'erreur
  // en cas d'échec (la page reste alors affichée, saisie conservée).
  const handleSubmit = () => {
    navigate('/admin/events');
  };

  return (
    <div>
      <Link to="/admin/events" className="flex w-fit items-center gap-[7px] text-sm text-ink2 no-underline hover:text-ink">
        <ArrowLeft className="h-4 w-4" />
        Mes événements
      </Link>
      <h1 className="t-page-title mt-4">Créer un événement</h1>
      <p className="mt-1.5 text-[15px] text-ink2">Six étapes, un aperçu en direct : votre événement prend forme à droite.</p>

      <div className="mt-6">
      <EventForm
        onSubmit={handleSubmit}
        submitLabel="Créer l'événement"
        organizationName="Ticket241 Events"
      />
      </div>
    </div>
  );
}

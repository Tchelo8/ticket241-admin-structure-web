import { Link } from 'react-router-dom';
import { ArrowLeft, Info } from "@/components/icons";
import { Button } from '@/components/ui/button';
import { AuthShell } from '@/components/auth/AuthShell';

/**
 * Mot de passe oublié. auth-service n'a pas encore de route de réinitialisation (à créer :
 * POST /api/auth/password/forgot { phone } qui envoie un code par e-mail ou SMS, puis
 * POST /api/auth/password/reset { phone, code, newPassword }). L'écran ne simule donc plus d'envoi de lien.
 */
export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <Link to="/login" className="flex w-fit items-center gap-[7px] text-sm text-ink2 no-underline hover:text-ink">
        <ArrowLeft className="h-4 w-4" />
        Connexion
      </Link>

      <h2 className="mt-[22px] text-[clamp(32px,4vw,42px)] font-semibold leading-[1.05] tracking-[-0.03em]">
        Mot de passe oublié
      </h2>

      <div className="mt-6 flex items-start gap-3 rounded-sm border border-line bg-card p-4 shadow-sh">
        <Info className="mt-0.5 h-5 w-5 flex-none text-acc" />
        <p className="text-base leading-normal text-ink2">
          La réinitialisation en ligne n’est pas encore disponible. Contactez l’équipe Ticket241 (ou l’administrateur de
          votre structure si vous êtes contrôleur d’entrée) pour obtenir un nouveau mot de passe.
        </p>
      </div>

      <Button asChild variant="outline" className="mt-[22px] h-[50px] px-[22px] text-[15px] font-medium">
        <Link to="/login" className="no-underline">Retour à la connexion</Link>
      </Button>
    </AuthShell>
  );
}

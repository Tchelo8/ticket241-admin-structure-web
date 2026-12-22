import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Phone } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { auth } from '@/lib/Transmission';
import { normaliserTelephone, schemaVerification, type SaisieVerification } from '@/lib/inscription';
import { AuthShell, AuthField, authInputClass } from '@/components/auth/AuthShell';

/** Délai d'affichage avant de proposer un nouveau code (le serveur impose aussi le sien). */
const ATTENTE_RENVOI_S = 60;

/**
 * Validation du code à 6 chiffres reçu par e-mail après l'inscription (POST /api/auth/structure/verify-otp),
 * puis retour à la connexion. Renvoi du code : POST /api/auth/resend-otp.
 */
export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const etat = (useLocation().state ?? null) as { phone?: string; email?: string } | null;
  const [envoi, setEnvoi] = useState(false);
  const [renvoi, setRenvoi] = useState(false);
  const [attente, setAttente] = useState(etat?.phone ? ATTENTE_RENVOI_S : 0);
  const [message, setMessage] = useState<{ texte: string; erreur: boolean } | null>(null);

  const form = useForm<SaisieVerification>({
    resolver: zodResolver(schemaVerification),
    defaultValues: { phone: etat?.phone ?? '', code: '' },
  });

  useEffect(() => {
    if (attente <= 0) return;
    const t = setTimeout(() => setAttente((a) => a - 1), 1000);
    return () => clearTimeout(t);
  }, [attente]);

  const onSubmit = async (data: SaisieVerification) => {
    setEnvoi(true);
    setMessage(null);
    const { succes, donnees, erreur } = await auth.verifierCode({ phone: normaliserTelephone(data.phone), code: data.code });
    setEnvoi(false);
    if (!succes) {
      setMessage({ texte: erreur ?? 'Code refusé.', erreur: true });
      return;
    }
    // Compte activé (ou déjà vérifié) : la session s'ouvre depuis la page de connexion
    const dejaVerifie = !donnees?.token && /d[ée]j[àa] v[ée]rifi/i.test(donnees?.message ?? '');
    navigate('/login', {
      replace: true,
      state: {
        message: dejaVerifie
          ? 'Ce compte est déjà vérifié : connectez-vous.'
          : 'Compte activé. Connectez-vous avec votre numéro et votre mot de passe.',
      },
    });
  };

  const renvoyer = async () => {
    // Seul le numéro est utile ici : on le valide sans exiger le code
    const verifie = schemaVerification.shape.phone.safeParse(form.getValues('phone'));
    if (!verifie.success) {
      form.setError('phone', { message: verifie.error.issues[0]?.message ?? 'Numéro invalide' });
      return;
    }
    form.clearErrors('phone');
    setRenvoi(true);
    setMessage(null);
    const { succes, donnees, erreur } = await auth.renvoyerCode(normaliserTelephone(form.getValues('phone')));
    setRenvoi(false);
    if (succes && /d[ée]j[àa] v[ée]rifi/i.test(donnees?.message ?? '')) {
      setMessage({ texte: 'Ce compte est déjà vérifié : vous pouvez vous connecter.', erreur: false });
    } else if (succes) {
      setMessage({ texte: 'Un nouveau code vient d’être envoyé à l’adresse e-mail du compte.', erreur: false });
      setAttente(ATTENTE_RENVOI_S);
    } else {
      setMessage({ texte: erreur ?? 'Impossible d’envoyer un nouveau code.', erreur: true });
    }
  };

  return (
    <AuthShell>
      <div className="t-label !text-[10.5px] !font-bold !tracking-[0.2em]">Vérification</div>
      <h2 className="mt-2.5 text-[clamp(32px,4vw,42px)] font-semibold leading-[1.04] tracking-[-0.03em]">Votre code.</h2>
      <p className="mt-2.5 text-base leading-normal text-ink2">
        {etat?.email ? (
          <>
            Saisissez le code à 6 chiffres envoyé à <strong className="text-ink">{etat.email}</strong>.
          </>
        ) : (
          'Saisissez le code à 6 chiffres reçu par e-mail lors de la création de votre compte.'
        )}
      </p>

      {message && (
        <p
          role={message.erreur ? 'alert' : 'status'}
          className={
            message.erreur
              ? 'mt-5 rounded-sm border border-acc2/40 bg-acc2s px-4 py-3 text-[14px] text-ink'
              : 'mt-5 rounded-sm border border-acc/40 bg-accs px-4 py-3 text-[14px] text-ink'
          }
        >
          {message.texte}
        </p>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6" noValidate>
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem className="space-y-0">
                <FormLabel className="t-label !text-[11px]">Numéro de téléphone</FormLabel>
                <AuthField icon={<Phone className="h-[19px] w-[19px]" />}>
                  <FormControl>
                    <input type="tel" inputMode="tel" autoComplete="tel" placeholder="+241 77 10 20 30" className={authInputClass} {...field} />
                  </FormControl>
                </AuthField>
                <FormMessage className="mt-1.5" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem className="mt-4 space-y-0">
                <FormLabel className="t-label !text-[11px]">Code de vérification</FormLabel>
                <AuthField icon={<KeyRound className="h-[19px] w-[19px]" />}>
                  <FormControl>
                    <input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      className={`${authInputClass} tracking-[0.4em]`}
                      {...field}
                      onChange={(e) => field.onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </FormControl>
                </AuthField>
                <FormMessage className="mt-1.5" />
              </FormItem>
            )}
          />

          <Button type="submit" size="lg" className="mt-[26px] w-full" disabled={envoi}>
            {envoi ? 'Vérification…' : 'Activer mon compte'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="mt-3 w-full"
            onClick={renvoyer}
            disabled={renvoi || attente > 0}
          >
            {renvoi ? 'Envoi…' : attente > 0 ? `Renvoyer le code (${attente} s)` : 'Renvoyer le code'}
          </Button>
        </form>
      </Form>

      <p className="mt-[22px] text-[13.5px] leading-normal text-ink2">
        <Link to="/login" className="font-semibold text-acc no-underline hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </AuthShell>
  );
}

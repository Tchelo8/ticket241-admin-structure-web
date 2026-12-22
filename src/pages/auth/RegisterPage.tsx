import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Eye, EyeOff, KeyRound, Lock, Mail, Phone, User } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { auth } from '@/lib/Transmission';
import { corpsInscription, schemaInscription, type SaisieInscription } from '@/lib/inscription';
import { AuthShell, AuthField, authInputClass } from '@/components/auth/AuthShell';

type Champ = {
  name: keyof SaisieInscription;
  label: string;
  icon: typeof Mail;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: 'numeric' | 'tel' | 'email' | 'text';
  aide?: string;
};

const CHAMPS_STRUCTURE: Champ[] = [
  {
    name: 'structureId',
    label: 'Numéro de la structure',
    icon: Building2,
    inputMode: 'numeric',
    placeholder: '12',
    aide: 'Communiqué par Ticket241 avec le code d’invitation.',
  },
  { name: 'structureInvitationCode', label: 'Code d’invitation', icon: KeyRound, placeholder: 'Code reçu de Ticket241', autoComplete: 'off' },
];

const CHAMPS_IDENTITE: Champ[] = [
  { name: 'firstName', label: 'Prénom', icon: User, autoComplete: 'given-name' },
  { name: 'lastName', label: 'Nom', icon: User, autoComplete: 'family-name' },
  { name: 'email', label: 'E-mail', icon: Mail, type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: 'vous@structure.ga', aide: 'Le code de vérification y sera envoyé.' },
  { name: 'phone', label: 'Numéro de téléphone', icon: Phone, type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '+241 77 10 20 30', aide: 'Il vous servira d’identifiant de connexion.' },
];

/**
 * Création du compte d'un administrateur de structure avec le code d'invitation généré par Ticket241
 * (POST /api/auth/structure/register). Le compte reste inactif jusqu'à la validation du code e-mail.
 */
export default function RegisterPage() {
  const navigate = useNavigate();
  const [voirMotDePasse, setVoirMotDePasse] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const form = useForm<SaisieInscription>({
    resolver: zodResolver(schemaInscription),
    defaultValues: {
      structureId: '',
      structureInvitationCode: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmation: '',
    },
  });

  const onSubmit = async (data: SaisieInscription) => {
    setEnvoi(true);
    setErreur(null);
    const corps = corpsInscription(data);
    const { succes, erreur: message, erreursChamps } = await auth.inscription(corps);
    setEnvoi(false);
    if (!succes) {
      // 400 : le serveur détaille chaque champ refusé (« Erreur de validation » seul n'aide pas)
      const details = erreursChamps ? Object.values(erreursChamps).join(' · ') : '';
      setErreur([message ?? 'Inscription impossible pour le moment.', details].filter(Boolean).join(' : '));
      return;
    }
    navigate('/verification', { state: { phone: corps.phone, email: corps.email } });
  };

  const champ = (c: Champ, className = 'mt-4') => (
    <FormField
      key={c.name}
      control={form.control}
      name={c.name}
      render={({ field }) => (
        <FormItem className={`${className} space-y-0`}>
          <FormLabel className="t-label !text-[11px]">{c.label}</FormLabel>
          <AuthField icon={<c.icon className="h-[19px] w-[19px]" />}>
            <FormControl>
              <input
                type={c.type ?? 'text'}
                inputMode={c.inputMode}
                autoComplete={c.autoComplete}
                placeholder={c.placeholder}
                className={authInputClass}
                {...field}
              />
            </FormControl>
          </AuthField>
          {c.aide && <p className="mt-1.5 text-[12.5px] text-ink3">{c.aide}</p>}
          <FormMessage className="mt-1.5" />
        </FormItem>
      )}
    />
  );

  const motDePasse = (name: 'password' | 'confirmation', label: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="mt-4 space-y-0">
          <FormLabel className="t-label !text-[11px]">{label}</FormLabel>
          <AuthField
            icon={<Lock className="h-[19px] w-[19px]" />}
            action={
              name === 'password' ? (
                <button
                  type="button"
                  onClick={() => setVoirMotDePasse(!voirMotDePasse)}
                  aria-label={voirMotDePasse ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="flex text-ink3 transition-colors hover:text-ink"
                >
                  {voirMotDePasse ? <EyeOff className="h-[19px] w-[19px]" /> : <Eye className="h-[19px] w-[19px]" />}
                </button>
              ) : undefined
            }
          >
            <FormControl>
              <input
                type={voirMotDePasse ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••"
                className={authInputClass}
                {...field}
              />
            </FormControl>
          </AuthField>
          <FormMessage className="mt-1.5" />
        </FormItem>
      )}
    />
  );

  return (
    <AuthShell>
      <div className="t-label !text-[10.5px] !font-bold !tracking-[0.2em]">Créer mon compte</div>
      <h2 className="mt-2.5 text-[clamp(32px,4vw,42px)] font-semibold leading-[1.04] tracking-[-0.03em]">Bienvenue.</h2>
      <p className="mt-2.5 text-base leading-normal text-ink2">
        Ticket241 vous a transmis le numéro de votre structure et un code d’invitation : ils prouvent que vous la
        représentez. Le code ne sert qu’une fois.
      </p>

      {erreur && (
        <p role="alert" className="mt-5 rounded-sm border border-acc2/40 bg-acc2s px-4 py-3 text-[14px] text-ink">
          {erreur}
        </p>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6" noValidate>
          <div className="t-label !text-[10px]">Votre structure</div>
          {CHAMPS_STRUCTURE.map((c, i) => champ(c, i === 0 ? 'mt-2' : 'mt-4'))}

          <div className="t-label mt-7 !text-[10px]">Vous</div>
          {CHAMPS_IDENTITE.map((c, i) => champ(c, i === 0 ? 'mt-2' : 'mt-4'))}
          {motDePasse('password', 'Mot de passe')}
          {motDePasse('confirmation', 'Confirmer le mot de passe')}

          <Button type="submit" size="lg" className="mt-[26px] w-full" disabled={envoi}>
            {envoi ? (
              <span className="flex items-center gap-2.5">
                <span className="h-[18px] w-[18px] animate-spin rounded-full border-[2.5px] border-white/35 border-t-white" />
                Création du compte…
              </span>
            ) : (
              'Créer mon compte'
            )}
          </Button>
        </form>
      </Form>

      <p className="mt-[22px] text-[13.5px] leading-normal text-ink2">
        Déjà un compte ?{' '}
        <Link to="/login" className="font-semibold text-acc no-underline hover:underline">
          Se connecter
        </Link>
        {' · '}
        <Link to="/verification" className="font-semibold text-acc no-underline hover:underline">
          J’ai déjà un code de vérification
        </Link>
      </p>
    </AuthShell>
  );
}

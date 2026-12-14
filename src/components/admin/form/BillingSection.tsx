import { SectionTitle } from './SectionTitle';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { AlertTriangle, Receipt, Wallet } from '@/components/icons';
import { cn } from '@/lib/utils';
import {
  ALERTE_FORFAIT,
  MENTION_PAIEMENT_MANUEL,
  type ModeFacturation,
  type ModePaiementForfait,
} from '@/lib/facturation';

interface BillingSectionProps {
  billingMode: ModeFacturation;
  flatFeePaymentMode: ModePaiementForfait | '';
  flatFeeWarningAccepted: boolean;
  /** false une fois l'événement publié : le choix est affiché mais ne se modifie plus */
  editable?: boolean;
  error?: string;
  onBillingModeChange: (mode: ModeFacturation) => void;
  onPaymentModeChange: (mode: ModePaiementForfait) => void;
  onWarningAcceptedChange: (accepted: boolean) => void;
}

/**
 * Rémunération de Ticket241 pour cet événement, payée par la structure (jamais ajoutée au prix client) :
 * commission par billet selon le contrat, ou forfait dont Ticket241 fixe le montant.
 */
export function BillingSection({
  billingMode,
  flatFeePaymentMode,
  flatFeeWarningAccepted,
  editable = true,
  error,
  onBillingModeChange,
  onPaymentModeChange,
  onWarningAcceptedChange,
}: BillingSectionProps) {
  const option = 'flex cursor-pointer items-start gap-3 rounded-lg border p-4';

  return (
    <section className="t-card space-y-5 p-[22px]">
      <SectionTitle n="07">Facturation Ticket241</SectionTitle>
      <p className="text-sm text-muted-foreground">
        La rémunération de Ticket241 est prise sur vos ventes : elle ne s’ajoute pas au prix payé par vos clients.
        {!editable && ' Elle ne se modifie plus une fois l’événement publié.'}
      </p>

      <RadioGroup
        value={billingMode}
        onValueChange={(v) => onBillingModeChange(v as ModeFacturation)}
        disabled={!editable}
        className="grid grid-cols-1 gap-3 md:grid-cols-2"
      >
        <Label htmlFor="billing-per-ticket" className={cn(option, billingMode === 'PER_TICKET' && 'border-primary')}>
          <RadioGroupItem id="billing-per-ticket" value="PER_TICKET" className="mt-0.5" />
          <span>
            <span className="flex items-center gap-2 font-medium">
              <Receipt className="h-4 w-4" />
              Commission par billet (selon votre contrat)
            </span>
            <span className="mt-1 block text-sm font-normal text-muted-foreground">
              Une commission est retenue sur chaque billet vendu.
            </span>
          </span>
        </Label>
        <Label htmlFor="billing-flat-fee" className={cn(option, billingMode === 'FLAT_FEE' && 'border-primary')}>
          <RadioGroupItem id="billing-flat-fee" value="FLAT_FEE" className="mt-0.5" />
          <span>
            <span className="flex items-center gap-2 font-medium">
              <Wallet className="h-4 w-4" />
              Forfait pour cet événement
            </span>
            <span className="mt-1 block text-sm font-normal text-muted-foreground">
              Un montant unique, fixé par Ticket241 pour cet événement.
            </span>
          </span>
        </Label>
      </RadioGroup>

      {billingMode === 'FLAT_FEE' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-medium">Comment souhaitez-vous régler le forfait ?</div>
            <RadioGroup
              value={flatFeePaymentMode}
              onValueChange={(v) => onPaymentModeChange(v as ModePaiementForfait)}
              disabled={!editable}
              className="grid grid-cols-1 gap-3 md:grid-cols-2"
            >
              <Label htmlFor="flat-fee-upfront" className={cn(option, flatFeePaymentMode === 'UPFRONT' && 'border-primary')}>
                <RadioGroupItem id="flat-fee-upfront" value="UPFRONT" className="mt-0.5" />
                <span>
                  <span className="block font-medium">Payé d’avance</span>
                  <span className="mt-1 block text-sm font-normal text-muted-foreground">
                    Réglé avant la mise en vente ({MENTION_PAIEMENT_MANUEL}).
                  </span>
                </span>
              </Label>
              <Label
                htmlFor="flat-fee-deducted"
                className={cn(option, flatFeePaymentMode === 'DEDUCTED_FROM_SALES' && 'border-primary')}
              >
                <RadioGroupItem id="flat-fee-deducted" value="DEDUCTED_FROM_SALES" className="mt-0.5" />
                <span>
                  <span className="block font-medium">Retiré des ventes</span>
                  <span className="mt-1 block text-sm font-normal text-muted-foreground">
                    Le forfait est retenu sur le montant de vos ventes.
                  </span>
                </span>
              </Label>
            </RadioGroup>
          </div>

          <div role="alert" className="rounded-lg border border-acc2 bg-acc2s p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 flex-none text-acc2" />
              <p className="text-sm text-ink">{ALERTE_FORFAIT}</p>
            </div>
            <label htmlFor="flat-fee-warning" className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm font-medium">
              <Checkbox
                id="flat-fee-warning"
                checked={flatFeeWarningAccepted}
                disabled={!editable}
                onCheckedChange={(v) => onWarningAcceptedChange(v === true)}
              />
              J’ai compris
            </label>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </section>
  );
}

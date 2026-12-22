/**
 * Briques d'écran partagées avec le super-admin (même fichier, même design Ticket241 :
 * Source Serif 4, cyan #0088b0, magenta #d6006c, thèmes Papier / Encre / N&B).
 */
import type { ReactNode } from "react";
import { AlertCircle, Info, Loader2, type LucideIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LIBELLES_STATUT: Record<string, string> = {
  DRAFT: "Brouillon",
  PENDING_APPROVAL: "En validation",
  PUBLISHED: "Publié",
  CANCELLED: "Annulé",
  COMPLETED: "Terminé",
  POSTPONED: "Reporté",
  SOLD_OUT: "Complet",
};

/** En-tête de page : dateline (filet 3px, ligne en capitales, filet 1px), titre, description, actions. */
export function EnTetePage({
  surtitre,
  titre,
  description,
  actions,
}: {
  surtitre?: string;
  titre: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7">
      {surtitre && (
        <>
          <div className="t-dateline-top" />
          <div className="t-label py-2">{surtitre}</div>
          <div className="t-dateline-bottom mb-6" />
        </>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="t-page-title">{titre}</h1>
          {description && <p className="mt-2 max-w-[720px] text-[15.5px] text-ink2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** Indicateur : libellé en capitales, icône cyan, grand chiffre tabulaire, sous-titre. */
export function Indicateur({
  titre,
  valeur,
  sousTitre,
  icone: Icone,
  chargement,
}: {
  titre: string;
  valeur: ReactNode;
  sousTitre?: ReactNode;
  icone: LucideIcon;
  chargement?: boolean;
}) {
  return (
    <div className="t-card animate-rise p-[18px]">
      <div className="flex items-center justify-between gap-3">
        <span className="t-label">{titre}</span>
        <Icone className="h-5 w-5 flex-none text-acc" />
      </div>
      {chargement ? (
        <div className="mt-3 h-9 w-24 animate-pulse rounded-sm bg-surf" />
      ) : (
        <div className="t-num mt-3 text-[30px] font-semibold leading-tight tracking-[-0.03em]">{valeur}</div>
      )}
      {sousTitre && <div className="mt-1 text-[13px] text-ink2">{sousTitre}</div>}
    </div>
  );
}

/** Carte de section avec titre. */
export function Section({
  titre,
  action,
  children,
  className,
  sansMarge,
}: {
  titre?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  sansMarge?: boolean;
}) {
  return (
    <section className={cn("t-card", className)}>
      {(titre || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5">
          {titre && <h2 className="t-section-title">{titre}</h2>}
          {action}
        </div>
      )}
      <div className={sansMarge ? "" : "px-5 pb-5"}>{children}</div>
    </section>
  );
}

/** Chargement. */
export function Chargement({ texte = "Chargement…" }: { texte?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-14 text-[14.5px] text-ink2" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-acc" />
      {texte}
    </div>
  );
}

/** Erreur de chargement, avec nouvel essai. */
export function Erreur({ message, onReessayer }: { message?: string | null; onReessayer?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
      <AlertCircle className="h-9 w-9 text-acc2" />
      <p className="max-w-[460px] text-[15px] text-ink">{message || "Le serveur n'a pas répondu."}</p>
      {onReessayer && (
        <Button variant="outline" size="sm" onClick={onReessayer}>
          Réessayer
        </Button>
      )}
    </div>
  );
}

/** Liste vide. */
export function Vide({ icone: Icone, titre, texte, action }: { icone: LucideIcon; titre: string; texte?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <Icone className="h-10 w-10 text-ink3" />
      <p className="text-[16px] font-semibold">{titre}</p>
      {texte && <p className="max-w-[440px] text-[14px] text-ink2">{texte}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/**
 * Donnée que le serveur ne fournit pas encore : on le dit, sans rien inventer.
 * (La route à créer est notée en commentaire dans chaque écran, pas affichée à l'utilisateur.)
 */
export function NonDisponible({ titre = "Données non disponibles pour le moment", texte }: { titre?: string; texte?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-line2 bg-bg px-6 py-10 text-center">
      <Info className="h-8 w-8 text-ink3" />
      <p className="text-[15.5px] font-semibold">{titre}</p>
      {texte && <p className="max-w-[480px] text-[14px] text-ink2">{texte}</p>}
    </div>
  );
}

const STYLE_STATUT: Record<string, string> = {
  PUBLISHED: "bg-accs text-acc border-transparent",
  SOLD_OUT: "bg-accs text-acc border-transparent",
  DRAFT: "bg-surf text-ink2 border-transparent",
  PENDING_APPROVAL: "bg-transparent text-ink border-line2",
  POSTPONED: "bg-transparent text-ink border-line2",
  CANCELLED: "bg-acc2s text-acc2 border-transparent",
  COMPLETED: "bg-surf text-ink2 border-transparent",
};

/** Pastille de statut, mêmes couleurs que l'espace organisateur. */
export function Pastille({ ton = "neutre", children, className }: { ton?: "cyan" | "magenta" | "neutre" | "contour"; children: ReactNode; className?: string }) {
  const tons = {
    cyan: "bg-accs text-acc border-transparent",
    magenta: "bg-acc2s text-acc2 border-transparent",
    neutre: "bg-surf text-ink2 border-transparent",
    contour: "bg-transparent text-ink border-line2",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-pill border px-2.5 py-1 text-[10.5px] font-semibold uppercase leading-none tracking-[0.1em]",
        tons[ton],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatutEvenement({ statut }: { statut: string | null | undefined }) {
  const s = (statut ?? "").toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-pill border px-2.5 py-1 text-[10.5px] font-semibold uppercase leading-none tracking-[0.1em]",
        STYLE_STATUT[s] ?? "bg-surf text-ink2 border-transparent",
      )}
    >
      {LIBELLES_STATUT[s] ?? (statut || "—")}
    </span>
  );
}

/** Tableau du design : en-têtes en capitales sur fond --surf, lignes filetées. */
export function Tableau({ children, minWidth = 760 }: { children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[14.5px]" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cn("t-label whitespace-nowrap bg-surf px-5 py-3 font-semibold", className)}>{children}</th>;
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("border-t border-line px-5 py-3.5 align-middle", className)}>{children}</td>;
}

/** Barre de remplissage. */
export function Remplissage({ valeur, total }: { valeur: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((valeur / total) * 100)) : 0;
  return (
    <div className="min-w-[110px]">
      <div className="t-num mb-1 text-[12.5px] text-ink2">
        <span className="font-semibold text-ink">{valeur.toLocaleString("fr-FR")}</span> / {total.toLocaleString("fr-FR")}
      </div>
      <div className="t-meter" aria-hidden>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

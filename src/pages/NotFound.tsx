import { useLocation } from "react-router-dom";
import { useEffect } from "react";

/** Page introuvable, aux couleurs de Ticket241. */
const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 : route inexistante :", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-6 text-ink">
      <div className="w-full max-w-[460px] text-center">
        <img src="/brand/logo.png" alt="Ticket241" className="t-logo mx-auto h-9" />
        <div className="t-dateline-top mt-8" />
        <p className="t-label py-2">Erreur 404</p>
        <div className="t-dateline-bottom" />
        <h1 className="t-page-title mt-6">Page introuvable</h1>
        <p className="mt-3 text-[16px] text-ink2">L’adresse demandée n’existe pas ou a changé.</p>
        <a
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-sm bg-acc px-4 text-[14.5px] font-semibold text-on-acc no-underline hover:bg-acc/90"
        >
          Retour à l’accueil
        </a>
      </div>
    </div>
  );
};

export default NotFound;

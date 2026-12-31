"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Info } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { ErreurApi } from "./api";
import { MailsSimules } from "./MailsSimules";

const ContexteDemo = createContext(false);
export const useModeDemo = () => useContext(ContexteDemo);

const ONGLETS = [
  ["/mon-argent", "Tableau de bord"],
  ["/mon-argent/porte-monnaie", "Porte-monnaie"],
  ["/mon-argent/recharger", "Recharger"],
  ["/mon-argent/budgets", "Budgets"],
  ["/mon-argent/depenses", "Dépenses"],
  ["/mon-argent/historique", "Historique"]
] as const;

/** Onglets de la partie « Mon argent ». Le menu général et l'en-tête viendront de la mise en page commune. */
export function Cadre({ demo, children }: { demo: boolean; children: ReactNode }) {
  const chemin = usePathname();
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // Une erreur 4xx ne se corrige pas en réessayant ; une panne passagère, si, une fois.
          queries: { retry: (essais, erreur) => essais < 1 && !(erreur instanceof ErreurApi && erreur.statut < 500) }
        }
      })
  );
  return (
    <ContexteDemo value={demo}>
      <QueryClientProvider client={client}>
        {demo && (
          <p className="demo-band">
            <Info size={16} aria-hidden="true" /> Démonstration : données fictives, aucun argent réel
          </p>
        )}
        <main className="content">
          <nav className="tabs" aria-label="Mon argent">
            {ONGLETS.map(([adresse, nom]) => (
              <Link
                key={adresse}
                href={adresse}
                className={`btn btn-${chemin === adresse ? "primary" : "secondary"}`}
                aria-current={chemin === adresse ? "page" : undefined}
              >
                {nom}
              </Link>
            ))}
          </nav>
          {demo && <MailsSimules />}
          {children}
        </main>
      </QueryClientProvider>
    </ContexteDemo>
  );
}

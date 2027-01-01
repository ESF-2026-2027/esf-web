"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Tag } from "@/components/ui";
import { ErreurApi } from "./api";

const ContexteDemo = createContext(false);
export const useModeDemo = () => useContext(ContexteDemo);

const ONGLETS = [
  ["/mon-argent", "Tableau de bord"],
  ["/mon-argent/porte-monnaie", "Porte-monnaie"],
  ["/mon-argent/recharger", "Recharger"],
  ["/mon-argent/budgets", "Budgets"],
  ["/mon-argent/depenses", "Dépenses"],
  ["/mon-argent/historique", "Historique"],
  ["/mon-argent/adja", "Adja"]
] as const;

/** Onglets de la partie « Mon argent ». Le menu général est dans src/features/mise-en-page. */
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
          {demo && (
            <p style={{ marginBottom: 16 }}>
              <Tag tone="gold">Démonstration : données fictives, aucun argent réel</Tag>
            </p>
          )}
          {children}
        </main>
      </QueryClientProvider>
    </ContexteDemo>
  );
}

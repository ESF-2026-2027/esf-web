import { Check, Clock3, Paperclip, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Tag } from "@/components/ui";
import { Montant } from "@/features/mon-argent/elements";
import { formaterDate } from "@/features/mon-argent/regles";
import type { DepenseEmploye } from "./types";

const STATUTS = {
  A_VALIDER: { nom: "À valider", ton: "gold", icone: Clock3 },
  APPROUVEE: { nom: "Approuvée", ton: "green", icone: Check },
  REJETEE: { nom: "Rejetée", ton: "red", icone: X }
} as const;

/** Champ de saisie dans son libellé. Accepte tout élément, dont un fichier, ce que le `Field` commun en préparation ne permet pas. */
export const Champ = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="champ">
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
);

export const Reussite = ({ children }: { children: ReactNode }) => (
  <p className="reussite" role="status">
    <Check size={18} aria-hidden="true" />
    <span>{children}</span>
  </p>
);

const ONGLETS = [
  ["/organisation", "Dépenses à valider"],
  ["/organisation/budgets", "Budgets"]
] as const;

/** Pages du responsable. */
export const Onglets = ({ actif }: { actif: (typeof ONGLETS)[number][0] }) => (
  <nav className="tabs" aria-label="Organisation">
    {ONGLETS.map(([adresse, nom]) => (
      <Link
        key={adresse}
        href={adresse}
        className={`btn btn-${adresse === actif ? "primary" : "secondary"}`}
        aria-current={adresse === actif ? "page" : undefined}
      >
        {nom}
      </Link>
    ))}
  </nav>
);

/** Résumé d'une dépense. `employe` : affiche aussi son auteur, pour le responsable. */
export function ResumeDepense({ depense, employe = false }: { depense: DepenseEmploye; employe?: boolean }) {
  const { nom, ton, icone } = STATUTS[depense.statut];
  return (
    <div className="depense-employe">
      <div className="split">
        <strong>{employe ? `${depense.employe} · ${depense.motif}` : depense.motif}</strong>
        <Montant valeur={depense.montant} />
      </div>
      <div className="split">
        <small>
          {formaterDate(depense.soumiseLe)} · {depense.categorie}
        </small>
        <Tag tone={ton} icon={icone}>
          {nom}
        </Tag>
      </div>
      {depense.recu ? (
        <a className="recu recu-lien" href={`/api/organisation/depenses/${encodeURIComponent(depense.id)}/recu`} target="_blank" rel="noopener">
          <Paperclip size={14} aria-hidden="true" /> Voir le reçu : {depense.recu}
        </a>
      ) : (
        <small className="recu">
          <Paperclip size={14} aria-hidden="true" /> Aucun reçu
        </small>
      )}
      {depense.motifRejet && <p className="motif-rejet">Motif du rejet : {depense.motifRejet}</p>}
    </div>
  );
}

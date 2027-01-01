import { Check, Clock3, Paperclip, X } from "lucide-react";
import { Tag } from "@/components/ui";
import { Montant } from "@/features/mon-argent/elements";
import { formaterDate } from "@/features/mon-argent/regles";
import type { DepenseEmploye } from "./types";

const STATUTS = {
  A_VALIDER: { nom: "À valider", ton: "gold", icone: Clock3 },
  APPROUVEE: { nom: "Approuvée", ton: "green", icone: Check },
  REJETEE: { nom: "Rejetée", ton: "red", icone: X }
} as const;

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
      {depense.motifRejet && <p className="error">Motif du rejet : {depense.motifRejet}</p>}
    </div>
  );
}

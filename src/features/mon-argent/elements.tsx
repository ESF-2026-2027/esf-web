"use client";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Check, Clock3, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { Alert, Bar, Button, ErrorNote, FieldSelect, Tag, type Ton } from "@/components/ui";
import { useDecider } from "./api";
import { decalerMois, etatBudget, formaterDate, formaterMois, formaterMontant, moisCourant, type NiveauBudget } from "./regles";
import { CATEGORIES, type Budget, type Categorie, type Depense, type Operation, type StatutDepense } from "./types";

export const Montant = ({ valeur, signe = false }: { valeur: number; signe?: boolean }) => (
  <b className="mono">
    {signe && valeur > 0 ? "+" : ""}
    {formaterMontant(valeur)}
  </b>
);

export function ChoixCategorie({ valeur, changer }: { valeur: Categorie; changer: (categorie: Categorie) => void }) {
  return (
    <FieldSelect label="Catégorie" value={valeur} onChange={e => changer(e.target.value as Categorie)}>
      {CATEGORIES.map(categorie => (
        <option key={categorie}>{categorie}</option>
      ))}
    </FieldSelect>
  );
}

/** Liste déroulante : `<input type="month">` n'a pas de sélecteur dans Firefox ni Safari sur ordinateur. */
export function ChoixMois({
  label,
  valeur,
  changer,
  tous = false,
  futurs = 0
}: {
  label: string;
  valeur: string;
  changer: (mois: string) => void;
  tous?: boolean;
  /** Nombre de mois à venir proposés. */
  futurs?: number;
}) {
  const courant = moisCourant();
  const mois = Array.from({ length: 12 + futurs }, (_, rang) => decalerMois(courant, futurs - rang));
  return (
    <FieldSelect label={label} value={valeur} onChange={e => changer(e.target.value)}>
      {tous && <option value="">Tous les mois</option>}
      {mois.map(m => (
        <option key={m} value={m}>
          {formaterMois(m)}
        </option>
      ))}
    </FieldSelect>
  );
}

const TYPES = {
  RECHARGE: { icone: ArrowDownLeft, ton: "green" },
  PAIEMENT: { icone: ArrowUpRight, ton: "blue" },
  AUTRE: { icone: ArrowLeftRight, ton: "blue" }
} as const;
const STATUTS_OPERATION = {
  CONFIRMEE: { nom: "Confirmée", ton: "green", icone: Check },
  EN_ATTENTE: { nom: "En attente", ton: "gold", icone: Clock3 },
  ECHOUEE: { nom: "Échouée", ton: "red", icone: X }
} as const;

export function ListeOperations({ operations }: { operations: Operation[] }) {
  return (
    <ul className="list">
      {operations.map(operation => {
        const { icone: Icone, ton } = TYPES[operation.type];
        const statut = STATUTS_OPERATION[operation.statut];
        return (
          <li className="row" key={operation.id}>
            <span className={`square tone-${ton}`}>
              <Icone size={19} aria-hidden="true" />
            </span>
            <div className="row-copy">
              <strong>{operation.libelle}</strong>
              <small>{formaterDate(operation.date)}</small>
            </div>
            <Tag tone={statut.ton} icon={statut.icone}>
              {statut.nom}
            </Tag>
            {operation.montant === null ? <small>Montant non communiqué</small> : <Montant valeur={operation.montant} signe />}
          </li>
        );
      })}
    </ul>
  );
}

const NIVEAUX: Record<NiveauBudget, { nom: string; ton: Ton; barre: "blue" | "gold" | "red" }> = {
  NORMAL: { nom: "Dans le budget", ton: "green", barre: "blue" },
  ALERTE: { nom: "À surveiller", ton: "gold", barre: "gold" },
  EPUISE: { nom: "Budget épuisé", ton: "red", barre: "red" },
  DEPASSE: { nom: "Budget dépassé", ton: "red", barre: "red" }
};

export function EtatDuBudget({ budget }: { budget: Budget }) {
  const { reste, pourcentage, niveau } = etatBudget(budget);
  const { nom, ton, barre } = NIVEAUX[niveau];
  return (
    <>
      <div className="split">
        <h3>{budget.categorie}</h3>
        <Tag tone={ton} icon={niveau === "NORMAL" ? Check : TriangleAlert}>
          {nom}
        </Tag>
      </div>
      <div>
        <Montant valeur={budget.depense} /> <small>sur {formaterMontant(budget.montant)}</small>
      </div>
      <Bar value={pourcentage} color={barre} label={`Budget ${budget.categorie}`} />
      <div className="split">
        <small>{pourcentage} % consommé</small>
        <small>
          {reste >= 0 ? "Reste" : "Dépassement"} : <Montant valeur={Math.abs(reste)} />
        </small>
      </div>
    </>
  );
}

/** UC-23 et UC-24 : avertit dès 80 %, à côté des dépenses qui viennent de changer le budget. */
export function AlertesBudget({ budgets, mois }: { budgets: Budget[]; mois: string }) {
  return budgets
    .filter(budget => !mois || budget.mois === mois)
    .map(budget => ({ budget, ...etatBudget(budget) }))
    .filter(({ niveau }) => niveau !== "NORMAL")
    .map(({ budget, niveau, reste, pourcentage }) => (
      <Alert
        key={budget.id}
        tone={niveau === "ALERTE" ? "warning" : "danger"}
        title={`Budget ${budget.categorie}, ${formaterMois(budget.mois)} :`}
      >
        {niveau === "DEPASSE"
          ? `dépassé de ${formaterMontant(-reste)}.`
          : niveau === "EPUISE"
            ? "épuisé."
            : `${pourcentage} % consommé, reste ${formaterMontant(reste)}.`}
      </Alert>
    ));
}

export const STATUTS_DEPENSE: Record<StatutDepense, { nom: string; ton: Ton }> = {
  PROPOSEE: { nom: "Proposée", ton: "gold" },
  ENREGISTREE: { nom: "Enregistrée", ton: "green" },
  JUSTIFIEE: { nom: "Justifiée", ton: "green" },
  REJETEE: { nom: "Rejetée", ton: "red" },
  PREVISIONNELLE: { nom: "Prévue", ton: "blue" }
};

/** Dépense proposée après un achat eShop : elle ne compte dans le budget qu'une fois confirmée. */
export function DepenseProposee({ depense }: { depense: Depense }) {
  const decider = useDecider();
  const connue = CATEGORIES.find(categorie => categorie === depense.categorie);
  const [categorie, setCategorie] = useState<Categorie>(connue ?? "Autre");
  const envoyer = (decision: "CONFIRMER" | "REJETER") =>
    decider.mutate({ id: depense.id, decision, ...(decision === "CONFIRMER" ? { categorie } : {}) });
  return (
    <li className="card stack">
      <div className="split">
        <div className="row-copy">
          <strong>{depense.libelle}</strong>
          <small>
            {formaterDate(depense.date)}
            {depense.numeroCommande && ` · Commande ${depense.numeroCommande}`}
          </small>
        </div>
        <Montant valeur={depense.montant} />
      </div>
      <ChoixCategorie valeur={categorie} changer={setCategorie} />
      {decider.error && <ErrorNote message={decider.error.message} />}
      <div className="actions">
        <Button disabled={decider.isPending} onClick={() => envoyer("CONFIRMER")}>
          <Check size={17} aria-hidden="true" /> Confirmer
        </Button>
        <Button variant="secondary" disabled={decider.isPending} onClick={() => envoyer("REJETER")}>
          <X size={17} aria-hidden="true" /> Rejeter
        </Button>
      </div>
    </li>
  );
}

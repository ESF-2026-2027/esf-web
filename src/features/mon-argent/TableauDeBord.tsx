"use client";
import { ReceiptText, TriangleAlert, Wallet } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Empty, ErrorNote, Heading, Loading } from "@/components/ui";
import { useBudgets, useDemo, useDepenses, usePorteMonnaie } from "./api";
import { useModeDemo } from "./Cadre";
import { DepenseProposee, EtatDuBudget } from "./elements";
import { etatBudget, formaterMois, formaterMontant, moisCourant, totalCompte } from "./regles";
import { Conseils } from "@/features/conseils/Conseils";

type Lecture = { error: Error | null; refetch: () => unknown };

/** Chaque bloc échoue seul : une panne du service des budgets ne cache pas le solde. */
function valeur(lecture: Lecture & { data?: unknown }, texte: () => ReactNode): ReactNode {
  if (lecture.data !== undefined) return texte();
  return lecture.error ? "Indisponible" : "…";
}

export function TableauDeBord() {
  const demo = useModeDemo();
  const porteMonnaie = usePorteMonnaie();
  const budgets = useBudgets();
  const depenses = useDepenses();
  const mois = moisCourant();

  const duMois = (budgets.data ?? []).filter(budget => budget.mois === mois);
  const aSurveiller = duMois
    .filter(budget => etatBudget(budget).niveau !== "NORMAL")
    .sort((a, b) => b.depense / b.montant - a.depense / a.montant);
  const proposees = (depenses.data ?? []).filter(depense => depense.statut === "PROPOSEE");
  const pannes = [porteMonnaie, budgets, depenses].filter(lecture => lecture.error);

  return (
    <>
      <Heading title="Tableau de bord" description={`Votre argent en ${formaterMois(mois)}`} />
      <div className="stack">
        {pannes.length > 0 && (
          <ErrorNote
            message={[...new Set(pannes.map(lecture => lecture.error?.message))].join(" ")}
            retry={() => pannes.forEach(lecture => lecture.refetch())}
          />
        )}
        <div className="metric-grid">
          <Link className="card metric" href="/mon-argent/porte-monnaie">
            <span className="metric-head">
              <span className="square tone-green">
                <Wallet size={19} aria-hidden="true" />
              </span>
              Solde
            </span>
            <strong className="metric-value">
              {valeur(porteMonnaie, () => formaterMontant(porteMonnaie.data?.solde ?? 0))}
            </strong>
            <small>Porte-monnaie SmartExpense</small>
          </Link>
          <Link className="card metric" href="/mon-argent/depenses">
            <span className="metric-head">
              <span className="square tone-blue">
                <ReceiptText size={19} aria-hidden="true" />
              </span>
              Dépenses du mois
            </span>
            <strong className="metric-value">
              {valeur(depenses, () => formaterMontant(totalCompte(depenses.data ?? [], mois)))}
            </strong>
            <small>Dépenses confirmées</small>
          </Link>
          <Link className="card metric" href="/mon-argent/budgets">
            <span className="metric-head">
              <span className="square tone-gold">
                <TriangleAlert size={19} aria-hidden="true" />
              </span>
              Budgets à surveiller
            </span>
            <strong className="metric-value">{valeur(budgets, () => `${aSurveiller.length} sur ${duMois.length}`)}</strong>
            <small>80 % du budget ou plus</small>
          </Link>
        </div>

        <Conseils />

        {proposees.length > 0 && (
          <section className="stack" aria-labelledby="a-confirmer">
            <h2 id="a-confirmer">Dépenses à confirmer</h2>
            <ul className="list stack">
              {proposees.map(depense => (
                <DepenseProposee key={depense.id} depense={depense} />
              ))}
            </ul>
          </section>
        )}

        <section className="card stack">
          <div className="split">
            <h2>Budgets proches de la limite</h2>
            <Link className="btn btn-text" href="/mon-argent/budgets">
              Voir les budgets
            </Link>
          </div>
          {budgets.isPending ? (
            <Loading />
          ) : aSurveiller.length ? (
            aSurveiller.map(budget => (
              <div className="stack" key={budget.id}>
                <EtatDuBudget budget={budget} />
              </div>
            ))
          ) : (
            budgets.data && (
              <Empty text={duMois.length ? "Aucun budget n'atteint 80 %." : "Aucun budget ce mois-ci."} />
            )
          )}
        </section>
        {demo && <OutilsDemo />}
      </div>
    </>
  );
}

function OutilsDemo() {
  const action = useDemo();
  return (
    <section className="card stack" aria-label="Outils de démonstration">
      <h2>Démonstration</h2>
      <p>L&apos;achat de 15 000 FCFA remplace le paiement eShop tant qu&apos;il n&apos;est pas branché.</p>
      <div className="actions">
        <Button variant="secondary" disabled={action.isPending} onClick={() => action.mutate("SIMULER_ACHAT")}>
          Simuler un achat de 15 000 FCFA
        </Button>
        <Button variant="secondary" disabled={action.isPending} onClick={() => action.mutate("REINITIALISER")}>
          Remettre à zéro
        </Button>
      </div>
      {action.error && <ErrorNote message={action.error.message} />}
      {action.data && (
        <p className="note success" role="status">
          {action.data.message}
        </p>
      )}
    </section>
  );
}

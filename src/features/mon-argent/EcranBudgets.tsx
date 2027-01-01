"use client";
import { useState, type FormEvent } from "react";
import { Button, Empty, ErrorNote, Field, Heading, Loading } from "@/components/ui";
import { useBudgets, useCreerBudget, useModifierBudget } from "./api";
import { ChoixCategorie, ChoixMois, EtatDuBudget } from "./elements";
import { formaterMois, lireMontant, moisCourant } from "./regles";
import { CATEGORIES, type Budget, type Categorie } from "./types";

const MONTANT_INVALIDE = "Indiquez un montant entier, supérieur à 0 FCFA.";

export function EcranBudgets() {
  const budgets = useBudgets();
  const [mois, setMois] = useState(moisCourant);
  const liste = (budgets.data ?? []).filter(budget => budget.mois === mois);
  return (
    <>
      <Heading title="Budgets" description="Une enveloppe par catégorie et par mois. Un budget dépassé avertit, sans bloquer un achat." />
      <div className="detail-grid">
        <section className="stack" aria-label="Budgets du mois">
          <div className="card">
            <ChoixMois label="Mois affiché" valeur={mois} changer={setMois} futurs={6} />
          </div>
          {budgets.error && <ErrorNote message={budgets.error.message} retry={() => budgets.refetch()} />}
          {budgets.isPending ? (
            <div className="card">
              <Loading />
            </div>
          ) : liste.length ? (
            liste.map(budget => <CarteBudget key={budget.id} budget={budget} />)
          ) : (
            !budgets.error && (
              <div className="card">
                <Empty text={`Aucun budget pour ${formaterMois(mois)}. Créez votre première enveloppe.`} />
              </div>
            )
          )}
        </section>
        <CreationBudget key={mois} mois={mois} suivre={setMois} />
      </div>
    </>
  );
}

function CarteBudget({ budget }: { budget: Budget }) {
  const modifier = useModifierBudget();
  const [saisie, setSaisie] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const montant = lireMontant(saisie ?? "");
    if (montant === null) return setErreur(MONTANT_INVALIDE);
    setErreur("");
    modifier.mutate({ id: budget.id, montant }, { onSuccess: () => setSaisie(null) });
  }

  return (
    <article className="card stack">
      <EtatDuBudget budget={budget} />
      {saisie === null ? (
        <Button variant="secondary" onClick={() => setSaisie(String(budget.montant))}>
          Modifier le montant
        </Button>
      ) : (
        <form className="stack" noValidate onSubmit={soumettre}>
          <Field label="Nouveau montant (FCFA)">
            <input autoFocus inputMode="numeric" value={saisie} onChange={e => setSaisie(e.target.value)} aria-invalid={!!erreur} />
          </Field>
          {(erreur || modifier.error) && <ErrorNote message={erreur || modifier.error?.message || ""} />}
          <div className="actions">
            <Button type="submit" disabled={modifier.isPending}>
              Enregistrer
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setSaisie(null);
                setErreur("");
                modifier.reset();
              }}
            >
              Annuler
            </Button>
          </div>
        </form>
      )}
    </article>
  );
}

function CreationBudget({ mois: moisInitial, suivre }: { mois: string; suivre: (mois: string) => void }) {
  const creer = useCreerBudget();
  const [categorie, setCategorie] = useState<Categorie>(CATEGORIES[0]);
  const [mois, setMois] = useState(moisInitial);
  const [montant, setMontant] = useState("");
  const [erreur, setErreur] = useState("");

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const valeur = lireMontant(montant);
    if (valeur === null) return setErreur(MONTANT_INVALIDE);
    setErreur("");
    creer.mutate(
      { categorie, mois, montant: valeur },
      {
        onSuccess: () => {
          setMontant("");
          suivre(mois);
        }
      }
    );
  }

  return (
    <form className="card stack" noValidate onSubmit={soumettre}>
      <h2>Créer un budget</h2>
      <ChoixCategorie valeur={categorie} changer={setCategorie} />
      <ChoixMois label="Mois" valeur={mois} changer={setMois} futurs={6} />
      <Field label="Montant (FCFA)">
        <input inputMode="numeric" autoComplete="off" placeholder="18 000" value={montant} onChange={e => setMontant(e.target.value)} />
      </Field>
      {(erreur || creer.error) && <ErrorNote message={erreur || creer.error?.message || ""} />}
      <Button type="submit" disabled={creer.isPending}>
        {creer.isPending ? "Enregistrement…" : "Enregistrer le budget"}
      </Button>
    </form>
  );
}

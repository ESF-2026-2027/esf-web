"use client";
import { useState, type FormEvent } from "react";
import { Alert, Button, Card, Empty, ErrorNote, Field, Heading, Loading } from "@/components/ui";
import { useBudgets, useCreerBudget, useModifierBudget } from "./api";
import { ChoixCategorie, ChoixMois, EtatDuBudget } from "./elements";
import { formaterMois, formaterMontant, lireMontant, moisCourant } from "./regles";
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
          <Card>
            <ChoixMois label="Mois affiché" valeur={mois} changer={setMois} futurs={6} />
          </Card>
          {budgets.error && <ErrorNote message={budgets.error.message} retry={() => budgets.refetch()} />}
          {budgets.isPending ? (
            <Card>
              <Loading />
            </Card>
          ) : liste.length ? (
            liste.map(budget => <CarteBudget key={budget.id} budget={budget} />)
          ) : (
            !budgets.error && (
              <Card>
                <Empty text={`Aucun budget pour ${formaterMois(mois)}. Créez votre première enveloppe.`} />
              </Card>
            )
          )}
        </section>
        <CreationBudget key={mois} budgets={budgets.data ?? []} mois={mois} suivre={setMois} />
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
          <Field
            label="Nouveau montant (FCFA)"
            autoFocus
            inputMode="numeric"
            value={saisie}
            onChange={e => setSaisie(e.target.value)}
            error={erreur}
          />
          {modifier.error && <ErrorNote message={modifier.error.message} />}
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

type Creation = { budgets: Budget[]; mois: string; suivre: (mois: string) => void };

/** UC-28 : si le budget existe déjà, on propose de le modifier au lieu de refuser. */
function CreationBudget({ budgets, mois: moisInitial, suivre }: Creation) {
  const creer = useCreerBudget();
  const modifier = useModifierBudget();
  const [categorie, setCategorie] = useState<Categorie>(CATEGORIES[0]);
  const [mois, setMois] = useState(moisInitial);
  const [montant, setMontant] = useState("");
  const [erreur, setErreur] = useState("");
  // Saisie pour laquelle la modification est proposée : la changer retire la proposition.
  const [proposee, setProposee] = useState("");
  const saisie = [categorie, mois, montant].join("|");
  const valeur = lireMontant(montant);
  const existant = budgets.find(budget => budget.categorie === categorie && budget.mois === mois);

  const terminer = () => {
    setMontant("");
    suivre(mois);
  };

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    if (valeur === null) return setErreur(MONTANT_INVALIDE);
    setErreur("");
    if (existant) return setProposee(saisie);
    creer.mutate({ categorie, mois, montant: valeur }, { onSuccess: terminer });
  }

  const remplacement = proposee === saisie && existant && valeur !== null ? { existant, valeur } : null;
  const echec = creer.error ?? modifier.error;

  return (
    <Card className="stack" heading="Créer un budget">
      <form className="stack" noValidate onSubmit={soumettre}>
        <ChoixCategorie valeur={categorie} changer={setCategorie} />
        <ChoixMois label="Mois" valeur={mois} changer={setMois} futurs={6} />
        <Field
          label="Montant (FCFA)"
          inputMode="numeric"
          autoComplete="off"
          placeholder="18 000"
          value={montant}
          onChange={e => setMontant(e.target.value)}
          error={erreur}
        />
        {remplacement && (
          <Alert tone="warning">
            <div className="stack">
              <p>
                Un budget de {formaterMontant(remplacement.existant.montant)} existe déjà pour {categorie} en{" "}
                {formaterMois(mois)}. Voulez-vous le modifier ?
              </p>
              <div className="actions">
                <Button
                  disabled={modifier.isPending}
                  onClick={() =>
                    modifier.mutate(
                      { id: remplacement.existant.id, montant: remplacement.valeur },
                      { onSuccess: terminer }
                    )
                  }
                >
                  Passer à {formaterMontant(remplacement.valeur)}
                </Button>
                <Button variant="secondary" onClick={() => setProposee("")}>
                  Garder l&apos;ancien
                </Button>
              </div>
            </div>
          </Alert>
        )}
        {echec && <ErrorNote message={echec.message} />}
        <Button type="submit" disabled={creer.isPending || remplacement !== null}>
          {creer.isPending ? "Enregistrement…" : "Enregistrer le budget"}
        </Button>
      </form>
    </Card>
  );
}

"use client";
import { useState, type FormEvent } from "react";
import { Alert, Button, Card, Empty, ErrorNote, Field, FieldSelect, Heading, Loading, Tag } from "@/components/ui";
import { useBudgets, useCreerDepense, useDepenses } from "./api";
import { AlertesBudget, ChoixCategorie, ChoixMois, DepenseProposee, Montant, STATUTS_DEPENSE } from "./elements";
import {
  aujourdhui,
  dateValide,
  doublonProbable,
  filtrerDepenses,
  formaterDate,
  lireMontant,
  moisCourant,
  totalCompte,
  formaterMontant,
  totauxParCategorie
} from "./regles";
import { CATEGORIES, type Categorie, type Depense } from "./types";

/** UC-23 et UC-25 : saisir et consulter ses dépenses, décider des dépenses proposées. */
export function EcranDepenses() {
  const depenses = useDepenses();
  const [mois, setMois] = useState(moisCourant);
  const [categorie, setCategorie] = useState("");
  const [source, setSource] = useState("");
  const [texte, setTexte] = useState("");
  const budgets = useBudgets();
  const proposees = (depenses.data ?? []).filter(depense => depense.statut === "PROPOSEE");
  const liste = filtrerDepenses(depenses.data ?? [], { mois, categorie, source, texte })
    .filter(depense => depense.statut !== "PROPOSEE")
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <Heading title="Dépenses" description="Saisissez vos dépenses et vérifiez celles de vos achats eShop." />
      <div className="detail-grid">
        <div className="stack">
          {depenses.error && <ErrorNote message={depenses.error.message} retry={() => depenses.refetch()} />}
          <AlertesBudget budgets={budgets.data ?? []} mois={mois} />
          {proposees.length > 0 && (
            <section className="stack" aria-labelledby="a-confirmer">
              <h2 id="a-confirmer">À confirmer ({proposees.length})</h2>
              <ul className="list stack">
                {proposees.map(depense => (
                  <DepenseProposee key={depense.id} depense={depense} />
                ))}
              </ul>
            </section>
          )}
          <Card className="stack" heading="Mes dépenses">
            <div className="filters">
              <ChoixMois label="Mois" valeur={mois} changer={setMois} tous />
              <FieldSelect label="Catégorie" value={categorie} onChange={e => setCategorie(e.target.value)}>
                <option value="">Toutes</option>
                {CATEGORIES.map(nom => (
                  <option key={nom}>{nom}</option>
                ))}
              </FieldSelect>
              <FieldSelect label="Source" value={source} onChange={e => setSource(e.target.value)}>
                <option value="">Toutes</option>
                <option value="ESHOP">Achat eShop</option>
                <option value="MANUELLE">Saisie manuelle</option>
              </FieldSelect>
              <Field label="Rechercher" type="search" value={texte} onChange={e => setTexte(e.target.value)} />
            </div>
            {depenses.isPending ? (
              <Loading />
            ) : liste.length ? (
              <>
                <div className="split">
                  <span>Total compté dans vos budgets</span>
                  <Montant valeur={totalCompte(liste)} />
                </div>
                <div className="actions">
                  {totauxParCategorie(liste).map(([nom, total]) => (
                    <Tag key={nom}>
                      {nom} · {formaterMontant(total)}
                    </Tag>
                  ))}
                </div>
                <ul className="list">
                  {liste.map(depense => (
                    <li className="row" key={depense.id}>
                      <div className="row-copy">
                        <strong>{depense.libelle}</strong>
                        <small>
                          {formaterDate(depense.date)} · {depense.categorie} · {depense.source === "ESHOP" ? "Achat eShop" : "Saisie manuelle"}
                        </small>
                      </div>
                      <Tag tone={STATUTS_DEPENSE[depense.statut].ton}>{STATUTS_DEPENSE[depense.statut].nom}</Tag>
                      <Montant valeur={depense.montant} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              !depenses.error && <Empty text="Aucune dépense pour ces filtres." />
            )}
          </Card>
        </div>
        <SaisieDepense depenses={depenses.data ?? []} suivre={nouveau => mois && setMois(nouveau)} />
      </div>
    </>
  );
}

type Champ = "libelle" | "montant" | "date";

/** UC-23 : saisie, avec un avertissement si la dépense semble déjà enregistrée. */
function SaisieDepense({ depenses, suivre }: { depenses: Depense[]; suivre: (mois: string) => void }) {
  const creer = useCreerDepense();
  const [libelle, setLibelle] = useState("");
  const [montant, setMontant] = useState("");
  const [categorie, setCategorie] = useState<Categorie>(CATEGORIES[0]);
  const [date, setDate] = useState(() => aujourdhui());
  const [erreurs, setErreurs] = useState<Partial<Record<Champ, string>>>({});
  // Saisie signalée comme doublon : la changer retire l'avertissement.
  const [signalee, setSignalee] = useState("");
  const saisie = [libelle, montant, categorie, date].join("|");
  const valeur = lireMontant(montant);
  const doublon = valeur === null ? undefined : doublonProbable(depenses, { montant: valeur, date });
  const avertir = signalee === saisie && doublon !== undefined;

  function enregistrer() {
    if (valeur === null) return;
    creer.mutate(
      { libelle: libelle.trim(), categorie, montant: valeur, date },
      {
        onSuccess: () => {
          setLibelle("");
          setMontant("");
          suivre(date.slice(0, 7));
        }
      }
    );
  }

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const trouvees: Partial<Record<Champ, string>> = {};
    if (libelle.trim().length < 2) trouvees.libelle = "Indiquez un libellé.";
    if (valeur === null) trouvees.montant = "Indiquez un montant entier, supérieur à 0 FCFA.";
    if (!dateValide(date) || date > aujourdhui()) trouvees.date = "Choisissez une date qui n'est pas dans le futur.";
    setErreurs(trouvees);
    if (Object.keys(trouvees).length) return;
    if (doublon) return setSignalee(saisie);
    enregistrer();
  }

  return (
    <Card className="stack" heading="Ajouter une dépense">
      <form className="stack" noValidate onSubmit={soumettre}>
        <Field
          label="Libellé"
          value={libelle}
          maxLength={120}
          onChange={e => setLibelle(e.target.value)}
          error={erreurs.libelle}
        />
        <Field
          label="Montant (FCFA)"
          inputMode="numeric"
          autoComplete="off"
          value={montant}
          onChange={e => setMontant(e.target.value)}
          error={erreurs.montant}
        />
        <ChoixCategorie valeur={categorie} changer={setCategorie} />
        <Field
          label="Date"
          type="date"
          max={aujourdhui()}
          value={date}
          onChange={e => setDate(e.target.value)}
          error={erreurs.date}
        />
        {avertir && (
          <Alert tone="warning">
            <div className="stack">
              <p>
                « {doublon.libelle} » a le même montant et la même date. Est-ce une autre dépense ?
              </p>
              <div className="actions">
                <Button disabled={creer.isPending} onClick={enregistrer}>
                  Enregistrer quand même
                </Button>
                <Button variant="secondary" onClick={() => setSignalee("")}>
                  Annuler
                </Button>
              </div>
            </div>
          </Alert>
        )}
        {creer.error && <ErrorNote message={creer.error.message} />}
        {creer.isSuccess && !avertir && !Object.keys(erreurs).length && <Alert tone="success">Dépense enregistrée.</Alert>}
        <Button type="submit" disabled={creer.isPending || avertir}>
          {creer.isPending ? "Enregistrement…" : "Enregistrer la dépense"}
        </Button>
      </form>
    </Card>
  );
}

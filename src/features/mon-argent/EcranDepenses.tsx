"use client";
import { useState, type FormEvent } from "react";
import { Button, Empty, ErrorNote, Field, Heading, Loading, Tag } from "@/components/ui";
import { useCreerDepense, useDepenses } from "./api";
import { ChoixCategorie, ChoixMois, DepenseProposee, Montant, STATUTS_DEPENSE } from "./elements";
import { aujourdhui, dateValide, formaterDate, lireMontant, moisCourant, totalCompte } from "./regles";
import { CATEGORIES, type Categorie } from "./types";

/** UC-23 et UC-25 : saisir et consulter ses dépenses, décider des dépenses proposées. */
export function EcranDepenses() {
  const depenses = useDepenses();
  const [mois, setMois] = useState(moisCourant);
  const [categorie, setCategorie] = useState("");
  const proposees = (depenses.data ?? []).filter(depense => depense.statut === "PROPOSEE");
  const liste = (depenses.data ?? [])
    .filter(d => d.statut !== "PROPOSEE" && (!mois || d.date.startsWith(mois)) && (!categorie || d.categorie === categorie))
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <Heading title="Dépenses" description="Saisissez vos dépenses et vérifiez celles de vos achats eShop." />
      <div className="detail-grid">
        <div className="stack">
          {depenses.error && <ErrorNote message={depenses.error.message} retry={() => depenses.refetch()} />}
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
          <section className="card stack">
            <h2>Mes dépenses</h2>
            <div className="filters">
              <ChoixMois label="Mois" valeur={mois} changer={setMois} tous />
              <Field label="Catégorie">
                <select value={categorie} onChange={e => setCategorie(e.target.value)}>
                  <option value="">Toutes</option>
                  {CATEGORIES.map(nom => (
                    <option key={nom}>{nom}</option>
                  ))}
                </select>
              </Field>
            </div>
            {depenses.isPending ? (
              <Loading />
            ) : liste.length ? (
              <>
                <div className="split">
                  <span>Total compté dans vos budgets</span>
                  <Montant valeur={totalCompte(liste)} />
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
          </section>
        </div>
        <SaisieDepense />
      </div>
    </>
  );
}

function SaisieDepense() {
  const creer = useCreerDepense();
  const [libelle, setLibelle] = useState("");
  const [montant, setMontant] = useState("");
  const [categorie, setCategorie] = useState<Categorie>(CATEGORIES[0]);
  const [date, setDate] = useState(() => aujourdhui());
  const [erreur, setErreur] = useState("");

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const valeur = lireMontant(montant);
    if (libelle.trim().length < 2) return setErreur("Indiquez un libellé.");
    if (valeur === null) return setErreur("Indiquez un montant entier, supérieur à 0 FCFA.");
    if (!dateValide(date) || date > aujourdhui()) return setErreur("Choisissez une date qui n'est pas dans le futur.");
    setErreur("");
    creer.mutate(
      { libelle: libelle.trim(), categorie, montant: valeur, date },
      {
        onSuccess: () => {
          setLibelle("");
          setMontant("");
        }
      }
    );
  }

  return (
    <form className="card stack" noValidate onSubmit={soumettre}>
      <h2>Ajouter une dépense</h2>
      <Field label="Libellé">
        <input value={libelle} maxLength={120} onChange={e => setLibelle(e.target.value)} />
      </Field>
      <Field label="Montant (FCFA)">
        <input inputMode="numeric" autoComplete="off" value={montant} onChange={e => setMontant(e.target.value)} />
      </Field>
      <ChoixCategorie valeur={categorie} changer={setCategorie} />
      <Field label="Date">
        <input type="date" max={aujourdhui()} value={date} onChange={e => setDate(e.target.value)} />
      </Field>
      {(erreur || creer.error) && <ErrorNote message={erreur || creer.error?.message || ""} />}
      {creer.isSuccess && !erreur && (
        <p className="note success" role="status">
          Dépense enregistrée.
        </p>
      )}
      <Button type="submit" disabled={creer.isPending}>
        {creer.isPending ? "Enregistrement…" : "Enregistrer la dépense"}
      </Button>
    </form>
  );
}

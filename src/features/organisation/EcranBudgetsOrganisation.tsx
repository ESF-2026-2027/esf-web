"use client";
import { Check, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bar, Button, Empty, ErrorNote, Heading, Tag } from "@/components/ui";
import { ChoixCategorie, ChoixMois, Montant, NIVEAUX } from "@/features/mon-argent/elements";
import { etatBudget, formaterMois, formaterMontant, lireMontant, moisCourant } from "@/features/mon-argent/regles";
import { CATEGORIES, type Categorie } from "@/features/mon-argent/types";
import { envoyer } from "./api";
import { Champ, Reussite, ResumeDepense } from "./elements";
import { suivreBudget, suivreCategorie } from "./regles";
import type { BudgetOrganisation, DepenseEmploye } from "./types";
import { useEnvoi } from "./useEnvoi";

const MONTANT_INVALIDE = "Indiquez un montant entier, supérieur à 0 FCFA.";

type Props = { espace: { id: string; nom: string }; budgets: BudgetOrganisation[]; depenses: DepenseEmploye[] };

/** Le responsable crée une enveloppe par catégorie et par mois, puis suit ce qu'il en reste. */
export function EcranBudgetsOrganisation({ espace, budgets, depenses }: Props) {
  const router = useRouter();
  const [mois, setMois] = useState(moisCourant);
  const [message, setMessage] = useState("");
  const liste = budgets.filter(budget => budget.mois === mois);
  const horsBudget = CATEGORIES.filter(categorie => !liste.some(budget => budget.categorie === categorie))
    .map(categorie => ({ categorie, ...suivreCategorie(depenses, categorie, mois) }))
    .filter(suivi => suivi.depenses.length > 0);

  function terminer(budget: BudgetOrganisation, action: string) {
    setMessage(`Budget ${budget.categorie} de ${formaterMois(budget.mois)} ${action} : ${formaterMontant(budget.montant)}.`);
    setMois(budget.mois);
    router.refresh();
  }

  return (
    <>
      <Heading
        title="Budgets de l’organisation"
        description={`Une enveloppe par catégorie et par mois pour ${espace.nom}. Un dépassement avertit, sans bloquer.`}
      />
      <div className="detail-grid">
        <section className="stack" aria-label="Budgets du mois">
          {message && <Reussite>{message}</Reussite>}
          <div className="card">
            <ChoixMois
              label="Mois affiché"
              valeur={mois}
              changer={choisi => {
                setMois(choisi);
                setMessage("");
              }}
              futurs={6}
            />
          </div>
          {liste.map(budget => (
            <CarteBudget key={budget.id} budget={budget} depenses={depenses} terminer={modifie => terminer(modifie, "modifié")} />
          ))}
          {!liste.length && (
            <div className="card">
              <Empty text={`Aucun budget pour ${formaterMois(mois)}.`} />
            </div>
          )}
          {horsBudget.length > 0 && (
            <section className="card stack" aria-labelledby="hors-budget">
              <h2 id="hors-budget">Dépenses sans budget</h2>
              <p>Ces catégories ont des dépenses ce mois-ci, mais aucune enveloppe.</p>
              <ul className="list">
                {horsBudget.map(({ categorie, realise, engage }) => (
                  <li className="row split" key={categorie}>
                    <strong>{categorie}</strong>
                    <small>
                      Réalisé : <Montant valeur={realise} /> · Engagé : <Montant valeur={engage} />
                    </small>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </section>
        <Creation key={mois} espace={espace.id} moisInitial={mois} terminer={cree => terminer(cree, "créé")} />
      </div>
    </>
  );
}

function CarteBudget({
  budget,
  depenses,
  terminer
}: {
  budget: BudgetOrganisation;
  depenses: DepenseEmploye[];
  terminer: (budget: BudgetOrganisation) => void;
}) {
  const suivi = suivreBudget(budget, depenses);
  const { pourcentage, niveau } = etatBudget({ montant: budget.montant, depense: suivi.realise });
  const { nom, ton, barre } = NIVEAUX[niveau];
  return (
    <article className="card stack" aria-label={`Budget ${budget.categorie}`}>
      <div className="split">
        <h2>{budget.categorie}</h2>
        <Tag tone={ton} icon={niveau === "NORMAL" ? Check : TriangleAlert}>
          {nom}
        </Tag>
      </div>
      <div>
        <Bar value={pourcentage} color={barre} label={`Budget ${budget.categorie}`} />
        <small>{pourcentage} % réalisé</small>
      </div>
      <dl className="chiffres">
        <Chiffre nom="Alloué" valeur={budget.montant} />
        <Chiffre nom="Réalisé" aide="dépenses approuvées" valeur={suivi.realise} />
        <Chiffre nom="Engagé" aide="dépenses à valider" valeur={suivi.engage} />
        <Chiffre nom="Disponible" aide="alloué − réalisé" valeur={suivi.disponible} />
        <Chiffre nom="Reste à engager" aide="disponible − engagé" valeur={suivi.resteAEngager} />
      </dl>
      {suivi.engage > 0 && suivi.resteAEngager < 0 && (
        <p className="note">
          Si toutes les dépenses à valider sont approuvées, ce budget sera dépassé de {formaterMontant(-suivi.resteAEngager)}.
        </p>
      )}
      {suivi.depenses.length > 0 && (
        <details>
          <summary>Voir les dépenses ({suivi.depenses.length})</summary>
          <ul className="list">
            {suivi.depenses.map(depense => (
              <li className="row ligne-depense" key={depense.id}>
                <ResumeDepense depense={depense} employe />
              </li>
            ))}
          </ul>
        </details>
      )}
      <Modification budget={budget} terminer={terminer} />
    </article>
  );
}

const Chiffre = ({ nom, aide, valeur }: { nom: string; aide?: string; valeur: number }) => (
  <div>
    <dt>
      {nom} {aide && <small>({aide})</small>}
    </dt>
    <dd>
      <Montant valeur={valeur} />
    </dd>
  </div>
);

function Modification({ budget, terminer }: { budget: BudgetOrganisation; terminer: (budget: BudgetOrganisation) => void }) {
  const [saisie, setSaisie] = useState<string | null>(null);
  const { envoi, erreur, setErreur, lancer } = useEnvoi();

  if (saisie === null) {
    return (
      <Button variant="secondary" onClick={() => setSaisie(String(budget.montant))} aria-label={`Modifier le montant : ${budget.categorie}`}>
        Modifier le montant
      </Button>
    );
  }

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const montant = lireMontant(saisie ?? "");
    if (montant === null) return setErreur(MONTANT_INVALIDE);
    void lancer(async () => {
      terminer(await envoyer<BudgetOrganisation>(`/budgets/${encodeURIComponent(budget.id)}`, { montant }, "PATCH"));
      setSaisie(null);
    });
  }

  return (
    <form className="stack" noValidate onSubmit={soumettre}>
      <Champ label="Nouveau montant (FCFA)">
        <input autoFocus inputMode="numeric" autoComplete="off" value={saisie} onChange={e => setSaisie(e.target.value)} aria-invalid={erreur !== ""} />
      </Champ>
      {erreur && <ErrorNote message={erreur} />}
      <div className="actions">
        <Button type="submit" disabled={envoi}>
          Enregistrer
        </Button>
        <Button
          variant="secondary"
          disabled={envoi}
          onClick={() => {
            setSaisie(null);
            setErreur("");
          }}
        >
          Annuler
        </Button>
      </div>
    </form>
  );
}

function Creation({
  espace,
  moisInitial,
  terminer
}: {
  espace: string;
  moisInitial: string;
  terminer: (budget: BudgetOrganisation) => void;
}) {
  const [categorie, setCategorie] = useState<Categorie>(CATEGORIES[0]);
  const [mois, setMois] = useState(moisInitial);
  const [montant, setMontant] = useState("");
  const { envoi, erreur, setErreur, lancer } = useEnvoi();

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const valeur = lireMontant(montant);
    if (valeur === null) return setErreur(MONTANT_INVALIDE);
    void lancer(async () => {
      terminer(await envoyer<BudgetOrganisation>("/budgets", { espace, categorie, mois, montant: valeur }));
      setMontant("");
    });
  }

  return (
    <form className="card stack" noValidate onSubmit={soumettre}>
      <h2>Créer un budget</h2>
      <ChoixCategorie valeur={categorie} changer={setCategorie} />
      <ChoixMois label="Mois" valeur={mois} changer={setMois} futurs={6} />
      <Champ label="Montant (FCFA)">
        <input
          inputMode="numeric"
          autoComplete="off"
          placeholder="50 000"
          value={montant}
          onChange={e => setMontant(e.target.value)}
          aria-invalid={erreur === MONTANT_INVALIDE}
        />
      </Champ>
      {erreur && <ErrorNote message={erreur} />}
      <Button type="submit" disabled={envoi}>
        {envoi ? "Enregistrement…" : "Enregistrer le budget"}
      </Button>
    </form>
  );
}

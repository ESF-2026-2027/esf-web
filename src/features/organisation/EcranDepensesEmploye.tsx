"use client";
import { Check, Clock3, Paperclip, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button, Empty, ErrorNote, Field, Heading, Tag } from "@/components/ui";
import { ChoixCategorie, Montant } from "@/features/mon-argent/elements";
import { formaterDate, formaterMontant, lireMontant } from "@/features/mon-argent/regles";
import type { Categorie } from "@/features/mon-argent/types";
import { FORMATS_RECU, refusRecu } from "./recu";
import type { DepenseEmploye } from "./types";

const STATUTS = {
  A_VALIDER: { nom: "À valider", ton: "gold", icone: Clock3 },
  APPROUVEE: { nom: "Approuvée", ton: "green", icone: Check },
  REJETEE: { nom: "Rejetée", ton: "red", icone: X }
} as const;

type Props = { espace: { id: string; nom: string }; depenses: DepenseEmploye[] };

/** Un employé soumet une dépense avec son reçu, puis lit la décision et son motif. */
export function EcranDepensesEmploye({ espace, depenses }: Props) {
  const router = useRouter();
  const [envoyee, setEnvoyee] = useState<DepenseEmploye | null>(null);
  return (
    <>
      <Heading title="Mes dépenses" description={`Dépenses avancées pour ${espace.nom}, à faire valider par votre responsable.`} />
      <div className="detail-grid">
        <div className="stack">
          {envoyee && (
            <p className="note success" role="status">
              <Check size={18} aria-hidden="true" />
              Dépense de {formaterMontant(envoyee.montant)} envoyée au responsable.
            </p>
          )}
          {/* La clé vide le formulaire, fichier compris, une fois la dépense enregistrée. */}
          <Saisie
            key={envoyee?.id ?? "premiere"}
            espace={espace.id}
            terminer={depense => {
              setEnvoyee(depense);
              router.refresh();
            }}
          />
        </div>
        <section className="card stack" aria-labelledby="mes-depenses">
          <h2 id="mes-depenses">Dépenses soumises</h2>
          {depenses.length ? (
            <ul className="list">
              {depenses.map(depense => (
                <Ligne key={depense.id} depense={depense} />
              ))}
            </ul>
          ) : (
            <Empty text="Aucune dépense soumise pour le moment." />
          )}
        </section>
      </div>
    </>
  );
}

function Ligne({ depense }: { depense: DepenseEmploye }) {
  const { nom, ton, icone } = STATUTS[depense.statut];
  return (
    <li className="row depense-employe">
      <div className="split">
        <strong>{depense.motif}</strong>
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
      <small className="recu">
        <Paperclip size={14} aria-hidden="true" /> {depense.recu ?? "Aucun reçu"}
      </small>
      {depense.motifRejet && <p className="error">Motif du rejet : {depense.motifRejet}</p>}
    </li>
  );
}

function Saisie({ espace, terminer }: { espace: string; terminer: (depense: DepenseEmploye) => void }) {
  const [montant, setMontant] = useState("");
  const [categorie, setCategorie] = useState<Categorie>("Transport");
  const [motif, setMotif] = useState("");
  const [recu, setRecu] = useState<File | null>(null);
  const [erreur, setErreur] = useState<{ champ?: "montant" | "motif" | "recu"; message: string } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  // Verrou immédiat : deux clics peuvent arriver avant que React ne désactive le bouton.
  const verrou = useRef(false);

  async function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    if (verrou.current) return;
    if (lireMontant(montant) === null) {
      return setErreur({ champ: "montant", message: "Indiquez un montant entier, supérieur à 0 FCFA." });
    }
    if (motif.trim().length < 2) return setErreur({ champ: "motif", message: "Indiquez le motif de la dépense." });
    const refus = recu && refusRecu(recu);
    if (refus) return setErreur({ champ: "recu", message: refus });

    const formulaire = new FormData();
    formulaire.set("espace", espace);
    formulaire.set("montant", montant);
    formulaire.set("categorie", categorie);
    formulaire.set("motif", motif);
    if (recu) formulaire.set("recu", recu);

    verrou.current = true;
    setEnvoi(true);
    setErreur(null);
    try {
      const reponse = await fetch("/api/organisation/depenses", { method: "POST", body: formulaire });
      const donnees = await reponse.json().catch(() => null);
      if (reponse.ok && donnees) return terminer(donnees as DepenseEmploye);
      setErreur({ message: donnees?.message ?? "Une erreur est survenue. Réessayez." });
    } catch {
      setErreur({ message: "Connexion impossible. Vérifiez votre réseau, puis réessayez." });
    } finally {
      verrou.current = false;
      setEnvoi(false);
    }
  }

  return (
    <form className="card stack" noValidate onSubmit={soumettre}>
      <h2>Saisir une dépense</h2>
      <Field label="Montant (FCFA)">
        <input
          inputMode="numeric"
          autoComplete="off"
          placeholder="6 500"
          value={montant}
          onChange={e => setMontant(e.target.value)}
          aria-invalid={erreur?.champ === "montant"}
        />
      </Field>
      <ChoixCategorie valeur={categorie} changer={setCategorie} />
      <Field label="Motif de la dépense">
        <input
          maxLength={200}
          placeholder="Taxi pour un rendez-vous client"
          value={motif}
          onChange={e => setMotif(e.target.value)}
          aria-invalid={erreur?.champ === "motif"}
        />
      </Field>
      <Field label="Photo du reçu" hint="PDF, PNG ou JPG, 5 Mo maximum.">
        <input
          type="file"
          accept={FORMATS_RECU}
          onChange={e => {
            const fichier = e.target.files?.[0] ?? null;
            const refus = fichier && refusRecu(fichier);
            setRecu(fichier);
            setErreur(refus ? { champ: "recu", message: refus } : null);
          }}
          aria-invalid={erreur?.champ === "recu"}
        />
      </Field>
      {erreur && <ErrorNote message={erreur.message} />}
      <Button type="submit" disabled={envoi}>
        {envoi ? "Envoi…" : "Soumettre"}
      </Button>
    </form>
  );
}

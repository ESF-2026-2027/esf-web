"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button, Empty, ErrorNote, Field, Heading } from "@/components/ui";
import { ChoixCategorie } from "@/features/mon-argent/elements";
import { formaterMontant, lireMontant } from "@/features/mon-argent/regles";
import type { Categorie } from "@/features/mon-argent/types";
import { envoyer, messageDe } from "./api";
import { ResumeDepense } from "./elements";
import { FORMATS_RECU, refusRecu } from "./recu";
import type { DepenseEmploye } from "./types";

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
                <li className="row ligne-depense" key={depense.id}>
                  <ResumeDepense depense={depense} />
                </li>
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
      terminer(await envoyer<DepenseEmploye>("/depenses", formulaire));
    } catch (echec) {
      setErreur({ message: messageDe(echec) });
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

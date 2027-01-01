"use client";
import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Empty, ErrorNote, Field, Heading } from "@/components/ui";
import { formaterMontant } from "@/features/mon-argent/regles";
import { envoyer, messageDe } from "./api";
import { ResumeDepense } from "./elements";
import type { DepenseEmploye } from "./types";

type Props = { espace: string; moi: string; depenses: DepenseEmploye[] };

/** Le responsable approuve une dépense d'employé, ou la rejette avec un motif obligatoire. */
export function EcranValidation({ espace, moi, depenses }: Props) {
  const [message, setMessage] = useState("");
  const aValider = depenses.filter(depense => depense.statut === "A_VALIDER");
  const decidees = depenses.filter(depense => depense.statut !== "A_VALIDER");
  return (
    <>
      <Heading title="Dépenses à valider" description={`Dépenses avancées par les employés de ${espace}.`} />
      <div className="detail-grid">
        <section className="stack" aria-labelledby="a-valider">
          <h2 id="a-valider">À valider ({aValider.length})</h2>
          {message && (
            <p className="note success" role="status">
              <Check size={18} aria-hidden="true" /> {message}
            </p>
          )}
          {aValider.length ? (
            <ul className="list stack">
              {aValider.map(depense => (
                <Decision key={depense.id} depense={depense} propre={depense.employe === moi} annoncer={setMessage} />
              ))}
            </ul>
          ) : (
            <div className="card">
              <Empty text="Aucune dépense à valider." />
            </div>
          )}
        </section>
        <section className="card stack" aria-labelledby="decidees">
          <h2 id="decidees">Décisions prises</h2>
          {decidees.length ? (
            <ul className="list">
              {decidees.map(depense => (
                <li className="row ligne-depense" key={depense.id}>
                  <ResumeDepense depense={depense} employe />
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="Aucune décision pour le moment." />
          )}
        </section>
      </div>
    </>
  );
}

function Decision({ depense, propre, annoncer }: { depense: DepenseEmploye; propre: boolean; annoncer: (message: string) => void }) {
  const router = useRouter();
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  // Verrou immédiat : deux clics peuvent arriver avant que React ne désactive les boutons.
  const verrou = useRef(false);

  async function decider(decision: "APPROUVER" | "REJETER") {
    if (verrou.current) return;
    if (decision === "REJETER" && motif.trim().length < 2) return setErreur("Indiquez le motif du rejet.");
    verrou.current = true;
    setEnvoi(true);
    setErreur("");
    annoncer("");
    try {
      await envoyer(`/depenses/${encodeURIComponent(depense.id)}/decision`, decision === "REJETER" ? { decision, motif } : { decision });
      annoncer(
        `Dépense de ${depense.employe} (${formaterMontant(depense.montant)}) ${decision === "APPROUVER" ? "approuvée" : "rejetée"}.`
      );
      // Les boutons restent bloqués : la carte disparaît dès que la liste est relue.
      router.refresh();
    } catch (echec) {
      setErreur(messageDe(echec));
      verrou.current = false;
      setEnvoi(false);
    }
  }

  return (
    <li className="card stack">
      <ResumeDepense depense={depense} employe />
      {propre ? (
        <p className="note">Vous ne pouvez pas valider votre propre dépense.</p>
      ) : (
        <>
          <Field label="Motif (obligatoire en cas de rejet)">
            <input maxLength={200} value={motif} onChange={e => setMotif(e.target.value)} aria-invalid={erreur !== "" && motif.trim().length < 2} />
          </Field>
          {erreur && <ErrorNote message={erreur} />}
          <div className="actions">
            <Button disabled={envoi} onClick={() => decider("APPROUVER")} aria-label={`Approuver : ${depense.motif}, ${depense.employe}`}>
              <Check size={17} aria-hidden="true" /> Approuver
            </Button>
            <Button variant="secondary" disabled={envoi} onClick={() => decider("REJETER")} aria-label={`Rejeter : ${depense.motif}, ${depense.employe}`}>
              <X size={17} aria-hidden="true" /> Rejeter
            </Button>
          </div>
        </>
      )}
    </li>
  );
}

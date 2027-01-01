"use client";
import { Calculator, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Empty, ErrorNote, Heading, Tag } from "@/components/ui";
import { useBudgets, useDepenses, useOperations, usePorteMonnaie } from "@/features/mon-argent/api";
import { repondreLocalement } from "./regles";

const EXEMPLES = ["Quel est mon budget disponible ?", "Combien ai-je dépensé ce mois-ci ?", "Combien épargner pour un achat de 485\u00a0000\u00a0FCFA ?"];

type Echange = { question: string; reponse: string; ia: boolean };

async function demander(question: string): Promise<string> {
  let reponse: Response;
  try {
    reponse = await fetch("/api/mon-argent/adja", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
    });
  } catch {
    throw new Error("Connexion impossible. Vérifiez votre réseau, puis réessayez.");
  }
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok || !donnees) throw new Error(donnees?.message ?? "Une erreur est survenue. Réessayez.");
  return donnees.reponse;
}

/**
 * Adja répond elle-même aux questions sur l'argent de la personne, dans le navigateur. Seule une
 * question générale part au serveur, puis à l'IA, sans aucune donnée du compte.
 */
export function EcranAdja({ iaActive }: { iaActive: boolean }) {
  const porteMonnaie = usePorteMonnaie();
  const budgets = useBudgets();
  const depenses = useDepenses();
  const operations = useOperations();
  const chargement = [porteMonnaie, budgets, depenses, operations].some(lecture => lecture.isPending);
  const [question, setQuestion] = useState("");
  const [echanges, setEchanges] = useState<Echange[]>([]);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  // Verrou immédiat : deux clics peuvent arriver avant que React ne désactive les boutons.
  const verrou = useRef(false);

  // Sur téléphone, les réponses sont au-dessus du formulaire : on y ramène l'écran si elles n'y sont plus.
  const reponses = useRef<HTMLElement>(null);
  useEffect(() => {
    if (echanges.length) reponses.current?.scrollIntoView({ block: "nearest" });
  }, [echanges]);

  async function poser(saisie: string) {
    const posee = saisie.trim();
    if (verrou.current) return;
    if (posee.length < 5) return setErreur("Saisissez une question d’au moins 5 caractères.");
    verrou.current = true;
    setEnvoi(true);
    setErreur("");
    try {
      const locale = repondreLocalement(posee, {
        solde: porteMonnaie.data?.solde,
        budgets: budgets.data,
        depenses: depenses.data,
        operations: operations.data
      });
      const reponse = locale ?? (await demander(posee));
      setEchanges(precedents => [{ question: posee, reponse, ia: locale === null }, ...precedents]);
      setQuestion("");
    } catch (echec) {
      setErreur(echec instanceof Error ? echec.message : "Une erreur est survenue. Réessayez.");
    } finally {
      verrou.current = false;
      setEnvoi(false);
    }
  }

  return (
    <>
      <Heading title="Adja" description="Posez une question sur votre argent, vos budgets ou votre épargne." />
      <div className="detail-grid">
        <section className="card stack" aria-labelledby="reponses">
          <h2 id="reponses">Réponses</h2>
          <div className="stack" aria-live="polite">
            {echanges.length ? (
              echanges.map(({ question: posee, reponse, ia }, rang) => (
                <article className="adja-echange" key={echanges.length - rang} ref={rang === 0 ? reponses : undefined}>
                  <strong>{posee}</strong>
                  {ia ? (
                    <Tag tone="gold" icon={Sparkles}>
                      Réponse générale de l’IA, à vérifier
                    </Tag>
                  ) : (
                    <Tag icon={Calculator}>Calculé dans ESF</Tag>
                  )}
                  <p>{reponse}</p>
                </article>
              ))
            ) : (
              <Empty text="La réponse d’Adja apparaîtra ici." />
            )}
          </div>
        </section>
        <form
          className="card stack"
          noValidate
          onSubmit={(evenement: FormEvent) => {
            evenement.preventDefault();
            void poser(question);
          }}
        >
          <h2>Votre question</h2>
          {EXEMPLES.map(exemple => (
            <Button key={exemple} variant="secondary" disabled={envoi || chargement} onClick={() => poser(exemple)}>
              {exemple}
            </Button>
          ))}
          <label className="adja-champ">
            <span>Question pour Adja</span>
            <textarea rows={3} maxLength={500} value={question} onChange={e => setQuestion(e.target.value)} aria-invalid={erreur !== ""} />
          </label>
          {erreur && <ErrorNote message={erreur} />}
          <Button type="submit" disabled={envoi || chargement}>
            {envoi ? "Adja répond…" : "Envoyer"}
          </Button>
          <small>
            Les réponses sur votre argent sont calculées dans ESF.
            {iaActive &&
              " Une question générale est envoyée à Gemini, de Google, sans votre solde, vos budgets ni vos dépenses. N’y écrivez ni nom ni autre information personnelle."}
          </small>
          <p>
            <strong>Vous gardez la décision.</strong> Adja ne réalise aucun achat ni paiement.
          </p>
        </form>
      </div>
    </>
  );
}

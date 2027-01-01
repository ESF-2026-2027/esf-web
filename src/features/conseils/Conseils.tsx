"use client";
import { Lightbulb, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Tag } from "@/components/ui";
import { useBudgets, useDepenses, useOperations, usePorteMonnaie } from "@/features/mon-argent/api";
import { conseiller } from "./regles";

/** Conseils automatiques du tableau de bord « Mon argent ». Les calculs se font dans le navigateur. */
export function Conseils() {
  const porteMonnaie = usePorteMonnaie();
  const budgets = useBudgets();
  const depenses = useDepenses();
  const operations = useOperations();
  const lectures = [porteMonnaie, budgets, depenses, operations];
  const conseils = conseiller({
    solde: porteMonnaie.data?.solde,
    budgets: budgets.data,
    depenses: depenses.data,
    operations: operations.data
  });
  const attente = lectures.some(lecture => lecture.isPending);
  // « Aucun conseil » rassure : on ne l'écrit que si toutes les données ont été lues.
  const incomplet = lectures.some(lecture => lecture.error);

  return (
    <section className="card stack" aria-labelledby="conseils">
      <div>
        <h2 id="conseils">Conseils</h2>
        <small>Calculés à partir de votre solde, de vos budgets et de vos dépenses. Vous gardez la décision.</small>
      </div>
      {conseils.length > 0 && (
        <ul className="list">
          {conseils.map(({ cle, niveau, titre, texte, lien }) => (
            <li className="row" key={cle}>
              <span className={`square tone-${niveau === "URGENT" ? "red" : "gold"}`}>
                {niveau === "URGENT" ? <TriangleAlert size={19} aria-hidden="true" /> : <Lightbulb size={19} aria-hidden="true" />}
              </span>
              <div className="row-copy">
                <Tag tone={niveau === "URGENT" ? "red" : "gold"}>{niveau === "URGENT" ? "Urgent" : "À surveiller"}</Tag>
                <strong>{titre}</strong>
                <small>{texte}</small>
              </div>
              <Link className="btn btn-text" href={lien.adresse}>
                {lien.nom}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {incomplet ? (
        <p>Certaines données sont indisponibles : des conseils peuvent manquer.</p>
      ) : attente ? (
        <p role="status">Chargement…</p>
      ) : (
        !conseils.length && <p>Aucun conseil pour le moment.</p>
      )}
    </section>
  );
}

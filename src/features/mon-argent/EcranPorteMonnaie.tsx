"use client";
import { Clock3, Plus } from "lucide-react";
import Link from "next/link";
import { Empty, ErrorNote, Heading, Loading } from "@/components/ui";
import { useOperations, usePorteMonnaie } from "./api";
import { ListeOperations } from "./elements";
import { formaterMontant } from "./regles";

/** UC-41 : consulter le solde. */
export function EcranPorteMonnaie() {
  const porteMonnaie = usePorteMonnaie();
  const operations = useOperations();
  return (
    <>
      <Heading title="Porte-monnaie" description="Votre argent disponible et vos dernières opérations" />
      <div className="stack">
        {porteMonnaie.data ? (
          <section className="card balance split" aria-label="Solde">
            <div>
              <p>Solde disponible</p>
              <strong>{formaterMontant(porteMonnaie.data.solde)}</strong>
            </div>
            <Link className="btn" href="/mon-argent/recharger">
              <Plus size={18} aria-hidden="true" /> Recharger
            </Link>
          </section>
        ) : porteMonnaie.error ? null : (
          <div className="card">
            <Loading text="Lecture du solde…" />
          </div>
        )}
        {porteMonnaie.error && (
          <ErrorNote
            message={
              porteMonnaie.data ? `Solde peut-être ancien. ${porteMonnaie.error.message}` : porteMonnaie.error.message
            }
            retry={() => porteMonnaie.refetch()}
          />
        )}
        {porteMonnaie.data?.rechargesEnAttente.map(recharge => (
          <Link className="note" key={recharge.id} href={`/mon-argent/recharger?suivi=${encodeURIComponent(recharge.id)}`}>
            <Clock3 size={18} aria-hidden="true" />
            Recharge de {formaterMontant(recharge.montant)} en attente de confirmation. Suivre
          </Link>
        ))}
        <section className="card stack">
          <div className="split">
            <h2>Dernières opérations</h2>
            <Link className="btn btn-text" href="/mon-argent/historique">
              Tout voir
            </Link>
          </div>
          {operations.error ? (
            <ErrorNote message={operations.error.message} retry={() => operations.refetch()} />
          ) : !operations.data ? (
            <Loading />
          ) : operations.data.length ? (
            <ListeOperations operations={operations.data.slice(0, 5)} />
          ) : (
            <Empty text="Aucune opération. Rechargez votre porte-monnaie pour commencer." />
          )}
        </section>
      </div>
    </>
  );
}

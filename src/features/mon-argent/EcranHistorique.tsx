"use client";
import { useState } from "react";
import { Card, Empty, ErrorNote, FieldSelect, Heading, Loading } from "@/components/ui";
import { useOperations } from "./api";
import { ChoixMois, ListeOperations } from "./elements";
import { filtrerOperations } from "./regles";

/** UC-44 : voir l'historique. */
export function EcranHistorique() {
  const operations = useOperations();
  const [type, setType] = useState("");
  const [mois, setMois] = useState("");
  const liste = filtrerOperations(operations.data ?? [], type, mois);
  return (
    <>
      <Heading title="Historique" description="Recharges et paiements de votre porte-monnaie" />
      <Card className="stack">
        <div className="filters">
          <FieldSelect label="Type" value={type} onChange={e => setType(e.target.value)}>
            <option value="">Tous</option>
            <option value="RECHARGE">Recharges</option>
            <option value="PAIEMENT">Paiements</option>
          </FieldSelect>
          <ChoixMois label="Mois" valeur={mois} changer={setMois} tous />
        </div>
        {operations.error ? (
          <ErrorNote message={operations.error.message} retry={() => operations.refetch()} />
        ) : !operations.data ? (
          <Loading />
        ) : liste.length ? (
          <ListeOperations operations={liste} />
        ) : (
          <Empty text={operations.data.length ? "Aucune opération pour ces filtres." : "Aucune opération."} />
        )}
      </Card>
    </>
  );
}

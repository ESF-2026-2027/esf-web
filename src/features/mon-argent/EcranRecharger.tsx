"use client";
import { Check, Clock3, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ErrorNote, Field, Heading, Loading, Tag } from "@/components/ui";
import { useRecharger, useSuiviRecharge } from "./api";
import { useModeDemo } from "./Cadre";
import { formaterMontant, lireMontant, normaliserTelephone } from "./regles";
import type { Operateur } from "./types";

/** UUID v4. `crypto.randomUUID` n'existe pas en HTTP simple, par exemple sur un téléphone de test. */
function nouvelleCle(): string {
  const octets = crypto.getRandomValues(new Uint8Array(16));
  octets[6] = (octets[6] & 0x0f) | 0x40;
  octets[8] = (octets[8] & 0x3f) | 0x80;
  const hexa = Array.from(octets, octet => octet.toString(16).padStart(2, "0")).join("");
  return [hexa.slice(0, 8), hexa.slice(8, 12), hexa.slice(12, 16), hexa.slice(16, 20), hexa.slice(20)].join("-");
}

/** UC-42 : recharger. L'identifiant suivi est dans l'adresse : recharger la page ne perd pas l'attente. */
export function EcranRecharger({ suivi }: { suivi: string | null }) {
  return (
    <>
      <Heading title="Recharger" description="Ajoutez de l'argent par mobile money" />
      <div className="card stack narrow">{suivi ? <Suivi key={suivi} id={suivi} /> : <Formulaire />}</div>
    </>
  );
}

function Formulaire() {
  const router = useRouter();
  const demo = useModeDemo();
  const recharger = useRecharger();
  const [montant, setMontant] = useState("");
  const [operateur, setOperateur] = useState<Operateur>("MTN");
  const [telephone, setTelephone] = useState("");
  const [simulerEchec, setSimulerEchec] = useState(false);
  const [erreur, setErreur] = useState<{ champ: "montant" | "telephone"; message: string } | null>(null);
  // La clé reste la même tant que la saisie ne change pas : renvoyer après une coupure ne crédite pas deux fois.
  const envoi = useRef({ saisie: "", cle: "" });

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const valeur = lireMontant(montant);
    if (valeur === null) return setErreur({ champ: "montant", message: "Indiquez un montant entier, supérieur à 0 FCFA." });
    const numero = normaliserTelephone(telephone);
    if (!numero) return setErreur({ champ: "telephone", message: "Indiquez un numéro mobile à 9 chiffres, par exemple 6 70 00 00 00." });
    setErreur(null);
    const saisie = [valeur, operateur, numero, simulerEchec].join("|");
    if (envoi.current.saisie !== saisie) envoi.current = { saisie, cle: nouvelleCle() };
    recharger.mutate(
      { montant: valeur, operateur, telephone: numero, cle: envoi.current.cle, ...(demo ? { simulerEchec } : {}) },
      { onSuccess: recharge => router.replace(`/mon-argent/recharger?suivi=${encodeURIComponent(recharge.id)}`) }
    );
  }

  return (
    <form className="stack" noValidate onSubmit={soumettre}>
      <Field label="Montant (FCFA)">
        <input
          inputMode="numeric"
          autoComplete="off"
          placeholder="50 000"
          value={montant}
          onChange={e => setMontant(e.target.value)}
          aria-invalid={erreur?.champ === "montant"}
        />
      </Field>
      <Field label="Opérateur">
        <select value={operateur} onChange={e => setOperateur(e.target.value as Operateur)}>
          <option value="MTN">MTN Mobile Money</option>
          <option value="ORANGE">Orange Money</option>
        </select>
      </Field>
      <Field label="Numéro de téléphone" hint="Vous recevrez une demande de confirmation sur ce numéro.">
        <input
          type="tel"
          autoComplete="tel"
          placeholder="6 70 00 00 00"
          value={telephone}
          onChange={e => setTelephone(e.target.value)}
          aria-invalid={erreur?.champ === "telephone"}
        />
      </Field>
      {demo && (
        <label className="check-field">
          <input type="checkbox" checked={simulerEchec} onChange={e => setSimulerEchec(e.target.checked)} />
          Simuler un échec (démonstration)
        </label>
      )}
      {(erreur || recharger.error) && <ErrorNote message={erreur?.message ?? recharger.error?.message ?? ""} />}
      <Button type="submit" disabled={recharger.isPending || recharger.isSuccess}>
        {recharger.isPending ? "Envoi…" : "Recharger"}
      </Button>
    </form>
  );
}

function Suivi({ id }: { id: string }) {
  const client = useQueryClient();
  const { data: recharge, error, refetch } = useSuiviRecharge(id);
  const statut = recharge?.statut;

  useEffect(() => {
    if (!statut || statut === "EN_ATTENTE") return;
    client.invalidateQueries({ queryKey: ["porte-monnaie"] });
    client.invalidateQueries({ queryKey: ["operations"] });
  }, [statut, client]);

  if (!recharge) return error ? <ErrorNote message={error.message} retry={() => refetch()} /> : <Loading />;
  const montant = formaterMontant(recharge.montant);
  return (
    <div className="stack" role="status">
      {recharge.statut === "EN_ATTENTE" && (
        <>
          <Tag tone="gold" icon={Clock3}>
            En attente
          </Tag>
          <h2>Recharge de {montant}</h2>
          <p>
            Confirmez la demande sur votre téléphone. Votre solde changera dès la confirmation. Vous pouvez quitter cette
            page : la recharge reste visible dans votre porte-monnaie.
          </p>
          {recharge.lienPaiement && (
            <a className="btn btn-primary" href={recharge.lienPaiement} rel="noreferrer">
              Continuer chez l&apos;opérateur <ExternalLink size={17} aria-hidden="true" />
            </a>
          )}
        </>
      )}
      {recharge.statut === "CONFIRMEE" && (
        <>
          <Tag tone="green" icon={Check}>
            Confirmée
          </Tag>
          <h2>Votre porte-monnaie a reçu {montant}.</h2>
        </>
      )}
      {recharge.statut === "ECHOUEE" && (
        <>
          <ErrorNote message={`La recharge de ${montant} n'a pas abouti. Votre solde n'a pas changé.`} />
          <Link className="btn btn-primary" href="/mon-argent/recharger">
            Réessayer
          </Link>
        </>
      )}
      <Link className="btn btn-secondary" href="/mon-argent/porte-monnaie">
        Voir mon porte-monnaie
      </Link>
    </div>
  );
}

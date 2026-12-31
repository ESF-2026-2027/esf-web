"use client";
/** Accès des écrans au BFF. Le navigateur n'appelle ni le Kernel ni esf-api. */
import { useMutation, useQuery, useQueryClient, type MutateOptions } from "@tanstack/react-query";
import { useRef } from "react";
import type { Budget, Categorie, Depense, MailSimule, Operateur, Operation, PorteMonnaie, Recharge } from "./types";

const RACINE = "/api/mon-argent";

export class ErreurApi extends Error {
  constructor(
    readonly statut: number,
    message: string
  ) {
    super(message);
  }
}

async function appeler<T>(chemin: string, methode = "GET", corps?: unknown): Promise<T> {
  let reponse: Response;
  try {
    reponse = await fetch(`${RACINE}${chemin}`, {
      method: methode,
      headers: corps === undefined ? undefined : { "Content-Type": "application/json" },
      body: corps === undefined ? undefined : JSON.stringify(corps)
    });
  } catch {
    throw new ErreurApi(0, "Connexion impossible. Vérifiez votre réseau, puis réessayez.");
  }
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) throw new ErreurApi(reponse.status, donnees?.message ?? "Une erreur est survenue. Réessayez.");
  return donnees as T;
}

export const usePorteMonnaie = () =>
  useQuery({
    queryKey: ["porte-monnaie"],
    queryFn: () => appeler<PorteMonnaie>("/porte-monnaie"),
    // Une recharge en attente peut aboutir à tout moment : on relit le solde jusqu'à son dénouement.
    refetchInterval: requete => (requete.state.data?.rechargesEnAttente.length ? 5_000 : false)
  });

export const useOperations = () =>
  useQuery({ queryKey: ["operations"], queryFn: () => appeler<Operation[]>("/operations") });

export const useBudgets = () => useQuery({ queryKey: ["budgets"], queryFn: () => appeler<Budget[]>("/budgets") });

export const useDepenses = () => useQuery({ queryKey: ["depenses"], queryFn: () => appeler<Depense[]>("/depenses") });

export const useSuiviRecharge = (id: string | null) =>
  useQuery({
    queryKey: ["recharge", id],
    queryFn: () => appeler<Recharge>(`/recharges/${encodeURIComponent(id ?? "")}`),
    enabled: id !== null,
    refetchInterval: requete => (requete.state.data && requete.state.data.statut !== "EN_ATTENTE" ? false : 3_000)
  });

/**
 * Envoie une demande, puis relit toutes les données : un écran n'affiche jamais un calcul local.
 * Le verrou est immédiat : deux clics peuvent arriver avant que React ne désactive le bouton.
 */
function useEnvoi<Demande, Reponse>(envoyer: (demande: Demande) => Promise<Reponse>) {
  const client = useQueryClient();
  const enCours = useRef(false);
  const mutation = useMutation({
    mutationFn: envoyer,
    onSettled: () => {
      enCours.current = false;
      return client.invalidateQueries();
    }
  });
  function mutate(demande: Demande, options?: MutateOptions<Reponse, Error, Demande>) {
    if (enCours.current) return;
    enCours.current = true;
    mutation.mutate(demande, options);
  }
  return { ...mutation, mutate };
}

type DemandeRecharge = { montant: number; operateur: Operateur; telephone: string; cle: string; simulerEchec?: boolean };
export const useRecharger = () =>
  useEnvoi((demande: DemandeRecharge) => appeler<Recharge>("/recharges", "POST", demande));

export const useCreerBudget = () =>
  useEnvoi((demande: { categorie: Categorie; mois: string; montant: number }) =>
    appeler<Budget>("/budgets", "POST", demande)
  );

export const useModifierBudget = () =>
  useEnvoi(({ id, montant }: { id: string; montant: number }) =>
    appeler<Budget>(`/budgets/${encodeURIComponent(id)}`, "PATCH", { montant })
  );

export const useCreerDepense = () =>
  useEnvoi((demande: { libelle: string; categorie: Categorie; montant: number; date: string }) =>
    appeler<Depense>("/depenses", "POST", demande)
  );

export const useDecider = () =>
  useEnvoi(({ id, ...demande }: { id: string; decision: "CONFIRMER" | "REJETER"; categorie?: Categorie }) =>
    appeler<Depense>(`/depenses/${encodeURIComponent(id)}/decision`, "POST", demande)
  );

export const useMailsSimules = () =>
  useQuery({ queryKey: ["mails-simules"], queryFn: () => appeler<MailSimule[]>("/demo") });

export const useDemo = () =>
  useEnvoi((action: "REINITIALISER" | "SIMULER_ACHAT" | "FERMER_MAILS") => appeler<{ message: string }>("/demo", "POST", { action }));

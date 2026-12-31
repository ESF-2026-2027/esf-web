import "server-only";
import type { Budget, Depense } from "../features/mon-argent/types";
import { appeler } from "./appel";
import * as demo from "./demo/donnees";
import { ErreurMetier } from "./erreurs";
import { modeDemo } from "./mode";
import type { Session } from "./session";
import type { DemandeBudget, DemandeDecision, DemandeDepense } from "./validation";

/** Budgets et dépenses, servis par esf-api. Contrat attendu : docs/contrat-budgets-depenses.yaml. */
async function esfApi<T>(session: Session, chemin: string, methode = "GET", corps?: unknown): Promise<T> {
  const base = process.env.ESF_API_URL?.replace(/\/+$/, "");
  if (!base) {
    console.error("[bff] ESF_API_URL n'est pas renseignée");
    throw new ErreurMetier(503, "SERVICE_INDISPONIBLE", "Le service des budgets n'est pas encore disponible.");
  }
  return (await appeler("esf-api", `${base}${chemin}`, {
    methode,
    corps,
    entetes: { Authorization: `Bearer ${session.jeton}` }
  })) as T;
}

export const lireBudgets = (session: Session): Promise<Budget[]> =>
  modeDemo() ? demo.lireBudgets() : esfApi(session, "/budgets");

export const creerBudget = (session: Session, demande: DemandeBudget): Promise<Budget> =>
  modeDemo() ? demo.creerBudget(demande) : esfApi(session, "/budgets", "POST", demande);

export const modifierBudget = (session: Session, id: string, montant: number): Promise<Budget> =>
  modeDemo()
    ? demo.modifierBudget(id, montant)
    : esfApi(session, `/budgets/${encodeURIComponent(id)}`, "PATCH", { montant });

export const lireDepenses = (session: Session): Promise<Depense[]> =>
  modeDemo() ? demo.lireDepenses() : esfApi(session, "/depenses");

export const creerDepense = (session: Session, demande: DemandeDepense): Promise<Depense> =>
  modeDemo() ? demo.creerDepense(demande) : esfApi(session, "/depenses", "POST", demande);

export const deciderDepense = (session: Session, id: string, demande: DemandeDecision): Promise<Depense> =>
  modeDemo()
    ? demo.deciderDepense(id, demande)
    : esfApi(session, `/depenses/${encodeURIComponent(id)}/decision`, "POST", demande);

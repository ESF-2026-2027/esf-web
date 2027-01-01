import "server-only";
import type { Operation, PorteMonnaie, Recharge } from "../features/mon-argent/types";
import { appeler } from "./appel";
import { convertirOperation, convertirPorteMonnaie, convertirRecharge, extraireListe } from "./conversionKernel";
import * as demo from "./demo/donnees";
import { ErreurMetier } from "./erreurs";
import { modeDemo } from "./mode";
import type { Session } from "./session";
import type { DemandeRecharge } from "./validation";

/** Porte-monnaie du Kernel (UC-41, UC-42, UC-44). Le solde n'est jamais enregistré chez nous. */
const RACINE = "/api/payments/wallets";

async function kernel(session: Session, chemin: string, methode = "GET", corps?: unknown, cle?: string): Promise<unknown> {
  const base = (process.env.KERNEL_BASE_URL || "https://kernel-core.yowyob.com").replace(/\/+$/, "");
  const reponse = await appeler("Kernel", `${base}${RACINE}${chemin}`, {
    methode,
    corps,
    entetes: {
      Authorization: `Bearer ${session.jeton}`,
      "X-Client-Id": process.env.KERNEL_CLIENT_ID ?? "",
      "X-Api-Key": process.env.KERNEL_API_KEY ?? "",
      "X-Tenant-Id": process.env.KERNEL_TENANT_ID ?? "",
      ...(cle ? { "Idempotency-Key": cle } : {})
    }
  });
  // Le Kernel enveloppe ses réponses : { success, data, message, errorCode }.
  const enveloppe = reponse as { success?: boolean; data?: unknown; errorCode?: string } | null;
  if (enveloppe?.success === false) {
    console.error("[bff] Kernel a refusé", methode, chemin, enveloppe.errorCode);
    throw new ErreurMetier(502, "SERVICE_EN_ERREUR", "Le service a refusé la demande. Réessayez dans un instant.");
  }
  return enveloppe?.data ?? null;
}

const illisible = () =>
  new ErreurMetier(502, "REPONSE_ILLISIBLE", "La réponse du porte-monnaie est illisible. Réessayez dans un instant.");

/** Convertit un objet du Kernel, ou échoue si la réponse n'a pas la forme attendue. */
function objet<T>(brut: unknown, convertir: (element: Record<string, unknown>) => T | null): T {
  const converti = brut && typeof brut === "object" ? convertir(brut as Record<string, unknown>) : null;
  if (!converti) throw illisible();
  return converti;
}

function liste<T>(brut: unknown, convertir: (element: Record<string, unknown>) => T | null): T[] {
  const elements = extraireListe(brut);
  if (!elements) throw illisible();
  return elements.map(convertir).filter(element => element !== null);
}

/** `/mine` : le Kernel déduit le propriétaire du jeton, le navigateur ne choisit donc jamais l'identifiant. */
async function monPorteMonnaie(session: Session): Promise<{ id: string; solde: number }> {
  let brut: unknown;
  try {
    brut = await kernel(session, "/mine");
  } catch (erreur) {
    if (!(erreur instanceof ErreurMetier && erreur.statut === 404)) throw erreur;
  }
  brut ??= await kernel(session, "/mine", "POST", { label: "SmartExpense" });
  return objet(brut, convertirPorteMonnaie);
}

export async function lirePorteMonnaie(session: Session): Promise<PorteMonnaie> {
  if (modeDemo()) return demo.lirePorteMonnaie();
  const porteMonnaie = await monPorteMonnaie(session);
  // Information secondaire : si cette lecture échoue, le solde s'affiche quand même.
  const recharges = await kernel(session, `/${porteMonnaie.id}/recharge-orders?limit=20`)
    .then(brut => liste(brut, convertirRecharge))
    .catch(() => []);
  return { ...porteMonnaie, rechargesEnAttente: recharges.filter(recharge => recharge.statut === "EN_ATTENTE") };
}

export async function lireOperations(session: Session): Promise<Operation[]> {
  if (modeDemo()) return demo.lireOperations();
  const { id } = await monPorteMonnaie(session);
  return liste(await kernel(session, `/${id}/transactions`), convertirOperation).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
}

export async function recharger(session: Session, demande: DemandeRecharge): Promise<Recharge> {
  if (modeDemo()) return demo.recharger(demande);
  const { id } = await monPorteMonnaie(session);
  const brut = await kernel(
    session,
    `/${id}/recharge`,
    "POST",
    {
      amount: demande.montant,
      currency: "XAF",
      clientId: process.env.KERNEL_CLIENT_ID,
      provider: "MYCOOLPAY",
      method: demande.operateur === "MTN" ? "MTN_MOBILE_MONEY" : "ORANGE_MONEY",
      payerReference: demande.telephone,
      idempotencyKey: demande.cle
    },
    demande.cle
  );
  return objet(brut, convertirRecharge);
}

/** Demande au Kernel de réinterroger l'opérateur, puis renvoie l'état de la recharge. */
export async function suivreRecharge(session: Session, id: string): Promise<Recharge> {
  if (modeDemo()) return demo.suivreRecharge(id);
  const chemin = `/recharge-orders/${encodeURIComponent(id)}`;
  const brut = await kernel(session, `${chemin}/refresh`, "POST").catch(erreur => {
    if (erreur instanceof ErreurMetier && [401, 403, 404].includes(erreur.statut)) throw erreur;
    return kernel(session, chemin);
  });
  return objet(brut, convertirRecharge);
}

import { deciderDepense } from "@/serveur/budgets";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaDecision } from "@/serveur/validation";

type Contexte = { params: Promise<{ id: string }> };

export const POST = (requete: Request, { params }: Contexte) =>
  repondre(async session => deciderDepense(session, (await params).id, await lireCorps(requete, schemaDecision)));

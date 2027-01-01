import { deciderDepense } from "@/serveur/organisation";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaDecisionResponsable } from "@/serveur/validationOrganisation";

type Contexte = { params: Promise<{ id: string }> };

export const POST = (requete: Request, { params }: Contexte) =>
  repondre(async () => deciderDepense((await params).id, await lireCorps(requete, schemaDecisionResponsable)));

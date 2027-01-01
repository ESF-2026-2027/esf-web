import { suivreRecharge } from "@/serveur/porteMonnaie";
import { repondre } from "@/serveur/route";

type Contexte = { params: Promise<{ id: string }> };

export const GET = (_requete: Request, { params }: Contexte) =>
  repondre(async session => suivreRecharge(session, (await params).id));

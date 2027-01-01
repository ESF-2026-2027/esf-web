import { lireRecu } from "@/serveur/organisation";
import { repondre } from "@/serveur/route";

type Contexte = { params: Promise<{ id: string }> };
type Recu = Awaited<ReturnType<typeof lireRecu>>;

export async function GET(_requete: Request, { params }: Contexte) {
  const lu: { recu?: Recu } = {};
  // `repondre` contrôle la session et met les erreurs en forme ; le fichier, lui, part tel quel.
  const reponse = await repondre(async () => {
    lu.recu = await lireRecu((await params).id);
    return null;
  });
  if (!lu.recu) return reponse;
  return new Response(lu.recu.octets, {
    headers: {
      // Type lu dans le contenu, et `nosniff` : un fichier déguisé ne s'exécute pas sur notre site.
      "Content-Type": lu.recu.type,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(lu.recu.nom).replace(/['()*]/g, "_")}`,
      "Cache-Control": "private, no-store"
    }
  });
}

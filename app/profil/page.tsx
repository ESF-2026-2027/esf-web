import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Heading } from "@/components/ui";
import { ListeEntrees } from "@/features/mise-en-page/elements";
import { outilsDe } from "@/features/mise-en-page/navigation";
import { lireEspaceActif, lireUtilisateur } from "@/serveur/utilisateur";

export const metadata: Metadata = { title: "Profil" };

export default async function Profil() {
  const [utilisateur, espace] = await Promise.all([lireUtilisateur(), lireEspaceActif()]);
  if (!utilisateur || !espace) redirect("/connexion");
  const outils = outilsDe(espace);
  return (
    <main className="content">
      <Heading title={utilisateur.nom} description="Votre profil dans l’espace actif." />
      <div className="card split">
        <div className="row-copy">
          <strong>{espace.nom}</strong>
          <small>{espace.role}</small>
        </div>
        <Link href="/espaces" className="btn btn-secondary">
          Changer d’espace
        </Link>
      </div>
      {outils.length > 0 && (
        <>
          <h2 className="titre-section">Vos outils dans cet espace</h2>
          <ListeEntrees entrees={outils} />
        </>
      )}
    </main>
  );
}

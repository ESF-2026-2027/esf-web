import { Heading } from "@/components/ui";
import { ListeEntrees } from "@/features/mise-en-page/elements";
import { outilsDe, PARTIES } from "@/features/mise-en-page/navigation";
import { lireEspaceActif, lireUtilisateur } from "@/serveur/utilisateur";

export default async function Accueil() {
  const [utilisateur, espace] = await Promise.all([lireUtilisateur(), lireEspaceActif()]);
  const outils = outilsDe(espace);
  return (
    <main className="content">
      <Heading
        title={utilisateur ? `Bonjour, ${utilisateur.nom}` : "Bienvenue sur ESF"}
        description={
          espace
            ? `Vous êtes dans : ${espace.nom} · ${espace.role}`
            : "Gérez votre argent, achetez en boutique et apprenez à tenir votre budget."
        }
      />
      <ListeEntrees entrees={PARTIES} />
      {outils.length > 0 && (
        <>
          <h2 className="titre-section">Vos outils dans cet espace</h2>
          <ListeEntrees entrees={outils} />
        </>
      )}
    </main>
  );
}

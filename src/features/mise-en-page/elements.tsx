import { ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Empty, Heading } from "@/components/ui";
import { lireEspaceActif } from "@/serveur/utilisateur";
import { Icone } from "./Menu";
import { pageAutorisee, type Entree } from "./navigation";

export function ListeEntrees({ entrees }: { entrees: Entree[] }) {
  return (
    <div className="grille-entrees">
      {entrees.map(({ adresse, nom, icone, description }) => (
        <Link key={adresse} href={adresse} className="card carte-entree">
          <span className="square tone-blue">
            <Icone nom={icone} />
          </span>
          <span className="row-copy">
            <strong>{nom}</strong>
            <small>{description}</small>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}

/** Message seul, avec une action : connexion requise, accès réservé, mauvais espace. */
export function PageMessage({ titre, texte, children }: { titre: string; texte: string; children?: ReactNode }) {
  return (
    <main className="content">
      <Heading title={titre} />
      <div className="card">
        <Empty text={texte}>{children}</Empty>
      </div>
    </main>
  );
}

/** Page provisoire : son responsable remplace le fichier `page.tsx` par le vrai écran. */
export async function PageAVenir({ adresse, titre, texte }: { adresse: string; titre: string; texte: string }) {
  const espace = await lireEspaceActif();
  if (!pageAutorisee(adresse, espace)) return <AccesReserve titre={titre} connecte={espace !== null} />;
  return <PageMessage titre={titre} texte={texte} />;
}

/** Masquer une page ne protège pas ses données : la route qui les fournit doit aussi vérifier le rôle. */
export function AccesReserve({ titre, connecte }: { titre: string; connecte: boolean }) {
  return (
    <main className="content">
      <Heading title={titre} />
      <div className="card empty">
        <Lock size={28} aria-hidden="true" />
        <p>{connecte ? "Votre espace actif ne donne pas accès à cette page." : "Connectez-vous pour ouvrir cette page."}</p>
        <Link href={connecte ? "/espaces" : "/connexion"} className="btn btn-primary">
          {connecte ? "Changer d’espace" : "Se connecter"}
        </Link>
      </div>
    </main>
  );
}

import { Building2, Check, User } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorNote, Heading, Tag } from "@/components/ui";
import { changerEspace } from "@/features/mise-en-page/actions";
import { lireEspaceActif, lireUtilisateur } from "@/serveur/utilisateur";

export const metadata: Metadata = { title: "Changer d’espace" };

export default async function Espaces({ searchParams }: { searchParams: Promise<{ refus?: string }> }) {
  const [utilisateur, actif, { refus }] = await Promise.all([lireUtilisateur(), lireEspaceActif(), searchParams]);
  if (!utilisateur) redirect("/connexion");
  return (
    <main className="content">
      <Heading title="Changer d’espace" description="Chaque page affiche les données de l’espace choisi." />
      <div className="card narrow stack">
        {refus && <ErrorNote message="Vous n’avez pas accès à cet espace. Choisissez-en un dans la liste." />}
        <ul className="list">
          {utilisateur.espaces.map(espace => (
            <li className="row" key={espace.id}>
              <span className="square tone-blue">
                {espace.type === "personnel" ? <User size={19} aria-hidden="true" /> : <Building2 size={19} aria-hidden="true" />}
              </span>
              <div className="row-copy">
                <strong>{espace.nom}</strong>
                <small>{espace.role}</small>
              </div>
              {espace.id === actif?.id ? (
                <Tag tone="green" icon={Check}>
                  Espace actif
                </Tag>
              ) : (
                <form action={changerEspace}>
                  <input type="hidden" name="espace" value={espace.id} />
                  <button className="btn btn-secondary" aria-label={`Choisir : ${espace.nom}`}>
                    Choisir
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

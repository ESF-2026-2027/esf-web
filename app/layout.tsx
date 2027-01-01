import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { BarreDuBas, BarreDuHaut, MenuLateral } from "@/features/mise-en-page/Menu";
import { modeDemo } from "@/serveur/mode";
import { lireEspaceActif, lireUtilisateur } from "@/serveur/utilisateur";
import "@/theme/globals.css";
import "@/theme/esf.css";
import "@/theme/mise-en-page.css";

const titre = Manrope({ subsets: ["latin"], weight: "800", variable: "--police-titre" });
const texte = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "600"], variable: "--police-texte" });
const chiffres = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--police-chiffres" });

export const metadata: Metadata = {
  title: { template: "%s · ESF", default: "ESF" },
  description: "Gérer son argent, acheter et apprendre, au même endroit."
};

// L'utilisateur et le mode démo se lisent à chaque visite, jamais à la construction de l'image Docker.
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [utilisateur, espace] = await Promise.all([lireUtilisateur(), lireEspaceActif()]);
  return (
    <html lang="fr">
      <body className={`esf ${titre.variable} ${texte.variable} ${chiffres.variable}`}>
        <a href="#contenu" className="evitement">
          Aller au contenu
        </a>
        {espace && <MenuLateral espace={espace} demo={modeDemo()} />}
        <div className={`corps ${espace ? "avec-menu" : ""}`}>
          <BarreDuHaut nom={utilisateur?.nom ?? null} espace={espace} />
          <div id="contenu" className="contenu" tabIndex={-1}>
            {children}
          </div>
        </div>
        <BarreDuBas espace={espace} />
      </body>
    </html>
  );
}

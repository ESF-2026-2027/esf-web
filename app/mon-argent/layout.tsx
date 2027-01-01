import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { Cadre } from "@/features/mon-argent/Cadre";
import { modeDemo } from "@/serveur/mode";
import "@/theme/esf.css";

const titre = Manrope({ subsets: ["latin"], weight: "800", variable: "--police-titre" });
const texte = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "600"], variable: "--police-texte" });
const chiffres = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--police-chiffres" });

export const metadata: Metadata = {
  title: { template: "%s · ESF", default: "Mon argent · ESF" },
  description: "Porte-monnaie, budgets et dépenses SmartExpense"
};

// Le mode démo se lit au lancement du serveur, pas à la construction de l'image Docker.
export const dynamic = "force-dynamic";

export default function MiseEnPage({ children }: { children: ReactNode }) {
  return (
    <div className={`esf ${titre.variable} ${texte.variable} ${chiffres.variable}`}>
      <Cadre demo={modeDemo()}>{children}</Cadre>
    </div>
  );
}

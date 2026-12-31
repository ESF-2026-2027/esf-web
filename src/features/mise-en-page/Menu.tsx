"use client";
import {
  BookOpen,
  Building2,
  ChevronsUpDown,
  LayoutGrid,
  LogIn,
  PenLine,
  ShoppingBag,
  Store,
  User,
  Wallet,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { entreeActive, initiales, outilsDe, PARTIES, type Entree, type Espace, type NomIcone } from "./navigation";

const ICONES: Record<NomIcone, LucideIcon> = {
  argent: Wallet,
  boutique: ShoppingBag,
  apprendre: BookOpen,
  organisation: Building2,
  gestion: Store,
  redaction: PenLine
};

export function Icone({ nom, taille = 19 }: { nom: NomIcone; taille?: number }) {
  const Dessin = ICONES[nom];
  return <Dessin size={taille} aria-hidden="true" />;
}

function Lien({ adresse, actif, className, children }: { adresse: string; actif: boolean; className?: string; children: ReactNode }) {
  return (
    <Link href={adresse} className={className} aria-current={actif ? "page" : undefined}>
      {children}
    </Link>
  );
}

const Logo = () => (
  <span className="logo" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

const IconeEspace = ({ espace }: { espace: Espace }) =>
  espace.type === "personnel" ? <User size={19} aria-hidden="true" /> : <Building2 size={19} aria-hidden="true" />;

/** Menu de gauche, sur ordinateur, pour un utilisateur connecté. */
export function MenuLateral({ espace, demo }: { espace: Espace; demo: boolean }) {
  const chemin = usePathname();
  const outils = outilsDe(espace);
  const active = entreeActive(chemin, [...PARTIES, ...outils]);
  const lien = (entree: Entree) => (
    <Lien key={entree.adresse} adresse={entree.adresse} actif={active === entree.adresse} className="nav-item">
      <Icone nom={entree.icone} /> {entree.nom}
    </Lien>
  );
  return (
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="ESF, accueil">
        <Logo />
        <span>
          <b>ESF</b>
          <small>ESPACE FINANCIER</small>
        </span>
      </Link>
      <p className="side-label">ESPACE ACTIF</p>
      <Link href="/espaces" className="organisation" aria-label={`Changer d’espace. Espace actif : ${espace.nom}`}>
        <span className="org-icon">
          <IconeEspace espace={espace} />
        </span>
        <span className="org-copy">
          <strong>{espace.nom}</strong>
          <small>{espace.role}</small>
        </span>
        <ChevronsUpDown size={15} aria-hidden="true" />
      </Link>
      <nav aria-label="Menu principal">
        <Lien adresse="/" actif={chemin === "/"} className="nav-item">
          <LayoutGrid size={19} aria-hidden="true" /> Accueil
        </Lien>
        {PARTIES.map(lien)}
        {outils.length > 0 && (
          <>
            <p className="side-label side-outils">OUTILS</p>
            {outils.map(lien)}
          </>
        )}
      </nav>
      {demo && <p className="side-note">Démonstration : données fictives</p>}
    </aside>
  );
}

/** Barre du haut. Un visiteur y trouve les trois parties ; un utilisateur connecté, son profil. */
export function BarreDuHaut({ nom, espace }: { nom: string | null; espace: Espace | null }) {
  const active = entreeActive(usePathname(), PARTIES);
  return (
    <header className={`topbar ${espace ? "" : "topbar-public"}`}>
      <Link href="/" className="brand" aria-label="ESF, accueil">
        <Logo />
        <b>ESF</b>
      </Link>
      {espace && nom ? (
        <>
          <Link href="/espaces" className="mobile-org" aria-label={`Changer d’espace. Espace actif : ${espace.nom}`}>
            <span className="org-copy">
              <strong>{espace.nom}</strong>
              <small>{espace.role}</small>
            </span>
            <ChevronsUpDown size={15} aria-hidden="true" />
          </Link>
          <Link href="/profil" className="compte" aria-label={`Profil de ${nom}`}>
            <span className="avatar" aria-hidden="true">
              {initiales(nom)}
            </span>
            <span className="compte-nom">{nom}</span>
          </Link>
        </>
      ) : (
        <>
          <nav className="liens-publics" aria-label="Menu principal">
            {PARTIES.map(({ adresse, nom: partie }) => (
              <Lien key={adresse} adresse={adresse} actif={active === adresse}>
                {partie}
              </Lien>
            ))}
          </nav>
          <Link href="/connexion" className="btn btn-primary">
            Se connecter
          </Link>
        </>
      )}
    </header>
  );
}

/** Barre du bas, sur téléphone. Les outils du profil s'ouvrent depuis « Profil ». */
export function BarreDuBas({ espace }: { espace: Espace | null }) {
  const chemin = usePathname();
  const outils = outilsDe(espace);
  const active = entreeActive(chemin, [...PARTIES, ...outils]);
  const dernier = espace ? "/profil" : "/connexion";
  const dansProfil = chemin === dernier || outils.some(outil => outil.adresse === active);
  return (
    <nav className="mobile-tabs" aria-label="Menu principal">
      {PARTIES.map(({ adresse, nom, icone }) => (
        <Lien key={adresse} adresse={adresse} actif={active === adresse}>
          <Icone nom={icone} taille={20} />
          {nom}
        </Lien>
      ))}
      <Lien adresse={dernier} actif={dansProfil}>
        {espace ? <User size={20} aria-hidden="true" /> : <LogIn size={20} aria-hidden="true" />}
        {espace ? "Profil" : "Connexion"}
      </Lien>
    </nav>
  );
}

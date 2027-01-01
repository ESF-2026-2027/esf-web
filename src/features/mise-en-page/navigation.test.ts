import assert from "node:assert/strict";
import { test } from "node:test";
import { entreeActive, initiales, outilsDe, pageAutorisee, PARTIES, trouverEspace, type Espace, type Profil } from "./navigation.ts";

const espace = (id: string, ...profils: Profil[]): Espace => ({ id, nom: id, type: "organisation", role: "", profils });
const noms = (...profils: Profil[]) => outilsDe(espace("x", ...profils)).map(outil => outil.nom);

test("le menu suit le profil de l'espace actif", () => {
  assert.deepEqual(noms("particulier"), []);
  assert.deepEqual(noms("employe"), ["Organisation"]);
  assert.deepEqual(noms("responsable", "commercant"), ["Organisation", "Gérer ma boutique"]);
  assert.deepEqual(noms("blogueur"), ["Mes articles"]);
  assert.deepEqual(outilsDe(null), []);
});

test("une page réservée est refusée aux autres profils et aux visiteurs", () => {
  assert.equal(pageAutorisee("/boutique/gestion", espace("x", "commercant")), true);
  assert.equal(pageAutorisee("/boutique/gestion", espace("x", "employe")), false);
  assert.equal(pageAutorisee("/boutique/gestion", null), false);
  assert.equal(pageAutorisee("/boutique", null), true);
});

test("un identifiant d'espace inconnu ramène au premier espace", () => {
  const espaces = [espace("perso"), espace("nova")];
  assert.equal(trouverEspace(espaces, "nova")?.id, "nova");
  assert.equal(trouverEspace(espaces, "espace-d-un-autre")?.id, "perso");
  assert.equal(trouverEspace(espaces, undefined)?.id, "perso");
  assert.equal(trouverEspace([], "nova"), null);
});

test("seule l'entrée la plus précise est surlignée", () => {
  const entrees = [...PARTIES, { adresse: "/boutique/gestion" }];
  assert.equal(entreeActive("/mon-argent/budgets", entrees), "/mon-argent");
  assert.equal(entreeActive("/boutique/gestion", entrees), "/boutique/gestion");
  assert.equal(entreeActive("/boutiques", entrees), null);
  assert.equal(entreeActive("/", entrees), null);
});

test("initiales", () => {
  assert.equal(initiales("Awa Mballa Ngo"), "AM");
  assert.equal(initiales("  Awa "), "A");
  assert.equal(initiales(""), "");
});

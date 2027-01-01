import assert from "node:assert/strict";
import { test } from "node:test";
import type { Budget, Depense } from "../mon-argent/types.ts";
import { repondreLocalement } from "./regles.ts";

const budget = (categorie: string, depense: number): Budget => ({ id: categorie, categorie, mois: "2027-01", montant: 18_000, depense });
const depense = (categorie: string, montant: number, statut: Depense["statut"] = "ENREGISTREE"): Depense => ({
  id: categorie, libelle: "Test", categorie, montant, date: "2027-01-02", source: "MANUELLE", statut, numeroCommande: null
});
const donnees = {
  solde: 35_000,
  budgets: [budget("Équipement", 15_000), budget("Transport", 20_000)],
  depenses: [depense("Transport", 20_000), depense("Équipement", 15_000), depense("Autre", 9_000, "PROPOSEE")],
  operations: []
};
const demander = (question: string, d: object = donnees) => repondreLocalement(question, d, "2027-01-10")?.replace(/\u00a0|\u202f/g, " ") ?? null;

test("les questions de la maquette ont une réponse calculée", () => {
  assert.match(demander("Combien épargner pour un achat de 485 000 FCFA ?")!, /sur 10 mois représente 48 500 FCFA par mois/);
  assert.match(demander("Quel est mon budget disponible ?")!, /Équipement : il reste 3 000 FCFA sur 18 000 FCFA \(83 % consommé\)/);
});

test("budget : la catégorie citée seulement, et le dépassement est dit", () => {
  assert.equal(demander("Où en est mon budget transport ?"), "Transport : dépassé de 2 000 FCFA sur 18 000 FCFA (111 % consommé).");
  assert.match(demander("Mon budget ?", { budgets: [] })!, /aucun budget pour janvier 2027/);
});

test("solde, dépenses, achat et épargne", () => {
  assert.equal(demander("Quel est mon solde ?"), "Il y a 35 000 FCFA dans votre porte-monnaie.");
  assert.equal(demander("Combien ai-je dépensé ce mois-ci ?"), "Vous avez dépensé 35 000 FCFA en janvier 2027.\nTransport : 20 000 FCFA\nÉquipement : 15 000 FCFA");
  assert.match(demander("Puis-je acheter un bureau à 40 000 FCFA ?")!, /il manque 5 000 FCFA/);
  assert.match(demander("Puis-je payer 10000 ?")!, /il resterait 25 000 FCFA/);
  assert.match(demander("Épargner 60 000 en 6 mois")!, /sur 6 mois représente 10 000 FCFA/);
  assert.match(demander("Quels conseils pour mon argent ?")!, /Budget Transport dépassé/);
});

test("une donnée absente est dite, jamais remplacée par zéro", () => {
  for (const question of ["Quel est mon solde ?", "Mon budget ?", "Mes dépenses ?", "Puis-je acheter à 5 000 ?"]) {
    assert.match(demander(question, {})!, /Je ne peux pas lire/, question);
  }
});

test("une question générale n'est pas prise pour une question personnelle", () => {
  for (const question of ["Comment fixer mon premier budget ?", "Pourquoi épargner ?", "Qu’est-ce qu’un budget ?", "Bonjour Adja"]) {
    assert.equal(demander(question), null, question);
  }
});

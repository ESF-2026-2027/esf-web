import assert from "node:assert/strict";
import { test } from "node:test";
import type { Budget, Depense, Operation } from "../mon-argent/types.ts";
import { conseiller, conseilFinDeMois, conseilHausse, conseilsBudgets } from "./regles.ts";

const clair = (texte?: string) => texte?.replace(/\s/g, " ");
const budget = (categorie: string, depense: number, mois = "2027-01"): Budget => ({ id: categorie, categorie, mois, montant: 18_000, depense });
const depense = (montant: number, date: string, statut: Depense["statut"] = "ENREGISTREE"): Depense => ({
  id: date, libelle: "Test", categorie: "Transport", montant, date, source: "MANUELLE", statut, numeroCommande: null
});
const operation = (montant: number | null, date: string, statut: Operation["statut"] = "CONFIRMEE"): Operation => ({
  id: date, type: "PAIEMENT", libelle: "Achat", montant, statut, date
});

test("budget : conseil dès 80 %, le plus entamé d'abord, pour le mois en cours seulement", () => {
  const conseils = conseilsBudgets(
    [budget("Services", 14_399), budget("Équipement", 15_000), budget("Transport", 18_000), budget("Autre", 20_000), budget("Formation", 20_000, "2026-12")],
    "2027-01-22"
  );
  assert.deepEqual(conseils.map(c => [clair(c.titre), c.niveau]), [
    ["Budget Autre dépassé", "URGENT"],
    ["Budget Transport épuisé", "URGENT"],
    ["Budget Équipement consommé à 83 %", "ALERTE"]
  ]);
  // Du 22 au 31 janvier : 10 jours, aujourd'hui compris.
  assert.match(clair(conseils[2].texte)!, /Il reste 3 000 FCFA .* 300 FCFA par jour/);
});

test("hausse : comparée à la même date, pas au mois entier", () => {
  const decembre = [depense(10_000, "2026-12-05"), depense(40_000, "2026-12-20")];
  const conseil = conseilHausse([...decembre, depense(15_000, "2027-01-04")], "2027-01-10");
  assert.equal(clair(conseil?.titre), "Dépenses en hausse de 50 %");
  assert.match(clair(conseil?.texte)!, /15 000 FCFA ce mois-ci, contre 10 000 FCFA à la même date en décembre 2026/);
  assert.equal(conseilHausse([...decembre, depense(10_999, "2027-01-04")], "2027-01-10"), null, "moins de 10 %");
  assert.ok(conseilHausse([...decembre, depense(11_000, "2027-01-04")], "2027-01-10"), "10 % pile");
});

test("hausse : mois précédent déjà dépassé, même sans dépense à la même date", () => {
  const conseil = conseilHausse([depense(5_000, "2026-12-20"), depense(6_000, "2027-01-01")], "2027-01-01");
  assert.equal(conseil?.titre, "Vous avez déjà dépensé plus qu’en décembre 2026");
});

test("hausse : rien sans mois précédent, ni pour une dépense non confirmée", () => {
  assert.equal(conseilHausse([depense(9_000, "2027-01-01")], "2027-01-10"), null);
  const decembre = depense(5_000, "2026-12-02");
  assert.equal(conseilHausse([decembre, depense(9_000, "2027-01-02", "PROPOSEE"), depense(9_000, "2027-01-03", "REJETEE")], "2027-01-10"), null);
  // Le 31 mars se compare à tout février.
  assert.ok(conseilHausse([depense(5_000, "2027-02-28"), depense(5_500, "2027-03-31")], "2027-03-31"));
});

test("fin de mois : négative au rythme des 30 derniers jours", () => {
  const achats = [operation(-45_000, "2027-01-01T10:00:00Z"), operation(50_000, "2027-01-01T09:00:00Z")];
  // 1 500 FCFA par jour pendant 30 jours : 45 000 à trouver, pour un solde de 5 000.
  const conseil = conseilFinDeMois(5_000, achats, "2027-01-01");
  assert.match(clair(conseil?.texte)!, /environ 1 500 FCFA par jour, il manquerait 40 000 FCFA/);
  assert.equal(conseilFinDeMois(45_000, achats, "2027-01-01"), null, "zéro pile n'est pas négatif");
  assert.equal(conseilFinDeMois(0, achats, "2027-01-31"), null, "dernier jour du mois");
});

test("fin de mois : ignore les opérations anciennes, échouées, sans montant ou sans date", () => {
  const ignorees = [
    operation(-90_000, "2026-12-01T10:00:00Z"), operation(-90_000, "2027-01-01T10:00:00Z", "ECHOUEE"),
    operation(null, "2027-01-01T11:00:00Z"), operation(-90_000, "")
  ];
  assert.equal(conseilFinDeMois(0, ignorees, "2027-01-01"), null);
});

test("une donnée manquante ne fait taire que ses règles, et l'urgent passe devant", () => {
  assert.deepEqual(conseiller({}, "2027-01-01"), []);
  assert.deepEqual(conseiller({ budgets: [budget("Équipement", 15_000)], solde: 0 }, "2027-01-01").map(c => c.cle), ["budget-Équipement"]);
  const cles = conseiller(
    { solde: 0, operations: [operation(-3_000, "2027-01-01T10:00:00Z")], budgets: [budget("Équipement", 15_000)], depenses: [depense(1, "2026-12-01"), depense(2, "2027-01-01")] },
    "2027-01-01"
  ).map(c => c.cle);
  assert.deepEqual(cles, ["fin-de-mois", "budget-Équipement", "hausse"]);
});

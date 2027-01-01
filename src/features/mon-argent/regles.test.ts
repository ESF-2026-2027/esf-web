import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aujourdhui,
  dateValide,
  decalerMois,
  depassementPrevu,
  doublonProbable,
  etatBudget,
  filtrerDepenses,
  filtrerOperations,
  formaterMontant,
  lireMontant,
  moisDe,
  normaliserTelephone,
  totalCompte,
  totauxParCategorie
} from "./regles.ts";
import type { Depense, Operation, StatutDepense } from "./types.ts";

test("budget de la démonstration : 15 000 sur 18 000 donne 83 % et une alerte", () => {
  assert.deepEqual(etatBudget({ montant: 18_000, depense: 15_000 }), { reste: 3_000, pourcentage: 83, niveau: "ALERTE" });
});

test("les seuils de 80 % et 100 % sont exacts, et l'arrondi ne les devance pas", () => {
  assert.equal(etatBudget({ montant: 1_000, depense: 799 }).niveau, "NORMAL");
  assert.equal(etatBudget({ montant: 1_000, depense: 799 }).pourcentage, 79);
  assert.equal(etatBudget({ montant: 1_000, depense: 800 }).niveau, "ALERTE");
  assert.equal(etatBudget({ montant: 1_000, depense: 999 }).pourcentage, 99);
  assert.equal(etatBudget({ montant: 1_000, depense: 1_000 }).niveau, "EPUISE");
  assert.deepEqual(etatBudget({ montant: 1_000, depense: 1_001 }), { reste: -1, pourcentage: 100, niveau: "DEPASSE" });
});

test("un montant est un entier positif, avec ou sans espaces", () => {
  assert.equal(lireMontant("50 000"), 50_000);
  assert.equal(lireMontant("50\u202f000"), 50_000);
  for (const refuse of ["", "0", "-5", "12,5", "12.5", "1e5", "abc", "100000001"]) assert.equal(lireMontant(refuse), null, refuse);
  assert.equal(formaterMontant(50_000), "50\u00a0000\u00a0FCFA");
});

test("un numéro camerounais est ramené au format 237", () => {
  for (const saisie of ["670000000", "6 70 00 00 00", "+237 670 000 000", "00237670000000", "237670000000"]) {
    assert.equal(normaliserTelephone(saisie), "237670000000", saisie);
  }
  for (const refuse of ["", "270000000", "67000000", "+33612345678"]) assert.equal(normaliserTelephone(refuse), null, refuse);
});

test("les dates suivent le calendrier et l'heure du Cameroun", () => {
  assert.equal(dateValide("2027-02-31"), false);
  assert.equal(dateValide("2028-02-29"), true);
  assert.equal(aujourdhui(new Date("2026-12-31T23:30:00Z")), "2027-01-01");
  assert.equal(decalerMois("2026-12", 1), "2027-01");
  assert.equal(decalerMois("2027-01", -12), "2026-01");
  assert.equal(moisDe("2026-12-31T23:30:00Z"), "2027-01");
});

test("seules les dépenses confirmées comptent", () => {
  const depense = (statut: StatutDepense, date = "2027-01-05"): Depense => ({
    id: statut, libelle: "Test", categorie: "Transport", montant: 100, date, source: "MANUELLE", statut, numeroCommande: null
  });
  const depenses = [
    depense("PROPOSEE"), depense("REJETEE"), depense("PREVISIONNELLE"), depense("ENREGISTREE"), depense("JUSTIFIEE"),
    depense("ENREGISTREE", "2026-12-31")
  ];
  assert.equal(totalCompte(depenses, "2027-01"), 200);
  assert.equal(totalCompte(depenses), 300);
});

test("l'historique se filtre par type et par mois", () => {
  const operation = (id: string, type: Operation["type"], date: string): Operation => ({
    id, type, date, libelle: id, montant: 1, statut: "CONFIRMEE"
  });
  const operations = [operation("a", "RECHARGE", "2027-01-02T10:00:00Z"), operation("b", "PAIEMENT", "2026-12-02T10:00:00Z")];
  assert.deepEqual(filtrerOperations(operations, "", "").map(o => o.id), ["a", "b"]);
  assert.deepEqual(filtrerOperations(operations, "PAIEMENT", "").map(o => o.id), ["b"]);
  assert.deepEqual(filtrerOperations(operations, "PAIEMENT", "2027-01"), []);
});

const achat = (id: string, champs: Partial<Depense> = {}): Depense => ({
  id, libelle: "Écran de bureau", categorie: "Équipement", montant: 15_000, date: "2027-01-05",
  source: "MANUELLE", statut: "ENREGISTREE", numeroCommande: null, ...champs
});

test("un doublon probable a le même montant et le même jour, et n'a pas été rejeté", () => {
  const connues = [achat("a", { statut: "REJETEE" }), achat("b", { statut: "PROPOSEE", montant: 2_500 })];
  assert.equal(doublonProbable(connues, { montant: 2_500, date: "2027-01-05" })?.id, "b");
  assert.equal(doublonProbable(connues, { montant: 15_000, date: "2027-01-05" }), undefined);
  assert.equal(doublonProbable(connues, { montant: 2_500, date: "2027-01-06" }), undefined);
});

test("les filtres de dépenses se combinent, et la recherche ignore accents et majuscules", () => {
  const depenses = [
    achat("a"),
    achat("b", { source: "ESHOP", numeroCommande: "CMD-42" }),
    achat("c", { libelle: "Taxi", categorie: "Transport", date: "2026-12-30" })
  ];
  const ids = (filtres: Partial<Parameters<typeof filtrerDepenses>[1]>) =>
    filtrerDepenses(depenses, { mois: "", categorie: "", source: "", texte: "", ...filtres }).map(d => d.id).join("");
  assert.equal(ids({}), "abc");
  assert.equal(ids({ texte: " ECRAN " }), "ab");
  assert.equal(ids({ texte: "cmd-42" }), "b");
  assert.equal(ids({ texte: "ecran", source: "MANUELLE" }), "a");
  assert.equal(ids({ mois: "2026-12", categorie: "Transport" }), "c");
});

test("les totaux par catégorie ne comptent que les dépenses confirmées", () => {
  const depenses = [
    achat("a", { categorie: "Transport", montant: 500 }),
    achat("b"),
    achat("c", { montant: 1_000 }),
    achat("d", { categorie: "Services", statut: "PROPOSEE" })
  ];
  assert.deepEqual(totauxParCategorie(depenses), [["Équipement", 16_000], ["Transport", 500]]);
});

test("le dépassement est prévu avant l'achat, seulement pour la bonne catégorie et le bon mois", () => {
  const budgets = [{ id: "b", categorie: "Équipement", mois: "2027-01", montant: 18_000, depense: 15_000 }];
  const achete = { categorie: "Équipement", mois: "2027-01", montant: 10_000 };
  assert.equal(depassementPrevu(budgets, achete), 7_000);
  assert.equal(depassementPrevu(budgets, { ...achete, montant: 3_000 }), 0, "100 % pile n'est pas un dépassement");
  assert.equal(depassementPrevu(budgets, { ...achete, mois: "2027-02" }), 0);
  assert.equal(depassementPrevu(budgets, { ...achete, categorie: "Transport" }), 0);
});

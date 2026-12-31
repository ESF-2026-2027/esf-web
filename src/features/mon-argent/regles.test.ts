import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aujourdhui,
  dateValide,
  decalerMois,
  etatBudget,
  filtrerOperations,
  formaterMontant,
  lireMontant,
  moisDe,
  normaliserTelephone,
  totalCompte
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

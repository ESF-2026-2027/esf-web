import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { depassementPrevu, etatBudget, moisCourant } from "../../features/mon-argent/regles.ts";
import { ACHATS_DEMO } from "../../features/mon-argent/types.ts";
import { schemaDepense, schemaRecharge } from "../validation.ts";
import * as demo from "./donnees.ts";

const demande = { montant: 50_000, operateur: "MTN" as const, telephone: "237670000000", cle: crypto.randomUUID() };

beforeEach(async () => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["Date"], now: new Date("2027-01-05T10:00:00Z") });
  await demo.reinitialiser();
});

test("scénario d'Awa : recharge, budget, achat, confirmation, alerte à 83 %", async () => {
  const recharge = await demo.recharger(demande);
  assert.equal(recharge.statut, "EN_ATTENTE");
  assert.equal((await demo.lirePorteMonnaie()).solde, 0);
  mock.timers.tick(5_000);
  assert.equal((await demo.suivreRecharge(recharge.id)).statut, "CONFIRMEE");
  assert.equal((await demo.lirePorteMonnaie()).solde, 50_000);

  await demo.creerBudget({ categorie: "Équipement", mois: moisCourant(), montant: 18_000 });
  await demo.simulerAchat("PREMIER");
  assert.equal((await demo.lirePorteMonnaie()).solde, 35_000);
  assert.equal((await demo.lireBudgets())[0].depense, 0, "une dépense proposée ne compte pas");

  const [proposee] = await demo.lireDepenses();
  await demo.deciderDepense(proposee.id, { decision: "CONFIRMER" });
  assert.deepEqual(etatBudget((await demo.lireBudgets())[0]), { reste: 3_000, pourcentage: 83, niveau: "ALERTE" });
  await assert.rejects(demo.deciderDepense(proposee.id, { decision: "REJETER" }), { statut: 409 });

  const achat = { ...ACHATS_DEMO.SECOND, mois: moisCourant() };
  assert.equal(depassementPrevu(await demo.lireBudgets(), achat), 7_000, "averti avant le second achat");
  await demo.simulerAchat("SECOND");
  assert.equal((await demo.lirePorteMonnaie()).solde, 25_000, "un dépassement ne bloque pas le paiement");
});

test("un achat est refusé si le solde ne suffit pas", async () => {
  await assert.rejects(demo.simulerAchat("SECOND"), { statut: 409 });
  assert.equal((await demo.lireDepenses()).length, 0);
});

test("double envoi : une seule recharge et un seul crédit", async () => {
  const [a, b] = await Promise.all([demo.recharger(demande), demo.recharger(demande)]);
  assert.equal(a.id, b.id);
  mock.timers.tick(5_000);
  await Promise.all([demo.lirePorteMonnaie(), demo.suivreRecharge(a.id)]);
  assert.equal((await demo.lirePorteMonnaie()).solde, 50_000);
  assert.equal((await demo.lireOperations()).length, 1);
});

test("une recharge échouée ne change pas le solde", async () => {
  const { id } = await demo.recharger({ ...demande, simulerEchec: true });
  mock.timers.tick(5_000);
  assert.equal((await demo.suivreRecharge(id)).statut, "ECHOUEE");
  assert.equal((await demo.lirePorteMonnaie()).solde, 0);
});

test("un seul budget par catégorie et par mois", async () => {
  const budget = { categorie: "Transport" as const, mois: "2027-01", montant: 10_000 };
  await demo.creerBudget(budget);
  await assert.rejects(demo.creerBudget(budget), { statut: 409 });
  await demo.creerBudget({ ...budget, mois: "2027-02" });
});

test("dépassement : un seul mail simulé par budget, et aucun à 100 % pile", async () => {
  const depense = { libelle: "Bureau", categorie: "Équipement" as const, date: "2027-01-05" };
  await demo.creerBudget({ categorie: "Équipement", mois: "2027-01", montant: 18_000 });
  await demo.creerDepense({ ...depense, montant: 18_000 });
  assert.equal((await demo.lireMails()).length, 0);
  await demo.creerDepense({ ...depense, montant: 7_000 });
  const [mail] = await demo.lireMails();
  assert.equal(mail.objet, "Votre budget Équipement est dépassé");
  assert.match(mail.texte.replace(/\s/g, " "), /25 000 FCFA sur 18 000 FCFA en janvier 2027, soit 7 000 FCFA de trop/);
  await demo.fermerMails();
  await demo.creerDepense({ ...depense, montant: 1_000 });
  assert.equal((await demo.lireMails()).length, 0);
});

test("le BFF refuse les saisies invalides", () => {
  const depense = { libelle: "Taxi", categorie: "Transport", montant: 500, date: "2027-01-05" };
  assert.equal(schemaDepense.safeParse(depense).success, true);
  for (const erreur of [{ montant: -1 }, { montant: 1.5 }, { montant: "500" }, { date: "2027-01-06" }, { date: "2026-02-31" }, { categorie: "Inconnue" }, { libelle: " " }]) {
    assert.equal(schemaDepense.safeParse({ ...depense, ...erreur }).success, false, JSON.stringify(erreur));
  }
  assert.equal(schemaRecharge.parse({ ...demande, telephone: "6 70 00 00 00" }).telephone, "237670000000");
  assert.equal(schemaRecharge.safeParse({ ...demande, telephone: "123" }).success, false);
});

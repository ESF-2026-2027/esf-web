import assert from "node:assert/strict";
import { test } from "node:test";
import { convertirOperation, convertirPorteMonnaie, convertirRecharge, extraireListe } from "./conversionKernel.ts";

test("porte-monnaie : un solde absent est refusé, jamais remplacé par zéro", () => {
  assert.deepEqual(convertirPorteMonnaie({ id: "w1", balance: 35000 }), { id: "w1", solde: 35000 });
  assert.deepEqual(convertirPorteMonnaie({ id: "w1", balance: 0 }), { id: "w1", solde: 0 });
  assert.equal(convertirPorteMonnaie({ id: "w1", balance: null }), null);
  assert.equal(convertirPorteMonnaie({}), null);
});

test("recharge : tous les statuts du Kernel sont traduits", () => {
  const statut = (status: string) => convertirRecharge({ orderId: "r1", amount: 50000, status })?.statut;
  assert.equal(statut("PENDING_PAYMENT"), "EN_ATTENTE");
  assert.equal(statut("RECHARGED"), "CONFIRMEE");
  for (const echec of ["FAILED", "CANCELLED", "EXPIRED"]) assert.equal(statut(echec), "ECHOUEE");
  assert.equal(statut("NOUVEAU_STATUT"), "EN_ATTENTE");
});

test("recharge : seul un lien de paiement https est transmis", () => {
  const lien = (redirectUrl: string) => convertirRecharge({ orderId: "r1", amount: 1, redirectUrl })?.lienPaiement;
  assert.equal(lien("https://pay.example/1"), "https://pay.example/1");
  assert.equal(lien("javascript:alert(1)"), null);
});

test("opération : le sens vient du type, et un montant absent reste inconnu", () => {
  assert.equal(convertirOperation({ id: "1", type: "RECHARGE", amount: 50000 })?.montant, 50000);
  assert.equal(convertirOperation({ id: "2", type: "PAYMENT", amount: 15000 })?.montant, -15000);
  assert.equal(convertirOperation({ id: "3", transactionType: "WALLET_DEBIT" })?.montant, null);
  assert.equal(convertirOperation({ id: "4", status: "PENDING" })?.statut, "EN_ATTENTE");
  assert.equal(convertirOperation({ id: "5", status: "FAILED" })?.statut, "ECHOUEE");
});

test("une liste du Kernel est lue simple ou paginée, et rien d'autre", () => {
  assert.deepEqual(extraireListe([{ id: "a" }, null]), [{ id: "a" }]);
  assert.deepEqual(extraireListe({ content: [{ id: "a" }], totalPages: 1 }), [{ id: "a" }]);
  for (const refuse of [null, undefined, "texte", {}, { content: null }]) assert.equal(extraireListe(refuse), null);
});

test("opération : le sens vient du type, comme chez Yowyob", () => {
  const lire = (champs: Record<string, unknown>) => {
    const operation = convertirOperation({ id: "1", amount: 15000, status: "SUCCESS", ...champs });
    return [operation?.type, operation?.montant, operation?.libelle];
  };
  const uuid = "fa58bca8-04ef-454f-a29f-84d6dae56d15";
  assert.deepEqual(lire({ type: "TRANSFER_OUT", counterpartyName: "Boutique Nova" }), ["PAIEMENT", -15000, "Paiement à Boutique Nova"]);
  assert.deepEqual(lire({ type: "TRANSFER_IN", counterpartyName: "Ali" }), ["AUTRE", 15000, "Reçu de Ali"]);
  assert.deepEqual(lire({ type: "CREDIT", reference: `wallet-recharge:${uuid}` }), ["RECHARGE", 15000, "Recharge du porte-monnaie"]);
  assert.deepEqual(lire({ type: "REFUND", reference: uuid }), ["AUTRE", 15000, "Argent reçu"]);
  assert.deepEqual(lire({ type: "DEBIT", reference: "Facture 2027-01" }), ["PAIEMENT", -15000, "Facture 2027-01"]);
  assert.deepEqual(lire({ type: "BILLING" }), ["PAIEMENT", -15000, "Paiement"]);
});

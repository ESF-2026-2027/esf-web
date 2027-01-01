import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { refusRecu, TAILLE_MAX_RECU } from "../../features/organisation/recu.ts";
import { schemaDepenseEmploye } from "../validationOrganisation.ts";
import * as demo from "./organisation.ts";

const AWA = { organisation: "studio-mboa", employe: "Awa" };
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const saisie = { espace: "studio-mboa", montant: "6 500", categorie: "Transport", motif: " Taxi client " };
const lire = (champs: object) => schemaDepenseEmploye.safeParseAsync({ ...saisie, ...champs });

beforeEach(() => demo.reinitialiserOrganisation());

test("une dépense soumise attend la décision, en tête de liste", async () => {
  const demande = await schemaDepenseEmploye.parseAsync({ ...saisie, recu: new File([JPG], "taxi.jpg") });
  await demo.soumettreDepense(AWA, demande);
  const [depense] = await demo.lireMesDepenses(AWA);
  assert.equal(depense.statut, "A_VALIDER");
  assert.equal(depense.montant, 6_500);
  assert.equal(depense.motif, "Taxi client");
  assert.equal(depense.recu, "taxi.jpg");
  assert.equal(depense.motifRejet, null);
});

test("un employé ne voit ni les dépenses d'un collègue ni celles d'une autre organisation", async () => {
  await demo.soumettreDepense({ ...AWA, employe: "Paul" }, await schemaDepenseEmploye.parseAsync(saisie));
  await demo.soumettreDepense({ ...AWA, organisation: "collectif-nova" }, await schemaDepenseEmploye.parseAsync(saisie));
  const miennes = await demo.lireMesDepenses(AWA);
  assert.ok(miennes.every(depense => depense.employe === "Awa" && depense.organisation === "studio-mboa"));
  assert.equal(miennes.length, 2, "seules les deux dépenses de départ");
});

test("toute dépense rejetée porte un motif", async () => {
  const rejetees = (await demo.lireMesDepenses(AWA)).filter(depense => depense.statut === "REJETEE");
  assert.ok(rejetees.length > 0);
  assert.ok(rejetees.every(depense => depense.motifRejet));
});

test("le BFF refuse les saisies invalides", async () => {
  assert.equal((await lire({})).success, true, "le reçu est facultatif");
  for (const erreur of [{ montant: "0" }, { montant: "12,5" }, { montant: undefined }, { categorie: "Inconnue" }, { motif: " " }, { motif: "x".repeat(201) }]) {
    assert.equal((await lire(erreur)).success, false, JSON.stringify(erreur));
  }
});

test("le reçu est jugé sur son contenu et sa taille, pas sur son nom", async () => {
  const html = new File(["<script>"], "recu.jpg", { type: "image/jpeg" });
  assert.equal((await lire({ recu: html })).success, false);
  const lourd = new File([JPG, new Uint8Array(TAILLE_MAX_RECU)], "recu.jpg");
  assert.equal((await lire({ recu: lourd })).success, false);
  assert.equal((await lire({ recu: new File(["%PDF-1.7"], "recu.pdf") })).success, true);
  assert.equal((await lire({ recu: "recu.jpg" })).success, false);
  assert.equal(refusRecu({ type: "image/jpeg", size: TAILLE_MAX_RECU }), null);
  assert.ok(refusRecu({ type: "image/heic", size: 10 }));
});

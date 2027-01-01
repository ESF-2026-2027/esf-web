import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { refusRecu, TAILLE_MAX_RECU } from "../../features/organisation/recu.ts";
import { schemaDecisionResponsable, schemaDepenseEmploye } from "../validationOrganisation.ts";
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

const RESPONSABLE = { organisation: "collectif-nova", employe: "Awa" };
const PAUL = { organisation: "collectif-nova", employe: "Paul" };

test("le responsable rejette avec un motif, et l'employé le lit", async () => {
  const [depense] = await demo.lireDepensesOrganisation("collectif-nova");
  await demo.deciderDepense(RESPONSABLE, depense.id, { decision: "REJETER", motif: "Reçu manquant" });
  const [lue] = await demo.lireMesDepenses(PAUL);
  assert.deepEqual([lue.id, lue.statut, lue.motifRejet], [depense.id, "REJETEE", "Reçu manquant"]);
  await assert.rejects(demo.deciderDepense(RESPONSABLE, depense.id, { decision: "APPROUVER" }), { statut: 409 });
});

test("personne ne décide pour soi ni pour une autre organisation", async () => {
  const mienne = await demo.soumettreDepense(RESPONSABLE, await schemaDepenseEmploye.parseAsync(saisie));
  await assert.rejects(demo.deciderDepense(RESPONSABLE, mienne.id, { decision: "APPROUVER" }), { statut: 403 });
  await assert.rejects(
    demo.deciderDepense({ organisation: "studio-mboa", employe: "Mireille" }, mienne.id, { decision: "APPROUVER" }),
    { statut: 404 }
  );
  assert.equal((await demo.lireMesDepenses(RESPONSABLE))[0].statut, "A_VALIDER");
});

test("un rejet sans motif est refusé", () => {
  const lireDecision = (decision: object) => schemaDecisionResponsable.safeParse(decision).success;
  assert.equal(lireDecision({ decision: "APPROUVER" }), true);
  assert.equal(lireDecision({ decision: "REJETER", motif: "Doublon" }), true);
  for (const refusee of [{ decision: "REJETER" }, { decision: "REJETER", motif: "  " }, { decision: "REMBOURSER" }, {}]) {
    assert.equal(lireDecision(refusee), false, JSON.stringify(refusee));
  }
});

test("le reçu se lit par son auteur et par le responsable, pas par un collègue", async () => {
  const demande = await schemaDepenseEmploye.parseAsync({ ...saisie, recu: new File([JPG], "taxi.png") });
  const { id } = await demo.soumettreDepense(PAUL, demande);
  assert.equal((await demo.lireRecu(PAUL, false, id)).type, "image/jpeg", "type lu dans le contenu");
  assert.deepEqual((await demo.lireRecu(RESPONSABLE, true, id)).octets, JPG);
  await assert.rejects(demo.lireRecu({ ...PAUL, employe: "Samuel" }, false, id), { statut: 404 });
  await assert.rejects(demo.lireRecu({ ...RESPONSABLE, organisation: "studio-mboa" }, true, id), { statut: 404 });
});

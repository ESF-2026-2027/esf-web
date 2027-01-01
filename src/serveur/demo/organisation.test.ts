import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { refusRecu, TAILLE_MAX_RECU } from "../../features/organisation/recu.ts";
import { etatBudget, moisCourant } from "../../features/mon-argent/regles.ts";
import { suivreBudget, suivreCategorie } from "../../features/organisation/regles.ts";
import { schemaBudgetOrganisation, schemaDecisionResponsable, schemaDepenseEmploye } from "../validationOrganisation.ts";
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

const NOVA = "collectif-nova";
const suivreTransport = async () => {
  const budget = (await demo.lireBudgets(NOVA)).find(({ categorie }) => categorie === "Transport")!;
  const { realise, engage, disponible, resteAEngager } = suivreBudget(budget, await demo.lireDepensesOrganisation(NOVA));
  return { montant: budget.montant, realise, engage, disponible, resteAEngager };
};

test("une dépense à valider est engagée, puis réalisée une fois approuvée", async () => {
  assert.deepEqual(await suivreTransport(), { montant: 8_000, realise: 0, engage: 6_500, disponible: 8_000, resteAEngager: 1_500 });
  await demo.deciderDepense(RESPONSABLE, "demo-a-valider", { decision: "APPROUVER" });
  const apres = await suivreTransport();
  assert.deepEqual(apres, { montant: 8_000, realise: 6_500, engage: 0, disponible: 1_500, resteAEngager: 1_500 });
  assert.equal(etatBudget({ montant: apres.montant, depense: apres.realise }).niveau, "ALERTE");
});

test("une dépense rejetée libère le budget, un dépassement ne bloque pas", async () => {
  await demo.soumettreDepense(PAUL, await schemaDepenseEmploye.parseAsync({ ...saisie, montant: "5 000" }));
  assert.equal((await suivreTransport()).resteAEngager, -3_500);
  await demo.deciderDepense(RESPONSABLE, "demo-a-valider", { decision: "REJETER", motif: "Doublon" });
  assert.equal((await suivreTransport()).resteAEngager, 3_000);
});

test("une dépense compte dans le mois du Cameroun et dans sa catégorie", async () => {
  const [modele] = await demo.lireDepensesOrganisation(NOVA);
  // 23 h 30 UTC le 31 janvier : déjà le 1er février à Douala.
  const depenses = [{ ...modele, soumiseLe: "2027-01-31T23:30:00Z" }];
  assert.equal(suivreCategorie(depenses, "Transport", "2027-01").engage, 0);
  assert.equal(suivreCategorie(depenses, "Transport", "2027-02").engage, 6_500);
  assert.equal(suivreCategorie(depenses, "Fournitures", "2027-02").engage, 0);
});

test("un seul budget par catégorie et par mois, dans son organisation seulement", async () => {
  const demande = { categorie: "Transport", mois: moisCourant(), montant: 10_000 } as const;
  await assert.rejects(demo.creerBudget(NOVA, demande), { statut: 409 });
  const ailleurs = await demo.creerBudget("studio-mboa", demande);
  assert.ok((await demo.lireBudgets(NOVA)).every(budget => budget.id !== ailleurs.id));
  await assert.rejects(demo.modifierBudget(NOVA, ailleurs.id, 1), { statut: 404 });
  assert.equal((await demo.modifierBudget("studio-mboa", ailleurs.id, 12_000)).montant, 12_000);
});

test("le BFF refuse un budget invalide", () => {
  const budget = { espace: NOVA, categorie: "Transport", mois: "2027-01", montant: 50_000 };
  assert.equal(schemaBudgetOrganisation.safeParse(budget).success, true);
  for (const erreur of [{ montant: 0 }, { montant: 12.5 }, { montant: "50000" }, { mois: "2027-13" }, { categorie: "Inconnue" }, { espace: undefined }]) {
    assert.equal(schemaBudgetOrganisation.safeParse({ ...budget, ...erreur }).success, false, JSON.stringify(erreur));
  }
});

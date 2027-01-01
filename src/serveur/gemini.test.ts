import assert from "node:assert/strict";
import { test } from "node:test";
import { demandeGemini, lireReponseGemini, masquer } from "./gemini.ts";

test("rien de personnel dans ce qui part à l'IA", () => {
  const masquee = masquer("Je m’appelle Awa Ngono, awa@exemple.cm, +237 6 70 00 00 00, j'ai 485 000 FCFA, voir https://x.cm/awa");
  for (const interdit of ["Awa", "Ngono", "exemple", "670", "70 00", "485", "x.cm"]) assert.ok(!masquee.includes(interdit), `${interdit} : ${masquee}`);
  assert.equal(masquer("Comment épargner sur 12 mois avec la règle 50/30/20 ?").includes("12 mois"), true);
});

test("la demande ne contient que la question, et Google ne la garde pas", () => {
  const demande = demandeGemini("Comment fixer un budget de 18 000 ?");
  assert.deepEqual(Object.keys(demande).sort(), ["generation_config", "input", "model", "store", "system_instruction"]);
  assert.equal(demande.input, "Comment fixer un budget de [nombre] ?");
  assert.equal(demande.store, false);
});

test("la réponse se lit dans les étapes model_output, sinon elle est refusée", () => {
  const reponse = (status: string, text: unknown) => ({
    status,
    steps: [{ type: "thought", content: [{ type: "text", text: "réflexion" }] }, { type: "model_output", content: [{ type: "text", text }] }]
  });
  assert.equal(lireReponseGemini(reponse("completed", " Bonjour ")), "Bonjour");
  for (const refusee of [reponse("incomplete", "Bonj"), reponse("completed", ""), reponse("completed", 3), {}, null]) {
    assert.equal(lireReponseGemini(refusee), null);
  }
});

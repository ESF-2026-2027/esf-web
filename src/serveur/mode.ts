/** Données fictives, seulement si ESF_DONNEES vaut « demo ». Absente ou autre : vrais services. */
export const modeDemo = () => process.env.ESF_DONNEES === "demo";

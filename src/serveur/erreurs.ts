/** Erreur prévue, avec un message que l'écran peut montrer tel quel. */
export class ErreurMetier extends Error {
  readonly statut: number;
  readonly code: string;

  constructor(statut: number, code: string, message: string) {
    super(message);
    this.statut = statut;
    this.code = code;
  }
}

import { Info } from "lucide-react";
import { jouerPersonne } from "./actions";

/** Mode démonstration : passe de la responsable à l'employé, et inversement. */
export function NoteDemo({ paul }: { paul: boolean }) {
  return (
    <form className="note note-demo" action={jouerPersonne}>
      <Info size={16} aria-hidden="true" />
      <span>Démonstration : données fictives, perdues au redémarrage</span>
      <button className="btn btn-secondary" name="personne" value={paul ? "awa" : "paul"}>
        {paul ? "Voir comme Awa, responsable" : "Voir comme Paul, employé"}
      </button>
    </form>
  );
}

"use client";
import { useRef, useState } from "react";
import { messageDe } from "./api";

/** Un seul envoi à la fois, avec son erreur. */
export function useEnvoi() {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  // Verrou immédiat : deux clics peuvent arriver avant que React ne désactive le bouton.
  const verrou = useRef(false);

  async function lancer(action: () => Promise<void>) {
    if (verrou.current) return;
    verrou.current = true;
    setEnvoi(true);
    setErreur("");
    try {
      await action();
    } catch (echec) {
      setErreur(messageDe(echec));
    } finally {
      verrou.current = false;
      setEnvoi(false);
    }
  }

  return { envoi, erreur, setErreur, lancer };
}

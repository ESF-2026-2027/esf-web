"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ESPACE, lireUtilisateur } from "@/serveur/utilisateur";

/** Change d'espace, puis repart de l'accueil : aucune donnée de l'espace précédent ne reste affichée. */
export async function changerEspace(formulaire: FormData) {
  const id = formulaire.get("espace");
  const utilisateur = await lireUtilisateur();
  if (!utilisateur) redirect("/connexion");
  const espace = utilisateur.espaces.find(e => e.id === id);
  if (!espace) redirect("/espaces?refus=1");
  (await cookies()).set(COOKIE_ESPACE, espace.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90 });
  revalidatePath("/", "layout");
  redirect("/");
}

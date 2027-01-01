"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { modeDemo } from "@/serveur/mode";
import { COOKIE_ESPACE, COOKIE_PERSONNE } from "@/serveur/utilisateur";

/** Démonstration : passe d'Awa, responsable, à Paul, employé, dans la même organisation. */
export async function jouerPersonne(formulaire: FormData) {
  if (!modeDemo()) redirect("/");
  const options = { httpOnly: true, sameSite: "lax", path: "/" } as const;
  const biscuits = await cookies();
  biscuits.set(COOKIE_PERSONNE, formulaire.get("personne") === "paul" ? "paul" : "awa", options);
  biscuits.set(COOKIE_ESPACE, "collectif-nova", options);
  revalidatePath("/", "layout");
  redirect("/organisation");
}

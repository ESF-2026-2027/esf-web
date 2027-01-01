import type { Metadata } from "next";
import { EcranRecharger } from "@/features/mon-argent/EcranRecharger";

export const metadata: Metadata = { title: "Recharger" };

type Props = { searchParams: Promise<{ suivi?: string | string[] }> };

export default async function Page({ searchParams }: Props) {
  const { suivi } = await searchParams;
  return <EcranRecharger suivi={typeof suivi === "string" ? suivi : null} />;
}

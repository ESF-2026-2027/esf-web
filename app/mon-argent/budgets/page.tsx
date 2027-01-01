import type { Metadata } from "next";
import { EcranBudgets } from "@/features/mon-argent/EcranBudgets";

export const metadata: Metadata = { title: "Budgets" };

export default function Page() {
  return <EcranBudgets />;
}

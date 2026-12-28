import type { Metadata } from "next";
import { FormularioDeConta } from "@/components/app/formulario-de-conta";
import { voltaSegura } from "@/lib/volta";

export const metadata: Metadata = { title: "Entrar" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ volta?: string | string[] }> }) {
  return <FormularioDeConta modo="entrar" volta={voltaSegura((await searchParams).volta)} />;
}

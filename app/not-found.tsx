import type { Metadata } from "next";
import { Cena } from "@/components/app/cena";
import { LinkComPinca } from "@/components/app/pinca";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 overflow-x-clip p-6 text-center">
      <Cena humor="erro" />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Essa página não existe</h1>
        <p className="mt-1.5 text-muted-foreground">O endereço mudou ou o lead foi excluído.</p>
      </div>
      <LinkComPinca href="/" className={buttonVariants()}>Voltar ao início</LinkComPinca>
    </main>
  );
}

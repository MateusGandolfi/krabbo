import Link from "next/link";
import { Marca } from "@/components/app/marca";
import { Vidro } from "@/components/app/vidro";
import { buttonVariants } from "@/components/ui/button";

export default function NaoEncontrada() {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Vidro className="grid max-w-md justify-items-center gap-4 p-10 text-center">
        <Marca className="size-20" />
        <h1 className="text-2xl font-semibold">Essa página não existe</h1>
        <p className="text-muted-foreground">O endereço mudou ou o lead foi excluído.</p>
        <Link href="/" className={buttonVariants()}>Voltar ao início</Link>
      </Vidro>
    </main>
  );
}

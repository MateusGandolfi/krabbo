import { redirect } from "next/navigation";
import { Marca } from "@/components/app/marca";
import { Vidro } from "@/components/app/vidro";
import { usuarioAtual } from "@/lib/dados";

export default async function Layout({ children }: { children: React.ReactNode }) {
  if (await usuarioAtual()) redirect("/");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Vidro className="grid w-full max-w-md gap-8 p-7 sm:p-10">
        <p className="flex items-center gap-3 text-2xl font-bold tracking-tight"><Marca className="size-11" /> Krabbo</p>
        {children}
      </Vidro>
    </main>
  );
}

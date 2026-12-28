import { redirect } from "next/navigation";
import { Palco } from "@/components/app/palco";
import { usuarioAtual } from "@/lib/dados";

export default async function Layout({ children }: { children: React.ReactNode }) {
  if (await usuarioAtual()) redirect("/");
  return <Palco>{children}</Palco>;
}

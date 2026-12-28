import { cookies } from "next/headers";
import { BarraLateral } from "@/components/app/barra-lateral";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { buscarQuadros, exigirUsuario } from "@/lib/dados";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const usuario = await exigirUsuario();
  const [quadros, biscoitos] = await Promise.all([buscarQuadros(usuario.id), cookies()]);
  return (
    <SidebarProvider defaultOpen={biscoitos.get("sidebar_state")?.value !== "false"}>
      <BarraLateral usuario={{ nome: usuario.name, email: usuario.email }} quadros={quadros} />
      <SidebarInset className="gap-3 p-2 md:p-3">{children}</SidebarInset>
    </SidebarProvider>
  );
}

"use client";

import { ChevronsUpDown, Kanban, LayoutDashboard, LogOut, Plus, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupLabel, SidebarHeader, SidebarMenu,
  SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { conta } from "@/lib/auth-client";
import { DialogoDeQuadro } from "./dialogo-de-quadro";
import { Marca } from "./marca";

const PAGINAS = [
  { nome: "Início", href: "/", icone: LayoutDashboard },
  { nome: "Boards", href: "/boards", icone: Kanban },
  { nome: "Contatos", href: "/contatos", icone: Users },
  { nome: "Configurações", href: "/configuracoes", icone: Settings },
];

export function BarraLateral({ usuario, quadros }: { usuario: { nome: string; email: string }; quadros: { id: string; nome: string; leads: number }[] }) {
  const caminho = usePathname();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const [criando, setCriando] = useState(false);
  const fechar = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-3 group-data-[collapsible=icon]:p-2">
        <Link href="/" onClick={fechar} className="flex items-center gap-2.5 overflow-hidden rounded-xl p-1 text-xl font-bold tracking-tight">
          <Marca className="size-7 shrink-0 group-data-[collapsible=icon]:size-6" />
          <span className="group-data-[collapsible=icon]:hidden">Krabbo</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {PAGINAS.map((p) => (
              <SidebarMenuItem key={p.href}>
                <SidebarMenuButton isActive={caminho === p.href} tooltip={p.nome} render={<Link href={p.href} onClick={fechar} />}><p.icone /><span>{p.nome}</span></SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Seus boards</SidebarGroupLabel>
          <SidebarGroupAction aria-label="Novo board" onClick={() => setCriando(true)}><Plus /></SidebarGroupAction>
          <SidebarMenu>
            {quadros.map((q) => (
              <SidebarMenuItem key={q.id}>
                <SidebarMenuButton isActive={caminho.startsWith(`/boards/${q.id}`)} render={<Link href={`/boards/${q.id}`} onClick={fechar} />}><span>{q.nome}</span></SidebarMenuButton>
                <SidebarMenuBadge>{q.leads}</SidebarMenuBadge>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" aria-label="Sua conta" />}>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary font-semibold text-sidebar-primary-foreground">{usuario.nome.charAt(0).toUpperCase()}</span>
            <span className="grid min-w-0 flex-1 text-left leading-tight"><b className="truncate font-medium">{usuario.nome}</b><small className="truncate text-xs opacity-85">{usuario.email}</small></span>
            <ChevronsUpDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="min-w-52">
            <DropdownMenuItem render={<Link href="/configuracoes" onClick={fechar} />}><Settings /> Configurações</DropdownMenuItem>
            <DropdownMenuItem onClick={async () => { await conta.signOut(); router.replace("/entrar"); router.refresh(); }}><LogOut /> Sair</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
      <DialogoDeQuadro aberto={criando} mudar={setCriando} />
    </Sidebar>
  );
}

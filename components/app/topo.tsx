import Link from "next/link";
import { Fragment } from "react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Tema } from "./tema";
import { Vidro } from "./vidro";

export function Topo({ trilha = [], atual, children }: { trilha?: { nome: string; href: string }[]; atual: string; children?: React.ReactNode }) {
  return (
    <Vidro className="sticky top-2 md:top-3 z-20 flex min-h-14 flex-wrap items-center gap-2 px-3 py-2">
      <SidebarTrigger />
      <Breadcrumb className="mr-auto min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {trilha.map((t) => (
            <Fragment key={t.href}>
              <BreadcrumbItem className="max-sm:hidden"><BreadcrumbLink render={<Link href={t.href} />}>{t.nome}</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator className="max-sm:hidden" />
            </Fragment>
          ))}
          <BreadcrumbItem className="min-w-0"><h1 className="min-w-0"><BreadcrumbPage className="block truncate font-semibold">{atual}</BreadcrumbPage></h1></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {children}
      <Tema />
    </Vidro>
  );
}

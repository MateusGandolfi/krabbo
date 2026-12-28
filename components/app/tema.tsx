"use client";

import { Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function Tema() {
  const router = useRouter();
  const escolher = (claro: boolean) => {
    document.cookie = `tema=${claro ? "claro" : "escuro"}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Tema" />}><Sun className="dark:hidden" /><Moon className="hidden dark:block" /></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => escolher(true)}><Sun /> Claro</DropdownMenuItem>
        <DropdownMenuItem onClick={() => escolher(false)}><Moon /> Escuro</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function FiltroDeBoard({ quadros, atual }: { quadros: { id: string; nome: string }[]; atual: string }) {
  const router = useRouter();
  const itens = { "": "Todos os boards", ...Object.fromEntries(quadros.map((q) => [q.id, q.nome])) };
  return (
    <Select items={itens} value={atual} onValueChange={(id) => router.replace(id ? `/?board=${id}` : "/")}>
      <SelectTrigger aria-label="Board"><SelectValue /></SelectTrigger>
      <SelectContent>{Object.entries(itens).map(([id, nome]) => <SelectItem key={id} value={id}>{nome}</SelectItem>)}</SelectContent>
    </Select>
  );
}

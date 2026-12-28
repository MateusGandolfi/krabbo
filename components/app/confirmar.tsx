"use client";

import { useTransition } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function Confirmar({ aberto, fechar, titulo, texto, acao, confirmar }: { aberto: boolean; fechar: () => void; titulo: string; texto: string; acao: string; confirmar: () => Promise<void> }) {
  const [indo, iniciar] = useTransition();
  return (
    <AlertDialog open={aberto} onOpenChange={(a) => { if (!a) fechar(); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{titulo}</AlertDialogTitle><AlertDialogDescription>{texto}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button disabled={indo} onClick={() => iniciar(async () => { await confirmar(); fechar(); })}>{acao}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

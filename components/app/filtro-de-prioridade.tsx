import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const OPCOES: Record<string, string> = { "": "Prioridade", A: "Prioridade A", B: "Prioridade B", C: "Prioridade C" };

export function FiltroDePrioridade({ valor, mudar, className }: { valor: string; mudar: (valor: string) => void; className?: string }) {
  return (
    <Select items={OPCOES} value={valor} onValueChange={(v) => mudar(v ?? "")}>
      <SelectTrigger aria-label="Prioridade" className={cn("max-sm:order-1", className)}><SelectValue /></SelectTrigger>
      <SelectContent>{Object.entries(OPCOES).map(([id, nome]) => <SelectItem key={id} value={id}>{nome}</SelectItem>)}</SelectContent>
    </Select>
  );
}

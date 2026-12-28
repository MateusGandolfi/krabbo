import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function Campo({ rotulo, id, className, children, ...props }: React.ComponentProps<typeof Input> & { rotulo: string; id: string }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{rotulo}</Label>
      {children ?? <Input id={id} name={id} {...props} />}
    </div>
  );
}

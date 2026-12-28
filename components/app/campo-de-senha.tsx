"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Campo } from "./campo";

export function CampoDeSenha({ rotulo, id, aoMostrar, className, ...props }: React.ComponentProps<typeof Input> & { rotulo: string; id: string; aoMostrar?: (visivel: boolean) => void }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <Campo rotulo={rotulo} id={id}>
      <div className="relative">
        <Input id={id} name={id} data-senha="" type={visivel ? "text" : "password"} maxLength={128} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`pr-11 ${className ?? ""}`} {...props} />
        <button type="button" aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
          onMouseDown={(e) => e.preventDefault() /* mantém o foco no campo, senão o teclado do celular fecha */}
          onClick={() => { setVisivel(!visivel); aoMostrar?.(!visivel); }}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          {visivel ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
        </button>
      </div>
    </Campo>
  );
}

import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { cookies } from "next/headers";
import { Fundo } from "@/components/app/fundo";
import { Pinca } from "@/components/app/pinca";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const fonte = Bricolage_Grotesque({ subsets: ["latin"], variable: "--fonte" });

export const metadata: Metadata = {
  title: { default: "Krabbo", template: "%s · Krabbo" },
  description: "Acompanhe seus leads do primeiro contato à entrega.",
  robots: { index: false },
};
export const viewport: Viewport = { themeColor: "#7d0a14" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  // O tema vem no cookie: a página já chega na cor certa, sem script e sem piscar.
  const tema = (await cookies()).get("tema")?.value === "claro" ? "light" : "dark";
  return (
    <html lang="pt-BR" className={`${fonte.variable} ${tema}`}>
      {/* O Krabbo já tem tema escuro. O Dark Reader mexeria no HTML antes do React e daria erro de hidratação. */}
      <head><meta name="darkreader-lock" /></head>
      <body>
        <Fundo />
        <TooltipProvider><Pinca>{children}</Pinca></TooltipProvider>
        <Toaster position="bottom-center" theme={tema} />
      </body>
    </html>
  );
}

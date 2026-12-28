export const reais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: valor % 1 ? 2 : 0 });
export const haQuanto = (dias: number) => (dias === 0 ? "hoje" : dias === 1 ? "há 1 dia" : `há ${dias} dias`);
export const dataCurta = (dia: string) => dia.split("-").reverse().slice(0, 2).join("/");
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const celular = (n: string) => n.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
// "1.234,50" vira 1234.5. Vazio vira 0; texto sem número vira NaN e a validação recusa.
export const lerValor = (texto: string) => Number(texto.replace(/[R$\s.]/g, "").replace(",", ".") || 0);

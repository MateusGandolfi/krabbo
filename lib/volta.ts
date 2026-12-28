// Depois do login só dá para voltar ao pedido de conexão. Qualquer outro endereço é ignorado.
export const voltaSegura = (volta: unknown) => (typeof volta === "string" && volta.startsWith("/oauth/authorize?") ? volta : undefined);

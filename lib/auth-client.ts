"use client";

import { createAuthClient } from "better-auth/react";

export const conta = createAuthClient();

const ERROS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos.",
  USER_ALREADY_EXISTS: "Já existe uma conta com esse e-mail.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com esse e-mail.",
  INVALID_EMAIL: "Confira o e-mail.",
  INVALID_PASSWORD: "A senha atual não confere.",
  PASSWORD_TOO_SHORT: "A senha precisa de pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "A senha pode ter até 128 caracteres.",
};
export const explicar = (erro: { code?: string; status?: number }) =>
  erro.status === 429 ? "Muitas tentativas. Espere um pouco e tente de novo." : (ERROS[erro.code ?? ""] ?? "Não deu certo agora. Tente de novo.");

import type { ZodError } from "zod";

/** Primeira mensagem de cada campo de um erro do Zod: `{ email: "E-mail inválido." }`. */
export function errosDoZod(error: ZodError): Record<string, string> {
  const erros: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? "");
    if (campo && !(campo in erros)) erros[campo] = issue.message;
  }
  return erros;
}

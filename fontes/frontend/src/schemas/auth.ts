import { z } from "zod";

// Limites iguais aos do backend (`CadastroDto` e `LoginDto`).
const email = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .max(254, "E-mail longo demais.")
  .pipe(z.email("E-mail inválido."));

/** Formulário "Entrar" e corpo de `POST /api/auth/login`. */
export const loginSchema = z.object({
  email,
  senha: z.string().min(1, "Informe sua senha.").max(200, "Senha longa demais."),
  lembrar: z.boolean().default(false),
});
export type LoginInput = z.input<typeof loginSchema>;

/** Formulário "Criar conta" e corpo de `POST /api/auth/cadastro`. */
export const cadastroSchema = z.object({
  nome: z.string().trim().min(1, "Informe seu nome.").max(100, "Use no máximo 100 caracteres."),
  email,
  senha: z.string().min(8, "Mínimo de 8 caracteres.").max(72, "Máximo de 72 caracteres."),
});
export type CadastroInput = z.input<typeof cadastroSchema>;

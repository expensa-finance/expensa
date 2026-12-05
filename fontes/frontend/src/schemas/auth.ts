import { z } from "zod";

const email = z.string().trim().min(1, "Informe seu e-mail.").pipe(z.email("E-mail inválido."));

/** Formulário "Entrar" e corpo de `POST /api/auth/login`. */
export const loginSchema = z.object({
  email,
  senha: z.string().min(1, "Informe sua senha."),
  lembrar: z.boolean().default(false),
});
export type LoginInput = z.input<typeof loginSchema>;

/** Formulário "Criar conta" e corpo de `POST /api/auth/cadastro`. */
export const cadastroSchema = z.object({
  nome: z.string().trim().min(1, "Informe seu nome."),
  email,
  senha: z.string().min(8, "Mínimo de 8 caracteres."),
});
export type CadastroInput = z.input<typeof cadastroSchema>;

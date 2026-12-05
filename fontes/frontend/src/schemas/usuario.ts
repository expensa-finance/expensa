import { z } from "zod";
import { idSchema } from "./comum";

export const roleSchema = z.enum(["USUARIO", "ADMIN"]);
export const planoSchema = z.enum(["FREE", "PRO"]);

/** Resposta de `GET /api/me`: quem está logado. */
export const usuarioSchema = z.object({
  id: idSchema,
  nome: z.string().min(1),
  email: z.email(),
  role: roleSchema,
  plano: planoSchema,
});
export type Usuario = z.infer<typeof usuarioSchema>;

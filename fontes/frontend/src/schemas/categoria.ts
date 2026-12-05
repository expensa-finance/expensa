import { z } from "zod";
import { idSchema } from "./comum";

/**
 * Categoria de despesa. As padrão (Alimentação, Mercado, Transporte, Casa,
 * Saúde, Outros) valem para todos; o usuário pode criar as dele.
 */
export const categoriaSchema = z.object({
  id: idSchema,
  nome: z.string().min(1),
  /** `true` para as categorias padrão (no banco, `usuario_id` nulo). */
  padrao: z.boolean(),
});
export type Categoria = z.infer<typeof categoriaSchema>;

export const categoriaListSchema = z.array(categoriaSchema);

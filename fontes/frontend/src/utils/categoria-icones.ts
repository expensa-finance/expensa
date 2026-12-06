import { Car, HeartPulse, House, Receipt, ShoppingCart, Utensils, type LucideIcon } from "lucide-react";

/**
 * Ícone de cada categoria padrão, pelo nome (o id muda entre ambientes).
 * Categorias criadas pelo usuário, e as que não estiverem aqui, usam `Receipt`.
 *
 * O design às vezes troca o ícone pelo tipo de estabelecimento (padaria com
 * `coffee`, posto com `fuel`); a API não informa isso, então vale a categoria.
 */
const icones: Record<string, LucideIcon> = {
  alimentação: Utensils,
  mercado: ShoppingCart,
  transporte: Car,
  casa: House,
  saúde: HeartPulse,
  outros: Receipt,
};

export function iconeDaCategoria(nome: string): LucideIcon {
  return icones[nome.trim().toLocaleLowerCase("pt-BR")] ?? Receipt;
}

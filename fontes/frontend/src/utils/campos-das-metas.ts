import { salvarOrcamentoSchema, type Orcamento, type SalvarOrcamentoInput } from "../schemas/orcamento";
import { lerValor } from "./entrada-de-formulario";
import { formatarDecimal } from "./formatters";

/**
 * Conversão entre as metas da API e os campos de texto do formulário "Ajustar
 * metas". Campo vazio é "sem limite". Funções puras, sem React.
 */

/** Chave do campo: `"global"` ou o id da categoria. */
export type ChaveDaMeta = "global" | `${number}`;
export type CamposDasMetas = Partial<Record<ChaveDaMeta, string>>;

export function camposDasMetas({ limite, categorias }: Pick<Orcamento, "limite" | "categorias">): CamposDasMetas {
  const campos: CamposDasMetas = {};
  if (limite !== null) campos.global = formatarDecimal(limite);
  for (const c of categorias) campos[`${c.categoriaId}`] = formatarDecimal(c.limite);
  return campos;
}

/** Erros da validação ou do servidor (`categorias.2.limite`) para as chaves dos campos. */
export function errosNosCampos(erros: Record<string, string>, enviado: SalvarOrcamentoInput): CamposDasMetas {
  const resultado: CamposDasMetas = {};
  for (const [caminho, mensagem] of Object.entries(erros)) {
    if (caminho === "limite") resultado.global ??= mensagem;
    const indice = /^categorias\.(\d+)\.limite$/.exec(caminho)?.[1];
    const categoria = indice === undefined ? undefined : enviado.categorias[Number(indice)];
    if (categoria) resultado[`${categoria.categoriaId}`] ??= mensagem;
  }
  return resultado;
}

type Leitura = { ok: true; metas: SalvarOrcamentoInput } | { ok: false; erros: CamposDasMetas };

/** Lê e valida os campos. Aceita "1.234,56" ou "150"; zero e texto solto são erro. */
export function lerMetas(campos: CamposDasMetas, categoriaIds: number[]): Leitura {
  const erros: CamposDasMetas = {};
  const ler = (chave: ChaveDaMeta): number | null => {
    const texto = campos[chave]?.trim();
    if (!texto) return null;
    const valor = lerValor(texto);
    if (valor === undefined) erros[chave] = "Informe um valor válido.";
    return valor ?? null;
  };

  const metas: SalvarOrcamentoInput = {
    limite: ler("global"),
    categorias: categoriaIds.flatMap((categoriaId) => {
      const limite = ler(`${categoriaId}`);
      return limite === null ? [] : [{ categoriaId, limite }];
    }),
  };

  const validacao = salvarOrcamentoSchema.safeParse(metas);
  if (!validacao.success) {
    const porCaminho = Object.fromEntries(validacao.error.issues.map((i) => [i.path.join("."), i.message]));
    Object.assign(erros, errosNosCampos(porCaminho, metas));
  }
  return Object.keys(erros).length > 0 ? { ok: false, erros } : { ok: true, metas };
}

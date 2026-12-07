import { useState } from "react";
import { toast } from "sonner";
import type { Orcamento } from "../schemas/orcamento";
import { errosDeCampo, mensagemDeErro } from "../utils/api";
import { camposDasMetas, errosNosCampos, lerMetas, type CamposDasMetas, type ChaveDaMeta } from "../utils/campos-das-metas";
import { somarMeses } from "../utils/formatters";
import { useOnline } from "./use-online";
import { useOrcamentoQuery } from "./use-orcamento-query";
import { useSalvarOrcamentoMutation } from "./use-salvar-orcamento-mutation";

/**
 * Estado do diálogo "Ajustar metas": começa com as metas do mês, valida e
 * grava. Em mês sem meta nenhuma, oferece copiar as do mês anterior.
 */
export function useFormularioDeMetas(metas: Orcamento, categoriaIds: number[], aoSalvar: () => void) {
  const [campos, setCampos] = useState<CamposDasMetas>(() => camposDasMetas(metas));
  const [erros, setErros] = useState<CamposDasMetas>({});
  const [recusas, setRecusas] = useState(0);
  const salvar = useSalvarOrcamentoMutation(metas.mes);
  const anterior = useOrcamentoQuery(somarMeses(metas.mes, -1)).data;
  const online = useOnline();

  const mesVazio = metas.limite === null && metas.categorias.length === 0;
  const temAnterior = anterior !== undefined && (anterior.limite !== null || anterior.categorias.length > 0);

  return {
    campos,
    erros,
    /** Quantas tentativas de salvar foram recusadas; a tela usa para levar o foco ao erro. */
    recusas,
    /** Falha ao gravar que não pertence a um campo específico. */
    falha: salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null,
    online,
    salvando: salvar.isPending,
    /** Preenche os campos; a pessoa ainda confere e salva. `null` quando não se aplica. */
    copiarDoMesAnterior:
      mesVazio && temAnterior
        ? () => {
            setCampos(camposDasMetas(anterior));
            setErros({});
          }
        : null,
    mudar(chave: ChaveDaMeta, texto: string) {
      setCampos((atuais) => ({ ...atuais, [chave]: texto }));
      setErros((atuais) => ({ ...atuais, [chave]: undefined }));
      salvar.reset();
    },
    enviar() {
      if (salvar.isPending || !online) return;
      const leitura = lerMetas(campos, categoriaIds);
      const recusar = (novos: CamposDasMetas) => {
        setErros(novos);
        setRecusas((n) => n + 1);
      };
      if (!leitura.ok) {
        recusar(leitura.erros);
        return;
      }
      setErros({});
      salvar.mutate(leitura.metas, {
        onSuccess: () => {
          toast.success("Metas salvas");
          aoSalvar();
        },
        onError: (erro) => recusar(errosNosCampos(errosDeCampo(erro), leitura.metas)),
      });
    },
  };
}

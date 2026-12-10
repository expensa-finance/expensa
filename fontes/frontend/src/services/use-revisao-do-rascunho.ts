import { useState } from "react";
import { toast } from "sonner";
import { confirmarRascunhoSchema, type Rascunho } from "../schemas/mensagem";
import { formaPagamentoSchema, type FormaPagamento, type Transacao } from "../schemas/transacao";
import { errosDeCampo, mensagemDeErro } from "../utils/api";
import { campoParaDataHora, dataHoraParaCampo, lerValor, mascararValor } from "../utils/entrada-de-formulario";
import { formatarDecimal } from "../utils/formatters";
import { useConfirmarRascunhoMutation } from "./use-rascunho-mutations";

export type CampoDaRevisao = "valor" | "descricao" | "categoriaId" | "formaPagamento" | "dataHora";
export type ErrosDaRevisao = Partial<Record<CampoDaRevisao, string>>;

const CAMPOS: readonly string[] = ["valor", "descricao", "categoriaId", "formaPagamento", "dataHora"];

/**
 * Estado do formulário "Confirmar despesa": começa com o que a IA leu, deixa
 * a pessoa corrigir e valida antes de mandar `POST /rascunhos/{id}/confirmar`.
 * Campos que a IA não leu (nulos) começam vazios e precisam ser preenchidos.
 */
export function useRevisaoDoRascunho(rascunho: Rascunho, aoSalvar: (transacao: Transacao) => void) {
  const confirmar = useConfirmarRascunhoMutation(rascunho.id);

  const [valorTexto, setValorTexto] = useState(
    rascunho.valor !== null ? mascararValor(formatarDecimal(rascunho.valor)) : "",
  );
  const [editandoValor, setEditandoValor] = useState(rascunho.valor === null);
  const [descricao, setDescricao] = useState(rascunho.descricao ?? "");
  const [categoriaId, setCategoriaId] = useState<number | null>(rascunho.categoria?.id ?? null);
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento | null>(rascunho.formaPagamento);
  const [dataHora, setDataHora] = useState(dataHoraParaCampo(rascunho.dataHora));
  const [erros, setErros] = useState<ErrosDaRevisao>({});

  /** Apaga o erro do campo assim que a pessoa mexe nele. */
  function limparErro(campo: CampoDaRevisao) {
    setErros((atuais) => {
      if (!atuais[campo]) return atuais;
      const resto = { ...atuais };
      delete resto[campo];
      return resto;
    });
  }

  function escolherFormaPagamento(texto: string) {
    limparErro("formaPagamento");
    const forma = formaPagamentoSchema.safeParse(texto);
    setFormaPagamento(forma.success ? forma.data : null);
  }

  function salvar() {
    const novos: ErrosDaRevisao = {};
    const valor = lerValor(valorTexto);
    const dataHoraIso = campoParaDataHora(dataHora);
    if (valor === undefined) novos.valor = "Informe o valor.";
    if (categoriaId === null) novos.categoriaId = "Escolha a categoria.";
    if (!dataHoraIso) novos.dataHora = "Informe a data e a hora.";

    if (valor !== undefined && categoriaId !== null && dataHoraIso) {
      const resultado = confirmarRascunhoSchema.safeParse({
        valor,
        descricao,
        categoriaId,
        formaPagamento,
        conta: rascunho.conta?.trim() || null,
        dataHora: dataHoraIso,
      });
      if (resultado.success) {
        setErros({});
        confirmar.mutate(resultado.data, {
          onSuccess: aoSalvar,
          onError: (erro) => {
            // O servidor revalida: erros por campo vão para o campo, o resto vira aviso.
            const doServidor = Object.entries(errosDeCampo(erro)).filter(([campo]) => CAMPOS.includes(campo));
            if (doServidor.length > 0) setErros(Object.fromEntries(doServidor));
            else toast.error(mensagemDeErro(erro));
          },
        });
        return;
      }
      for (const problema of resultado.error.issues) {
        const campo = String(problema.path[0]);
        if (CAMPOS.includes(campo)) novos[campo as CampoDaRevisao] ??= problema.message;
      }
    }

    setErros(novos);
    if (novos.valor) setEditandoValor(true);
  }

  return {
    valorTexto,
    valor: lerValor(valorTexto),
    editandoValor,
    descricao,
    categoriaId,
    formaPagamento,
    dataHora,
    erros,
    /** Já enviou (ou está enviando): o botão fica travado para não salvar duas vezes. */
    salvando: confirmar.isPending || confirmar.isSuccess,
    editarValor: () => setEditandoValor(true),
    mudarValor: (texto: string) => {
      limparErro("valor");
      setValorTexto(mascararValor(texto));
    },
    mudarDescricao: (texto: string) => {
      limparErro("descricao");
      setDescricao(texto);
    },
    escolherCategoria: (id: number) => {
      limparErro("categoriaId");
      setCategoriaId(id);
    },
    escolherFormaPagamento,
    mudarDataHora: (texto: string) => {
      limparErro("dataHora");
      setDataHora(texto);
    },
    salvar,
  };
}

import type { FaseRegistro } from "../../services/use-registro-por-voz";

/** Texto da pílula de status no topo da tela de gravação. */
export const rotuloDaFase: Record<FaseRegistro, string> = {
  repouso: "Pronto para gravar",
  "pedindo-permissao": "Permita o microfone",
  gravando: "Gravando",
  enviando: "Enviando",
  processando: "Entendendo",
  erro: "Algo deu errado",
  rascunho: "Pronto",
};

/** Frase dita em voz alta aos leitores de tela quando a fase muda (a tela não tem como mostrar tudo só com cor). */
export const anuncioDaFase: Record<FaseRegistro, string> = {
  repouso: "Pronto para gravar.",
  "pedindo-permissao": "Aguardando a permissão do microfone.",
  gravando: "Gravando. Diga o valor, o local e a forma de pagamento.",
  enviando: "Enviando o áudio.",
  processando: "Entendendo sua despesa.",
  erro: "Não foi possível registrar a despesa.",
  rascunho: "Despesa entendida. Confira os dados.",
};

/** Exemplo mostrado antes e durante a gravação. */
export const FRASE_DE_EXEMPLO = "Gastei quarenta e dois reais e noventa no mercado Bom Preço no crédito";

export const rotuloDoTentarDeNovo = {
  gravar: "Tentar de novo",
  enviar: "Enviar de novo",
  regravar: "Gravar de novo",
} as const;

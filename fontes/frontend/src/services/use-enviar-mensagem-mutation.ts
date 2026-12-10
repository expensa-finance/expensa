import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../utils/api";
import { mensagemSchema } from "../schemas/mensagem";
import { mensagemQueryKey } from "./use-mensagem-query";
import type { Gravacao } from "./use-gravador";

/**
 * `POST /mensagens` (multipart): manda o áudio gravado. A API responde 202 com
 * a mensagem em `PROCESSANDO`; o resultado vem por `useMensagemQuery`.
 *
 * Campos do formulário: `audio` (arquivo), `mimeType` e `duracaoSegundos`
 * (inteiro, informativa; o servidor revalida o tipo pelo conteúdo e limita a duração).
 */
export function useEnviarMensagemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ audio, mimeType, duracaoSegundos }: Gravacao) => {
      const corpo = new FormData();
      // Nome fixo: o servidor gera o próprio nome de arquivo.
      corpo.append("audio", audio, "gravacao");
      corpo.append("mimeType", mimeType);
      // A API só aceita segundos inteiros (o gravador mede com uma casa decimal).
      corpo.append("duracaoSegundos", String(Math.round(duracaoSegundos)));
      const { data } = await api.post("/mensagens", corpo, { timeout: 30_000 });
      return mensagemSchema.parse(data);
    },
    // Já deixa a mensagem no cache para a consulta começar a acompanhar.
    onSuccess: (mensagem) => queryClient.setQueryData(mensagemQueryKey(mensagem.id), mensagem),
  });
}

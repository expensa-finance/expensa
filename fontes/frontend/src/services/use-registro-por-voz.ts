import { useCallback, useEffect, useRef, useState } from "react";
import { mensagemDeErro, statusDoErro } from "../utils/api";
import { acaoDoErroDeEnvio } from "../utils/erro-do-envio";
import { useEnviarMensagemMutation } from "./use-enviar-mensagem-mutation";
import { useGravador, type ErroGravador, type Gravacao } from "./use-gravador";
import { useMensagemQuery } from "./use-mensagem-query";
import { useOnline } from "./use-online";
import { useDescartarRascunhoMutation } from "./use-rascunho-mutations";

/** Depois disso, a tela avisa que está demorando, mas segue esperando. */
const TEMPO_DE_AVISO_MS = 15_000;

/**
 * Quanto esperar a IA antes de oferecer gravar de novo. O worker tenta até três
 * vezes, com até 40 s cada (transcrever e extrair, 20 s por chamada), mais o
 * intervalo da fila: desistir antes faria a pessoa pagar por dois envios.
 */
const TEMPO_LIMITE_MS = 150_000;

type Espera = "normal" | "demorando" | "expirou";

export type FaseRegistro =
  | "repouso"
  | "pedindo-permissao"
  | "gravando"
  /** Gravação terminou; o áudio está subindo. */
  | "enviando"
  /** A API recebeu o áudio e a IA está trabalhando (`PROCESSANDO`). */
  | "processando"
  | "erro"
  /** A IA terminou: há um rascunho para revisar. */
  | "rascunho";

export type ErroRegistro = {
  /** Texto em pt-BR para mostrar à pessoa. */
  mensagem: string;
  /** O que "tentar de novo" faz: pedir o microfone, reenviar o mesmo áudio ou começar outra gravação. */
  acao: "gravar" | "enviar" | "regravar";
};

const textoDoErroDoMicrofone: Record<ErroGravador, string> = {
  "permissao-negada":
    "O acesso ao microfone está bloqueado. Libere o microfone nas configurações do navegador e tente de novo.",
  "sem-microfone": "Não encontramos um microfone neste aparelho.",
  "sem-suporte": "Este navegador não consegue gravar áudio. Tente o Chrome ou o Safari atualizado.",
  "contexto-inseguro": "A gravação só funciona em conexão segura (HTTPS). Abra o app pelo endereço seguro.",
  falha: "Não foi possível gravar. Tente novamente.",
};

/**
 * Junta o gravador, o envio e a consulta da mensagem num fluxo só:
 * grava → envia (sozinho, quando a gravação termina) → espera a IA → rascunho.
 * As duas telas (celular e web) desenham a partir de `fase`.
 */
export function useRegistroPorVoz({ barras }: { barras?: number } = {}) {
  const gravador = useGravador({ barras });
  const { mutate: enviarAudio, reset: reiniciarEnvio, isPending, isError, error: erroDoEnvio } = useEnviarMensagemMutation();
  const online = useOnline();
  const { mutate: apagarRascunho } = useDescartarRascunhoMutation();

  const [mensagemId, setMensagemId] = useState<number>();
  const [espera, setEspera] = useState<Espera>("normal");
  const mensagem = useMensagemQuery(mensagemId);
  /** O áudio que já foi mandado (ou está indo): impede enviar duas vezes, porque cada envio custa IA. */
  const enviada = useRef<Gravacao | null>(null);

  const { cancelar, iniciar, parar, gravacao } = gravador;

  const enviar = useCallback(
    (audio: Gravacao) => {
      enviada.current = audio;
      setEspera("normal");
      enviarAudio(audio, { onSuccess: (nova) => setMensagemId(nova.id) });
    },
    [enviarAudio],
  );

  // A gravação terminou (toque em parar ou limite de 60 s): envia na hora.
  useEffect(() => {
    if (gravacao && enviada.current !== gravacao) enviar(gravacao);
  }, [gravacao, enviar]);

  const status = mensagem.data?.status;
  const aguardandoIA = mensagemId !== undefined && status === "PROCESSANDO";
  useEffect(() => {
    if (!aguardandoIA) return;
    const aviso = setTimeout(() => setEspera("demorando"), TEMPO_DE_AVISO_MS);
    const limite = setTimeout(() => setEspera("expirou"), TEMPO_LIMITE_MS);
    return () => {
      clearTimeout(aviso);
      clearTimeout(limite);
    };
  }, [aguardandoIA, mensagemId]);

  let fase: FaseRegistro = "repouso";
  let erro: ErroRegistro | null = null;

  if (gravador.estado === "erro") {
    fase = "erro";
    erro = { mensagem: textoDoErroDoMicrofone[gravador.erro ?? "falha"], acao: "gravar" };
  } else if (isPending) {
    fase = "enviando";
  } else if (isError) {
    fase = "erro";
    erro = { mensagem: mensagemDeErro(erroDoEnvio), acao: acaoDoErroDeEnvio(statusDoErro(erroDoEnvio)) };
  } else if (mensagemId !== undefined) {
    // O resultado vem antes do tempo limite: se a IA responder atrasada, o rascunho ainda aparece.
    if (status === "RASCUNHO") {
      fase = "rascunho";
    } else if (status === "ERRO") {
      fase = "erro";
      erro = { mensagem: mensagem.data?.erro ?? "Não entendemos a despesa. Grave de novo.", acao: "regravar" };
    } else if (statusDoErro(mensagem.error) === 404) {
      // A consulta para no 404, mas o `PROCESSANDO` do envio continua no cache.
      fase = "erro";
      erro = { mensagem: "Não encontramos essa gravação. Grave de novo.", acao: "regravar" };
    } else if (espera === "expirou") {
      fase = "erro";
      erro = { mensagem: "Não conseguimos analisar a tempo. Grave de novo.", acao: "regravar" };
    } else if (mensagem.isError && !mensagem.data) {
      fase = "erro";
      erro = { mensagem: mensagemDeErro(mensagem.error), acao: "regravar" };
    } else if (status === "PROCESSANDO" || status === undefined) {
      fase = "processando";
    }
  } else if (gravador.estado === "gravando") {
    fase = "gravando";
  } else if (gravador.estado === "pedindo-permissao") {
    fase = "pedindo-permissao";
  } else if (gravacao) {
    fase = "enviando";
  }

  /** Volta ao começo sem mexer no servidor: solta o microfone, esquece o áudio e a mensagem. */
  const reiniciar = useCallback(() => {
    cancelar();
    reiniciarEnvio();
    setMensagemId(undefined);
    setEspera("normal");
    enviada.current = null;
  }, [cancelar, reiniciarEnvio]);

  /** Se já há um rascunho esperando revisão, apaga no servidor (a pessoa desistiu) e volta ao começo. */
  const rascunhoPendente = status === "RASCUNHO" ? mensagem.data?.rascunho?.id : undefined;
  const descartar = useCallback(() => {
    if (rascunhoPendente !== undefined && mensagemId !== undefined) {
      apagarRascunho({ rascunhoId: rascunhoPendente, mensagemId });
    }
    reiniciar();
  }, [rascunhoPendente, mensagemId, apagarRascunho, reiniciar]);

  const gravar = useCallback(() => {
    if (!online) return;
    descartar();
    void iniciar();
  }, [online, descartar, iniciar]);

  const tentarDeNovo = useCallback(() => {
    if (erro?.acao === "enviar" && enviada.current) {
      reiniciarEnvio();
      enviar(enviada.current);
    } else if (erro?.acao === "gravar") {
      gravar();
    } else {
      reiniciar();
    }
  }, [erro, enviar, gravar, reiniciar, reiniciarEnvio]);

  return {
    fase,
    erro,
    online,
    /** A IA está demorando mais que o normal, mas ainda dentro do limite. */
    demorando: fase === "processando" && espera === "demorando",
    /** Nível de cada barra do waveform (só enquanto grava). */
    niveis: fase === "gravando" ? gravador.niveis : undefined,
    segundos: gravador.segundos,
    microfone: gravador.microfone,
    /** Último estado da mensagem na API; traz o rascunho quando `fase === "rascunho"`. */
    mensagem: mensagemId !== undefined ? mensagem.data : undefined,
    /** O áudio gravado, para "Ouvir novamente". Fica na memória; nada é guardado no aparelho. */
    gravacao,
    gravar,
    finalizar: parar,
    reiniciar,
    descartar,
    tentarDeNovo,
  };
}

export type RegistroPorVoz = ReturnType<typeof useRegistroPorVoz>;

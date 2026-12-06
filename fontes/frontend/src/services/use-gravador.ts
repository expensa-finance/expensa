import { useCallback, useEffect, useRef, useState } from "react";

/** Passos do gravador. `parado` quer dizer que a gravação terminou e `gravacao` está pronta para enviar. */
export type EstadoGravador = "ocioso" | "pedindo-permissao" | "gravando" | "parado" | "erro";

export type ErroGravador =
  /** O navegador não tem `MediaRecorder` ou `getUserMedia`. */
  | "sem-suporte"
  /** Página fora de HTTPS e de `localhost`: o navegador esconde o microfone. */
  | "contexto-inseguro"
  | "permissao-negada"
  | "sem-microfone"
  | "falha";

export type Gravacao = {
  audio: Blob;
  /** Tipo sem parâmetros (`audio/webm`, `audio/mp4`), pronto para mandar à API. */
  mimeType: string;
  /** Medida no cliente: o `.webm` do Chrome sai sem duração nos metadados. */
  duracaoSegundos: number;
};

/** Para a gravação sozinha neste limite. O servidor também limita a duração. */
export const DURACAO_MAXIMA_SEGUNDOS = 60;

/**
 * Formatos em ordem de preferência. O Safari do iPhone não grava `audio/webm`,
 * por isso o `audio/mp4`. O backend precisa aceitar os dois (e `audio/ogg`).
 */
const FORMATOS = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

const INTERVALO_NIVEIS_MS = 50;

function escolherFormato(): string | undefined {
  return FORMATOS.find((formato) => MediaRecorder.isTypeSupported(formato));
}

function erroDaPermissao(erro: unknown): ErroGravador {
  const nome = erro instanceof DOMException ? erro.name : "";
  if (nome === "NotAllowedError" || nome === "SecurityError") return "permissao-negada";
  if (nome === "NotFoundError" || nome === "OverconstrainedError") return "sem-microfone";
  return "falha";
}

type Sessao = {
  stream: MediaStream;
  recorder: MediaRecorder;
  contexto: AudioContext | null;
  quadro: number;
  inicio: number;
  cancelada: boolean;
};

/**
 * Grava a voz com `MediaRecorder` e entrega o nível de cada barra para o `Waveform`.
 *
 * - O microfone só é pedido em `iniciar()`, que deve vir de um toque do usuário.
 * - `parar()` termina e deixa o áudio em `gravacao`; `cancelar()` descarta tudo.
 * - Ao sair da tela, as trilhas do microfone são paradas (senão o ícone de gravação fica aceso).
 */
export function useGravador({ barras = 44 }: { barras?: number } = {}) {
  const [estado, setEstado] = useState<EstadoGravador>("ocioso");
  const [erro, setErro] = useState<ErroGravador | null>(null);
  const [niveis, setNiveis] = useState<number[] | undefined>(undefined);
  const [segundos, setSegundos] = useState(0);
  const [gravacao, setGravacao] = useState<Gravacao | null>(null);
  /** Nome do microfone em uso ("Microfone MacBook"). Só existe depois da permissão. */
  const [microfone, setMicrofone] = useState<string | null>(null);

  const sessao = useRef<Sessao | null>(null);
  /** Muda a cada `iniciar`/`cancelar`; uma permissão que chega atrasada confere se ainda vale. */
  const tentativa = useRef(0);

  const liberar = useCallback(() => {
    const atual = sessao.current;
    sessao.current = null;
    if (!atual) return;
    cancelAnimationFrame(atual.quadro);
    atual.stream.getTracks().forEach((trilha) => trilha.stop());
    void atual.contexto?.close().catch(() => undefined);
  }, []);

  const cancelar = useCallback(() => {
    tentativa.current += 1;
    const atual = sessao.current;
    if (atual) {
      atual.cancelada = true;
      if (atual.recorder.state !== "inactive") atual.recorder.stop();
    }
    liberar();
    setEstado("ocioso");
    setErro(null);
    setNiveis(undefined);
    setSegundos(0);
    setGravacao(null);
    setMicrofone(null);
  }, [liberar]);

  const parar = useCallback(() => {
    const atual = sessao.current;
    if (atual && atual.recorder.state === "recording") atual.recorder.stop();
  }, []);

  const iniciar = useCallback(async () => {
    if (sessao.current || estado === "pedindo-permissao") return;

    const falhar = (motivo: ErroGravador) => {
      setErro(motivo);
      setEstado("erro");
    };

    if (!window.isSecureContext) return falhar("contexto-inseguro");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return falhar("sem-suporte");
    }

    const minha = ++tentativa.current;
    setErro(null);
    setGravacao(null);
    setSegundos(0);
    setNiveis(undefined);
    setEstado("pedindo-permissao");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      if (minha === tentativa.current) falhar(erroDaPermissao(e));
      return;
    }
    // A pessoa cancelou ou saiu da tela enquanto o navegador perguntava.
    if (minha !== tentativa.current) {
      stream.getTracks().forEach((trilha) => trilha.stop());
      return;
    }

    let recorder: MediaRecorder;
    try {
      const formato = escolherFormato();
      recorder = new MediaRecorder(stream, formato ? { mimeType: formato } : undefined);
    } catch {
      stream.getTracks().forEach((trilha) => trilha.stop());
      return falhar("sem-suporte");
    }

    // O analisador só alimenta a animação: se falhar, a gravação segue sem ela.
    let contexto: AudioContext | null = null;
    let analisador: AnalyserNode | null = null;
    try {
      contexto = new AudioContext();
      void contexto.resume().catch(() => undefined);
      analisador = contexto.createAnalyser();
      analisador.fftSize = 1024;
      analisador.smoothingTimeConstant = 0.6;
      contexto.createMediaStreamSource(stream).connect(analisador);
    } catch {
      void contexto?.close().catch(() => undefined);
      contexto = null;
      analisador = null;
    }

    const partes: Blob[] = [];
    const nova: Sessao = { stream, recorder, contexto, quadro: 0, inicio: performance.now(), cancelada: false };
    sessao.current = nova;
    setMicrofone(stream.getAudioTracks()[0]?.label || null);

    recorder.ondataavailable = (evento) => {
      if (evento.data.size > 0) partes.push(evento.data);
    };
    recorder.onerror = () => {
      nova.cancelada = true;
      liberar();
      falhar("falha");
    };
    recorder.onstop = () => {
      const duracaoSegundos = Math.round((performance.now() - nova.inicio) / 100) / 10;
      const cancelada = nova.cancelada;
      if (sessao.current === nova) liberar();
      if (cancelada) return;

      const tipo = recorder.mimeType || partes[0]?.type || "audio/webm";
      if (partes.length === 0) return falhar("falha");
      setNiveis(undefined);
      setGravacao({
        audio: new Blob(partes, { type: tipo }),
        mimeType: tipo.split(";")[0],
        duracaoSegundos,
      });
      setEstado("parado");
    };

    const dados = analisador ? new Uint8Array(analisador.frequencyBinCount) : null;
    let ultimo = 0;
    let ultimoSegundo = -1;
    const desenhar = (agora: number) => {
      nova.quadro = requestAnimationFrame(desenhar);
      const decorrido = (agora - nova.inicio) / 1000;
      if (decorrido >= DURACAO_MAXIMA_SEGUNDOS) return parar();

      const segundo = Math.floor(decorrido);
      if (segundo !== ultimoSegundo) {
        ultimoSegundo = segundo;
        setSegundos(segundo);
      }
      if (!analisador || !dados || agora - ultimo < INTERVALO_NIVEIS_MS) return;
      ultimo = agora;
      analisador.getByteFrequencyData(dados);
      // Duas faixas de frequência por barra, da fala grave à aguda (até ~4 kHz).
      setNiveis(
        Array.from({ length: barras }, (_, i) => {
          const a = dados[1 + i * 2] ?? 0;
          const b = dados[2 + i * 2] ?? 0;
          return Math.min(1, ((a + b) / 2 / 255) * 1.4);
        }),
      );
    };

    recorder.start();
    nova.quadro = requestAnimationFrame(desenhar);
    setEstado("gravando");
  }, [barras, estado, liberar, parar]);

  // Ao sair da tela: solta o microfone e descarta o que estava gravando.
  useEffect(
    () => () => {
      tentativa.current += 1;
      const atual = sessao.current;
      if (atual) {
        atual.cancelada = true;
        if (atual.recorder.state !== "inactive") atual.recorder.stop();
      }
      liberar();
    },
    [liberar],
  );

  return { estado, erro, niveis, segundos, gravacao, microfone, iniciar, parar, cancelar };
}

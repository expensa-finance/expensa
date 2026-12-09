import type { Transacao } from "../schemas/transacao";

export const alimentacao = { id: 1, nome: "Alimentação" };
export const mercado = { id: 2, nome: "Mercado" };
export const transporte = { id: 3, nome: "Transporte" };

/** Meio-dia de 20/03/2026, o mesmo "hoje" dos testes ponta a ponta. */
export const HOJE = new Date("2026-03-20T12:00:00-03:00");

let proximoId = 1;

/** Uma despesa em 10/03/2026; cada teste informa só o que importa para ele. */
export function despesa(campos: Partial<Transacao> = {}): Transacao {
  return {
    id: proximoId++,
    tipo: "DESPESA",
    valor: 10,
    descricao: "Padaria",
    categoria: alimentacao,
    formaPagamento: "PIX",
    conta: null,
    dataHora: "2026-03-10T12:00:00-03:00",
    origem: "MANUAL",
    duracaoAudioSegundos: null,
    ...campos,
  };
}

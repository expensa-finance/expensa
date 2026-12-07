import { Navigate, useNavigate, useSearchParams } from "react-router";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Aviso } from "../components/feedback/aviso";
import { ErroAoCarregar } from "../components/feedback/erro-ao-carregar";
import { Esqueleto } from "../components/feedback/esqueleto";
import { FormularioDeRevisao } from "../components/registrar/formulario-de-revisao";
import { useEhWeb } from "../services/use-eh-web";
import { useMensagemQuery } from "../services/use-mensagem-query";
import { useDescartarRascunhoMutation } from "../services/use-rascunho-mutations";
import { mensagemDeErro, statusDoErro } from "../utils/api";
import { lerIdDaUrl } from "../utils/entrada-de-formulario";

/**
 * Confirmar despesa (celular). O rascunho vem de `?mensagem=<id>`: o id não é
 * segredo, quem protege é o backend (só o dono vê a mensagem). Na web a
 * revisão fica na própria tela de registrar, então esta rota só redireciona.
 */
export function RegistrarConfirmar() {
  const ehWeb = useEhWeb();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const mensagemId = lerIdDaUrl(params.get("mensagem"));
  const mensagem = useMensagemQuery(ehWeb ? undefined : mensagemId);
  const descartar = useDescartarRascunhoMutation();

  if (ehWeb) return <Navigate to="/app/registrar" replace />;

  const rascunho = mensagem.data?.rascunho;
  const gravarDeNovo = () => navigate("/app/registrar", { replace: true });

  function descartarGravacao() {
    if (!rascunho || mensagemId === undefined) return;
    descartar.mutate(
      { rascunhoId: rascunho.id, mensagemId },
      {
        onSuccess: () => navigate("/app", { replace: true }),
        onError: (erro) => toast.error(mensagemDeErro(erro)),
      },
    );
  }

  function conteudo() {
    if (mensagemId === undefined) {
      return <Aviso titulo="Link inválido" texto="Não encontramos essa gravação." acao="Gravar uma despesa" aoClicar={gravarDeNovo} />;
    }
    if (mensagem.isPending) {
      return (
        <div className="flex flex-col gap-4" aria-busy>
          <Esqueleto className="h-[90px] rounded-cta" />
          <Esqueleto className="h-[55px] w-3/5" />
          <Esqueleto className="h-[98px]" />
          <Esqueleto className="h-[204px]" />
          <span className="sr-only">Carregando a despesa…</span>
        </div>
      );
    }
    if (mensagem.isError && !mensagem.data) {
      if (statusDoErro(mensagem.error) === 404) {
        return <Aviso titulo="Gravação não encontrada" texto="Ela pode ter sido descartada." acao="Gravar uma despesa" aoClicar={gravarDeNovo} />;
      }
      return <ErroAoCarregar titulo="Não foi possível carregar a despesa" erro={mensagem.error} aoTentarDeNovo={() => void mensagem.refetch()} />;
    }
    switch (mensagem.data?.status) {
      case "RASCUNHO":
        return rascunho ? (
          <FormularioDeRevisao
            key={rascunho.id}
            rascunho={rascunho}
            variante="celular"
            descartando={descartar.isPending}
            aoDescartar={descartarGravacao}
            aoSalvar={(transacao) => navigate(`/app/registrar/sucesso?transacao=${transacao.id}`, { replace: true })}
          />
        ) : null;
      case "CONFIRMADA":
        return <Aviso titulo="Despesa já salva" texto="Esta gravação já virou uma despesa." acao="Gravar outra despesa" aoClicar={gravarDeNovo} />;
      case "ERRO":
        return <Aviso titulo="Não entendemos a despesa" texto={mensagem.data.erro ?? "Tente gravar de novo."} acao="Gravar de novo" aoClicar={gravarDeNovo} />;
      default:
        return (
          <div className="flex flex-col gap-4" aria-busy>
            <p role="status" className="font-display text-[15px] font-semibold">
              Entendendo sua despesa…
            </p>
            <Esqueleto className="h-[90px] rounded-cta" />
            <Esqueleto className="h-[204px]" />
          </div>
        );
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-paper pt-safe">
      <header className="flex h-[52px] items-center justify-between px-5 pt-2">
        <Button variant="secondary" size="icon" icon={ChevronLeft} aria-label="Voltar" onClick={gravarDeNovo} />
        <h1 className="font-display text-[15px] font-semibold">Confirmar despesa</h1>
        <span className="size-10" aria-hidden />
      </header>
      <main className="flex-1 px-5 pt-[22px] pb-[calc(28px+env(safe-area-inset-bottom))]">{conteudo()}</main>
    </div>
  );
}

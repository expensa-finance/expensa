import { useEffect, useId, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "../ui/button";
import { useLogout } from "../../services/use-autenticacao";
import { mensagemDeErro } from "../../utils/api";

/**
 * Pergunta antes de sair. Usa `<dialog>` nativo, que prende o foco, fecha com
 * Esc e devolve o foco ao botão que abriu. Monte só quando for abrir.
 */
function ConfirmarSaida({ aoFechar }: { aoFechar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const idDescricao = useId();
  const logout = useLogout();
  // Fechar sempre pelo `close()`: é ele que devolve o foco; o `onClose` avisa quem abriu.
  const fechar = () => dialogo.current?.close();

  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      role="alertdialog"
      aria-labelledby={idTitulo}
      aria-describedby={idDescricao}
      onClose={aoFechar}
      onCancel={(evento) => {
        if (logout.isPending) evento.preventDefault();
      }}
      className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-panel bg-card p-6 text-text-primary backdrop:bg-ink/50"
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 id={idTitulo} className="font-display text-xl font-semibold tracking-[-0.4px]">
            Sair da conta?
          </h2>
          <p id={idDescricao} className="text-[13.5px] text-text-secondary">
            Você vai precisar entrar de novo para ver e registrar suas despesas.
          </p>
        </div>
        {logout.isError && (
          <p role="alert" className="text-xs font-medium text-danger">
            {mensagemDeErro(logout.error)}
          </p>
        )}
        <div className="flex justify-end gap-2.5">
          {/* O foco começa em Cancelar: um Enter sem querer não desloga ninguém. */}
          <Button variant="secondary" size="sm" onClick={fechar} disabled={logout.isPending} autoFocus>
            Cancelar
          </Button>
          {/* Com sucesso, a sessão vira `null` e o `RotaProtegida` leva para `/entrar`. */}
          <Button variant="dark" size="sm" icon={LogOut} onClick={() => logout.mutate()} disabled={logout.isPending}>
            {logout.isPending ? "Saindo…" : "Sair"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

/** Botão de sair da conta (sidebar na web, cabeçalho do Início no celular). Pede confirmação antes. */
export function BotaoSair({ variant = "soft" }: { variant?: "soft" | "secondary" }) {
  const [confirmando, setConfirmando] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size="icon"
        icon={LogOut}
        aria-label="Sair da conta"
        aria-haspopup="dialog"
        title="Sair"
        onClick={() => setConfirmando(true)}
      />
      {confirmando && <ConfirmarSaida aoFechar={() => setConfirmando(false)} />}
    </>
  );
}

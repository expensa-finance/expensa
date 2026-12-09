import { useEffect } from "react";
import { toast } from "sonner";
import { useOnline } from "../../services/use-online";

const ID_DO_TOAST = "sem-conexao";

/**
 * Enquanto o aparelho está sem rede, um toast fixo avisa. O TanStack Query
 * pausa as buscas offline e retoma sozinho quando a conexão volta, então as
 * telas continuam com o que já carregaram; o aviso explica por que o resto
 * não aparece. Ao voltar a rede, o toast some.
 */
export function AvisoDeConexao() {
  const online = useOnline();

  useEffect(() => {
    if (online) {
      toast.dismiss(ID_DO_TOAST);
      return;
    }
    toast.warning("Sem conexão", {
      id: ID_DO_TOAST,
      description: "O que já carregou continua aqui. O resto aparece quando a internet voltar.",
      duration: Infinity,
    });
  }, [online]);

  return null;
}

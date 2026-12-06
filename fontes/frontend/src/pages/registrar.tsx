import { useEffect } from "react";
import { useNavigate } from "react-router";
import { BARRAS_NA_WEB, RegistrarWeb } from "../components/registrar/registrar-web";
import { BARRAS_NO_CELULAR, RegistrarCelular } from "../components/registrar/registrar-celular";
import { useEhWeb } from "../services/use-eh-web";
import { useRegistroPorVoz } from "../services/use-registro-por-voz";

/**
 * Registrar por voz (A4). No celular, quando a IA termina, segue para a tela
 * de confirmar; na web, a revisão aparece ao lado do gravador, na mesma tela.
 */
export function Registrar() {
  const ehWeb = useEhWeb();
  const registro = useRegistroPorVoz({ barras: ehWeb ? BARRAS_NA_WEB : BARRAS_NO_CELULAR });
  const navigate = useNavigate();

  const mensagemId = registro.mensagem?.id;
  useEffect(() => {
    // `replace`: voltar da confirmação leva para onde a pessoa estava, não a um gravador já usado.
    if (!ehWeb && registro.fase === "rascunho" && mensagemId !== undefined) {
      navigate(`/app/registrar/confirmar?mensagem=${mensagemId}`, { replace: true });
    }
  }, [ehWeb, registro.fase, mensagemId, navigate]);

  return ehWeb ? <RegistrarWeb registro={registro} /> : <RegistrarCelular registro={registro} />;
}

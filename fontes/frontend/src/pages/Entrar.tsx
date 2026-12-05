import { AuthShell } from "../components/auth/AuthShell";
import { FormEntrar } from "../components/auth/FormEntrar";

export function Entrar() {
  return (
    <AuthShell
      titulo="Entrar"
      subtitulo="Acesse suas despesas."
      rodape={{ texto: "Ainda não tem conta?", linkTexto: "Criar conta", para: "/criar-conta" }}
    >
      <FormEntrar />
    </AuthShell>
  );
}

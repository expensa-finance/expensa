import { AuthShell } from "../components/auth/AuthShell";
import { FormCriarConta } from "../components/auth/FormCriarConta";

export function CriarConta() {
  return (
    <AuthShell
      titulo="Criar conta"
      subtitulo="Comece a registrar suas despesas."
      rodape={{ texto: "Já tem conta?", linkTexto: "Entrar", para: "/entrar" }}
    >
      <FormCriarConta />
    </AuthShell>
  );
}

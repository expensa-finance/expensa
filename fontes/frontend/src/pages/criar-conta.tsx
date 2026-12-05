import { FormCriarConta } from "../components/auth/form-criar-conta";
import { RodapeAuth } from "../components/auth/rodape-auth";

export function CriarConta() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[32px] leading-tight font-medium tracking-[-1px]">Criar sua conta</h1>
        <p className="text-sm text-on-dark-soft">Comece a transformar conversas em lançamentos organizados.</p>
      </header>
      <FormCriarConta />
      <RodapeAuth texto="Já tem uma conta?" linkTexto="Entrar" para="/entrar" className="max-lg:hidden" />
      <p className="text-center text-xs text-on-dark-muted">
        Ao criar conta você concorda com os Termos de Uso e a Política de Privacidade.
      </p>
    </>
  );
}

import { FormCriarConta } from "../components/auth/form-criar-conta";
import { RodapeAuth } from "../components/auth/rodape-auth";

export function CriarConta() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[32px] leading-tight font-medium tracking-[-1px]">Criar sua conta</h1>
        <p className="text-sm text-on-dark-soft">Comece a registrar suas despesas por voz.</p>
      </header>
      <FormCriarConta />
      <RodapeAuth texto="Já tem conta?" linkTexto="Entrar" para="/entrar" />
    </>
  );
}

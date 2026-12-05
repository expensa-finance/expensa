import { FormEntrar } from "../components/auth/form-entrar";
import { RodapeAuth } from "../components/auth/rodape-auth";

export function Entrar() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[32px] leading-tight font-medium tracking-[-1px]">Bem-vindo de volta</h1>
        <p className="text-sm text-on-dark-soft">Acesse sua conta e registre despesas apenas falando.</p>
      </header>
      <FormEntrar />
      <RodapeAuth texto="Não tem uma conta?" linkTexto="Criar conta" para="/criar-conta" />
    </>
  );
}

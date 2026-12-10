import { Link } from "react-router";
import { FormEntrar } from "../components/auth/form-entrar";
import { RodapeAuth } from "../components/auth/rodape-auth";
import { foco } from "../utils/estilos";

export function Entrar() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[32px] leading-tight font-medium tracking-[-1px]">Bem-vindo de volta</h1>
        <p className="text-sm text-on-dark-soft">Acesse sua conta e registre despesas apenas falando.</p>
      </header>
      <FormEntrar />
      {/* No celular, "Criar conta" é um botão secundário; na web, o link de texto. */}
      <div className="flex flex-col gap-3 lg:hidden">
        <p className="text-center text-[13px] text-on-dark-soft">Não tem uma conta?</p>
        <Link
          to="/criar-conta"
          className={`inline-flex h-[54px] w-full items-center justify-center rounded-cta border border-white/10 bg-dark-soft px-6 font-display text-[15px] font-semibold text-paper transition-colors hover:bg-dark-soft/80 ${foco}`}
        >
          Criar conta
        </Link>
      </div>
      <RodapeAuth texto="Não tem uma conta?" linkTexto="Criar conta" para="/criar-conta" className="max-lg:hidden" />
    </>
  );
}

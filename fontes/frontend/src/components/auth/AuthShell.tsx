import type { ReactNode } from "react";
import { Link } from "react-router";
import logo from "../../assets/expensa-logo.svg";

type Props = {
  titulo: string;
  subtitulo: string;
  children: ReactNode;
  /** Link para a outra tela (ex.: "Não tem conta?" + "Criar conta"). */
  rodape: { texto: string; linkTexto: string; para: string };
};

/**
 * Moldura provisória das telas de auth: tela escura no mobile, cartão
 * centralizado na web. Trocar pelo `AuthLayout` da B1 quando ele existir.
 */
export function AuthShell({ titulo, subtitulo, children, rodape }: Props) {
  return (
    <main className="flex min-h-dvh flex-col bg-dark px-6 pt-safe pb-safe text-paper md:items-center md:justify-center md:py-12">
      <div className="flex w-full max-w-md flex-1 flex-col gap-8 py-10 md:flex-none md:rounded-panel md:border md:border-white/10 md:bg-dark-soft md:p-10">
        <img src={logo} alt="Expensa" className="h-[30px] w-auto self-start" />
        <header className="flex flex-col gap-2">
          <h1 className="font-display text-[32px] leading-tight font-medium tracking-[-1px]">
            {titulo}
          </h1>
          <p className="text-sm text-on-dark-soft">{subtitulo}</p>
        </header>
        {children}
        <p className="mt-auto text-center text-[13px] text-on-dark-soft md:mt-0">
          {rodape.texto}{" "}
          <Link
            to={rodape.para}
            className="font-semibold text-mint underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-mid"
          >
            {rodape.linkTexto}
          </Link>
        </p>
      </div>
    </main>
  );
}

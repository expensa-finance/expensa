import { Link } from "react-router";

/** Link para a outra tela de auth (ex.: "Ainda não tem conta? Criar conta"). */
export function RodapeAuth({
  texto,
  linkTexto,
  para,
  className = "",
}: {
  texto: string;
  linkTexto: string;
  para: string;
  className?: string;
}) {
  return (
    <p className={`text-center text-[13px] text-on-dark-soft ${className}`}>
      {texto}{" "}
      <Link
        to={para}
        className="font-semibold text-mint underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-mid"
      >
        {linkTexto}
      </Link>
    </p>
  );
}

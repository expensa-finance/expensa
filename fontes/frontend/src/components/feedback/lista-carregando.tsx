import { Esqueleto } from "./esqueleto";

type Props = {
  /** Texto lido por leitores de tela, por exemplo "Carregando despesas…". */
  rotulo: string;
  linhas?: number;
  /** Altura de cada linha, como classe do Tailwind. */
  alturaDaLinha?: string;
  className?: string;
};

/** Linhas de esqueleto no lugar de uma lista que ainda está carregando. */
export function ListaCarregando({ rotulo, linhas = 5, alturaDaLinha = "h-12", className = "" }: Props) {
  return (
    <div className={`flex flex-col gap-3 ${className}`} aria-busy>
      {Array.from({ length: linhas }, (_, i) => (
        <Esqueleto key={i} className={alturaDaLinha} />
      ))}
      <span className="sr-only">{rotulo}</span>
    </div>
  );
}

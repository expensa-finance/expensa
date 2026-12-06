import { Link } from "react-router";
import { Mic } from "lucide-react";
import { Card } from "../ui/card";
import { Waveform } from "../ui/waveform";
import { foco } from "../../utils/estilos";

/**
 * Atalho para o registro por voz. O design mostra o painel já gravando; a
 * gravação é da A4 (`/app/registrar`), então aqui ele fica em repouso e leva
 * para lá, com um exemplo do que falar.
 */
export function PainelDeVoz() {
  const campos = ["Valor", "Categoria", "Local", "Pagamento"];
  return (
    <Card as="section" variant="dark" padding="lg" aria-labelledby="painel-de-voz" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-[7px] rounded-full bg-dark-soft px-3 py-1.5 text-[11.5px] font-medium text-on-dark">
          <span className="size-[7px] rounded-full bg-mint" aria-hidden />
          <span id="painel-de-voz">Registro por voz</span>
        </span>
        <Link
          to="/app/registrar"
          className={`inline-flex items-center gap-[7px] rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-paper transition-colors hover:bg-accent/90 ${foco}`}
        >
          <Mic className="size-3" aria-hidden />
          Falar despesa
        </Link>
      </div>
      <p className="font-display text-[22px] leading-snug font-medium tracking-[-0.4px] text-on-dark-strong">
        <span className="text-on-dark-soft">Experimente: </span>
        “Gastei quarenta e dois reais e noventa no mercado Bom Preço no crédito”
      </p>
      <Waveform bars={52} height={42} />
      <ul aria-label="O que a IA identifica" className="flex flex-wrap gap-2">
        {campos.map((campo) => (
          <li key={campo} className="rounded-field bg-dark-soft px-3 py-[7px] text-[11px] text-on-dark-soft">
            {campo}
          </li>
        ))}
      </ul>
    </Card>
  );
}

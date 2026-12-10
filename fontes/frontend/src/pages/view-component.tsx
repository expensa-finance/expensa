import { useState } from "react";
import { Check, Mic, Search, Sparkles, X, Mail, Lock, ArrowDownRight } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Chip } from "../components/ui/chip";
import { Input } from "../components/ui/input";
import { Money } from "../components/ui/money";
import { ProgressBar } from "../components/ui/progress-bar";
import { Waveform } from "../components/ui/waveform";

function Section({ title, dark = false, children }: { title: string; dark?: boolean; children: React.ReactNode }) {
  return (
    <section className={`rounded-panel p-6 ${dark ? "bg-dark" : "bg-paper"}`}>
      <h2 className={`mb-4 font-display text-lg font-semibold ${dark ? "text-paper" : "text-text-primary"}`}>{title}</h2>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Tokens de cor de `index.css`, na ordem da tabela do docs/design-tokens.md. */
const TOKENS_DE_COR = [
  "paper", "card", "tint", "tint-strong", "line", "ink", "ink-soft",
  "text-primary", "text-secondary", "text-tertiary", "accent", "accent-soft",
  "dark", "dark-soft", "on-dark", "on-dark-strong", "on-dark-soft", "on-dark-muted",
  "mint", "mint-mid", "focus", "danger", "danger-on-dark",
] as const;

/** Fundos sobre os quais cada cor é medida: os dois claros da página e os dois escuros. */
const FUNDOS = ["paper", "card", "dark", "dark-soft"] as const;

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** WCAG 2.2: 4,5 para texto normal (AA), 3 para texto grande e componentes (ícone, anel de foco). */
function nivel(razao: number): string {
  if (razao >= 4.5) return "texto AA";
  if (razao >= 3) return "só 3:1";
  return "falha";
}

/** Lê o valor de cada token direto do CSS, para a tabela nunca sair do que o app usa. */
function Cores() {
  const [valores] = useState<Record<string, string>>(() => {
    const css = getComputedStyle(document.documentElement);
    return Object.fromEntries(TOKENS_DE_COR.map((t) => [t, css.getPropertyValue(`--color-${t}`).trim()]));
  });

  return (
    <section className="rounded-panel bg-card p-6">
      <h2 className="mb-1 font-display text-lg font-semibold">Cores e contraste</h2>
      <p className="mb-4 text-[13px] text-text-secondary">
        Contraste de cada cor sobre quatro fundos (relação de 1 a 21). &quot;texto AA&quot; passa de 4,5; &quot;só 3:1&quot; serve para ícone, anel
        de foco e texto grande; &quot;falha&quot; não serve para nada que a pessoa precise ler. A tabela cruza todas as cores com os quatro fundos; só valem as combinações que o app usa (por exemplo, texto claro sobre fundo escuro).
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[12.5px]">
          <caption className="sr-only">Tokens de cor do Expensa e o contraste de cada um sobre paper, card, dark e dark-soft</caption>
          <thead>
            <tr className="border-b border-line text-text-secondary">
              <th scope="col" className="py-2 pr-3 font-medium">Token</th>
              <th scope="col" className="py-2 pr-3 font-medium">Valor</th>
              {FUNDOS.map((f) => (
                <th key={f} scope="col" className="py-2 pr-3 font-medium">sobre {f}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TOKENS_DE_COR.map((token) => {
              const hex = valores[token];
              return (
                <tr key={token} className="border-b border-line">
                  <th scope="row" className="py-2 pr-3 font-medium">
                    <span className="flex items-center gap-2">
                      <span aria-hidden className="size-5 shrink-0 rounded-md border border-ink/15" style={{ backgroundColor: hex }} />
                      {token}
                    </span>
                  </th>
                  <td className="py-2 pr-3 font-mono">{hex}</td>
                  {FUNDOS.map((fundo) => {
                    const fundoHex = valores[fundo];
                    if (!hex || !fundoHex || fundo === token) return <td key={fundo} className="py-2 pr-3 text-text-secondary">—</td>;
                    const razao = contraste(hex, fundoHex);
                    return (
                      <td key={fundo} className="py-2 pr-3 font-mono">
                        {razao.toFixed(2).replace(".", ",")} <span className="font-sans text-text-secondary">{nivel(razao)}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ViewComponent() {
  const [sel, setSel] = useState("Todos");
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <Cores />
      <Section title="Button (claro)">
        <Button icon={Check} size="lg">Salvar despesa</Button>
        <Button variant="dark" icon={Mic} iconClassName="text-mint" size="lg">Falar outra despesa</Button>
        <Button variant="primary" size="md" icon={Mic}>Falar despesa</Button>
        <Button variant="secondary" size="sm">Exportar CSV</Button>
        <Button variant="soft" size="sm">Ouvir novamente</Button>
        <Button size="pill" icon={Mic}>Começar agora</Button>
        <Button variant="secondary" size="icon" icon={Search} aria-label="Buscar" />
        <Button size="lg" disabled>Desabilitado</Button>
      </Section>
      <Section title="Button (escuro)" dark>
        <Button variant="onDark" size="lg">G Continuar com Google</Button>
        <Button size="lg">Entrar</Button>
        <Button variant="translucent" size="icon" icon={X} aria-label="Fechar" />
      </Section>
      <Section title="Input (claro)">
        <Input label="Buscar" hideLabel size="sm" icon={Search} placeholder="Buscar despesa..." className="max-w-xs" />
      </Section>
      <Section title="Input (dark, mobile)" dark>
        <div className="flex w-full max-w-sm flex-col gap-3">
          <Input label="E-mail" hideLabel tone="dark" size="lg" icon={Mail} placeholder="E-mail" />
          <Input label="Senha" hideLabel tone="dark" size="lg" icon={Lock} type="password" placeholder="Senha" />
          <Input label="E-mail" hideLabel tone="dark" size="lg" icon={Mail} defaultValue="x" error="Informe um e-mail válido." />
        </div>
      </Section>
      <Section title="Input (inset, web)" dark>
        <div className="w-full max-w-md rounded-3xl border border-white/8 bg-dark-soft p-9">
          <div className="flex flex-col gap-4">
            <Input label="E-mail" tone="inset" icon={Mail} placeholder="marina@exemplo.com" />
            <Input label="Senha" tone="inset" icon={Lock} type="password" placeholder="••••••••" />
          </div>
        </div>
      </Section>
      <Section title="Chip">
        {["Todos", "Alimentação", "Mercado", "Transporte"].map((c) => (
          <Chip key={c} selected={sel === c} onClick={() => setSel(c)}>{c}</Chip>
        ))}
        <Chip size="sm" variant="outline">Pequeno</Chip>
        <Chip size="sm" variant="outline" selected>Pequeno ativo</Chip>
      </Section>
      <Section title="Badge">
        <Badge variant="soft" size="md">Despesa nova</Badge>
        <Badge variant="soft" size="md" icon={Sparkles}>Confiança alta</Badge>
        <Badge>Alimentação</Badge>
        <Badge variant="mintSoft" mono icon={ArrowDownRight}>-8%</Badge>
        <Badge variant="soft" mono>45%</Badge>
      </Section>
      <Section title="Badge (escuro)" dark>
        <Badge variant="dark" size="md" icon={Check}>Valor</Badge>
        <Badge variant="mint" size="md" mono icon={ArrowDownRight}>-R$ 120</Badge>
      </Section>
      <Section title="Money">
        <Money value={42.9} size="display" />
        <Money value={1842.6} size="xl" />
        <Money value={698.1} size="lg" />
        <Money value={24.9} size="md" />
        <Money value={61.4} size="sm" tone="secondary" />
        <Money value={3000} size="xs" tone="tertiary" cents={false} light />
      </Section>
      <Section title="Money (escuro)" dark>
        <Money value={1842.6} size="xl" tone="paper" />
        <Money value={1157.4} size="lg" tone="onDark" />
        <Money value={42.9} size="md" tone="mint" />
      </Section>
      <Section title="ProgressBar">
        <div className="flex w-full max-w-md flex-col gap-4">
          <ProgressBar label="Alimentação" value={163} max={432} size="xs" />
          <ProgressBar label="Mercado" value={112} max={432} size="xs" tone="muted" />
          <ProgressBar label="Moradia" value={248} max={323} size="sm" />
          <ProgressBar label="Transporte" value={254} max={323} size="sm" tone="ink" />
          <ProgressBar label="Meta global" value={78} size="lg" />
          <ProgressBar label="Limite estourado" value={100} size="sm" tone="danger" />
        </div>
      </Section>
      <Section title="ProgressBar (escuro)" dark>
        <div className="flex w-full max-w-md flex-col gap-4">
          <ProgressBar label="Meta global" value={78} size="lg" tone="mint" surface="dark" />
          <ProgressBar label="Meta do mês" value={228} max={372} size="md" tone="mint" surface="dark" />
          <ProgressBar label="Meta estourada" value={100} size="lg" tone="dangerOnDark" surface="dark" />
        </div>
      </Section>
      <Section title="Waveform" dark>
        <Waveform className="w-full" />
        <Waveform className="w-full" height={42} gap="lg" bars={30} animation="wave" />
        <Waveform className="w-full" height={42} gap="lg" bars={30} animation="pulse" />
        <Waveform className="w-full" height={56} gap="sm" bars={36} levels={Array.from({ length: 36 }, (_, i) => (i % 9) / 9)} />
      </Section>
      <Section title="Card">
        <Card className="w-56">Light</Card>
        <Card variant="tint" className="w-56">Tint</Card>
        <Card variant="dark" className="w-56">Dark</Card>
        <Card variant="darkSoft" className="w-56">Dark soft</Card>
      </Section>
    </main>
  );
}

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

export function ViewComponent() {
  const [sel, setSel] = useState("Todos");
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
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

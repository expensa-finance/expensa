import { useState } from "react";
import type { FormEvent } from "react";
import { flushSync } from "react-dom";
import { Lock, Mail, User } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { cadastroSchema } from "../../schemas/auth";
import { useCadastro } from "../../services/use-autenticacao";
import { errosDeCampo, mensagemDeErro } from "../../utils/api";
import { useEhWeb } from "../../services/use-eh-web";
import { errosDoZod } from "./erros";

export function FormCriarConta() {
  const cadastro = useCadastro();
  const web = useEhWeb();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string>();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const dados = new FormData(formulario);
    const resultado = cadastroSchema.safeParse({
      nome: dados.get("nome"),
      email: dados.get("email"),
      senha: dados.get("senha"),
    });
    setErroGeral(undefined);
    if (!resultado.success) {
      // `flushSync`: o `aria-invalid` precisa estar na tela antes de procurar o campo.
      flushSync(() => setErros(errosDoZod(resultado.error)));
      formulario.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setErros({});
    cadastro.mutate(resultado.data, {
      onError: (error) => {
        const doServidor = errosDeCampo(error);
        setErros(doServidor);
        if (Object.keys(doServidor).length === 0) setErroGeral(mensagemDeErro(error));
      },
    });
  }

  const tone = web ? "inset" : "dark";
  const tamanho = web ? "md" : "lg";

  return (
    <form onSubmit={enviar} noValidate className="flex flex-1 flex-col gap-4 lg:flex-none">
      <Input
        name="nome"
        label="Nome completo"
        hideLabel={!web}
        tone={tone}
        size={tamanho}
        icon={User}
        placeholder={web ? "Como devemos te chamar?" : "Nome completo"}
        autoComplete="name"
        error={erros.nome}
      />
      <Input
        name="email"
        type="email"
        label="E-mail"
        hideLabel={!web}
        tone={tone}
        size={tamanho}
        icon={Mail}
        placeholder={web ? "voce@exemplo.com" : "E-mail"}
        autoComplete="email"
        error={erros.email}
      />
      <Input
        name="senha"
        type="password"
        label="Senha"
        hideLabel={!web}
        tone={tone}
        size={tamanho}
        icon={Lock}
        placeholder={web ? "Mínimo de 8 caracteres" : "Senha"}
        autoComplete="new-password"
        error={erros.senha}
      />
      {!web && !erros.senha && <p className="text-xs text-on-dark-muted">Mínimo de 8 caracteres</p>}
      {erroGeral && (
        <p role="alert" className="text-[13px] font-medium text-danger-on-dark">
          {erroGeral}
        </p>
      )}
      <div className="flex-1 lg:hidden" aria-hidden />
      <Button type="submit" variant="primary" size="lg" fullWidth disabled={cadastro.isPending}>
        {cadastro.isPending ? "Criando conta..." : "Criar conta"}
      </Button>
    </form>
  );
}

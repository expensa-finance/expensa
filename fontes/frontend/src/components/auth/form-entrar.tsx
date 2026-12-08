import { useState } from "react";
import type { FormEvent } from "react";
import { flushSync } from "react-dom";
import { Lock, Mail } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { loginSchema } from "../../schemas/auth";
import { useLogin } from "../../services/use-autenticacao";
import { errosDeCampo, mensagemDeErro } from "../../utils/api";
import { useEhWeb } from "../../services/use-eh-web";
import { errosDoZod } from "./erros";

export function FormEntrar() {
  const login = useLogin();
  const web = useEhWeb();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string>();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const dados = new FormData(formulario);
    const resultado = loginSchema.safeParse({
      email: dados.get("email"),
      senha: dados.get("senha"),
      lembrar: dados.get("lembrar") === "on",
    });
    setErroGeral(undefined);
    if (!resultado.success) {
      // `flushSync`: o `aria-invalid` precisa estar na tela antes de procurar o campo.
      flushSync(() => setErros(errosDoZod(resultado.error)));
      formulario.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setErros({});
    login.mutate(resultado.data, {
      onError: (error) => {
        const doServidor = errosDeCampo(error);
        setErros(doServidor);
        // 401 de credenciais não pertence a um campo só: vira mensagem geral.
        if (Object.keys(doServidor).length === 0) setErroGeral(mensagemDeErro(error));
      },
    });
  }

  const tone = web ? "inset" : "dark";
  const tamanho = web ? "md" : "lg";

  return (
    <form onSubmit={enviar} noValidate className="flex flex-1 flex-col gap-4 lg:flex-none">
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
        placeholder={web ? "Sua senha" : "Senha"}
        autoComplete="current-password"
        error={erros.senha}
      />
      <label className="flex items-center gap-2.5 text-[13px] text-on-dark-soft">
        <input type="checkbox" name="lembrar" defaultChecked className="size-4 accent-mint" />
        Lembrar de mim
      </label>
      {erroGeral && (
        <p role="alert" className="text-[13px] font-medium text-danger-on-dark">
          {erroGeral}
        </p>
      )}
      <div className="flex-1 lg:hidden" aria-hidden />
      <Button type="submit" variant="primary" size="lg" fullWidth disabled={login.isPending}>
        {login.isPending ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}

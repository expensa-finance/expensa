import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { Lock, Mail } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { loginSchema } from "../../schemas/auth";
import { useLogin } from "../../services/auth";
import { errosDeCampo, mensagemDeErro } from "../../utils/api";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { errosDoZod } from "./erros";

export function FormEntrar() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const web = useMediaQuery("(min-width: 768px)");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string>();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const resultado = loginSchema.safeParse({
      email: dados.get("email"),
      senha: dados.get("senha"),
      lembrar: dados.get("lembrar") === "on",
    });
    setErroGeral(undefined);
    if (!resultado.success) {
      setErros(errosDoZod(resultado.error));
      evento.currentTarget.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setErros({});
    login.mutate(resultado.data, {
      onSuccess: () => {
        const destino = (location.state as { de?: string } | null)?.de ?? "/";
        void navigate(destino, { replace: true });
      },
      onError: (error) => {
        const doServidor = errosDeCampo(error);
        setErros(doServidor);
        // 401 de credenciais não pertence a um campo só: vira mensagem geral.
        if (Object.keys(doServidor).length === 0) setErroGeral(mensagemDeErro(error));
      },
    });
  }

  const tone = web ? "inset" : "dark";

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Input
        name="email"
        type="email"
        label="E-mail"
        tone={tone}
        size="lg"
        icon={Mail}
        placeholder="voce@exemplo.com"
        autoComplete="email"
        error={erros.email}
      />
      <Input
        name="senha"
        type="password"
        label="Senha"
        tone={tone}
        size="lg"
        icon={Lock}
        placeholder="Sua senha"
        autoComplete="current-password"
        error={erros.senha}
      />
      <label className="flex items-center gap-2.5 text-[13px] text-on-dark">
        <input type="checkbox" name="lembrar" className="size-4 accent-mint" />
        Manter conectado
      </label>
      {erroGeral && (
        <p role="alert" className="text-[13px] font-medium text-danger-on-dark">
          {erroGeral}
        </p>
      )}
      <Button type="submit" variant="mint" size="lg" fullWidth disabled={login.isPending}>
        {login.isPending ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}

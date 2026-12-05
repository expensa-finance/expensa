import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router";
import { Lock, Mail, User } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { cadastroSchema } from "../../schemas/auth";
import { useCadastro } from "../../services/auth";
import { errosDeCampo, mensagemDeErro } from "../../utils/api";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { errosDoZod } from "./erros";

export function FormCriarConta() {
  const navigate = useNavigate();
  const cadastro = useCadastro();
  const web = useMediaQuery("(min-width: 768px)");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string>();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const resultado = cadastroSchema.safeParse({
      nome: dados.get("nome"),
      email: dados.get("email"),
      senha: dados.get("senha"),
    });
    setErroGeral(undefined);
    if (!resultado.success) {
      setErros(errosDoZod(resultado.error));
      evento.currentTarget.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setErros({});
    cadastro.mutate(resultado.data, {
      onSuccess: () => void navigate("/", { replace: true }),
      onError: (error) => {
        const doServidor = errosDeCampo(error);
        setErros(doServidor);
        if (Object.keys(doServidor).length === 0) setErroGeral(mensagemDeErro(error));
      },
    });
  }

  const tone = web ? "inset" : "dark";

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Input
        name="nome"
        label="Nome"
        tone={tone}
        size="lg"
        icon={User}
        placeholder="Como devemos te chamar?"
        autoComplete="name"
        error={erros.nome}
      />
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
        placeholder="Mínimo de 8 caracteres"
        autoComplete="new-password"
        error={erros.senha}
      />
      {erroGeral && (
        <p role="alert" className="text-[13px] font-medium text-danger-on-dark">
          {erroGeral}
        </p>
      )}
      <Button type="submit" variant="mint" size="lg" fullWidth disabled={cadastro.isPending}>
        {cadastro.isPending ? "Criando conta..." : "Criar conta"}
      </Button>
    </form>
  );
}

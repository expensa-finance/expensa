import { useId, useState } from "react";
import type { InputHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { Eye, EyeOff } from "lucide-react";

// `dark`: campo sobre o fundo escuro da tela (mobile). `inset`: campo dentro de um cartão escuro (web).
const tones = {
  light: "bg-card text-text-primary",
  dark: "bg-dark-soft text-paper",
  inset: "bg-dark text-paper",
} as const;

const borders = {
  light: "border-line focus-within:border-accent",
  dark: "border-white/10 focus-within:border-mint",
  inset: "border-white/10 focus-within:border-mint",
} as const;

const placeholders = {
  light: "placeholder:text-text-tertiary",
  dark: "placeholder:text-on-dark-soft",
  inset: "placeholder:text-on-dark-soft",
} as const;

const iconColors = {
  light: "text-text-tertiary",
  dark: "text-on-dark-muted",
  inset: "text-on-dark-muted",
} as const;

const labelColors = {
  light: "text-text-secondary",
  dark: "text-on-dark",
  inset: "text-on-dark",
} as const;

const errorBorders = {
  light: "border-danger focus-within:border-danger",
  dark: "border-danger-on-dark focus-within:border-danger-on-dark",
  inset: "border-danger-on-dark focus-within:border-danger-on-dark",
} as const;

const errorTexts = {
  light: "text-danger",
  dark: "text-danger-on-dark",
  inset: "text-danger-on-dark",
} as const;

const sizes = {
  sm: "h-10 gap-2 rounded-box px-3.5 text-[13px]",
  md: "h-12 gap-2.5 rounded-box px-3.5 text-[13.5px]",
  lg: "h-[52px] gap-2.5 rounded-control px-4 text-sm",
} as const;

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  /** Sempre obrigatório, por acessibilidade. Use `hideLabel` quando o design só mostra o placeholder. */
  label: string;
  hideLabel?: boolean;
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
  /** Ícone Lucide à esquerda. */
  icon?: LucideIcon;
  /** Mensagem de erro exibida abaixo do campo. */
  error?: string;
};

export function Input({
  label,
  hideLabel = false,
  tone = "light",
  size = "md",
  icon: Icon,
  error,
  type = "text",
  id,
  className = "",
  ...props
}: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-erro`;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div className={`flex w-full flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={inputId}
        className={hideLabel ? "sr-only" : `text-xs font-medium ${labelColors[tone]}`}
      >
        {label}
      </label>
      <div
        className={`flex items-center border transition-colors ${tones[tone]} ${sizes[size]} ${error ? errorBorders[tone] : borders[tone]}`}
      >
        {Icon && <Icon className={`size-4 shrink-0 ${iconColors[tone]}`} aria-hidden />}
        <input
          id={inputId}
          type={isPassword && showPassword ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`min-w-0 flex-1 bg-transparent outline-none ${placeholders[tone]}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            className={`relative -mr-1 flex size-8 shrink-0 items-center justify-center rounded-full after:absolute after:-inset-1 after:content-[''] focus-visible:outline-2 focus-visible:outline-mint-mid ${iconColors[tone]}`}
          >
            {showPassword ? (
              <Eye className="size-4" aria-hidden />
            ) : (
              <EyeOff className="size-4" aria-hidden />
            )}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className={`text-xs font-medium ${errorTexts[tone]}`}>
          {error}
        </p>
      )}
    </div>
  );
}

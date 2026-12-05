import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";

const variants = {
  primary: "bg-accent text-paper hover:bg-accent/90",
  dark: "bg-dark text-paper hover:bg-dark/90",
  secondary: "border border-line bg-card text-text-primary hover:bg-tint",
  soft: "bg-tint text-text-secondary hover:bg-tint-strong",
  onDark: "border border-white/10 bg-dark-soft text-paper hover:bg-dark-soft/80",
  mint: "bg-mint text-ink hover:bg-mint/90",
  translucent: "bg-white/8 text-paper hover:bg-white/14",
} as const;

// Em `sm` e `icon` o design usa 40px; o `after` amplia a área de toque para 44px.
const hitArea = "relative after:absolute after:-inset-0.5 after:content-['']";

const sizes = {
  sm: `${hitArea} h-10 gap-2 rounded-box px-4 text-[13px] font-medium`,
  md: "h-12 gap-2.5 rounded-control px-4 font-display text-sm font-semibold",
  lg: "h-[54px] gap-2 rounded-cta px-6 font-display text-[15px] font-semibold",
  pill: "h-[50px] gap-2 rounded-full px-7 text-[14.5px] font-semibold",
  icon: `${hitArea} size-10 rounded-full`,
} as const;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  /** Ícone Lucide à esquerda do texto. Em `size="icon"` é o único conteúdo. */
  icon?: LucideIcon;
  /** Classes de cor/tamanho do ícone, quando ele difere do texto (ex.: `text-mint`). */
  iconClassName?: string;
  fullWidth?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  iconClassName = "",
  fullWidth = false,
  type = "button",
  className = "",
  children,
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-mid disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {Icon && <Icon className={`size-4 shrink-0 ${iconClassName}`} aria-hidden />}
      {children}
    </button>
  );
}

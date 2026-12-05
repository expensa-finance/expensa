import type { HTMLAttributes } from "react";

const variants = {
  light: "border border-line bg-card text-text-primary",
  tint: "bg-tint text-text-primary",
  dark: "bg-dark text-paper",
  darkSoft: "border border-white/8 bg-dark-soft text-paper",
} as const;

const paddings = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
} as const;

type Props = HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "article" | "li";
  variant?: keyof typeof variants;
  padding?: keyof typeof paddings;
};

export function Card({
  as: Tag = "div",
  variant = "light",
  padding = "md",
  className = "",
  ...props
}: Props) {
  return (
    <Tag
      className={`rounded-card ${variants[variant]} ${paddings[padding]} ${className}`}
      {...props}
    />
  );
}

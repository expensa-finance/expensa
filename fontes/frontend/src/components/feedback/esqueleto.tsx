/** Bloco cinza no lugar de um conteúdo que ainda está carregando. */
export function Esqueleto({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-box bg-ink/8 motion-reduce:animate-none ${className}`} aria-hidden />;
}

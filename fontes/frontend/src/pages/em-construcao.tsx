type Props = {
  titulo: string;
  /** ID da tarefa no TAREFAS.md que vai implementar a tela (ex.: "B3"). */
  tarefa: string;
};

/**
 * Marcador das rotas cujas telas ainda não existem. Quem fizer a tarefa troca
 * o `element` da rota em `router.tsx` pela tela de verdade e apaga o uso daqui.
 */
export function EmConstrucao({ titulo, tarefa }: Props) {
  return (
    <div className="flex flex-col gap-2 px-6 pt-[calc(2rem+env(safe-area-inset-top))] lg:px-10 lg:pt-10">
      <h1 className="font-display text-[27px] font-semibold tracking-[-0.8px]">{titulo}</h1>
      <p className="text-[13.5px] opacity-70">Tela em construção (tarefa {tarefa}).</p>
    </div>
  );
}

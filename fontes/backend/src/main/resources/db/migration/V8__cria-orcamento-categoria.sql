-- Limite de gastos por categoria num mês (tela Orçamento, tarefa A5).
-- Fica separado de `orcamento` porque o front aceita limite por categoria sem
-- meta global. A meta global continua em `orcamento`: sem meta, não há linha
-- (o PUT com limite nulo apaga a linha, em vez de gravar nulo).
create table orcamento_categoria (
    id            bigint generated always as identity primary key,
    usuario_id    bigint         not null references usuario (id),
    -- Sempre o dia 1 do mês.
    mes           date           not null check (extract(day from mes) = 1),
    -- Padrão ou do próprio usuário: checado na aplicação (OrcamentoCategoriaEntity),
    -- porque o banco não sabe comparar o dono da categoria com o usuário.
    categoria_id  bigint         not null references categoria (id),
    limite        numeric(12, 2) not null check (limite > 0),
    criado_em     timestamptz    not null default now(),
    atualizado_em timestamptz    not null default now(),

    -- Uma meta por categoria e mês. Começa por usuario_id e mes, então também
    -- serve de índice para "as metas do mês".
    constraint uk_orcamento_categoria unique (usuario_id, mes, categoria_id)
);

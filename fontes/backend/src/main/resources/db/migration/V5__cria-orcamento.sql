-- Limite de gastos do mês (GET /api/orcamento?mes=AAAA-MM).
-- Os limites por categoria (tarefa A5) entram numa migration própria.
create table orcamento (
    id            bigint generated always as identity primary key,
    usuario_id    bigint         not null references usuario (id),
    -- Sempre o dia 1 do mês.
    mes           date           not null check (extract(day from mes) = 1),
    limite        numeric(12, 2) not null check (limite > 0),
    criado_em     timestamptz    not null default now(),
    atualizado_em timestamptz    not null default now(),

    unique (usuario_id, mes)
);

-- Lançamento confirmado (no design, uma "despesa").
create table transacao (
    id              bigint generated always as identity primary key,
    usuario_id      bigint         not null references usuario (id),
    categoria_id    bigint         not null references categoria (id),
    -- Mensagem que originou o lançamento; nulo quando foi digitado (origem MANUAL).
    mensagem_id     bigint unique,
    tipo            varchar(10)    not null check (tipo in ('DESPESA', 'RECEITA')),
    valor           numeric(12, 2) not null check (valor > 0),
    descricao       varchar(140)   not null,
    forma_pagamento varchar(10) check (forma_pagamento in ('CREDITO', 'DEBITO', 'PIX', 'DINHEIRO', 'BOLETO')),
    conta           varchar(60),
    -- Quando o gasto aconteceu (com hora: o design mostra "Hoje, 08:12").
    data_hora       timestamptz    not null,
    origem          varchar(10)    not null check (origem in ('MANUAL', 'TEXTO', 'AUDIO', 'FOTO', 'PDF')),
    criado_em       timestamptz    not null default now(),
    atualizado_em   timestamptz    not null default now(),

    check ((origem = 'MANUAL') = (mensagem_id is null)),

    -- FK composta: o lançamento só pode vir de mensagem do mesmo usuário.
    foreign key (mensagem_id, usuario_id) references mensagem (id, usuario_id)
);

-- Extrato e resumo do mês: sempre por usuário e período.
create index ix_transacao_usuario_data_hora on transacao (usuario_id, data_hora desc);

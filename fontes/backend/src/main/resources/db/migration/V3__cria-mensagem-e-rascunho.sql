-- O que o usuário mandou para registrar um gasto (texto, áudio, foto ou PDF).
-- O arquivo enviado não fica aqui: o armazenamento entra junto com o upload.
create table mensagem (
    id                     bigint generated always as identity primary key,
    usuario_id             bigint      not null references usuario (id),
    tipo                   varchar(10) not null check (tipo in ('TEXTO', 'AUDIO', 'FOTO', 'PDF')),
    status                 varchar(12) not null default 'PROCESSANDO'
        check (status in ('PROCESSANDO', 'RASCUNHO', 'CONFIRMADA', 'ERRO')),
    -- Conteúdo de uma mensagem de texto; nulo nos outros tipos.
    texto                  varchar(2000),
    -- Medida pelo servidor (a duração mandada pelo cliente é só informativa).
    duracao_audio_segundos integer check (duracao_audio_segundos >= 0),
    -- Motivo em pt-BR quando status = ERRO. Nunca o erro cru do provedor de IA.
    erro                   varchar(255),
    criado_em              timestamptz not null default now(),
    atualizado_em          timestamptz not null default now(),

    check ((tipo = 'TEXTO') = (texto is not null)),
    check (tipo = 'AUDIO' or duracao_audio_segundos is null),
    check ((status = 'ERRO') = (erro is not null)),

    -- Alvo das FKs compostas abaixo e em transacao.
    unique (id, usuario_id)
);

create index ix_mensagem_usuario_status on mensagem (usuario_id, status);

-- O que a IA extraiu de uma mensagem, à espera da confirmação do usuário.
-- Campos que a IA não conseguiu ler ficam nulos.
create table rascunho (
    id              bigint generated always as identity primary key,
    usuario_id      bigint       not null references usuario (id),
    mensagem_id     bigint       not null unique,
    transcricao     varchar(2000),
    valor           numeric(12, 2) check (valor > 0),
    descricao       varchar(140),
    categoria_id    bigint references categoria (id),
    forma_pagamento varchar(10) check (forma_pagamento in ('CREDITO', 'DEBITO', 'PIX', 'DINHEIRO', 'BOLETO')),
    conta           varchar(60),
    data_hora       timestamptz  not null,
    confianca       numeric(3, 2) check (confianca between 0 and 1),
    criado_em       timestamptz  not null default now(),

    -- FK composta: o rascunho só pode apontar para mensagem do mesmo usuário.
    foreign key (mensagem_id, usuario_id) references mensagem (id, usuario_id)
);

create index ix_rascunho_usuario on rascunho (usuario_id);
-- Para expirar rascunhos esquecidos.
create index ix_rascunho_criado_em on rascunho (criado_em);

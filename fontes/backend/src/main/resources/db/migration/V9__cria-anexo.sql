-- Arquivo enviado com uma mensagem (por enquanto, só o áudio). Fica no próprio
-- Postgres (bytea), coberto pelo mesmo isolamento por usuario_id; troca por S3
-- quando o volume pedir. É apagado quando a mensagem é confirmada ou descartada.
create table anexo (
    id            bigint generated always as identity primary key,
    usuario_id    bigint       not null references usuario (id),
    mensagem_id   bigint       not null unique,
    -- Tipo detectado pelo conteúdo (magic bytes), nunca o que o cliente mandou.
    mime_type     varchar(40)  not null check (mime_type in ('audio/webm', 'audio/mp4', 'audio/ogg')),
    tamanho_bytes integer      not null check (tamanho_bytes > 0),
    conteudo      bytea        not null,
    criado_em     timestamptz  not null default now(),

    -- Só de mensagem do mesmo usuário; apagar a mensagem apaga o anexo.
    foreign key (mensagem_id, usuario_id) references mensagem (id, usuario_id) on delete cascade
);

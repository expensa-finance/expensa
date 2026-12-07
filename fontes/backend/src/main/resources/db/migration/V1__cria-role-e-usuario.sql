-- Papéis do RBAC (ARCHITECTURE.md, seção 4).
create table role (
    id   bigint generated always as identity primary key,
    nome varchar(20) not null unique check (nome in ('USUARIO', 'ADMIN'))
);

insert into role (nome) values ('USUARIO'), ('ADMIN');

-- Cada cliente do SaaS. É a unidade de isolamento dos dados (seção 5).
create table usuario (
    id                bigint generated always as identity primary key,
    role_id           bigint       not null references role (id),
    nome              varchar(100) not null,
    email             varchar(254) not null,
    senha_hash        varchar(255) not null,
    plano             varchar(10)  not null default 'FREE' check (plano in ('FREE', 'PRO')),
    status            varchar(10)  not null default 'ATIVO' check (status in ('ATIVO', 'SUSPENSO')),
    tentativas_falhas integer      not null default 0 check (tentativas_falhas >= 0),
    bloqueado_ate     timestamptz,
    criado_em         timestamptz  not null default now()
);

-- E-mail único sem diferenciar maiúsculas: "Ana@x.com" e "ana@x.com" são a mesma conta.
create unique index uk_usuario_email on usuario (lower(email));

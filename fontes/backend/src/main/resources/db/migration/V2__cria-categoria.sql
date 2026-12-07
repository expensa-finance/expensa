-- Categorias de lançamento. usuario_id nulo = categoria padrão, visível para todos.
create table categoria (
    id         bigint generated always as identity primary key,
    usuario_id bigint references usuario (id),
    nome       varchar(50) not null,
    criado_em  timestamptz not null default now()
);

-- Nome único por usuário (sem diferenciar maiúsculas). "nulls not distinct" faz a
-- regra valer também entre as padrão, que têm usuario_id nulo. O índice começa pelo
-- usuário, que é o filtro de toda consulta.
create unique index uk_categoria_usuario_nome
    on categoria (usuario_id, lower(nome)) nulls not distinct;

-- Mesma ordem dos mocks do frontend (ids 1 a 6).
insert into categoria (nome) values
    ('Alimentação'),
    ('Mercado'),
    ('Transporte'),
    ('Casa'),
    ('Saúde'),
    ('Outros');

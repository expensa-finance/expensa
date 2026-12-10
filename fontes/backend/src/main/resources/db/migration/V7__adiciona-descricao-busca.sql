-- Descrição sem acento e em minúsculas, para a busca de GET /api/transacoes
-- ("cafe" acha "Café"). Preenchida pela aplicação (TransacaoEntity) ao gravar,
-- sem depender da extensão unaccent do Postgres.
alter table transacao add column descricao_busca varchar(140) not null default '';

-- Linhas que já existiam: sem a extensão, o banco só consegue tirar a caixa.
-- A aplicação refaz o valor completo na próxima vez que o lançamento for salvo.
update transacao set descricao_busca = lower(descricao);

alter table transacao alter column descricao_busca drop default;

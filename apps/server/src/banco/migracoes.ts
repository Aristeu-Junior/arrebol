import type { Banco } from "./Banco.ts";

/**
 * Cada passo roda uma vez só, na ordem. Nunca mude um passo que já foi para o ar:
 * acrescente outro no fim.
 *
 * As tabelas ficam num esquema próprio porque alguns serviços publicam o esquema
 * `public` na internet por conta própria.
 */
const PASSOS = [
  `
  create table arrebol.contas (
    id bigint generated always as identity primary key,
    usuario text not null unique,
    senha text not null,
    resgate text not null,
    criada_em timestamptz not null default now()
  );

  create table arrebol.sessoes (
    chave text primary key,
    conta_id bigint not null references arrebol.contas on delete cascade,
    expira_em timestamptz not null
  );
  create index sessoes_da_conta on arrebol.sessoes (conta_id);

  create table arrebol.personagens (
    id bigint generated always as identity primary key,
    conta_id bigint not null references arrebol.contas on delete cascade,
    nome text not null,
    chave text not null unique,
    nivel integer not null default 1 check (nivel >= 1),
    aparencia jsonb not null,
    mapa text,
    x double precision,
    y double precision,
    direcao text,
    versao integer not null default 0,
    criado_em timestamptz not null default now(),
    jogado_em timestamptz
  );
  create index personagens_da_conta on arrebol.personagens (conta_id);

  alter table arrebol.contas enable row level security;
  alter table arrebol.sessoes enable row level security;
  alter table arrebol.personagens enable row level security;
  `,
  // Quem já existia fica com a classe da arma que carregava.
  `
  alter table arrebol.personagens
    add column classe text not null default 'guardiao',
    add column experiencia integer not null default 0 check (experiencia >= 0),
    add column pontos jsonb not null default '{}'::jsonb;
  update arrebol.personagens set classe = case aparencia->>'arma'
    when 'cimitarra' then 'lamina' when 'arco' then 'cacador' when 'cajado' then 'mago' when 'maca' then 'sacerdote' when 'nada' then 'bardo'
    else 'guardiao' end;
  `,
  // A árvore de habilidades. Quem já existia começa com todos os talentos por escolher.
  `
  alter table arrebol.personagens
    add column caminhos jsonb not null default '[0, 0, 0]'::jsonb,
    add column barra jsonb;
  `,
  // Ouro, coisas e objetivos. Vazia, vira a bolsa de quem acabou de chegar.
  `
  alter table arrebol.personagens
    add column bolsa jsonb not null default '{}'::jsonb;
  `,
  // Centelhas ganhas depois do nível máximo.
  `
  alter table arrebol.personagens
    add column maestria integer not null default 0;
  `,
];

/** Número qualquer, sempre o mesmo: só um servidor por vez migra. */
const TRANCA = 7_305_146;

export async function migrar(banco: Banco): Promise<void> {
  const passos = PASSOS.map(
    (sql, i) => `
      if not exists (select 1 from arrebol.migracoes where numero = ${i + 1}) then
        execute $passo$${sql}$passo$;
        insert into arrebol.migracoes (numero) values (${i + 1});
      end if;`,
  );
  // Um bloco só é uma transação só: se algo falhar no meio, nada fica pela metade.
  await banco.executar(`
    do $migrar$ begin
      perform pg_advisory_xact_lock(${TRANCA});
      create schema if not exists arrebol;
      create table if not exists arrebol.migracoes (numero integer primary key, feita_em timestamptz not null default now());
      ${passos.join("\n")}
    end $migrar$;`);
}

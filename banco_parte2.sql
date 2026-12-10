create table compras (id bigint generated always as identity primary key, insumo text not null, qtd numeric not null, valor numeric not null, criado_em timestamptz default now());
alter table compras enable row level security;

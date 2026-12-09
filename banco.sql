create table produtos (id int primary key, nome text not null, preco numeric not null, lucro numeric not null);
create table clientes (id bigint generated always as identity primary key, nome text not null, telefone text not null, cpf text not null unique, endereco text);
create table pedidos (id bigint generated always as identity primary key, cliente_id bigint references clientes on delete set null, itens jsonb not null, total numeric not null, custo numeric not null, cupom text, pagamento text not null, endereco text not null, status text not null default 'novo', criado_em timestamptz default now());
create table insumos (id bigint generated always as identity primary key, nome text not null, unidade text not null, estoque numeric not null, minimo numeric not null, custo numeric not null);

-- sem políticas: só o PHP, com a chave secreta, acessa
alter table produtos enable row level security;
alter table clientes enable row level security;
alter table pedidos enable row level security;
alter table insumos enable row level security;

insert into produtos values
(1,'Café espresso',5,1),
(2,'Cappuccino',10,2),
(3,'Iced Latte',13,3),
(4,'Suco natural de laranja',9,2),
(5,'Milk-shake de chocolate',16,3),
(6,'Chocolate quente',12,3),
(7,'Croissant de queijo e presunto',14,3),
(8,'Misto-quente',10,2),
(9,'Waffle com mel e frutas',18,3),
(10,'Pão de queijo',6,1),
(11,'Coxinha de frango',7,1),
(12,'Empada de frango',8,2),
(13,'Brownie de chocolate',10,2),
(14,'Bolo de cenoura com chocolate',9,2),
(15,'Cheesecake de morango',16,3),
(16,'Café da manhã: espresso e pão de queijo',10,2),
(17,'Brunch: croissant e cappuccino',21,3),
(18,'Doce: cappuccino e brownie',18,3);

insert into insumos (nome,unidade,estoque,minimo,custo) values
('Farinha de trigo','kg',10,5,5),('Chocolate','kg',3,2,35),('Café em grão','kg',4,2,60),('Leite','L',12,10,5),
('Queijo','kg',3,2,40),('Presunto','kg',2,1,30),('Frango','kg',4,3,18),('Ovos','un',60,30,0.8),
('Açúcar','kg',8,4,4),('Laranja','kg',15,8,4),('Morango','kg',2,1,25),('Cenoura','kg',3,2,5);

const $ = s => document.querySelector(s);
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const reais = v => Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const soma = (l,k) => l.reduce((s,x) => s + Number(x[k]), 0);
let login, dados, aba = "pedidos";

async function chamar(extra = {}) {
  $("#msg").textContent = "Carregando...";
  try {
    const r = await fetch("/api/admin.php", {method:"POST", body: JSON.stringify({...login, ...extra})});
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro);
    dados = d; $("#login").hidden = true; $("#menu").hidden = false;
    $("#msg").textContent = extra.acao ? "Salvo." : "";
    desenhar();
  } catch (e) { $("#msg").textContent = e.message; }
}
const campo = (nome, valor, rotulo, tipo = "text") => `<label>${rotulo}<input name="${nome}" type="${tipo}" step="any" value="${esc(valor)}" required></label>`;
const form = (acao, id, corpo, botao) => `<form data-acao="${acao}" data-id="${id}">${corpo}<button class="botao">${botao}</button></form>`;

function pedido(p) {
  const arq = p.status === "arquivado";
  const topo = `<h3>Pedido ${p.id}: ${esc(p.clientes?.nome)}</h3><small>${esc(p.clientes?.telefone)} | ${new Date(p.criado_em).toLocaleString("pt-BR")} | ${reais(p.total)}</small>`;
  if (arq) return `<section>${topo}<p>${p.itens.map(i => `${i.qtd}x ${esc(i.nome)}`).join(", ")}<br>${esc(p.endereco)} (${esc(p.pagamento)})</p></section>`;
  return `<section>${topo}${form("pedido", p.id,
    p.itens.map((i,n) => campo("qtd"+n, i.qtd, esc(i.nome), "number")).join("") +
    campo("endereco", p.endereco, "Endereço") + campo("pagamento", p.pagamento, "Pagamento"), "Salvar pedido")}
    <button class="leve" data-baixa="${p.id}">Dar baixa na entrega</button></section>`;
}

function desenhar() {
  const {pedidos, clientes, insumos, compras} = dados;
  let h = "";
  if (aba === "pedidos" || aba === "arquivados")
    h = pedidos.filter(p => (p.status === "arquivado") === (aba === "arquivados")).map(pedido).join("") || "<p>Nenhum pedido aqui.</p>";
  if (aba === "clientes")
    h = clientes.map(c => `<section>${form("cliente", c.id, campo("nome",c.nome,"Nome") + campo("telefone",c.telefone,"Contato") + campo("cpf",c.cpf,"CPF") + campo("endereco",c.endereco,"Endereço"), "Salvar cliente")}</section>`).join("") || "<p>Nenhum cliente ainda.</p>";
  if (aba === "estoque") {
    const falta = insumos.filter(i => +i.estoque <= +i.minimo);
    h = `<section><h3>Itens a comprar</h3><p>${falta.map(i => esc(i.nome)).join(", ") || "Nada em falta."}</p></section>` +
      insumos.map(i => `<section><h3>${esc(i.nome)} (${esc(i.unidade)})</h3>${form("insumo", i.id, campo("estoque",i.estoque,"Estoque","number") + campo("minimo",i.minimo,"Mínimo","number") + campo("custo",i.custo,"Custo por unidade","number"), "Salvar")}${form("comprar", i.id, campo("qtd", Math.max(1, i.minimo*2 - i.estoque), "Quantidade a pedir", "number"), "Registrar compra")}</section>`).join("") +
      `<section><h3>Novo ingrediente</h3>${form("novo_insumo", 0, campo("nome","","Nome") + campo("unidade","kg","Unidade") + campo("estoque",0,"Estoque","number") + campo("minimo",1,"Mínimo","number") + campo("custo",0,"Custo","number"), "Adicionar")}</section>`;
  }
  if (aba === "financas") {
    const vendas = soma(pedidos,"total"), custo = soma(pedidos,"custo"), lucro = vendas - custo;
    h = `<section><h3>Resultado das vendas</h3><p>Vendas: ${reais(vendas)}<br>Custo dos produtos: ${reais(custo)}<br>Lucro: ${reais(lucro)}<br>Margem: ${vendas ? (lucro/vendas*100).toFixed(1) : 0}%</p></section>
    <section><h3>Despesas com compras: ${reais(soma(compras,"valor"))}</h3><p>Caixa (vendas menos compras): ${reais(vendas - soma(compras,"valor"))}</p>${compras.map(c => `<small>${esc(c.insumo)}: ${c.qtd}, ${reais(c.valor)}</small>`).join("")}</section>`;
  }
  $("#painel").innerHTML = h;
}

$("#login").onsubmit = e => { e.preventDefault(); login = Object.fromEntries(new FormData(e.target)); chamar(); };
document.addEventListener("click", e => {
  const {aba: a, baixa} = e.target.dataset;
  if (a) { aba = a; chamar(); }
  if (baixa) chamar({acao:"baixa", id:baixa});
});
$("#painel").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f));
  if (f.dataset.acao === "pedido") v.qtd = Object.keys(v).filter(k => k.startsWith("qtd")).map(k => v[k]);
  chamar({acao: f.dataset.acao, id: f.dataset.id, dados: v});
});

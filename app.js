const cardapio = {
 "Cafés": [[1,"Café espresso",5,"cafe_expresso"],[2,"Cappuccino",10,"capuccino"],[3,"Iced Latte",13,"iced_latte"]],
 "Outras bebidas": [[4,"Suco natural de laranja",9,"suco_natural_de_laranja"],[5,"Milk-shake de chocolate",16,"milk_shake_de_chocolate"],[6,"Chocolate quente",12,"chocolate_quente"]],
 "Brunch e lanches": [[7,"Croissant de queijo e presunto",14,"croiassant_queijo_e_presunto"],[8,"Misto-quente",10,"misto_quente"],[9,"Waffle com mel e frutas",18,"waffes_com_mel_e_frutas"]],
 "Salgados": [[10,"Pão de queijo",6,"pao_de_queijo"],[11,"Coxinha de frango",7,"coxinhade_frango"],[12,"Empada de frango",8,"empanada_de_frango"]],
 "Doces": [[13,"Brownie de chocolate",10,"brownie_de_chocolate"],[14,"Bolo de cenoura com chocolate",9,"bolo_de_cenoura_com_chocolate"],[15,"Cheesecake de morango",16,"chesse_cake_de_morango"]],
 "Combos": [[16,"Café da manhã: espresso e pão de queijo",10,"cafe__mais_pao_de_queijo"],[17,"Brunch: croissant e cappuccino",21,"croiasaant_mais_capuccino"],[18,"Doce: cappuccino e brownie",18,"capuccino_mais_brownie"]]
};
const $ = s => document.querySelector(s);
const reais = v => v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const produtos = {}, carrinho = {};
let desconto = 0, cupom = "";
const CUPONS = {VELLORAGOLE5:5, VELLORAAROMA10:10, VELLORAMOMENTO15:15};

Object.entries(cardapio).forEach(([cat, lista], i) => {
  $("#abas").innerHTML += `<a href="#c${i}">${cat}</a>`;
  $("#cardapio").innerHTML += `<section id="c${i}"><h2>${cat}</h2><div class="grade">` + lista.map(([id,nome,preco,img]) => {
    produtos[id] = {nome, preco};
    return `<article class="item"><img src="img/${img}.jpg" alt="${nome}" loading="lazy"><div><h3>${nome}</h3><span>${reais(preco)}</span><button class="botao" data-add="${id}">Adicionar</button></div></article>`;
  }).join("") + "</div></section>";
});

function desenhar() {
  let sub = 0, n = 0;
  $("#itens").innerHTML = Object.entries(carrinho).map(([id,q]) => {
    const p = produtos[id]; sub += p.preco*q; n += q;
    return `<div class="linha"><span>${p.nome}</span><button class="leve" data-menos="${id}" aria-label="Diminuir">−</button>${q}<button class="leve" data-add="${id}" aria-label="Aumentar">+</button></div>`;
  }).join("") || "<p>Carrinho vazio. Escolha algo no cardápio.</p>";
  $("#qtd").textContent = n;
  $("#total").textContent = `Subtotal ${reais(sub)}. Desconto ${desconto}%. Total ${reais(sub*(1-desconto/100))}`;
}

document.addEventListener("click", e => {
  const {add, menos} = e.target.dataset;
  if (add) carrinho[add] = (carrinho[add] || 0) + 1;
  if (menos && --carrinho[menos] < 1) delete carrinho[menos];
  if (add || menos) { $("#aviso").textContent = ""; desenhar(); }
});
$("#abrir").onclick = () => $("#carrinho").hidden = false;
$("#fechar").onclick = () => $("#carrinho").hidden = true;
$("#aplicar").onclick = () => {
  const c = $("#cupom").value.trim().toUpperCase();
  desconto = CUPONS[c] || 0; cupom = desconto ? c : ""; desenhar();
  $("#aviso").textContent = desconto ? "Cupom aplicado." : "Cupom não encontrado.";
};
$("#pedido").onsubmit = async e => {
  e.preventDefault();
  const aviso = $("#aviso"), botao = $(".final");
  if (!Object.keys(carrinho).length) return aviso.textContent = "Adicione um produto antes de finalizar.";
  botao.disabled = true; aviso.textContent = "Enviando...";
  try {
    const r = await fetch("/api/pedido.php", {method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({...Object.fromEntries(new FormData(e.target)), cupom, itens: carrinho})});
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro);
    Object.keys(carrinho).forEach(k => delete carrinho[k]);
    e.target.reset(); desenhar();
    aviso.textContent = `Pagamento efetuado. Pedido nº ${d.pedido} está a pronta entrega.`;
  } catch (err) { aviso.textContent = err.message || "Não foi possível enviar. Tente de novo."; }
  botao.disabled = false;
};

const musica = $("#musica"), som = $("#som"); musica.volume = .25;
const rotulo = () => som.textContent = musica.paused ? "Música: ligar" : "Música: pausar";
musica.onplay = musica.onpause = rotulo;
// navegadores só liberam áudio depois de um clique
document.addEventListener("click", e => { if (e.target !== som) musica.play().catch(()=>{}); }, {once:true});
som.onclick = () => musica.paused ? musica.play() : musica.pause();
desenhar();

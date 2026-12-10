<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function sair($c, $d) { http_response_code($c); echo json_encode($d); exit; }
function supa($metodo, $rota, $corpo = null) {
    $url = getenv('SUPABASE_URL'); $key = getenv('SUPABASE_KEY');
    if (!$url || !$key) sair(500, ['erro' => 'Banco não configurado na Vercel.']);
    $h = ["apikey: $key", "Content-Type: application/json", "Prefer: return=representation"];
    if (str_starts_with($key, 'eyJ')) $h[] = "Authorization: Bearer $key";
    $c = curl_init(rtrim($url, '/') . "/rest/v1/$rota");
    curl_setopt_array($c, [CURLOPT_CUSTOMREQUEST => $metodo, CURLOPT_HTTPHEADER => $h, CURLOPT_RETURNTRANSFER => true]);
    if ($corpo !== null) curl_setopt($c, CURLOPT_POSTFIELDS, json_encode($corpo));
    $r = curl_exec($c);
    if ($r === false || curl_getinfo($c, CURLINFO_HTTP_CODE) >= 300) sair(502, ['erro' => 'Erro no banco. Confira os dados.']);
    return json_decode($r, true);
}
$d = json_decode(file_get_contents('php://input'), true) ?: [];
$user = getenv('ADMIN_USER') ?: 'admin'; $pass = getenv('ADMIN_PASS') ?: 'Vellora@2026';
if (($d['usuario'] ?? '') !== $user || !hash_equals($pass, (string)($d['senha'] ?? ''))) sair(401, ['erro' => 'Usuário ou senha incorretos.']);
$id = (int)($d['id'] ?? 0); $v = $d['dados'] ?? [];
$so = fn($campos) => array_intersect_key($v, array_flip($campos));

switch ($d['acao'] ?? '') {
case 'cliente':
    supa('PATCH', "clientes?id=eq.$id", $so(['nome','telefone','cpf','endereco'])); break;
case 'pedido':
    $p = supa('GET', "pedidos?id=eq.$id")[0] ?? sair(404, ['erro' => 'Pedido não encontrado.']);
    $lucro = array_column(supa('GET', 'produtos'), 'lucro', 'id');
    $itens = []; $total = 0; $custo = 0;
    foreach ($p['itens'] as $i => $item) {
        $q = max(0, (int)($v['qtd'][$i] ?? $item['qtd']));
        if (!$q) continue;
        $item['qtd'] = $q; $itens[] = $item;
        $total += $item['preco'] * $q; $custo += ($item['preco'] - $lucro[$item['id']]) * $q;
    }
    if (!$itens) sair(400, ['erro' => 'O pedido precisa ter ao menos um item.']);
    $pct = ['VELLORAGOLE5' => 5, 'VELLORAAROMA10' => 10, 'VELLORAMOMENTO15' => 15][$p['cupom'] ?? ''] ?? 0;
    supa('PATCH', "pedidos?id=eq.$id", $so(['endereco','pagamento']) + ['itens' => $itens, 'total' => round($total * (1 - $pct/100), 2), 'custo' => $custo]);
    break;
case 'baixa':
    supa('PATCH', "pedidos?id=eq.$id", ['status' => 'arquivado']); break;
case 'insumo':
    supa('PATCH', "insumos?id=eq.$id", $so(['estoque','minimo','custo'])); break;
case 'novo_insumo':
    supa('POST', 'insumos', $so(['nome','unidade','estoque','minimo','custo'])); break;
case 'comprar':
    $q = (float)($v['qtd'] ?? 0);
    if ($q <= 0) sair(400, ['erro' => 'Informe a quantidade.']);
    $i = supa('GET', "insumos?id=eq.$id")[0] ?? sair(404, ['erro' => 'Ingrediente não encontrado.']);
    supa('PATCH', "insumos?id=eq.$id", ['estoque' => $i['estoque'] + $q]);
    supa('POST', 'compras', ['insumo' => $i['nome'], 'qtd' => $q, 'valor' => round($q * $i['custo'], 2)]);
}
sair(200, [
    'pedidos' => supa('GET', 'pedidos?select=*,clientes(nome,telefone)&order=id.desc'),
    'clientes' => supa('GET', 'clientes?order=nome'),
    'insumos' => supa('GET', 'insumos?order=nome'),
    'compras' => supa('GET', 'compras?order=id.desc'),
]);

<?php
header('Content-Type: application/json; charset=utf-8');

function sair($codigo, $dados) { http_response_code($codigo); echo json_encode($dados); exit; }

function supa($metodo, $rota, $corpo = null, $prefer = 'return=representation') {
    $url = getenv('SUPABASE_URL'); $key = getenv('SUPABASE_KEY');
    if (!$url || !$key) sair(500, ['erro' => 'Banco não configurado na Vercel.']);
    $h = ["apikey: $key", "Content-Type: application/json", "Prefer: $prefer"];
    if (str_starts_with($key, 'eyJ')) $h[] = "Authorization: Bearer $key";
    $c = curl_init(rtrim($url, '/') . "/rest/v1/$rota");
    curl_setopt_array($c, [CURLOPT_CUSTOMREQUEST => $metodo, CURLOPT_HTTPHEADER => $h, CURLOPT_RETURNTRANSFER => true]);
    if ($corpo !== null) curl_setopt($c, CURLOPT_POSTFIELDS, json_encode($corpo));
    $r = curl_exec($c);
    if ($r === false || curl_getinfo($c, CURLINFO_HTTP_CODE) >= 300) sair(502, ['erro' => 'Erro ao falar com o banco.']);
    return json_decode($r, true);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') sair(405, ['erro' => 'Método não permitido.']);
$d = json_decode(file_get_contents('php://input'), true) ?: [];
$txt = fn($k) => trim(is_string($d[$k] ?? null) ? $d[$k] : '');
$cpf = preg_replace('/\D/', '', $txt('cpf'));
if (!$txt('nome') || !$txt('telefone') || !$txt('endereco') || strlen($cpf) !== 11
    || !in_array($txt('pagamento'), ['À vista', 'Pix', 'Cartão']) || empty($d['itens']) || !is_array($d['itens']))
    sair(400, ['erro' => 'Preencha todos os campos corretamente.']);

// preços vêm do banco, nunca do navegador
$prod = array_column(supa('GET', 'produtos?select=*'), null, 'id');
$itens = []; $total = 0; $custo = 0;
foreach ($d['itens'] as $id => $q) {
    $q = (int)$q;
    if (!isset($prod[$id]) || $q < 1 || $q > 99) sair(400, ['erro' => 'Item inválido.']);
    $p = $prod[$id];
    $itens[] = ['id' => (int)$id, 'nome' => $p['nome'], 'qtd' => $q, 'preco' => $p['preco']];
    $total += $p['preco'] * $q;
    $custo += ($p['preco'] - $p['lucro']) * $q;
}
$pct = ['VELLORAGOLE5' => 5, 'VELLORAAROMA10' => 10, 'VELLORAMOMENTO15' => 15][$txt('cupom')] ?? 0;
$total = round($total * (1 - $pct / 100), 2);

$cliente = supa('POST', 'clientes?on_conflict=cpf',
    ['nome' => $txt('nome'), 'telefone' => $txt('telefone'), 'cpf' => $cpf, 'endereco' => $txt('endereco')],
    'resolution=merge-duplicates,return=representation')[0];
$pedido = supa('POST', 'pedidos', ['cliente_id' => $cliente['id'], 'itens' => $itens, 'total' => $total,
    'custo' => $custo, 'cupom' => $pct ? $txt('cupom') : null, 'pagamento' => $txt('pagamento'),
    'endereco' => $txt('endereco')])[0];
sair(201, ['pedido' => $pedido['id']]);

const express = require('express');
const app = express();

app.use(express.json());

let listaMercado = [
  { id: 1, nome: 'Arroz 5kg', quantidade: 1, preco: 26.90, comprado: false },
  { id: 2, nome: 'Feijão Carioca 1kg', quantidade: 2, preco: 8.50, comprado: true },
  { id: 3, nome: 'Café Torrado 500g', quantidade: 1, preco: 18.00, comprado: false }
];
let proximoId = 4;

// --- ROTAS DA API ---

app.get('/api/itens', (req, res) => {
  const totalGeral = listaMercado.reduce((acc, item) => acc + (item.quantidade * item.preco), 0);
  const totalCarrinho = listaMercado
    .filter(item => item.comprado)
    .reduce((acc, item) => acc + (item.quantidade * item.preco), 0);

  res.json({ itens: listaMercado, totalGeral, totalCarrinho });
});

app.post('/api/itens', (req, res) => {
  const { nome, quantidade, preco } = req.body;
  if (!nome || quantidade <= 0 || preco < 0) {
    return res.status(400).json({ erro: 'Dados inválidos' });
  }
  const novoItem = {
    id: proximoId++,
    nome,
    quantidade: Number(quantidade),
    preco: Number(preco),
    comprado: false
  };
  listaMercado.push(novoItem);
  res.status(201).json(novoItem);
});

app.patch('/api/itens/:id', (req, res) => {
  const id = Number(req.params.id);
  const item = listaMercado.find(i => i.id === id);
  if (!item) return res.status(404).json({ erro: 'Item não encontrado' });

  item.comprado = !item.comprado;
  res.json(item);
});

app.delete('/api/itens/:id', (req, res) => {
  const id = Number(req.params.id);
  listaMercado = listaMercado.filter(i => i.id !== id);
  res.json({ mensagem: 'Removido com sucesso' });
});

// --- PÁGINA WEB ---

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Lista de Mercado — Tamires</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { background: #f0f2f5; margin: 0; padding: 30px 15px; display: flex; justify-content: center; }
        .card { background: #fff; max-width: 780px; width: 100%; padding: 28px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.08); }
        .badge { background: #e6f4ea; color: #137333; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; }
        h1 { margin: 10px 0 4px; font-size: 24px; color: #111; }
        .sub { color: #5f6368; font-size: 14px; margin-bottom: 20px; }
        .resumo { display: flex; gap: 15px; margin-bottom: 20px; flex-wrap: wrap; }
        .box-valor { flex: 1; min-width: 180px; background: #f8f9fa; padding: 14px; border-radius: 8px; border-left: 4px solid #1a73e8; }
        .box-valor.verde { border-left-color: #137333; }
        .box-valor span { display: block; font-size: 12px; color: #5f6368; }
        .box-valor strong { font-size: 20px; color: #111; }
        form { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
        input { padding: 10px; border: 1px solid #ccc; border-radius: 6px; font-size: 14px; }
        input[name="nome"] { flex: 2; min-width: 180px; }
        input[name="quantidade"] { width: 85px; }
        input[name="preco"] { width: 115px; }
        button.btn-add { background: #1a73e8; color: #fff; border: none; padding: 10px 18px; border-radius: 6px; font-weight: bold; cursor: pointer; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
        th { background: #f8f9fa; color: #444; font-size: 13px; }
        .riscado { text-decoration: line-through; color: #888; }
        .btn-acao { border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold; }
        .btn-check { background: #e6f4ea; color: #137333; margin-right: 5px; }
        .btn-del { background: #fce8e6; color: #c5221f; }
      </style>
    </head>
    <body>
      <div class="card">
        <span class="badge">● FULL-STACK APP • NODE.JS + EXPRESS</span>
        <h1>Lista de Mercado — Tamires</h1>
        <p class="sub">Adicione itens, marque o que já colocou no carrinho e acompanhe o cálculo automático.</p>

        <div class="resumo">
          <div class="box-valor">
            <span>Previsão Total da Lista</span>
            <strong id="totalGeral">R$ 0,00</strong>
          </div>
          <div class="box-valor verde">
            <span>Total já no Carrinho</span>
            <strong id="totalCarrinho">R$ 0,00</strong>
          </div>
        </div>

        <form id="formItem">
          <input type="text" name="nome" placeholder="Produto (ex: Leite, Café...)" required>
          <input type="number" name="quantidade" placeholder="Qtd" min="1" value="1" required>
          <input type="number" name="preco" placeholder="Preço R$" step="0.01" min="0" required>
          <button type="submit" class="btn-add">+ Adicionar</button>
        </form>

        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Qtd</th>
              <th>Unitário</th>
              <th>Subtotal</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody id="tabelaCorpo"></tbody>
        </table>
      </div>

      <script>
        function formatarMoeda(valor) {
          return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }

        async function carregarLista() {
          const res = await fetch('/api/itens');
          const dados = await res.json();

          document.getElementById('totalGeral').textContent = formatarMoeda(dados.totalGeral);
          document.getElementById('totalCarrinho').textContent = formatarMoeda(dados.totalCarrinho);

          const tbody = document.getElementById('tabelaCorpo');
          tbody.innerHTML = dados.itens.map(item => \`
            <tr class="\${item.comprado ? 'riscado' : ''}">
              <td>\${item.nome}</td>
              <td>\${item.quantidade}</td>
              <td>\${formatarMoeda(item.preco)}</td>
              <td><strong>\${formatarMoeda(item.quantidade * item.preco)}</strong></td>
              <td>
                <button class="btn-acao btn-check" onclick="alternarStatus(\${item.id})">
                  \${item.comprado ? 'Desfazer' : 'Peguei ✓'}
                </button>
                <button class="btn-acao btn-del" onclick="removerItem(\${item.id})">Excluir</button>
              </td>
            </tr>
          \`).join('');
        }

        document.getElementById('formItem').addEventListener('submit', async (e) => {
          e.preventDefault();
          const form = e.target;
          await fetch('/api/itens', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nome: form.nome.value,
              quantidade: form.quantidade.value,
              preco: form.preco.value
            })
          });
          form.reset();
          form.quantidade.value = 1;
          carregarLista();
        });

        async function alternarStatus(id) {
          await fetch('/api/itens/' + id, { method: 'PATCH' });
          carregarLista();
        }

        async function removerItem(id) {
          await fetch('/api/itens/' + id, { method: 'DELETE' });
          carregarLista();
        }

        carregarLista();
      </script>
    </body>
    </html>
  `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Lista de Mercado rodando na porta \${PORT}\`);
});


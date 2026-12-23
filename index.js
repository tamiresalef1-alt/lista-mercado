const express = require('express');
const app = express();

app.use(express.json());
app.use(express.static('public'));

let listaMercado = [
  { id: 1, nome: 'Arroz 5kg', quantidade: 1, preco: 26.90, comprado: false },
  { id: 2, nome: 'Feijão Carioca 1kg', quantidade: 2, preco: 8.50, comprado: true },
  { id: 3, nome: 'Café Torrado 500g', quantidade: 1, preco: 18.00, comprado: false }
];
let proximoId = 4;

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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Lista de Mercado rodando na porta ' + PORT);
});

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const db = require('./database');
const { enviarConfirmacao, enviarRejeicao } = require('./email');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ─── Middleware de autenticação ───────────────────────────────────────────────

function autenticar(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ erro: 'Token não fornecido.' });
  const token = authHeader.split(' ')[1];
  try {
    req.gestor = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────

app.post('/login', (req, res) => {
  const { usuario, senha } = req.body;
  if (usuario !== process.env.GESTOR_USUARIO || senha !== process.env.GESTOR_SENHA) {
    return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });
  }
  const token = jwt.sign({ usuario, papel: 'gestor' }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, usuario });
});

// ─── PONTOS (público — leitura) ───────────────────────────────────────────────

// Lista todos os pontos ativos com seus slots
app.get('/pontos', (req, res) => {
  try {
    const pontos = db.prepare(`
      SELECT * FROM pontos WHERE ativo = 1 ORDER BY nome ASC
    `).all();

    const pontosComSlots = pontos.map(p => ({
      ...p,
      slots: db.prepare(`
        SELECT * FROM slots WHERE ponto_id = ? ORDER BY dia_semana, horario
      `).all(p.id),
    }));

    res.json(pontosComSlots);
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao buscar pontos.' });
  }
});

// Detalhes de um ponto específico
app.get('/pontos/:id', (req, res) => {
  try {
    const ponto = db.prepare('SELECT * FROM pontos WHERE id = ?').get(req.params.id);
    if (!ponto) return res.status(404).json({ erro: 'Ponto não encontrado.' });

    const slots = db.prepare(`
      SELECT * FROM slots WHERE ponto_id = ? ORDER BY dia_semana, horario
    `).all(ponto.id);

    res.json({ ...ponto, slots });
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao buscar ponto.' });
  }
});

// ─── PONTOS (gestor — escrita) ────────────────────────────────────────────────

// Cadastrar novo ponto
app.post('/gestor/pontos', autenticar, (req, res) => {
  try {
    const { nome, descricao, endereco, latitude, longitude, slots } = req.body;

    if (!nome || !endereco || !latitude || !longitude) {
      return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
    }

    const result = db.prepare(`
      INSERT INTO pontos (nome, descricao, endereco, latitude, longitude)
      VALUES (?, ?, ?, ?, ?)
    `).run(nome, descricao || '', endereco, latitude, longitude);

    const pontoId = result.lastInsertRowid;

    // Insere os slots de horário
    if (slots && slots.length > 0) {
      const insertSlot = db.prepare(`
        INSERT INTO slots (ponto_id, dia_semana, horario) VALUES (?, ?, ?)
      `);
      slots.forEach(s => insertSlot.run(pontoId, s.dia_semana, s.horario));
    }

    const novoPonto = db.prepare('SELECT * FROM pontos WHERE id = ?').get(pontoId);
    res.status(201).json(novoPonto);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Falha ao cadastrar ponto.' });
  }
});

// Listar todos os pontos (inclusive inativos) para o gestor
app.get('/gestor/pontos', autenticar, (req, res) => {
  try {
    const pontos = db.prepare('SELECT * FROM pontos ORDER BY criado_em DESC').all();
    const pontosComSlots = pontos.map(p => ({
      ...p,
      slots: db.prepare('SELECT * FROM slots WHERE ponto_id = ?').all(p.id),
    }));
    res.json(pontosComSlots);
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao buscar pontos.' });
  }
});

// Ativar/desativar ponto
app.patch('/gestor/pontos/:id/toggle', autenticar, (req, res) => {
  try {
    const ponto = db.prepare('SELECT * FROM pontos WHERE id = ?').get(req.params.id);
    if (!ponto) return res.status(404).json({ erro: 'Ponto não encontrado.' });
    db.prepare('UPDATE pontos SET ativo = ? WHERE id = ?').run(ponto.ativo ? 0 : 1, ponto.id);
    res.json({ mensagem: `Ponto ${ponto.ativo ? 'desativado' : 'ativado'}.` });
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao atualizar ponto.' });
  }
});

// ─── SOLICITAÇÕES (público — criação) ─────────────────────────────────────────

app.post('/solicitacoes', async (req, res) => {
  try {
    const { ponto_id, slot_id, nome, telefone, email, alimento, quantidade, observacao } = req.body;

    if (!ponto_id || !slot_id || !nome || !telefone || !email || !alimento || !quantidade) {
      return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
    }

    const result = db.prepare(`
      INSERT INTO solicitacoes (ponto_id, slot_id, nome, telefone, email, alimento, quantidade, observacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(ponto_id, slot_id, nome, telefone, email, alimento, quantidade, observacao || '');

    res.status(201).json({ id: result.lastInsertRowid, mensagem: 'Solicitação enviada com sucesso!' });
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao enviar solicitação.' });
  }
});

// ─── SOLICITAÇÕES (gestor) ────────────────────────────────────────────────────

// Listar todas as solicitações com detalhes
app.get('/gestor/solicitacoes', autenticar, (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT s.*, p.nome as ponto_nome, p.endereco as ponto_endereco,
             sl.dia_semana, sl.horario
      FROM solicitacoes s
      JOIN pontos p ON s.ponto_id = p.id
      JOIN slots sl ON s.slot_id = sl.id
    `;
    const params = [];
    if (status) { query += ' WHERE s.status = ?'; params.push(status); }
    query += ' ORDER BY s.criado_em DESC';

    const solicitacoes = db.prepare(query).all(...params);
    res.json(solicitacoes);
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao buscar solicitações.' });
  }
});

// Confirmar solicitação
app.patch('/gestor/solicitacoes/:id/confirmar', autenticar, async (req, res) => {
  try {
    const sol = db.prepare(`
      SELECT s.*, p.nome as ponto_nome, sl.dia_semana, sl.horario
      FROM solicitacoes s
      JOIN pontos p ON s.ponto_id = p.id
      JOIN slots sl ON s.slot_id = sl.id
      WHERE s.id = ?
    `).get(req.params.id);

    if (!sol) return res.status(404).json({ erro: 'Solicitação não encontrada.' });

    db.prepare("UPDATE solicitacoes SET status = 'confirmado' WHERE id = ?").run(sol.id);

    await enviarConfirmacao({
      email: sol.email,
      nome: sol.nome,
      alimento: sol.alimento,
      quantidade: sol.quantidade,
      ponto: sol.ponto_nome,
      slot: `${sol.dia_semana} às ${sol.horario}`,
    });

    res.json({ mensagem: 'Solicitação confirmada e e-mail enviado.' });
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao confirmar solicitação.' });
  }
});

// Rejeitar solicitação
app.patch('/gestor/solicitacoes/:id/rejeitar', autenticar, async (req, res) => {
  try {
    const sol = db.prepare(`
      SELECT s.*, p.nome as ponto_nome
      FROM solicitacoes s
      JOIN pontos p ON s.ponto_id = p.id
      WHERE s.id = ?
    `).get(req.params.id);

    if (!sol) return res.status(404).json({ erro: 'Solicitação não encontrada.' });

    db.prepare("UPDATE solicitacoes SET status = 'rejeitado' WHERE id = ?").run(sol.id);

    await enviarRejeicao({
      email: sol.email,
      nome: sol.nome,
      alimento: sol.alimento,
      ponto: sol.ponto_nome,
    });

    res.json({ mensagem: 'Solicitação rejeitada.' });
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao rejeitar solicitação.' });
  }
});

// Estatísticas
app.get('/gestor/estatisticas', autenticar, (req, res) => {
  try {
    const total = db.prepare('SELECT COUNT(*) as n FROM solicitacoes').get().n;
    const pendentes = db.prepare("SELECT COUNT(*) as n FROM solicitacoes WHERE status='pendente'").get().n;
    const confirmadas = db.prepare("SELECT COUNT(*) as n FROM solicitacoes WHERE status='confirmado'").get().n;
    const rejeitadas = db.prepare("SELECT COUNT(*) as n FROM solicitacoes WHERE status='rejeitado'").get().n;
    const totalPontos = db.prepare('SELECT COUNT(*) as n FROM pontos WHERE ativo=1').get().n;

    const porAlimento = db.prepare(`
      SELECT alimento, COUNT(*) as total FROM solicitacoes
      GROUP BY alimento ORDER BY total DESC LIMIT 5
    `).all();

    res.json({ total, pendentes, confirmadas, rejeitadas, totalPontos, porAlimento });
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao buscar estatísticas.' });
  }
});

// Exportar CSV
app.get('/gestor/exportar', autenticar, (req, res) => {
  try {
    const dados = db.prepare(`
      SELECT s.id, s.nome, s.telefone, s.email, s.alimento, s.quantidade,
             s.observacao, s.status, p.nome as ponto, sl.dia_semana, sl.horario, s.criado_em
      FROM solicitacoes s
      JOIN pontos p ON s.ponto_id = p.id
      JOIN slots sl ON s.slot_id = sl.id
      ORDER BY s.criado_em DESC
    `).all();

    const cab = 'ID,Nome,Telefone,Email,Alimento,Quantidade,Observação,Status,Ponto,Dia,Horário,Data\n';
    const linhas = dados.map(d =>
      `${d.id},"${d.nome}","${d.telefone}","${d.email}","${d.alimento}","${d.quantidade}","${d.observacao}","${d.status}","${d.ponto}","${d.dia_semana}","${d.horario}","${d.criado_em}"`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="solicitacoes.csv"');
    res.send('\uFEFF' + cab + linhas);
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao exportar.' });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
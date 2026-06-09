const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'foodshare.db'));

db.exec(`
  -- Pontos de doação cadastrados pela prefeitura
  CREATE TABLE IF NOT EXISTS pontos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    descricao TEXT,
    endereco TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    ativo INTEGER DEFAULT 1,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Slots de horário de cada ponto
  CREATE TABLE IF NOT EXISTS slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ponto_id INTEGER NOT NULL,
    dia_semana TEXT NOT NULL,
    horario TEXT NOT NULL,
    FOREIGN KEY (ponto_id) REFERENCES pontos(id)
  );

  -- Solicitações de doação dos usuários
  CREATE TABLE IF NOT EXISTS solicitacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ponto_id INTEGER NOT NULL,
    slot_id INTEGER NOT NULL,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL,
    alimento TEXT NOT NULL,
    quantidade TEXT NOT NULL,
    observacao TEXT,
    status TEXT DEFAULT 'pendente',
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ponto_id) REFERENCES pontos(id),
    FOREIGN KEY (slot_id) REFERENCES slots(id)
  );
`);

module.exports = db;
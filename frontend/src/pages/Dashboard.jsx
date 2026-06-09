import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Dashboard.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

const STATUS_LABEL = { pendente: 'Pendente', confirmado: 'Confirmado', rejeitado: 'Rejeitado' };

function Dashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const [stats, setStats] = useState(null);
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [filtroStatus, setFiltroStatus] = useState('');
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!token) { navigate('/gestor/login'); return; }
    buscarDados();
  }, []);

  async function buscarDados() {
    try {
      const [statsRes, solRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/gestor/estatisticas`, { headers }),
        axios.get(`${BACKEND_URL}/gestor/solicitacoes`, { headers }),
      ]);
      setStats(statsRes.data);
      setSolicitacoes(solRes.data);
    } catch (e) {
      if (e.response?.status === 401) { localStorage.clear(); navigate('/gestor/login'); }
    } finally {
      setCarregando(false);
    }
  }

  async function filtrar(status) {
    setFiltroStatus(status);
    const params = status ? `?status=${status}` : '';
    const res = await axios.get(`${BACKEND_URL}/gestor/solicitacoes${params}`, { headers });
    setSolicitacoes(res.data);
  }

  async function acao(id, tipo) {
    try {
      await axios.patch(`${BACKEND_URL}/gestor/solicitacoes/${id}/${tipo}`, {}, { headers });
      buscarDados();
    } catch (e) {
      alert('Erro ao atualizar solicitação.');
    }
  }

  function exportarCSV() {
    const url = `${BACKEND_URL}/gestor/exportar`;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'solicitacoes.csv');
    fetch(url, { headers }).then(r => r.blob()).then(blob => {
      link.href = URL.createObjectURL(blob);
      link.click();
    });
  }

  if (carregando) return <p className="estado">Carregando...</p>;

  return (
    <main className="dashboard">
      <div className="dash-topo">
        <div>
          <h1>Painel do Gestor</h1>
          <p>Gerencie as solicitações de doação</p>
        </div>
        <div className="dash-acoes">
          <button className="btn-pontos" onClick={() => navigate('/gestor/pontos')}>
            📍 Gerenciar pontos
          </button>
          <button className="btn-csv" onClick={exportarCSV}>⬇ Exportar CSV</button>
        </div>
      </div>

      {/* Cards de estatísticas */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-n">{stats.total}</span>
            <span className="stat-l">Total</span>
          </div>
          <div className="stat-card amarelo">
            <span className="stat-n">{stats.pendentes}</span>
            <span className="stat-l">Pendentes</span>
          </div>
          <div className="stat-card verde">
            <span className="stat-n">{stats.confirmadas}</span>
            <span className="stat-l">Confirmadas</span>
          </div>
          <div className="stat-card cinza">
            <span className="stat-n">{stats.rejeitadas}</span>
            <span className="stat-l">Rejeitadas</span>
          </div>
          <div className="stat-card azul">
            <span className="stat-n">{stats.totalPontos}</span>
            <span className="stat-l">Pontos ativos</span>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="filtros">
        {['', 'pendente', 'confirmado', 'rejeitado'].map(s => (
          <button
            key={s}
            className={filtroStatus === s ? 'ativo' : ''}
            onClick={() => filtrar(s)}
          >
            {s === '' ? 'Todos' : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {/* Lista de solicitações */}
      <div className="sol-lista">
        {solicitacoes.length === 0 && (
          <p className="estado">Nenhuma solicitação encontrada.</p>
        )}
        {solicitacoes.map(s => (
          <div key={s.id} className={`sol-card ${s.status}`}>
            <div className="sol-info">
              <div className="sol-principal">
                <strong>{s.alimento}</strong> — {s.quantidade}
                <span className={`badge ${s.status}`}>{STATUS_LABEL[s.status]}</span>
              </div>
              <div className="sol-detalhes">
                <span>👤 {s.nome}</span>
                <span>📞 {s.telefone}</span>
                <span>✉️ {s.email}</span>
              </div>
              <div className="sol-detalhes">
                <span>📍 {s.ponto_nome}</span>
                <span>🕐 {s.dia_semana} às {s.horario}</span>
                <span>📅 {new Date(s.criado_em).toLocaleDateString('pt-BR')}</span>
              </div>
              {s.observacao && <p className="sol-obs">💬 {s.observacao}</p>}
            </div>

            {s.status === 'pendente' && (
              <div className="sol-botoes">
                <button className="btn-confirmar" onClick={() => acao(s.id, 'confirmar')}>
                  ✅ Confirmar
                </button>
                <button className="btn-rejeitar" onClick={() => acao(s.id, 'rejeitar')}>
                  ❌ Rejeitar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}

export default Dashboard;
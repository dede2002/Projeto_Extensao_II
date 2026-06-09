import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './GestorPontos.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function GestorPontos() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };
  const [pontos, setPontos] = useState([]);

  useEffect(() => {
    if (!token) { navigate('/gestor/login'); return; }
    buscar();
  }, []);

  async function buscar() {
    const res = await axios.get(`${BACKEND_URL}/gestor/pontos`, { headers });
    setPontos(res.data);
  }

  async function toggle(id) {
    await axios.patch(`${BACKEND_URL}/gestor/pontos/${id}/toggle`, {}, { headers });
    buscar();
  }

  return (
    <main className="gestor-pontos">
      <div className="gp-topo">
        <div>
          <h1>Pontos de doação</h1>
          <p>{pontos.length} ponto(s) cadastrado(s)</p>
        </div>
        <button className="btn-novo" onClick={() => navigate('/gestor/pontos/novo')}>
          + Novo ponto
        </button>
      </div>

      <div className="gp-lista">
        {pontos.length === 0 && (
          <p className="estado">Nenhum ponto cadastrado ainda.</p>
        )}
        {pontos.map(p => (
          <div key={p.id} className={`gp-card ${!p.ativo ? 'inativo' : ''}`}>
            <div className="gp-info">
              <strong>{p.nome}</strong>
              <span>📍 {p.endereco}</span>
              {p.descricao && <span>{p.descricao}</span>}
              <span className="gp-slots">
                {p.slots.length} horário(s) cadastrado(s)
              </span>
            </div>
            <div className="gp-acoes">
              <span className={`gp-status ${p.ativo ? 'ativo' : 'inativo'}`}>
                {p.ativo ? 'Ativo' : 'Inativo'}
              </span>
              <button onClick={() => toggle(p.id)}>
                {p.ativo ? 'Desativar' : 'Ativar'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default GestorPontos;
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Ponto.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

const DIAS_ORDER = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

function Ponto() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ponto, setPonto] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [form, setForm] = useState({
    nome: '', telefone: '', email: '',
    alimento: '', quantidade: '', observacao: '', slot_id: '',
  });

  useEffect(() => {
    axios.get(`${BACKEND_URL}/pontos/${id}`)
      .then(r => setPonto(r.data))
      .catch(() => navigate('/'))
      .finally(() => setCarregando(false));
  }, [id]);

  function atualizar(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    try {
      await axios.post(`${BACKEND_URL}/solicitacoes`, {
        ...form,
        ponto_id: id,
        slot_id: parseInt(form.slot_id),
      });
      setSucesso(true);
    } catch (err) {
      alert(err.response?.data?.erro || 'Erro ao enviar. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <p className="estado">Carregando...</p>;
  if (!ponto) return null;

  // Agrupa slots por dia da semana
  const slotsPorDia = ponto.slots.reduce((acc, slot) => {
    if (!acc[slot.dia_semana]) acc[slot.dia_semana] = [];
    acc[slot.dia_semana].push(slot);
    return acc;
  }, {});

  if (sucesso) {
    return (
      <main className="ponto-page">
        <div className="sucesso-box">
          <div className="sucesso-icon">✅</div>
          <h2>Solicitação enviada!</h2>
          <p>Sua solicitação foi recebida pela prefeitura.</p>
          <p className="sucesso-email">📧 Você receberá um e-mail de confirmação assim que a prefeitura analisar sua solicitação.</p>
          <button onClick={() => navigate('/')}>Voltar ao mapa</button>
        </div>
      </main>
    );
  }

  return (
    <main className="ponto-page">
      <div className="ponto-container">

        {/* Info do ponto */}
        <div className="ponto-info">
          <button className="btn-voltar" onClick={() => navigate('/')}>← Voltar</button>
          <h1>{ponto.nome}</h1>
          <p className="ponto-endereco">📍 {ponto.endereco}</p>
          {ponto.descricao && <p className="ponto-desc">{ponto.descricao}</p>}

          {/* Horários disponíveis */}
          <div className="horarios">
            <h3>Horários de funcionamento</h3>
            {DIAS_ORDER.filter(d => slotsPorDia[d]).map(dia => (
              <div key={dia} className="horario-dia">
                <span className="dia-nome">{dia}</span>
                <div className="dia-slots">
                  {slotsPorDia[dia].map(s => (
                    <span key={s.id} className="slot-badge">{s.horario}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Formulário de solicitação */}
        <div className="ponto-form">
          <h2>Solicitar doação</h2>
          <p>Preencha os dados abaixo para solicitar a entrega do alimento neste ponto</p>

          <form onSubmit={enviar}>
            <div className="form-grupo">
              <label>Seu nome *</label>
              <input name="nome" value={form.nome} onChange={atualizar} required placeholder="João Silva" />
            </div>

            <div className="form-linha">
              <div className="form-grupo">
                <label>Telefone *</label>
                <input name="telefone" value={form.telefone} onChange={atualizar} required placeholder="(21) 99999-9999" />
              </div>
              <div className="form-grupo">
                <label>E-mail *</label>
                <input name="email" type="email" value={form.email} onChange={atualizar} required placeholder="joao@email.com" />
              </div>
            </div>

            <div className="form-linha">
              <div className="form-grupo">
                <label>Alimento *</label>
                <input name="alimento" value={form.alimento} onChange={atualizar} required placeholder="Ex: Arroz, Feijão..." />
              </div>
              <div className="form-grupo">
                <label>Quantidade *</label>
                <input name="quantidade" value={form.quantidade} onChange={atualizar} required placeholder="Ex: 5kg, 2 caixas..." />
              </div>
            </div>

            <div className="form-grupo">
              <label>Horário de entrega *</label>
              <select name="slot_id" value={form.slot_id} onChange={atualizar} required>
                <option value="">Selecione um horário...</option>
                {DIAS_ORDER.filter(d => slotsPorDia[d]).map(dia =>
                  slotsPorDia[dia].map(s => (
                    <option key={s.id} value={s.id}>
                      {dia} às {s.horario}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-grupo">
              <label>Observações (opcional)</label>
              <textarea
                name="observacao"
                value={form.observacao}
                onChange={atualizar}
                placeholder="Alguma informação adicional..."
                rows={3}
              />
            </div>

            <button type="submit" className="btn-enviar" disabled={enviando}>
              {enviando ? 'Enviando...' : '🌱 Enviar solicitação'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default Ponto;
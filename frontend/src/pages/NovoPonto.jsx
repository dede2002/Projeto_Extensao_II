import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import axios from 'axios';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './NovoPonto.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

// Componente que captura clique no mapa
function CliqueNoMapa({ onClique }) {
  useMapEvents({ click: e => onClique(e.latlng) });
  return null;
}

function NovoPonto() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const [form, setForm] = useState({ nome: '', descricao: '', endereco: '' });
  const [posicao, setPosicao] = useState(null);
  const [slots, setSlots] = useState([{ dia_semana: 'Segunda', horario: '09:00' }]);
  const [enviando, setEnviando] = useState(false);

  function atualizar(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function adicionarSlot() {
    setSlots(prev => [...prev, { dia_semana: 'Segunda', horario: '09:00' }]);
  }

  function removerSlot(i) {
    setSlots(prev => prev.filter((_, idx) => idx !== i));
  }

  function atualizarSlot(i, campo, valor) {
    setSlots(prev => prev.map((s, idx) => idx === i ? { ...s, [campo]: valor } : s));
  }

  async function enviar(e) {
    e.preventDefault();
    if (!posicao) { alert('Clique no mapa para marcar a localização do ponto.'); return; }
    setEnviando(true);
    try {
      await axios.post(`${BACKEND_URL}/gestor/pontos`, {
        ...form,
        latitude: posicao.lat,
        longitude: posicao.lng,
        slots,
      }, { headers });
      alert('Ponto cadastrado com sucesso!');
      navigate('/gestor/pontos');
    } catch (err) {
      alert(err.response?.data?.erro || 'Erro ao cadastrar ponto.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="novo-ponto">
      <div className="np-container">
        <div className="np-form-lado">
          <button className="btn-voltar" onClick={() => navigate('/gestor/pontos')}>← Voltar</button>
          <h1>Novo ponto de doação</h1>

          <form onSubmit={enviar}>
            <div className="form-grupo">
              <label>Nome do ponto *</label>
              <input name="nome" value={form.nome} onChange={atualizar} required placeholder="Ex: CRAS Centro" />
            </div>
            <div className="form-grupo">
              <label>Endereço *</label>
              <input name="endereco" value={form.endereco} onChange={atualizar} required placeholder="Ex: Rua das Flores, 123" />
            </div>
            <div className="form-grupo">
              <label>Descrição (opcional)</label>
              <textarea name="descricao" value={form.descricao} onChange={atualizar} rows={2} placeholder="Informações adicionais..." />
            </div>

            {/* Slots de horário */}
            <div className="slots-secao">
              <div className="slots-topo">
                <label>Horários disponíveis *</label>
                <button type="button" className="btn-add-slot" onClick={adicionarSlot}>+ Adicionar</button>
              </div>
              {slots.map((s, i) => (
                <div key={i} className="slot-linha">
                  <select value={s.dia_semana} onChange={e => atualizarSlot(i, 'dia_semana', e.target.value)}>
                    {DIAS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input
                    type="time"
                    value={s.horario}
                    onChange={e => atualizarSlot(i, 'horario', e.target.value)}
                  />
                  {slots.length > 1 && (
                    <button type="button" className="btn-rm-slot" onClick={() => removerSlot(i)}>✕</button>
                  )}
                </div>
              ))}
            </div>

            {posicao && (
              <p className="coords-ok">
                📍 Localização marcada: {posicao.lat.toFixed(5)}, {posicao.lng.toFixed(5)}
              </p>
            )}

            <button type="submit" className="btn-enviar" disabled={enviando}>
              {enviando ? 'Cadastrando...' : '✅ Cadastrar ponto'}
            </button>
          </form>
        </div>

        {/* Mapa para clicar e marcar */}
        <div className="np-mapa-lado">
          <p className="mapa-dica">🖱️ Clique no mapa para marcar a localização do ponto</p>
          <MapContainer center={[-22.8838, -43.1044]} zoom={13} className="np-mapa">
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <CliqueNoMapa onClique={setPosicao} />
            {posicao && <Marker position={posicao} />}
          </MapContainer>
        </div>
      </div>
    </main>
  );
}

export default NovoPonto;
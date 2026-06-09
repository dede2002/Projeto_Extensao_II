import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import axios from 'axios';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './Home.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function Home() {
  const [pontos, setPontos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    axios.get(`${BACKEND_URL}/pontos`)
      .then(r => setPontos(r.data))
      .catch(e => console.error(e))
      .finally(() => setCarregando(false));
  }, []);

  return (
    <main className="home">
      <div className="home-hero">
        <h1>Pontos de doação de alimentos</h1>
        <p>Clique em um ponto no mapa para fazer sua doação</p>
      </div>

      <div className="home-conteudo">
        {carregando ? (
          <p className="estado">Carregando mapa...</p>
        ) : (
          <MapContainer
            center={[-22.8838, -43.1044]}
            zoom={13}
            className="home-mapa"
          >
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {pontos.map(p => (
              <Marker key={p.id} position={[p.latitude, p.longitude]}>
                <Popup>
                  <div className="popup">
                    <strong>{p.nome}</strong>
                    <p>{p.endereco}</p>
                    {p.descricao && <p>{p.descricao}</p>}
                    <button onClick={() => navigate(`/ponto/${p.id}`)}>
                      Fazer doação aqui →
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}

        {/* Lista de pontos abaixo do mapa */}
        {pontos.length > 0 && (
          <div className="pontos-lista">
            <h2>Pontos disponíveis ({pontos.length})</h2>
            <div className="pontos-grid">
              {pontos.map(p => (
                <div
                  key={p.id}
                  className="ponto-card"
                  onClick={() => navigate(`/ponto/${p.id}`)}
                >
                  <span className="ponto-icon">📍</span>
                  <div>
                    <strong>{p.nome}</strong>
                    <p>{p.endereco}</p>
                    <span>{p.slots?.length || 0} horário(s) disponível(is)</span>
                  </div>
                  <span className="ponto-seta">→</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!carregando && pontos.length === 0 && (
          <p className="estado">Nenhum ponto de doação cadastrado ainda.</p>
        )}
      </div>
    </main>
  );
}

export default Home;
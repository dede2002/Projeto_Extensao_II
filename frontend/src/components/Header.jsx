import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Header.css';

function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const isGestor = location.pathname.startsWith('/gestor');

  function sair() {
    localStorage.clear();
    navigate('/');
  }

  // No painel do gestor mostra header diferente
  if (isGestor && token) {
    return (
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="logo">🌱 FoodShare</Link>
          <nav className="nav">
            <Link to="/gestor/dashboard" className={location.pathname === '/gestor/dashboard' ? 'ativo' : ''}>
              Solicitações
            </Link>
            <Link to="/gestor/pontos" className={location.pathname.includes('/gestor/pontos') ? 'ativo' : ''}>
              Pontos
            </Link>
            <button className="btn-sair" onClick={sair}>Sair</button>
          </nav>
        </div>
      </header>
    );
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo">🌱 FoodShare</Link>
        <nav className="nav">
          <Link to="/" className={location.pathname === '/' ? 'ativo' : ''}>
            Mapa
          </Link>
          <Link to="/gestor/login" className="btn-gestor">
            🏛️ Prefeitura
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Header;
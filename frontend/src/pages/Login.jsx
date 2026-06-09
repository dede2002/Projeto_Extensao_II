import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Login.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ usuario: '', senha: '' });
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setCarregando(true);
    setErro('');
    try {
      const res = await axios.post(`${BACKEND_URL}/login`, form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('usuario', res.data.usuario);
      navigate('/gestor/dashboard');
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao fazer login.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-box">
        <div className="login-logo">🏛️</div>
        <h1>Acesso da Prefeitura</h1>
        <p>Painel exclusivo para gestores municipais</p>
        <form onSubmit={entrar}>
          <div className="login-grupo">
            <label>Usuário</label>
            <input name="usuario" value={form.usuario} onChange={e => setForm(p => ({...p, usuario: e.target.value}))} required />
          </div>
          <div className="login-grupo">
            <label>Senha</label>
            <input type="password" name="senha" value={form.senha} onChange={e => setForm(p => ({...p, senha: e.target.value}))} required />
          </div>
          {erro && <p className="login-erro">{erro}</p>}
          <button type="submit" disabled={carregando}>
            {carregando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  );
}

export default Login;
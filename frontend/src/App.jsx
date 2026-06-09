import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Ponto from './pages/Ponto';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import GestorPontos from './pages/GestorPontos';
import NovoPonto from './pages/NovoPonto';

function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/ponto/:id" element={<Ponto />} />
        <Route path="/gestor/login" element={<Login />} />
        <Route path="/gestor/dashboard" element={<Dashboard />} />
        <Route path="/gestor/pontos" element={<GestorPontos />} />
        <Route path="/gestor/pontos/novo" element={<NovoPonto />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Recepcao from './pages/Recepcao';
import Medico from './pages/Medico';
import Painel from './pages/Painel'; // Importando o Painel real que criamos

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rota da Recepção (Onde as senhas são geradas) */}
        <Route path="/recepcao" element={<Recepcao />} />
        
        {/* Rota do Médico (Onde as senhas são chamadas) */}
        <Route path="/medico" element={<Medico />} />
        
        {/* Rota do Painel (A TV da sala de espera) */}
        <Route path="/painel" element={<Painel />} />
        
        {/* Redirecionamento inicial */}
        <Route path="/" element={<Navigate to="/recepcao" />} />
        
        {/* Página de Erro 404 */}
        <Route path="*" element={
          <div className="min-h-screen flex items-center justify-center bg-slate-100 font-sans">
            <div className="text-center p-10 bg-white rounded-3xl shadow-xl border border-slate-200">
              <h1 className="text-6xl font-black text-slate-900 mb-4">404</h1>
              <p className="text-slate-500 font-bold uppercase tracking-widest">Página não encontrada</p>
            </div>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
import React, { useState, useEffect } from 'react';
import { api, socket } from '../services/api';
import { Stethoscope, User, Mic, Monitor, LogOut, Users, ClipboardList, Trash2, Volume2 } from 'lucide-react';

export default function Medico() {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [queue, setQueue] = useState([]); 
  const [error, setError] = useState('');

  // 1. Carregar a lista de médicos ao abrir a tela
  useEffect(() => {
    async function fetchDoctors() {
      try {
        const response = await api.get('/doctors');
        setDoctors(response.data);
      } catch (err) {
        console.error("Erro ao buscar médicos:", err);
        setError('Não foi possível carregar a lista de médicos.');
      }
    }
    fetchDoctors();
  }, []);

  // 2. Lógica para buscar e atualizar a fila detalhada
  useEffect(() => {
    if (!selectedDoctor) return;

    const fetchQueue = async () => {
      try {
        const response = await api.get(`/tickets/queue/${selectedDoctor.specialtyId}`);
        setQueue(response.data);
      } catch (err) {
        console.error("Erro ao buscar a fila de pacientes:", err);
      }
    };

    fetchQueue();

    // Ouvir o evento 'queue_updated' para atualizar a lista lateral em tempo real
    socket.on('queue_updated', (data) => {
      if (Number(data.specialtyId) === Number(selectedDoctor.specialtyId)) {
        fetchQueue();
      }
    });

    return () => socket.off('queue_updated');
  }, [selectedDoctor]);

  // 3. Chamar o Próximo Paciente
  const handleCallNext = async () => {
    if (!selectedDoctor) return;
    setError('');

    try {
      const payload = {
        specialtyId: Number(selectedDoctor.specialtyId),
        doctorId: Number(selectedDoctor.id),
        roomId: selectedDoctor.roomId ? Number(selectedDoctor.roomId) : null,
      };

      const response = await api.patch('/tickets/call', payload);
      // O backend agora retorna roomNumber (o número amigável)
      setCurrentPatient(response.data);
      
    } catch (err) {
      if (err.response && err.response.status === 404) {
        setError('A fila está vazia no momento.');
      } else {
        const msg = err.response?.data?.error || err.response?.data?.message || 'Erro ao chamar o paciente.';
        setError(msg);
      }
    }
  };

  // 4. Rechamar Paciente Atual
  const handleRecall = async () => {
    if (!currentPatient || !selectedDoctor) return;
    setError('');

    try {
      const payload = {
        ticketId: currentPatient.id,
        roomNumber: currentPatient.roomNumber || selectedDoctor.room?.number,
      };

      // Dispara uma nova rota no backend para apenas reemitir o som e o aviso no painel
      await api.patch('/tickets/recall', payload);
    } catch (err) {
      console.error(err);
      setError('Erro ao rechamar o paciente. Verifique a conexão com o servidor.');
    }
  };

  // 5. Limpar a Fila (Reiniciar Posições)
  const handleClearQueue = async () => {
    if (!selectedDoctor || !selectedDoctor.specialtyId) {
      setError("Erro: Especialidade não identificada.");
      return;
    }
    
    const confirmClear = window.confirm(
      "Tem certeza que deseja REINICIAR a fila? Isso removerá todos os pacientes em espera desta especialidade."
    );

    if (confirmClear) {
      try {
        setError('');
        await api.delete(`/tickets/queue/${selectedDoctor.specialtyId}`);
        setQueue([]);
      } catch (err) {
        console.error("Erro ao limpar fila:", err.response?.data || err.message);
        setError('Falha ao reiniciar fila.');
      }
    }
  };

  // TELA DE SELEÇÃO: Login do Médico
  if (!selectedDoctor) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 max-w-md w-full">
          <header className="flex flex-col items-center gap-3 mb-8">
            <div className="bg-blue-600 p-5 rounded-full text-white shadow-lg shadow-blue-200">
              <Stethoscope size={48} />
            </div>
            <h1 className="text-2xl font-black text-slate-800 text-center uppercase tracking-tight">Acesso Médico</h1>
            <p className="text-slate-500 text-center text-sm font-medium">Selecione seu perfil para iniciar o atendimento</p>
          </header>

          <select
            className="w-full p-4 border border-slate-300 rounded-xl bg-slate-50 text-slate-700 text-lg mb-6 focus:ring-2 focus:ring-blue-500 outline-none font-bold transition-all"
            onChange={(e) => {
              const doc = doctors.find(d => d.id === Number(e.target.value));
              setSelectedDoctor(doc);
              setError('');
            }}
            defaultValue=""
          >
            <option value="" disabled>Selecione seu nome...</option>
            {doctors.map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.name} ({doc.specialty?.name || 'Geral'})
              </option>
            ))}
          </select>
          
          {error && <p className="text-red-500 text-center text-sm font-bold bg-red-50 p-3 rounded-lg">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* HEADER: Info do Médico */}
        <header className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 p-4 rounded-full text-blue-600">
              <User size={32} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{selectedDoctor.name}</h1>
              <p className="text-slate-500 font-bold text-sm">
                SALA: {selectedDoctor.room?.number || 'Geral'} | {selectedDoctor.specialty?.name || 'Geral'}
              </p>
            </div>
          </div>

          <button 
            onClick={() => { setSelectedDoctor(null); setCurrentPatient(null); setError(''); setQueue([]); }}
            className="flex items-center gap-2 px-6 py-3 bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600 rounded-full font-bold transition-colors uppercase tracking-widest text-sm"
          >
            <LogOut size={18} /> Sair
          </button>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* COLUNA ESQUERDA: Ações e Monitor */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center justify-center min-h-[250px] relative">
              
              <button
                onClick={handleCallNext}
                className="bg-blue-600 hover:bg-blue-700 text-white p-10 px-20 rounded-[3rem] shadow-xl shadow-blue-200 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-6 disabled:bg-slate-300 disabled:shadow-none z-10"
                disabled={queue.length === 0}
              >
                <Mic size={48} />
                <span className="text-2xl font-black uppercase tracking-widest">
                  {queue.length > 0 ? 'Chamar Próximo' : 'Fila Vazia'}
                </span>
              </button>

              {/* BOTÃO DE RECHAMAR (Só aparece se tiver paciente atual) */}
              {currentPatient && (
                <button
                  onClick={handleRecall}
                  className="mt-6 flex items-center justify-center gap-3 px-8 py-4 bg-amber-500 hover:bg-amber-600 text-white rounded-full font-black uppercase tracking-widest shadow-lg shadow-amber-200 transition-all transform hover:scale-105 active:scale-95 animate-in slide-in-from-top-4 fade-in duration-300"
                >
                  <Volume2 size={24} /> Rechamar Paciente
                </button>
              )}
              
              {error && (
                <p className="mt-6 text-red-500 font-bold text-center bg-red-50 p-3 rounded-xl w-full">
                  {error}
                </p>
              )}
            </div>

            {/* MONITOR DE ATENDIMENTO ATUAL */}
            <div className="bg-slate-900 p-10 rounded-3xl shadow-2xl flex flex-col items-center justify-center text-center relative overflow-hidden border-4 border-slate-800 min-h-[300px]">
              <Monitor size={200} className="absolute -right-10 -bottom-10 text-white opacity-5 pointer-events-none" />
              
              <h2 className="text-slate-500 font-black uppercase tracking-[0.3em] mb-6 z-10 text-xs">
                Monitor de Atendimento
              </h2>
              
              {currentPatient ? (
                <div className="z-10 w-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-center gap-3 mb-2">
                    <span className="text-7xl font-black text-white font-mono tracking-tighter">
                      {currentPatient.code}
                    </span>
                    <div className="bg-blue-600 text-white px-4 py-1 rounded-lg text-xl font-black">
                       SALA {currentPatient.roomNumber || selectedDoctor.room?.number}
                    </div>
                  </div>
                  <div className="h-1 bg-blue-500/30 w-24 mx-auto my-6 rounded-full"></div>
                  <p className="text-3xl font-black text-blue-400 uppercase tracking-tight">
                    {currentPatient.patient?.name || "Paciente sem nome"}
                  </p>
                </div>
              ) : (
                <div className="z-10 text-slate-600 text-lg font-medium italic">
                  Aguardando primeira chamada...
                </div>
              )}
            </div>
          </div>

          {/* COLUNA DIREITA: Fila de Espera */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col h-[650px]">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
              <ClipboardList className="text-blue-600" size={28} />
              <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Fila de Espera</h2>
              <span className="ml-auto bg-blue-100 text-blue-700 py-1 px-4 rounded-full font-black text-sm">
                {queue.length}
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
              {queue.length > 0 ? (
                queue.map((ticket, index) => (
                  <div key={ticket.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50 flex items-center justify-between hover:border-blue-200 hover:bg-blue-50/50 transition-colors group">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">
                        {index === 0 ? 'PRÓXIMO DA FILA' : `${index + 1}º POSIÇÃO`}
                      </span>
                      <p className="font-bold text-slate-800 uppercase tracking-tight line-clamp-1 group-hover:text-blue-700 transition-colors">
                        {ticket.patient?.name || "Paciente"}
                      </p>
                    </div>
                    <span className="font-black text-blue-600 text-lg tracking-tighter bg-white px-3 py-1 rounded-xl shadow-sm border border-slate-100 ml-3 shrink-0">
                      {ticket.code}
                    </span>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <Users size={56} className="mb-4 opacity-10" />
                  <p className="font-bold text-center uppercase tracking-widest text-xs">Ninguém na<br/>fila no momento</p>
                </div>
              )}
            </div>

            {/* BOTÃO DE REINICIAR FILA */}
            <button
              onClick={handleClearQueue}
              className="mt-4 flex items-center justify-center gap-2 w-full py-4 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-2xl font-black transition-all uppercase tracking-widest text-[10px] disabled:opacity-30"
              disabled={queue.length === 0}
            >
              <Trash2 size={14} /> Reiniciar Fila Diária
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
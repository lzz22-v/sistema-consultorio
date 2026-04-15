import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../services/api';
import { Volume2, Monitor, History, ArrowRight } from 'lucide-react';

export default function Painel() {
  const [currentCall, setCurrentCall] = useState(null);
  const [history, setHistory] = useState([]);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const audioRef = useRef(null);

  // 1. Ouvir as chamadas do Socket.io
  useEffect(() => {
    socket.on('new_call', (data) => {
      // Atualiza o paciente atual
      setCurrentCall(data);
      
      // Adiciona ao histórico (mantendo as últimas 4 chamadas anteriores)
      setHistory((prev) => {
        const newHistory = [data, ...prev];
        return newHistory.slice(0, 5); // Pegamos 5 para exibir 4 no histórico lateral
      });

      // Tocar o som de alerta (disparado pelo evento do socket)
      if (audioRef.current) {
        audioRef.current.currentTime = 0; // Reinicia o áudio se já estiver tocando
        audioRef.current.play().catch(err => console.error("Erro ao tocar som:", err));
      }
    });

    return () => socket.off('new_call');
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-white overflow-hidden font-sans">
      
      {/* 2. ÁUDIO ATUALIZADO: Apontando para /public/alert.mp3 */}
      <audio ref={audioRef} src="/alert.mp3" preload="auto" />

      {/* 3. Botão de Ativação (Necessário para o Chrome liberar o áudio) */}
      {!isAudioEnabled && (
        <div className="absolute inset-0 z-50 bg-slate-900 flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-blue-600/20 p-8 rounded-full mb-6">
             <Monitor size={80} className="text-blue-500 animate-pulse" />
          </div>
          <h1 className="text-4xl font-black uppercase mb-4 tracking-tighter">Painel de Chamada</h1>
          <p className="text-slate-400 mb-8 max-w-md font-medium">
            Clique no botão abaixo para habilitar os avisos sonoros e iniciar o monitoramento.
          </p>
          <button 
            onClick={() => setIsAudioEnabled(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-16 py-6 rounded-3xl font-black text-2xl uppercase tracking-widest transition-all shadow-2xl shadow-blue-900/50 transform hover:scale-105 active:scale-95"
          >
            Iniciar Sistema
          </button>
        </div>
      )}

      <div className="grid grid-cols-12 h-screen">
        
        {/* LADO ESQUERDO: CHAMADA ATUAL (70%) */}
        <main className="col-span-12 lg:col-span-8 flex flex-col items-center justify-center p-12 border-r border-slate-800 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 to-slate-900 relative">
          
          {currentCall ? (
            <div className="w-full text-center animate-in zoom-in fade-in duration-500">
              <span className="text-blue-500 font-black text-3xl uppercase tracking-[0.5em] mb-6 block drop-shadow-sm">
                Chamando Agora
              </span>
              <h1 className="text-[14rem] font-black leading-none text-white tracking-tighter mb-4 font-mono drop-shadow-2xl">
                {currentCall.code}
              </h1>
              <div className="h-3 bg-blue-600 w-64 mx-auto rounded-full mb-10 shadow-lg shadow-blue-900/40"></div>
              
              <h2 className="text-7xl font-black text-white uppercase mb-6 tracking-tight">
                {currentCall.patientName}
              </h2>

              <div className="inline-flex items-center gap-6 bg-white text-slate-900 px-14 py-6 rounded-[2.5rem] mt-4 shadow-2xl shadow-black/50">
                <span className="text-3xl font-bold text-slate-400 uppercase tracking-widest border-r border-slate-200 pr-6">Sala</span>
                <p className="text-6xl font-black uppercase leading-none">{currentCall.room}</p>
              </div>
            </div>
          ) : (
            <div className="text-center opacity-10">
              <Monitor size={180} className="mx-auto mb-6 text-slate-400" />
              <p className="text-4xl font-black uppercase tracking-[0.2em]">Aguardando Chamada</p>
            </div>
          )}

          {/* Footer Info */}
          <footer className="absolute bottom-10 left-10 right-10 flex justify-between items-center text-slate-600">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
              <span className="font-bold uppercase tracking-widest text-xs">SGA - Consultório Online</span>
            </div>
            <p className="font-mono text-lg font-bold">
               {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </footer>
        </main>

        {/* LADO DIREITO: HISTÓRICO (30%) */}
        <aside className="hidden lg:col-span-4 bg-slate-950 p-10 lg:flex flex-col border-l border-white/5">
          <div className="flex items-center gap-4 mb-10 pb-6 border-b border-white/5">
            <History className="text-blue-500" size={32} />
            <h2 className="text-2xl font-black uppercase tracking-tight text-slate-200">Últimas Chamadas</h2>
          </div>

          <div className="space-y-6 flex-1 overflow-hidden">
            {/* O history[0] é a chamada atual, então mostramos a partir do index 1 */}
            {history.length > 1 ? (
              history.slice(1, 5).map((item, index) => (
                <div 
                  key={index} 
                  className="p-6 rounded-[2rem] bg-slate-900/50 border border-white/5 flex items-center justify-between animate-in slide-in-from-right duration-500 delay-150"
                >
                  <div className="min-w-0">
                    <p className="text-blue-500 font-mono text-4xl font-black tracking-tighter mb-1">{item.code}</p>
                    <p className="text-slate-500 font-bold uppercase text-xs truncate w-32 tracking-wider">
                      {item.patientName}
                    </p>
                  </div>
                  <div className="bg-slate-800 px-4 py-2 rounded-2xl text-center min-w-[80px]">
                    <span className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Sala</span>
                    <span className="text-2xl font-black text-slate-200 leading-tight">{item.room}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-800">
                <History size={60} className="mb-4 opacity-10" />
                <p className="font-black uppercase tracking-[0.2em] text-sm italic">Histórico Vazio</p>
              </div>
            )}
          </div>

          <div className="mt-8">
              <div className="bg-blue-600/5 p-8 rounded-[2.5rem] border border-blue-600/10 text-center">
                <p className="text-blue-500/60 font-black uppercase text-[10px] tracking-widest leading-relaxed">
                  Atenção: Mantenha sua senha em mãos e dirija-se à sala indicada.
                </p>
              </div>
          </div>
        </aside>

      </div>
    </div>
  );
}
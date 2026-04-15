import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Ticket, UserPlus, X, Fingerprint, Calendar, Printer, Search, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Recepcao() {
  const [specialties, setSpecialties] = useState([]);
  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [selectedSpec, setSelectedSpec] = useState('');
  const [lastTicket, setLastTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const [priority, setPriority] = useState(false);
  
  // Estados para a busca de CPF
  const [searchStatus, setSearchStatus] = useState('idle'); // idle, searching, found, not_found
  const [searchMessage, setSearchMessage] = useState('');

  // 1. Carregar especialidades
  useEffect(() => {
    api.get('/specialties')
      .then(res => setSpecialties(res.data))
      .catch(err => console.error("Erro ao carregar especialidades:", err));
  }, []);

  // 2. Função para procurar o paciente pelo CPF
  const handleSearchPatient = async () => {
    if (cpf.length < 11) {
      setSearchStatus('not_found');
      setSearchMessage('Digite um CPF válido para buscar.');
      return;
    }

    setSearchStatus('searching');
    setSearchMessage('');

    try {
      const response = await api.get(`/patients/${cpf}`);
      const patient = response.data;

      // Se achou, autocompleta os campos
      setName(patient.name);
      setBirthDate(patient.birthDate || '');
      setSearchStatus('found');
    } catch (err) {
      // Se não achou (404)
      setSearchStatus('not_found');
      setName('');
      setBirthDate('');
      setSearchMessage('Sem cadastro, cadastre o paciente.');
    }
  };

  // 3. Gerar Senha
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !selectedSpec || !cpf) return alert("Nome, CPF e Especialidade são obrigatórios!");

    setLoading(true);
    try {
      const response = await api.post('/tickets', {
        patientName: name,
        cpf: cpf,
        birthDate: birthDate,
        specialtyId: Number(selectedSpec),
        priority: Boolean(priority)
      });
      
      setLastTicket(response.data);
      
      // DISPARAR IMPRESSÃO
      setTimeout(() => {
        window.print();
      }, 500);

      // Limpa o formulário e estados de busca
      setName(''); 
      setCpf('');
      setBirthDate('');
      setSelectedSpec(''); 
      setPriority(false);
      setSearchStatus('idle');
      setSearchMessage('');
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.error || "Erro ao conectar com o servidor.";
      alert(`Erro: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-8 max-w-2xl mx-auto bg-slate-50">
      
      <div className="no-print">
        <header className="flex items-center gap-4 mb-10 border-b pb-6 border-slate-200">
          <div className="bg-blue-600 p-3 rounded-2xl text-white shadow-lg">
            <UserPlus size={32} />
          </div>
          <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Recepção</h1>
        </header>

        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* CAMPO DE CPF COM BOTÃO DE VERIFICAR */}
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">
                <Fingerprint size={18} className="text-blue-600" /> CPF
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input 
                    type="text" 
                    value={cpf}
                    onChange={(e) => setCpf(e.target.value)}
                    className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 font-medium"
                    placeholder="00000000000"
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSearchPatient}
                  className="bg-slate-800 hover:bg-slate-900 text-white px-6 rounded-xl font-bold uppercase text-xs tracking-widest transition-all flex items-center gap-2"
                >
                  <Search size={16} /> Verificar
                </button>
              </div>
            </div>

            {/* MENSAGENS DE STATUS DA BUSCA */}
            {searchStatus === 'not_found' && (
              <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl animate-in fade-in slide-in-from-top-2">
                <AlertCircle size={18} />
                <p className="text-sm font-bold uppercase tracking-tight">{searchMessage}</p>
              </div>
            )}

            {searchStatus === 'found' && (
              <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl animate-in fade-in slide-in-from-top-2">
                <CheckCircle2 size={18} />
                <p className="text-sm font-bold uppercase tracking-tight">Paciente cadastrado! Dados carregados.</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">Nome do Paciente</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 font-medium"
                placeholder="Digite o nome completo"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">
                  <Calendar size={18} className="text-blue-600" /> Nascimento
                </label>
                <input 
                  type="date" 
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">Atendimento</label>
                <button
                  type="button"
                  onClick={() => setPriority(!priority)}
                  className={`w-full p-4 rounded-xl font-bold uppercase transition-all border ${
                    priority 
                    ? 'bg-amber-100 border-amber-400 text-amber-700 shadow-inner' 
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  {priority ? '⭐ Prioritário' : 'Normal'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">Especialidade</label>
              <select 
                value={selectedSpec}
                onChange={(e) => setSelectedSpec(e.target.value)}
                className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 font-bold text-slate-700"
                required
              >
                <option value="">Selecione...</option>
                {specialties.map(spec => (
                  <option key={spec.id} value={spec.id}>{spec.name}</option>
                ))}
              </select>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 flex items-center justify-center gap-3 mt-4 disabled:bg-slate-300"
            >
              {loading ? "GERANDO..." : (
                <>
                  <Printer size={26} />
                  GERAR E IMPRIMIR
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {lastTicket && (
        <div className="print-area mt-8 bg-white border-2 border-dashed border-slate-300 p-8 rounded-3xl text-center relative animate-in fade-in zoom-in duration-500">
          <button 
            onClick={() => setLastTicket(null)}
            className="no-print absolute top-4 right-4 text-slate-400 hover:bg-slate-100 rounded-full p-1"
          >
            <X size={24} />
          </button>
          
          <div className="flex flex-col items-center text-slate-900">
            <p className="font-bold text-[10px] uppercase tracking-widest mb-1">COMPROVANTE DE SENHA</p>
            <h2 className="text-7xl font-black my-4 tracking-tighter">
              {lastTicket.code}
            </h2>
            <div className="h-px bg-slate-200 w-full mb-4"></div>
            <p className="text-2xl font-bold uppercase">{lastTicket.patientName}</p>
            <p className="text-sm font-bold mt-1 text-slate-600">
              {lastTicket.priority ? "ATENDIMENTO PRIORITÁRIO" : "ATENDIMENTO NORMAL"}
            </p>
            <p className="text-slate-400 text-[10px] mt-6 uppercase font-bold">
              {new Date().toLocaleString('pt-BR')}
            </p>
          </div>
        </div>
      )}

      <style>{`
        @media print {
          @page { size: 80mm auto; margin: 0; }
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { 
            position: absolute; left: 0; top: 0; width: 80mm;
            border: none !important; padding: 5mm !important;
            display: flex; flex-direction: column; align-items: center;
          }
          .no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
}
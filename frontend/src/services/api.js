import axios from 'axios';
import { io } from 'socket.io-client';

// 📍 O IP ATUAL DO SEU SERVIDOR NA REDE
// Altere aqui caso o roteador mude o IP do seu computador no futuro
const SERVER_IP = '10.0.0.220'; 

/**
 * Configuração do Axios para chamadas HTTP (REST)
 * Usado para: Cadastrar senhas, chamar próximo, buscar histórico.
 */
export const api = axios.create({
  baseURL: `http://${SERVER_IP}:3001` // Porta do backend OmniQueue
});

/**
 * Configuração do Socket.io para comunicação em tempo real
 * Usado para: Painel da TV atualizar instantaneamente e tocar o som.
 */
export const socket = io(`http://${SERVER_IP}:3001`, {
  transports: ['websocket'], // Garante uma conexão mais estável em redes locais
  upgrade: false
});

// Exportamos também a URL base para caso precise usar em algum componente de imagem ou link
export const API_URL = `http://${SERVER_IP}:3001`;
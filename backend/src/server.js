import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server } from 'socket.io';
import 'dotenv/config';
import routes from './routes.js';
import { networkInterfaces } from 'os'; // Nativo do Node, não precisa instalar nada

// Importa a conexão do banco
import { db } from './database.js';

// Alterado: Logger simplificado para evitar erro de "pino-pretty"
const fastify = Fastify({ 
  logger: true 
});

// 1. Configuração de CORS
await fastify.register(cors, {
  origin: '*', 
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

// 2. Configuração do Socket.io
const io = new Server(fastify.server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']
  }
});

// 3. Disponibiliza o 'io' globalmente
fastify.decorate('io', io);

// 4. Configuração de Eventos do Socket
io.on('connection', (socket) => {
  console.log(`🔌 Dispositivo conectado: ${socket.id}`);

  socket.on('error', (err) => {
    console.error(`❌ Erro no Socket (${socket.id}): ${err.message}`);
  });

  socket.on('disconnect', () => {
    console.log('❌ Dispositivo desconectado');
  });
});

// 5. Registro de Rotas
await fastify.register(routes);

// 6. Rota de Teste (Health Check)
fastify.get('/', async () => {
  return { 
    status: 'Servidor Online', 
    sistema: 'OmniQueue',
    versao: '1.0.0'
  };
});

// 7. Inicialização do Servidor
const start = async () => {
  try {
    const port = process.env.PORT || 3001;
    
    // 0.0.0.0 permite acesso externo na rede local
    await fastify.listen({ port, host: '0.0.0.0' });
    
    // Descobrir o IP da rede automaticamente
    const nets = networkInterfaces();
    let localIp = 'localhost';
    
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        // Pula endereços internos (127.0.0.1) e foca no IPv4 da rede
        if (net.family === 'IPv4' && !net.internal) {
          localIp = net.address;
        }
      }
    }

    console.log(`
    🚀 ==========================================
    ✅ OMNIQUEUE: SISTEMA DE GESTÃO ATIVA
    ==========================================
    📍 LOCAL:   http://localhost:${port}
    🌐 REDE:    http://${localIp}:${port}
    ==========================================
    Acesse o endereço da REDE em outros aparelhos.
    `);
    
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
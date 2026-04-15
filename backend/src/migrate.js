// backend/src/migrate.js
import { db } from './database.js';
import { sql } from 'drizzle-orm';

async function migration() {
  console.log("⚙️ Iniciando migração de estrutura...");

  try {
    // 1. Adiciona a coluna room_id na tabela doctors
    // Usamos o comando nativo do SQLite para não mexer nos dados atuais
    await db.run(sql`ALTER TABLE doctors ADD COLUMN room_id INTEGER REFERENCES rooms(id)`);
    console.log("✅ Coluna 'room_id' adicionada com sucesso em 'doctors'!");
  } catch (err) {
    if (err.message.includes("duplicate column name")) {
      console.log("⚠️ A coluna já existe, ignorando...");
    } else {
      console.error("❌ Erro na migração:", err.message);
    }
  }

  process.exit(0);
}

migration();
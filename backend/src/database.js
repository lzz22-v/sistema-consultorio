import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from './schema.js';

// 1. Inicializa o banco
const sqlite = new Database('sqlite.db');

// 2. ATIVA AS FOREIGN KEYS (Crucial para o PATCH não falhar em relacionamentos)
sqlite.pragma('foreign_keys = ON');

// --- SCRIPT DE MANUTENÇÃO ---
try {
  // Garante a tabela de pacientes (usando snake_case para o SQLite)
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cpf TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      birth_date TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  // Tenta adicionar a coluna patient_id se ela não existir
  try {
    sqlite.exec("ALTER TABLE tickets ADD COLUMN patient_id INTEGER REFERENCES patients(id)");
    console.log("🛠️ Coluna 'patient_id' verificada/adicionada.");
  } catch (e) {
    // Coluna já existe, ignore
  }

  console.log("✅ Banco de Dados conectado e Foreign Keys ativadas.");
} catch (err) {
  console.error("⚠️ Erro na estrutura do banco:", err.message);
}

export const db = drizzle(sqlite, { schema });
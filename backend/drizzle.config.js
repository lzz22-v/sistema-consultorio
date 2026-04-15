import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/schema.js', // Onde está a planta das tabelas
  out: './drizzle',          // Onde ele salva os históricos de migração
  dialect: 'sqlite',         // Qual banco estamos usando
  dbCredentials: {
    url: './sqlite.db',      // Onde está o arquivo físico do banco
  },
});
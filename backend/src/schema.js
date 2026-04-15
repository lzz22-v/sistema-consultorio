import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql, relations } from 'drizzle-orm';

// 1. Especialidades
export const specialties = sqliteTable('specialties', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  prefix: text('prefix').notNull(),
});

// 2. Consultórios
export const rooms = sqliteTable('rooms', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  number: text('number').notNull(),
});

// 3. Médicos
export const doctors = sqliteTable('doctors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  crm: text('crm').unique().notNull(),
  specialtyId: integer('specialty_id').references(() => specialties.id),
  roomId: integer('room_id').references(() => rooms.id),
});

// 4. Cadastro Permanente de Pacientes
export const patients = sqliteTable('patients', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  cpf: text('cpf').unique().notNull(),
  name: text('name').notNull(),
  birthDate: text('birth_date'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 5. Senhas (Tickets de Atendimento)
export const tickets = sqliteTable('tickets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull(),
  priority: integer('priority', { mode: 'boolean' }).default(false),
  status: text('status').default('waiting'), // 'waiting', 'calling', 'finished'
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  
  // Nomes internos mapeados para snake_case (banco) e camelCase (javascript)
  patientId: integer('patient_id').references(() => patients.id),
  specialtyId: integer('specialty_id').references(() => specialties.id),
  doctorId: integer('doctor_id').references(() => doctors.id),
  roomId: integer('room_id').references(() => rooms.id),
});

// --- DEFINIÇÃO DE RELAÇÕES ---

export const specialtiesRelations = relations(specialties, ({ many }) => ({
  tickets: many(tickets),
  doctors: many(doctors),
}));

export const roomsRelations = relations(rooms, ({ many }) => ({
  tickets: many(tickets),
  doctors: many(doctors),
}));

export const patientsRelations = relations(patients, ({ many }) => ({
  tickets: many(tickets),
}));

export const ticketsRelations = relations(tickets, ({ one }) => ({
  patient: one(patients, { fields: [tickets.patientId], references: [patients.id] }),
  specialty: one(specialties, { fields: [tickets.specialtyId], references: [specialties.id] }),
  doctor: one(doctors, { fields: [tickets.doctorId], references: [doctors.id] }),
  room: one(rooms, { fields: [tickets.roomId], references: [rooms.id] }),
}));

export const doctorsRelations = relations(doctors, ({ one }) => ({
  specialty: one(specialties, { fields: [doctors.specialtyId], references: [specialties.id] }),
  room: one(rooms, { fields: [doctors.roomId], references: [rooms.id] }),
}));
import { db } from './database.js';
import { tickets, specialties, patients, doctors, rooms } from './schema.js';
import { eq, and, desc, sql } from 'drizzle-orm';

export default async function routes(fastify, options) {
  
  // 0. Buscar Paciente por CPF (Para Autocompletar na Recepção)
  fastify.get('/patients/:cpf', async (request, reply) => {
    const { cpf } = request.params;
    
    try {
      const patient = await db.query.patients.findFirst({
        where: eq(patients.cpf, cpf)
      });

      if (!patient) {
        return reply.status(404).send({ message: 'Paciente não encontrado.' });
      }

      return patient;
    } catch (err) {
      console.error("Erro ao buscar paciente:", err);
      return reply.status(500).send({ error: 'Erro interno ao buscar paciente.' });
    }
  });

  // 1. Criar Nova Senha
  fastify.post('/tickets', async (request, reply) => {
    const { specialtyId, priority, patientName, cpf, birthDate } = request.body;

    if (!cpf) return reply.status(400).send({ error: 'O CPF é obrigatório.' });

    // 1.1 Busca ou Cria o Paciente
    let patient = await db.query.patients.findFirst({
      where: eq(patients.cpf, cpf)
    });

    if (!patient) {
      const [inserted] = await db.insert(patients).values({
        cpf,
        name: patientName,
        birthDate: birthDate || null
      }).returning();
      patient = inserted;
    }

    // 1.2 Busca Médico da especialidade para pegar o Prefixo e Sala Padrão
    const doctorData = await db.query.doctors.findFirst({
      where: eq(doctors.specialtyId, Number(specialtyId)),
      with: { specialty: true, room: true }
    });

    if (!doctorData) {
      return reply.status(404).send({ error: 'Nenhum médico configurado para esta especialidade.' });
    }

    // 1.3 Lógica de numeração (SQLite)
    const todayStr = new Date().toISOString().split('T')[0];

    const countResult = await db.select({ count: sql`count(*)` })
      .from(tickets)
      .where(and(
        eq(tickets.specialtyId, Number(specialtyId)), 
        sql`date(${tickets.createdAt}) = ${todayStr}`
      ));
    
    const count = Number(countResult[0]?.count || 0);
    const nextNumber = (count + 1).toString().padStart(3, '0');
    const ticketCode = `${doctorData.specialty.prefix}-${nextNumber}`;

    // 1.4 Gera o Ticket
    const [insertedTicket] = await db.insert(tickets).values({
      code: ticketCode,
      patientId: patient.id,
      specialtyId: Number(specialtyId),
      doctorId: doctorData.id,
      roomId: doctorData.roomId,
      priority: !!priority,
      status: 'waiting'
    }).returning();

    fastify.io.emit('queue_updated', { specialtyId: Number(specialtyId) });

    return {
      ...insertedTicket,
      patientName: patient.name,
      doctorName: doctorData.name,
      roomNumber: doctorData.room?.number || 'Sala 01'
    };
  });

  // 2. Chamar Próxima Senha
  fastify.patch('/tickets/call', async (request, reply) => {
    const { specialtyId, doctorId, roomId } = request.body;

    const nextTicket = await db.query.tickets.findFirst({
      where: and(
        eq(tickets.status, 'waiting'),
        eq(tickets.specialtyId, Number(specialtyId))
      ),
      orderBy: [desc(tickets.priority), tickets.createdAt],
      with: { patient: true }
    });

    if (!nextTicket) return reply.status(404).send({ message: 'Fila vazia' });

    const roomData = await db.query.rooms.findFirst({
      where: eq(rooms.id, Number(roomId))
    });
    
    const roomDisplay = roomData?.number || "01";

    try {
      const [updatedTicket] = await db.update(tickets)
        .set({ 
          status: 'calling', 
          doctorId: Number(doctorId), 
          roomId: Number(roomId) || nextTicket.roomId 
        })
        .where(eq(tickets.id, nextTicket.id))
        .returning();

      fastify.io.emit('new_call', {
        code: updatedTicket.code,
        patientName: nextTicket.patient?.name || "Paciente",
        room: roomDisplay,
        status: 'calling'
      });

      fastify.io.emit('queue_updated', { specialtyId: Number(specialtyId) });

      return { ...updatedTicket, patient: nextTicket.patient, roomNumber: roomDisplay };
    } catch (err) {
      console.error("Erro no Patch:", err);
      return reply.status(500).send({ error: "Erro ao processar chamada no banco." });
    }
  });

  // 2.5 Rechamar Paciente Atual
  fastify.patch('/tickets/recall', async (request, reply) => {
    const { ticketId, roomNumber } = request.body;

    if (!ticketId) return reply.status(400).send({ error: 'O ID do ticket é obrigatório.' });

    try {
      const ticketToRecall = await db.query.tickets.findFirst({
        where: eq(tickets.id, Number(ticketId)),
        with: { patient: true }
      });

      if (!ticketToRecall) {
        return reply.status(404).send({ error: 'Ticket não encontrado.' });
      }

      // Apenas reemite o evento para o painel tocar o som e atualizar a tela
      fastify.io.emit('new_call', {
        code: ticketToRecall.code,
        patientName: ticketToRecall.patient?.name || "Paciente",
        room: roomNumber || "01",
        status: 'calling'
      });

      return { success: true, message: 'Paciente rechamado com sucesso no painel.' };
    } catch (err) {
      console.error("Erro ao rechamar paciente:", err);
      return reply.status(500).send({ error: "Erro interno ao rechamar o paciente." });
    }
  });

  // 3. Limpar/Reiniciar Fila
  fastify.delete('/tickets/queue/:specialtyId', async (request, reply) => {
    const { specialtyId } = request.params;
    const id = Number(specialtyId);
    
    try {
      await db.delete(tickets)
        .where(
          and(
            eq(tickets.specialtyId, id),
            eq(tickets.status, 'waiting')
          )
        );

      fastify.io.emit('queue_updated', { specialtyId: id });
      return reply.status(204).send();
    } catch (err) {
      console.error("Erro ao deletar fila:", err);
      return reply.status(500).send({ error: 'Erro ao reiniciar a fila.' });
    }
  });

  // 4. Retorna a lista da fila
  fastify.get('/tickets/queue/:specialtyId', async (request) => {
    const { specialtyId } = request.params;
    return await db.query.tickets.findMany({
      where: and(
        eq(tickets.status, 'waiting'),
        eq(tickets.specialtyId, Number(specialtyId))
      ),
      orderBy: [desc(tickets.priority), tickets.createdAt],
      with: { patient: true }
    });
  });

  // 5. Listagens Base
  fastify.get('/specialties', async () => await db.select().from(specialties));
  
  fastify.get('/doctors', async () => await db.query.doctors.findMany({
    with: { room: true, specialty: true }
  }));
}
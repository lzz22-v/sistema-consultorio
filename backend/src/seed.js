import { db } from './database.js';
import { specialties, rooms, doctors, tickets } from './schema.js';

async function seed() {
  console.log('🌱 Iniciando a semeadura de dados (Mantendo dados existentes)...');

  try {
    // 1. Definição das 10 Especialidades
    const specsData = [
      { name: 'Cardiologia', prefix: 'CARD' },
      { name: 'Pediatria', prefix: 'PED' },
      { name: 'Dermatologia', prefix: 'DERM' },
      { name: 'Ortopedia', prefix: 'ORT' },
      { name: 'Ginecologia', prefix: 'GIN' },
      { name: 'Neurologia', prefix: 'NEU' },
      { name: 'Oftalmologia', prefix: 'OFT' },
      { name: 'Psiquiatria', prefix: 'PSI' },
      { name: 'Urologia', prefix: 'URO' },
      { name: 'Endocrinologia', prefix: 'ENDO' },
    ];

    // Inserimos e capturamos os registros (IDs)
    const insertedSpecs = await db.insert(specialties).values(specsData).returning();

    // 2. Gerar 20 Salas (15 Consultórios e 5 de Exame)
    const roomsData = [];
    for (let i = 1; i <= 20; i++) {
      const type = i <= 15 ? 'Consultório' : 'Sala de Exame';
      roomsData.push({ number: `${type} ${i.toString().padStart(2, '0')}` });
    }
    const insertedRooms = await db.insert(rooms).values(roomsData).returning();

    // 3. Gerar 15 Médicos vinculados
    const doctorsNames = [
      'Dr. Francisco Sousa', 'Dra. Ana Silva', 'Dr. Carlos Oliveira', 
      'Dra. Mariana Costa', 'Dr. Roberto Mendes', 'Dra. Juliana Lima', 
      'Dr. Fernando Rocha', 'Dra. Beatriz Santos', 'Dr. Ricardo Alves', 
      'Dra. Helena Ferreira', 'Dr. Gustavo Borges', 'Dra. Letícia Pereira', 
      'Dr. André Machado', 'Dra. Camila Nogueira', 'Dr. Paulo Vitor'
    ];

    const doctorsData = doctorsNames.map((name, index) => {
      // Distribui entre as especialidades inseridas
      const specIndex = index % insertedSpecs.length; 
      
      // Vincula aos consultórios inseridos (0 a 14)
      return {
        name,
        crm: `${100000 + index}-RJ`,
        specialtyId: insertedSpecs[specIndex].id,
        roomId: insertedRooms[index].id 
      };
    });

    await db.insert(doctors).values(doctorsData);

    console.log(`✅ Sucesso: Dados adicionados e vinculados com os novos IDs!`);
    process.exit(0);
  } catch (error) {
    // Se der erro de "UNIQUE constraint" (porque os dados já existem), 
    // ele cairá aqui, o que é esperado já que não estamos deletando.
    console.error('⚠️ Nota: Alguns dados podem já existir ou ocorreu um erro:', error.message);
    process.exit(1);
  }
}

seed();
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  // Limpar tabelas existentes para evitar duplicação (CUIDADO em prod)
  await prisma.transaction.deleteMany();
  await prisma.account.deleteMany();
  await prisma.category.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  console.log('🌱 Bancos limpos. Iniciando o seed...');

  // Criar Usuário de Teste
  const passwordHash = await bcrypt.hash('123456', 10);
  const user = await prisma.user.create({
    data: {
      email: 'teste@teste.com',
      passwordHash,
      name: 'Usuário Teste',
    },
  });

  console.log(`👤 Usuário criado: ${user.email} (Senha: 123456)`);

  // Criar Contas
  const accountNu = await prisma.account.create({
    data: {
      userId: user.id,
      name: 'Nubank - Corrente',
      type: 'CHECKING',
      balance: 1543.50,
      currency: 'BRL',
    },
  });

  const accountIta = await prisma.account.create({
    data: {
      userId: user.id,
      name: 'Itaú - Cartão',
      type: 'CREDIT_CARD',
      balance: -850.20,
      currency: 'BRL',
    },
  });

  // Criar Categorias
  const catSalario = await prisma.category.create({
    data: { userId: user.id, name: 'Salário', type: 'INCOME', color: '#10B981' }, // emerald-500
  });
  
  const catAlimentacao = await prisma.category.create({
    data: { userId: user.id, name: 'Alimentação', type: 'EXPENSE', color: '#F43F5E' }, // rose-500
  });

  const catTransporte = await prisma.category.create({
    data: { userId: user.id, name: 'Transporte', type: 'EXPENSE', color: '#3B82F6' }, // blue-500
  });

  const catAssinaturas = await prisma.category.create({
    data: { userId: user.id, name: 'Assinaturas', type: 'EXPENSE', color: '#8B5CF6' }, // violet-500
  });

  // Criar Transações Fictícias
  const now = new Date();
  const transactions = [
    { accountId: accountNu.id, categoryId: catSalario.id, amount: 5000.00, type: 'INCOME', description: 'Salário Mensal', date: new Date(now.getFullYear(), now.getMonth(), 5) },
    { accountId: accountNu.id, categoryId: catAlimentacao.id, amount: -45.50, type: 'EXPENSE', description: 'Ifood', date: new Date(now.getFullYear(), now.getMonth(), 6) },
    { accountId: accountNu.id, categoryId: catTransporte.id, amount: -25.00, type: 'EXPENSE', description: 'Uber', date: new Date(now.getFullYear(), now.getMonth(), 8) },
    { accountId: accountIta.id, categoryId: catAlimentacao.id, amount: -250.00, type: 'EXPENSE', description: 'Supermercado', date: new Date(now.getFullYear(), now.getMonth(), 10) },
    { accountId: accountIta.id, categoryId: catAssinaturas.id, amount: -49.90, type: 'EXPENSE', description: 'Netflix', date: new Date(now.getFullYear(), now.getMonth(), 15) },
    { accountId: accountIta.id, categoryId: catAssinaturas.id, amount: -21.90, type: 'EXPENSE', description: 'Spotify', date: new Date(now.getFullYear(), now.getMonth(), 16) },
  ];

  for (const t of transactions) {
    await prisma.transaction.create({ data: t });
  }

  console.log(`✅ Seed concluído! Criadas ${transactions.length} transações.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

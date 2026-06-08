import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@finanzas360.test';
const DEMO_PASSWORD = 'demo1234';

const EXPENSE_CATEGORIES = [
  'Alimentación',
  'Vivienda',
  'Transporte',
  'Salud',
  'Educación',
  'Servicios',
  'Entretenimiento',
  'Ropa',
  'Otros',
];

const INCOME_CATEGORIES = ['Salario', 'Docencia', 'Freelance', 'Negocio', 'Otros'];

function date(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

async function main(): Promise<void> {
  // Idempotente: borra el usuario demo (cascada elimina sus datos) y lo recrea.
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });

  const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });
  const user = await prisma.user.create({
    data: { email: DEMO_EMAIL, name: 'Usuario Demo', passwordHash },
  });

  await prisma.category.createMany({
    data: [
      ...EXPENSE_CATEGORIES.map((name) => ({ userId: user.id, name, kind: 'EXPENSE' as const })),
      ...INCOME_CATEGORIES.map((name) => ({ userId: user.id, name, kind: 'INCOME' as const })),
    ],
  });

  const food = await prisma.category.findFirstOrThrow({
    where: { userId: user.id, name: 'Alimentación' },
  });
  const education = await prisma.category.findFirstOrThrow({
    where: { userId: user.id, name: 'Educación' },
  });

  // Ingresos y gastos demo en junio 2026.
  await prisma.income.createMany({
    data: [
      { userId: user.id, source: 'TEACHING', amount: '3500.00', date: date(2026, 6, 1), paymentMethod: 'BANK_TRANSFER', status: 'RECEIVED' },
      { userId: user.id, source: 'FREELANCE', amount: '1200.00', date: date(2026, 6, 15), paymentMethod: 'QR', status: 'RECEIVED' },
    ],
  });
  await prisma.expense.createMany({
    data: [
      { userId: user.id, categoryId: food.id, amount: '850.00', date: date(2026, 6, 5), paymentMethod: 'CASH', type: 'FAMILY' },
      { userId: user.id, categoryId: education.id, amount: '600.00', date: date(2026, 6, 10), paymentMethod: 'CARD', type: 'FAMILY', forDaughter: true },
    ],
  });

  // Servicio del hogar con un pago pendiente.
  const service = await prisma.householdService.create({ data: { userId: user.id, name: 'Electricidad' } });
  await prisma.servicePayment.create({
    data: { serviceId: service.id, amount: '180.00', dueDate: date(2026, 6, 25) },
  });

  // Suscripción activa.
  await prisma.subscription.create({
    data: {
      userId: user.id,
      name: 'Streaming',
      amount: '60.00',
      frequency: 'MONTHLY',
      nextPaymentDate: date(2026, 6, 20),
      paymentMethod: 'CARD',
    },
  });

  console.log(`Seed completo. Usuario demo: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });

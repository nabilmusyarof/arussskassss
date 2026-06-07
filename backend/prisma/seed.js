const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient({});

async function main() {
  const passwordHash = await bcrypt.hash('password', 10);
  
  // Create Owner
  const owner = await prisma.user.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Owner',
      role: 'OWNER',
      passwordHash: passwordHash,
    },
  });

  // Create Admin
  const admin = await prisma.user.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Admin',
      role: 'ADMIN',
      passwordHash: passwordHash,
    },
  });

  // Create Cashier
  const cashier = await prisma.user.upsert({
    where: { id: 3 },
    update: {},
    create: {
      name: 'Kasir',
      role: 'CASHIER',
      passwordHash: passwordHash,
    },
  });

  // Create Investor
  const investor = await prisma.user.upsert({
    where: { id: 4 },
    update: {},
    create: {
      name: 'Investor',
      role: 'INVESTOR',
      passwordHash: passwordHash,
    },
  });

  console.log('Seed completed. Created: Owner, Admin, Kasir, Investor with password "password"');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

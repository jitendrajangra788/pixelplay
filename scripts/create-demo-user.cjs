const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = "demo@a3iq.gg";
  const passwordHash = await bcrypt.hash("Demo@12345", 10);
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name: "Demo Customer",
      phone: "+91 98765 43210",
      address: "12 Puzzle Lane, Andheri West, Mumbai 400053",
      passwordHash,
    },
    create: {
      email,
      name: "Demo Customer",
      phone: "+91 98765 43210",
      address: "12 Puzzle Lane, Andheri West, Mumbai 400053",
      passwordHash,
    },
  });
  console.log("Demo user ready:", user.email);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

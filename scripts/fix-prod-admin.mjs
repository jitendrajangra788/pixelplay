import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL required");
  process.exit(1);
}

const prisma = new PrismaClient({ datasources: { db: { url } } });
const email = (process.env.ADMIN_EMAIL || "admin@nexora.gg").toLowerCase();
const password = process.env.ADMIN_PASSWORD || "Admin@12345";
const name = process.env.ADMIN_NAME || "A3 Admin";

// Remove accidental placeholder accounts from a bad env pull
const removed = await prisma.admin.deleteMany({
  where: { email: { in: ["[sensitive]", "sensitive"] } },
});
if (removed.count) console.log("removed_placeholder_admins", removed.count);

const hash = await bcrypt.hash(password, 12);
const admin = await prisma.admin.upsert({
  where: { email },
  update: { name, passwordHash: hash, role: "owner", active: true },
  create: { email, name, passwordHash: hash, role: "owner", active: true },
});

console.log(
  JSON.stringify({
    ok: true,
    email: admin.email,
    role: admin.role,
    active: admin.active,
    passwordSet: true,
  }),
);

await prisma.$disconnect();

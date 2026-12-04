const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

function loadEnvFile(filePath, { overwrite = false } = {}) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (overwrite || !process.env[key]) process.env[key] = value;
  }
}

function withSsl(url) {
  if (!url) return url;
  if (url.includes("sslmode=")) return url;
  return url.includes("?") ? `${url}&sslmode=require` : `${url}?sslmode=require`;
}

loadEnvFile(path.join(process.cwd(), ".env.vercel.prod"), { overwrite: true });
loadEnvFile(path.join(process.cwd(), ".env.local"));
loadEnvFile(path.join(process.cwd(), ".env"));

async function main() {
  const raw =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL;
  if (!raw) throw new Error("DATABASE_URL missing");

  const prisma = new PrismaClient({ datasources: { db: { url: withSsl(raw) } } });
  const email = "demo@a3iq.gg";
  const user = await prisma.user.findUnique({ where: { email } });
  console.log(
    "user",
    user
      ? { id: user.id, email: user.email, name: user.name, hasHash: Boolean(user.passwordHash) }
      : null,
  );
  if (user?.passwordHash) {
    console.log("password_ok", await bcrypt.compare("Demo@12345", user.passwordHash));
  }
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  process.exitCode = 1;
});

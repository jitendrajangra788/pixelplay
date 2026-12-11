import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

function loadEnvFile(file) {
  const env = {};
  const text = readFileSync(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.trim().startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

function directUrl(raw) {
  if (!raw) return raw;
  try {
    const url = new URL(raw);
    url.hostname = url.hostname.replace("-pooler", "");
    if (!url.searchParams.has("connect_timeout")) {
      url.searchParams.set("connect_timeout", "30");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

const fileEnv = loadEnvFile(".env.vercel.production");
const databaseUrl = fileEnv.DATABASE_URL || fileEnv.POSTGRES_PRISMA_URL || fileEnv.POSTGRES_URL;
if (!databaseUrl) {
  console.error("No DATABASE_URL in .env.vercel.production");
  process.exit(1);
}

const args = process.argv.slice(2);
if (!args.length) {
  console.error("Usage: node scripts/run-with-neon.mjs <command> [args...]");
  process.exit(1);
}

const useDirect = args[0] === "--direct";
if (useDirect) args.shift();

const resolvedUrl = useDirect ? directUrl(databaseUrl) : databaseUrl;
const env = {
  ...process.env,
  ...fileEnv,
  DATABASE_URL: resolvedUrl.includes("connect_timeout")
    ? resolvedUrl
    : `${resolvedUrl}${resolvedUrl.includes("?") ? "&" : "?"}connect_timeout=30`,
  PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: "1",
};

const child = spawn(args[0], args.slice(1), { stdio: "inherit", shell: true, env });
child.on("exit", (code) => process.exit(code ?? 1));

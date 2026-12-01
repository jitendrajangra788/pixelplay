import { spawn } from "node:child_process";

function directUrl(raw) {
  if (!raw) return raw;
  try {
    const url = new URL(raw);
    url.hostname = url.hostname.replace("-pooler", "");
    if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "30");
    return url.toString();
  } catch {
    return raw;
  }
}

function run(args, env) {
  return new Promise((resolve) => {
    const child = spawn("npx", args, { stdio: "inherit", env, shell: process.platform === "win32" });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

const env = {
  ...process.env,
  DATABASE_URL: directUrl(process.env.DATABASE_URL),
  PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: "1",
};
const steps = [
  ["prisma", "migrate", "deploy"],
  ["tsx", "prisma/ensure-puzzles.ts"],
];

for (const args of steps) {
  let code = 1;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    code = await run(args, env);
    if (code === 0) break;
    console.log(`Database step failed (attempt ${attempt} of 5). Waiting and trying again.`);
    await new Promise((resolve) => setTimeout(resolve, 8000 * attempt));
  }
  if (code !== 0) process.exit(code);
}

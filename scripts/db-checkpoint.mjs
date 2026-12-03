import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();
const SCHEMA_PATH = path.join(ROOT, "prisma", "schema.prisma");
const CHECKPOINTS_DIR = path.join(ROOT, "prisma", "checkpoints");
const INDEX_PATH = path.join(CHECKPOINTS_DIR, "index.json");
const SUPABASE_TABLES_DIR = path.join(ROOT, "supabase", "tables");
const PRISMA_CLI = path.join(ROOT, "node_modules", "prisma", "build", "index.js");

function runPrisma(args) {
  const out = execFileSync(process.execPath, [PRISMA_CLI, ...args, "--config", "prisma7.config.ts"], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return out.replace(/^Loaded Prisma config from .*\r?\n\r?\n?/m, "").trimStart();
}

function runGit(args) {
  try {
    return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function slugify(text) {
  const clean = text.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return clean.slice(0, 48) || "schema_update";
}

function getLatestSupabaseSql() {
  if (!fs.existsSync(SUPABASE_TABLES_DIR)) return null;
  const files = fs.readdirSync(SUPABASE_TABLES_DIR).filter((f) => f.endsWith(".sql")).sort();
  return files[files.length - 1] ?? null;
}

const rawArgs = process.argv.slice(2);
const force = rawArgs.includes("--force");
const label = rawArgs.filter((a) => a !== "--force").join(" ").trim() || "schema_update";

if (!fs.existsSync(SCHEMA_PATH)) {
  console.error("Missing prisma/schema.prisma");
  process.exit(1);
}

runPrisma(["validate"]);
fs.mkdirSync(CHECKPOINTS_DIR, { recursive: true });

const history = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8")) : [];
const prev = history[history.length - 1] ?? null;
const currentSchema = fs.readFileSync(SCHEMA_PATH, "utf8");

if (prev && !force) {
  const prevSchemaPath = path.join(CHECKPOINTS_DIR, prev.folder, "schema.prisma");
  if (fs.existsSync(prevSchemaPath) && fs.readFileSync(prevSchemaPath, "utf8") === currentSchema) {
    console.log(`No schema changes since checkpoint ${prev.id} (${prev.folder}). Pass --force to snapshot anyway.`);
    process.exit(0);
  }
}

const nextNum = String(history.length + 1).padStart(4, "0");
const dateStr = new Date().toISOString().slice(0, 10);
const folder = `${nextNum}_${dateStr}_${slugify(label)}`;
const targetDir = path.join(CHECKPOINTS_DIR, folder);
const targetSchemaPath = path.join(targetDir, "schema.prisma");
fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(targetSchemaPath, currentSchema, "utf8");

const snapshotSql = runPrisma(["migrate", "diff", "--from-empty", "--to-schema", targetSchemaPath, "--script"]);
fs.writeFileSync(path.join(targetDir, "snapshot.sql"), snapshotSql, "utf8");

if (prev) {
  const prevSchemaPath = path.join(CHECKPOINTS_DIR, prev.folder, "schema.prisma");
  const upSql = runPrisma(["migrate", "diff", "--from-schema", prevSchemaPath, "--to-schema", targetSchemaPath, "--script"]);
  const downSql = runPrisma(["migrate", "diff", "--from-schema", targetSchemaPath, "--to-schema", prevSchemaPath, "--script"]);
  fs.writeFileSync(path.join(targetDir, "up.sql"), upSql, "utf8");
  fs.writeFileSync(path.join(targetDir, "down.sql"), downSql, "utf8");
} else {
  fs.writeFileSync(path.join(targetDir, "up.sql"), snapshotSql, "utf8");
  fs.writeFileSync(
    path.join(targetDir, "down.sql"),
    "-- Initial baseline checkpoint. No previous checkpoint to roll back to.\n",
    "utf8",
  );
}

const entry = {
  id: nextNum,
  folder,
  label,
  createdAt: new Date().toISOString(),
  previousId: prev ? prev.id : null,
  gitBranch: runGit(["rev-parse", "--abbrev-ref", "HEAD"]),
  gitCommit: runGit(["rev-parse", "--short", "HEAD"]),
  latestSupabaseSql: getLatestSupabaseSql(),
};

fs.writeFileSync(path.join(targetDir, "meta.json"), `${JSON.stringify(entry, null, 2)}\n`, "utf8");
history.push(entry);
fs.writeFileSync(INDEX_PATH, `${JSON.stringify(history, null, 2)}\n`, "utf8");

console.log(`Created checkpoint ${entry.id}: prisma/checkpoints/${folder}`);

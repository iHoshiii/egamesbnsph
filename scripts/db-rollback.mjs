import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();
const SCHEMA_PATH = path.join(ROOT, "prisma", "schema.prisma");
const CHECKPOINTS_DIR = path.join(ROOT, "prisma", "checkpoints");
const INDEX_PATH = path.join(CHECKPOINTS_DIR, "index.json");
const PREVIEW_PATH = path.join(CHECKPOINTS_DIR, "rollback-preview.sql");
const PRISMA_CLI = path.join(ROOT, "node_modules", "prisma", "build", "index.js");

function runPrismaDiff(fromSchema, toSchema) {
  const out = execFileSync(
    process.execPath,
    [PRISMA_CLI, "migrate", "diff", "--from-schema", fromSchema, "--to-schema", toSchema, "--script", "--config", "prisma7.config.ts"],
    { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  return out.replace(/^Loaded Prisma config from .*\r?\n\r?\n?/m, "").trimStart();
}

const history = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8")) : [];
const args = process.argv.slice(2);

if (args.length === 0 || args.includes("--list")) {
  if (history.length === 0) {
    console.log("No checkpoints yet. Run: npm run db:checkpoint -- \"initial_baseline\"");
    process.exit(0);
  }
  for (const item of history) {
    console.log(`${item.id}  ${item.createdAt.slice(0, 10)}  ${item.label}  (${item.folder})`);
  }
  process.exit(0);
}

const restoreSchema = args.includes("--restore-schema");
const targetId = args.find((a) => !a.startsWith("--")) ?? "";
const match = history.find((h) => h.id === targetId || h.id === targetId.padStart(4, "0") || h.folder === targetId);

if (!match) {
  console.error(`Checkpoint "${targetId}" not found. Run: npm run db:checkpoints`);
  process.exit(1);
}

const targetSchemaPath = path.join(CHECKPOINTS_DIR, match.folder, "schema.prisma");
const rollbackSql = runPrismaDiff(SCHEMA_PATH, targetSchemaPath);
fs.writeFileSync(PREVIEW_PATH, rollbackSql, "utf8");

console.log(`Rollback SQL from current schema -> checkpoint ${match.id} (${match.label}):\n`);
console.log(rollbackSql || "-- No schema differences.");
console.log(`\nSaved preview to: prisma/checkpoints/rollback-preview.sql`);

if (restoreSchema) {
  fs.copyFileSync(targetSchemaPath, SCHEMA_PATH);
  console.log(`Restored prisma/schema.prisma to checkpoint ${match.id}.`);
  console.log("Review prisma/checkpoints/rollback-preview.sql carefully before running it against your database.");
  console.log("Then run: npx prisma generate --config prisma7.config.ts");
} else {
  console.log(`Dry run only. Add --restore-schema to revert prisma/schema.prisma to checkpoint ${match.id}.`);
}

import "server-only";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteR2Objects, isR2Path } from "@/lib/r2";
import { requireAdmin } from "./admin.service";

function collectSurrenderPaths(row: {
  idFrontPath: string;
  idBackPath: string;
  selfieWithIdPath: string;
  relative1ConvoPath: string;
  relative2ConvoPath: string;
  pledgeVideoPath: string;
}): string[] {
  return [
    row.idFrontPath,
    row.idBackPath,
    row.selfieWithIdPath,
    row.relative1ConvoPath,
    row.relative2ConvoPath,
    row.pledgeVideoPath,
  ].filter((p) => p.length > 0);
}

export async function purgeSurrenderFiles(surrenderId: string, adminUserId: string) {
  await requireAdmin(adminUserId);
  const row = await prisma.transactionSurrender.findUnique({ where: { id: surrenderId } });
  if (!row) throw new Error("Surrender record not found.");
  if (row.status === "PURGED") return { ok: true };

  const paths = collectSurrenderPaths(row);
  const r2Paths = paths.filter(isR2Path);
  const supaPaths = paths.filter((p) => !isR2Path(p));
  if (r2Paths.length > 0) await deleteR2Objects(r2Paths);
  if (supaPaths.length > 0) {
    const admin = createAdminClient();
    await admin.storage.from("private-surrenders").remove(supaPaths);
  }

  await prisma.$transaction([
    prisma.transactionSurrender.update({
      where: { id: surrenderId },
      data: {
        idFrontPath: "",
        idBackPath: "",
        selfieWithIdPath: "",
        relative1ConvoPath: "",
        relative2ConvoPath: "",
        pledgeVideoPath: "",
        status: "PURGED",
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: adminUserId,
        action: "SURRENDER_FILES_PURGED",
        targetType: "SURRENDER",
        targetId: surrenderId,
      },
    }),
  ]);
  return { ok: true };
}

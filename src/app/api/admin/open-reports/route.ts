import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { isAdminUser } from "@/services/admin.service";
import { getOpenReportCount } from "@/services/admin-case.service";

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const count = await getOpenReportCount();
  return NextResponse.json({ count });
}

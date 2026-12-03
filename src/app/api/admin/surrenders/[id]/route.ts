import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { isAdminUser } from "@/services/admin.service";
import { getAdminSurrenderDetailById } from "@/services/admin-surrender.service";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!(await isAdminUser(user.id))) {
    return NextResponse.json({ error: "Admin privileges required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
  }

  const item = await getAdminSurrenderDetailById(id);
  if (!item) return NextResponse.json({ error: "Surrender record not found." }, { status: 404 });

  return NextResponse.json({ item });
}

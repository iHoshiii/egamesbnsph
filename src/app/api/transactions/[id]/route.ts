import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getTransactionRoomState } from "@/services/transaction-room-view.service";

const idSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid transaction ID" }, { status: 400 });
  }

  const room = await getTransactionRoomState(id, user.id);
  if (!room) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(room, { headers: { "Cache-Control": "no-store" } });
}

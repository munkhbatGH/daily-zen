import { NextResponse } from "next/server";
import db from "@/db";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Ажлын дугаар буруу байна." }, { status: 400 });
  }

  const result = db.prepare("DELETE FROM routines WHERE id = ?").run(Number(id));
  if (result.changes === 0) {
    return NextResponse.json({ error: "Ажил олдсонгүй." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}

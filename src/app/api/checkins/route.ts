import { NextResponse } from "next/server";
import db from "@/db";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  const body: unknown = await request.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("routineId" in body) ||
    !("date" in body) ||
    !("completed" in body) ||
    typeof body.routineId !== "number" ||
    !Number.isInteger(body.routineId) ||
    typeof body.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(body.date) ||
    typeof body.completed !== "boolean"
  ) {
    return NextResponse.json({ error: "Бүртгэлийн мэдээлэл буруу байна." }, { status: 400 });
  }

  const exists = db
    .prepare("SELECT 1 FROM routines WHERE id = ?")
    .get(body.routineId);
  if (!exists) {
    return NextResponse.json({ error: "Дадал эсвэл ажил олдсонгүй." }, { status: 404 });
  }

  db.prepare(`
    INSERT INTO checkins (routine_id, date, completed) VALUES (?, ?, ?)
    ON CONFLICT (routine_id, date) DO UPDATE SET completed = excluded.completed
  `).run(body.routineId, body.date, body.completed ? 1 : 0);

  return NextResponse.json({ ok: true });
}

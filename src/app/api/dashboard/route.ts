import { NextResponse } from "next/server";
import db from "@/db";

export const runtime = "nodejs";

const isDate = (value: string | null) =>
  value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value);

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const today = searchParams.get("today");
  const start = searchParams.get("start");

  if (!isDate(today) || !isDate(start)) {
    return NextResponse.json({ error: "Огноо буруу байна." }, { status: 400 });
  }

  const profile = db.prepare("SELECT avatar FROM profile WHERE id = 1").get() as {
    avatar: "male" | "female" | null;
  };
  const routines = db
    .prepare("SELECT id, title, kind FROM routines ORDER BY id")
    .all() as { id: number; title: string; kind: "habit" | "task" }[];
  const checkins = db
    .prepare(
      "SELECT routine_id AS routineId, date, completed FROM checkins WHERE date BETWEEN ? AND ?",
    )
    .all(start, today) as {
    routineId: number;
    date: string;
    completed: number;
  }[];

  return NextResponse.json({ profile, routines, checkins });
}

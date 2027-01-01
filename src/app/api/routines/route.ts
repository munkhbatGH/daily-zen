import { NextResponse } from "next/server";
import db from "@/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body: unknown = await request.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("title" in body) ||
    !("kind" in body) ||
    typeof body.title !== "string" ||
    !body.title.trim() ||
    body.title.trim().length > 80 ||
    (body.kind !== "habit" && body.kind !== "task")
  ) {
    return NextResponse.json(
      { error: "Нэрээ оруулж, төрөл сонгоно уу." },
      { status: 400 },
    );
  }

  const result = db
    .prepare("INSERT INTO routines (title, kind) VALUES (?, ?)")
    .run(body.title.trim(), body.kind);
  return NextResponse.json(
    { id: Number(result.lastInsertRowid), title: body.title.trim(), kind: body.kind },
    { status: 201 },
  );
}

import { NextResponse } from "next/server";
import db from "@/db";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  const body: unknown = await request.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("avatar" in body) ||
    (body.avatar !== "male" && body.avatar !== "female")
  ) {
    return NextResponse.json({ error: "Аватараа сонгоно уу." }, { status: 400 });
  }

  db.prepare("UPDATE profile SET avatar = ? WHERE id = 1").run(body.avatar);
  return NextResponse.json({ avatar: body.avatar });
}

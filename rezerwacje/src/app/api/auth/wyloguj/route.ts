import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth";

export function POST(req: Request) {
  clearSession();
  return NextResponse.redirect(new URL("/logowanie", req.url), 303);
}

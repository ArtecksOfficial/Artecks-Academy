// POST /api/teacher-applications → Django /api/academy/teacher-applications/ ("Teach with us" form)
import { NextRequest } from "next/server";
import { ACADEMY, forward } from "@/lib/proxy";

export async function POST(req: NextRequest) {
  const fwd = req.headers.get("x-forwarded-for");   // the backend throttles per applicant IP
  return forward(`${ACADEMY}/teacher-applications/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(fwd ? { "X-Forwarded-For": fwd } : {}) },
    body: await req.text(),
  });
}

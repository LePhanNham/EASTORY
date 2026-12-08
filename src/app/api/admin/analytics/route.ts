import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";

export async function GET() {
  const { error } = await requireStaffSession();
  if (error) return error;

  const repo = getRepository();
  const analytics = await repo.getAdminAnalytics();
  return NextResponse.json(analytics);
}

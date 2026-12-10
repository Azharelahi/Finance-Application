import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { processDueRecurringRules } from "@/server/jobs/recurring";

export async function POST() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await processDueRecurringRules();

  return NextResponse.json({
    processed: result.processed,
    generated: result.generated,
    skipped: result.skipped,
    errors: result.errors,
  });
}

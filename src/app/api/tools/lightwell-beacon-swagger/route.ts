import { NextResponse } from "next/server";
import { deploySwagger, getSwaggerStatus, stopSwagger } from "@/lib/tools-swagger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const IN_APP_PATH = "/tools/lightwell-beacon";

export async function GET() {
  try {
    return NextResponse.json(await getSwaggerStatus());
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to read status", inAppPath: IN_APP_PATH }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    const action = body.action || "deploy";
    if (action === "stop") return NextResponse.json(await stopSwagger());
    if (action === "deploy") return NextResponse.json(await deploySwagger());
    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Tool action failed", inAppPath: IN_APP_PATH }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import {
  deployCsoDashboard,
  getCsoDashboardStatus,
  stopCsoDashboard,
} from "@/lib/tools-cso-dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IN_APP_PATH = "/tools/lightwell-cso";
const REPO_URL = "https://github.com/bmos300/lightwell-cso-dashboard";

export async function GET() {
  try {
    return NextResponse.json(await getCsoDashboardStatus());
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to read status",
        inAppPath: IN_APP_PATH,
        repoUrl: REPO_URL,
      },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    const action = body.action || "deploy";
    if (action === "stop") return NextResponse.json(await stopCsoDashboard());
    if (action === "deploy") return NextResponse.json(await deployCsoDashboard());
    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Tool action failed",
        inAppPath: IN_APP_PATH,
        repoUrl: REPO_URL,
      },
      { status: 500 },
    );
  }
}

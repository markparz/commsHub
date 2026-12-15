import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execFileAsync = promisify(execFile);
const TIMEOUT_MS = 300_000;
const CONTAINER = "lightwell-cso-dashboard";
const PREFERRED_PORT = 89;
const IN_APP_PATH = "/tools/lightwell-cso";
const REPO_URL = "https://github.com/bmos300/lightwell-cso-dashboard";

function toolRoot(): string {
  const fromEnv = process.env.LIGHTWELL_CSO_DASHBOARD_ROOT?.trim();
  if (fromEnv) return fromEnv;
  const candidates = [
    path.join(process.cwd(), "tools", "lightwell-cso-dashboard"),
    path.join("/repo", "tools", "lightwell-cso-dashboard"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, "run-podman.sh"))) return c;
  }
  return candidates[0];
}

export type CsoDashboardStatus = {
  running: boolean;
  url: string | null;
  port: number | null;
  container: string;
  inAppPath: string;
  repoUrl: string;
  message?: string;
};

async function run(cmd: string, args: string[], opts?: { cwd?: string; timeout?: number; env?: NodeJS.ProcessEnv }) {
  const { stdout, stderr } = await execFileAsync(cmd, args, {
    cwd: opts?.cwd,
    timeout: opts?.timeout ?? 30_000,
    maxBuffer: 4 * 1024 * 1024,
    env: opts?.env ?? process.env,
  });
  return { stdout: stdout?.toString() || "", stderr: stderr?.toString() || "" };
}

export async function getCsoDashboardStatus(): Promise<CsoDashboardStatus> {
  try {
    const { stdout } = await run("podman", [
      "ps",
      "--filter",
      `name=${CONTAINER}`,
      "--format",
      "{{.Ports}}",
    ]);
    const ports = stdout.trim();
    if (!ports) {
      return {
        running: false,
        url: null,
        port: null,
        container: CONTAINER,
        inAppPath: IN_APP_PATH,
        repoUrl: REPO_URL,
      };
    }
    const match = ports.match(/0\.0\.0\.0:(\d+)->/);
    const port = match ? Number(match[1]) : PREFERRED_PORT;
    return {
      running: true,
      url: `http://localhost:${port}/`,
      port,
      container: CONTAINER,
      inAppPath: IN_APP_PATH,
      repoUrl: REPO_URL,
    };
  } catch (err) {
    return {
      running: false,
      url: null,
      port: null,
      container: CONTAINER,
      inAppPath: IN_APP_PATH,
      repoUrl: REPO_URL,
      message:
        err instanceof Error
          ? `Podman unavailable (${err.message}). Start the dashboard manually or fix Podman access.`
          : "Podman unavailable.",
    };
  }
}

export async function deployCsoDashboard(): Promise<CsoDashboardStatus> {
  const root = toolRoot();
  const script = path.join(root, "run-podman.sh");
  if (!fs.existsSync(script)) throw new Error(`Deploy script not found at ${script}`);

  const offline =
    process.env.LIGHTWELL_OFFLINE_TOKEN?.trim() ||
    process.env.OFFLINE_TOKEN?.trim() ||
    "";
  if (!offline || offline === "...") {
    throw new Error(
      "Set LIGHTWELL_OFFLINE_TOKEN (or OFFLINE_TOKEN) in .env.local — offline token from https://access.redhat.com/management/api",
    );
  }

  try {
    await fs.promises.chmod(script, 0o755);
  } catch {
    /* ignore */
  }

  const env = { ...process.env, OFFLINE_TOKEN: offline, HOST_PORT: String(PREFERRED_PORT) };
  const { stdout, stderr } = await run("bash", [script], {
    cwd: root,
    timeout: TIMEOUT_MS,
    env,
  });
  const combined = `${stdout}\n${stderr}`;
  const status = await getCsoDashboardStatus();
  if (status.running) return status;

  const portMatch = combined.match(/localhost:(\d+)/);
  const port = portMatch ? Number(portMatch[1]) : PREFERRED_PORT;
  return {
    running: false,
    url: `http://localhost:${port}/`,
    port,
    container: CONTAINER,
    inAppPath: IN_APP_PATH,
    repoUrl: REPO_URL,
    message: combined.slice(-800) || "Deploy finished but container not detected as running.",
  };
}

export async function stopCsoDashboard(): Promise<CsoDashboardStatus> {
  try {
    await run("podman", ["rm", "-f", CONTAINER]);
  } catch {
    /* ignore */
  }
  return getCsoDashboardStatus();
}

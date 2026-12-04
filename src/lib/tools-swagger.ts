import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execFileAsync = promisify(execFile);
const TIMEOUT_MS = 180_000;
const CONTAINER = "lightwell-beacon-swagger";
const LEGACY_CONTAINER = "redhat-eg-swagger";
const PREFERRED_PORT = 8088;
const IN_APP_PATH = "/tools/lightwell-beacon";

function toolRoot(): string {
  const fromEnv = process.env.LIGHTWELL_BEACON_SWAGGER_ROOT?.trim();
  if (fromEnv) return fromEnv;
  const candidates = [
    path.join(process.cwd(), "tools", "lightwell-beacon-swagger"),
    path.join("/repo", "tools", "lightwell-beacon-swagger"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, "run.sh"))) return c;
  }
  return candidates[0];
}

export type SwaggerToolStatus = {
  running: boolean;
  url: string | null;
  port: number | null;
  container: string;
  inAppPath: string;
  message?: string;
};

async function run(cmd: string, args: string[], opts?: { cwd?: string; timeout?: number }) {
  const { stdout, stderr } = await execFileAsync(cmd, args, {
    cwd: opts?.cwd,
    timeout: opts?.timeout ?? 30_000,
    maxBuffer: 2 * 1024 * 1024,
    env: process.env,
  });
  return { stdout: stdout?.toString() || "", stderr: stderr?.toString() || "" };
}

export async function getSwaggerStatus(): Promise<SwaggerToolStatus> {
  try {
    const { stdout } = await run("podman", ["ps", "--filter", `name=${CONTAINER}`, "--format", "{{.Ports}}"]);
    const ports = stdout.trim();
    if (!ports) {
      return { running: false, url: null, port: null, container: CONTAINER, inAppPath: IN_APP_PATH };
    }
    const match = ports.match(/0\.0\.0\.0:(\d+)->/);
    const port = match ? Number(match[1]) : PREFERRED_PORT;
    return { running: true, url: `http://localhost:${port}/`, port, container: CONTAINER, inAppPath: IN_APP_PATH };
  } catch (err) {
    return {
      running: false, url: null, port: null, container: CONTAINER, inAppPath: IN_APP_PATH,
      message: err instanceof Error ? `Podman unavailable (${err.message}). Use in-app Swagger instead.` : "Podman unavailable. Use in-app Swagger instead.",
    };
  }
}

export async function deploySwagger(): Promise<SwaggerToolStatus> {
  const root = toolRoot();
  const script = path.join(root, "run.sh");
  if (!fs.existsSync(script)) throw new Error(`Deploy script not found at ${script}`);
  try { await fs.promises.chmod(script, 0o755); } catch { /* ignore */ }
  try { await run("podman", ["rm", "-f", LEGACY_CONTAINER]); } catch { /* ignore */ }
  const { stdout, stderr } = await run("bash", [script], { cwd: root, timeout: TIMEOUT_MS });
  const combined = `${stdout}\n${stderr}`;
  const urlMatch = combined.match(/Swagger UI:\s*(http:\/\/localhost:\d+\/?)/i);
  const portMatch = combined.match(/localhost:(\d+)/);
  const port = portMatch ? Number(portMatch[1]) : PREFERRED_PORT;
  const status = await getSwaggerStatus();
  if (status.running) return status;
  return {
    running: Boolean(urlMatch),
    url: urlMatch?.[1] || `http://localhost:${port}/`,
    port, container: CONTAINER, inAppPath: IN_APP_PATH,
    message: urlMatch ? undefined : combined.slice(-500),
  };
}

export async function stopSwagger(): Promise<SwaggerToolStatus> {
  try { await run("podman", ["rm", "-f", CONTAINER]); } catch { /* ignore */ }
  try { await run("podman", ["rm", "-f", LEGACY_CONTAINER]); } catch { /* ignore */ }
  return getSwaggerStatus();
}

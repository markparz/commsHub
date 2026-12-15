"use client";

import { useCallback, useEffect, useState } from "react";

type ToolStatus = {
  running?: boolean;
  url?: string | null;
  port?: number | null;
  container?: string;
  inAppPath?: string;
  repoUrl?: string;
  message?: string;
  error?: string;
};

type ToolCardProps = {
  title: string;
  description: string;
  hint: string;
  api: string;
  defaultInApp: string;
  openLabel?: string;
  /** Always show this open URL (e.g. known local dashboard port). */
  preferredUrl?: string;
};

function ToolCard({
  title,
  description,
  hint,
  api,
  defaultInApp,
  openLabel = "Open dashboard",
  preferredUrl,
}: ToolCardProps) {
  const [status, setStatus] = useState<ToolStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: "no-store" });
      const data = (await res.json()) as ToolStatus;
      if (!res.ok) throw new Error(data.error || "Failed to read tool status");
      setStatus(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status check failed");
    }
  }, [api]);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  const act = async (action: "deploy" | "stop") => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as ToolStatus;
      if (!res.ok) throw new Error(data.error || `Failed to ${action}`);
      setStatus(data);
      if (data.message && !data.running && action === "deploy") setError(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action}`);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const running = Boolean(status?.running && status.url);
  const inApp = status?.inAppPath || defaultInApp;
  const external = status?.url || preferredUrl || null;

  return (
    <div className="tools-card">
      <h3 className="tools-title">{title}</h3>
      <p className="muted tools-copy">{description}</p>
      <p>
        <span className={running ? "dot on" : "dot"} />{" "}
        {running ? `Running on :${status?.port}` : preferredUrl ? `Open at ${preferredUrl}` : "Stopped"}
      </p>
      <div className="tools-actions">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => void act("deploy")}>
          {busy ? "Working…" : running ? "Redeploy" : "Deploy"}
        </button>
        {external ? (
          <a className="btn-ghost" href={external} target="_blank" rel="noreferrer">
            {openLabel}
          </a>
        ) : null}
        <a className="btn-ghost" href={inApp} target="_blank" rel="noreferrer">
          Open in-app
        </a>
        {status?.repoUrl ? (
          <a className="btn-ghost" href={status.repoUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
        ) : null}
        <button type="button" className="btn-ghost" disabled={busy || !running} onClick={() => void act("stop")}>
          Stop
        </button>
        <button type="button" className="btn-ghost" disabled={busy} onClick={() => void refresh()}>
          Refresh
        </button>
      </div>
      {error ? <p className="tools-error">{error}</p> : null}
      {external ? (
        <p className="muted">
          <a href={external} target="_blank" rel="noreferrer">
            {external}
          </a>
        </p>
      ) : null}
      <p className="muted tools-hint">{hint}</p>
    </div>
  );
}

export function ToolsPane() {
  return (
    <div className="pane-body tools-body">
      <ToolCard
        title="Lightwell Beacon Swagger"
        description="OpenAPI 3.0 for validated / remediated packages and advisory fixes."
        hint="Auth: Hybrid Cloud Console service account → BearerAuth in Swagger. Use security_level=remediated|validated."
        api="/api/tools/lightwell-beacon-swagger"
        defaultInApp="/tools/lightwell-beacon"
        openLabel="Open Podman UI"
      />
      <ToolCard
        title="Lightwell CSO Dashboard"
        description="CSO exposure desk — advisories, severity posture, remediated vs validated packages, and repositories."
        hint="Auth: offline token (LIGHTWELL_OFFLINE_TOKEN in .env.local) from access.redhat.com/management/api. Repo: github.com/bmos300/lightwell-cso-dashboard"
        api="/api/tools/lightwell-cso-dashboard"
        defaultInApp="/tools/lightwell-cso"
        openLabel="Open CSO Dashboard"
        preferredUrl="http://localhost:89/"
      />
    </div>
  );
}

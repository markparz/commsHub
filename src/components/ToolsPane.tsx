"use client";

import { useCallback, useEffect, useState } from "react";

type ToolStatus = {
  running?: boolean;
  url?: string | null;
  port?: number | null;
  container?: string;
  inAppPath?: string;
  message?: string;
  error?: string;
};

const API = "/api/tools/lightwell-beacon-swagger";
const IN_APP = "/tools/lightwell-beacon";

export function ToolsPane() {
  const [status, setStatus] = useState<ToolStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(API, { cache: "no-store" });
      const data = (await res.json()) as ToolStatus;
      if (!res.ok) throw new Error(data.error || "Failed to read tool status");
      setStatus(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status check failed");
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  const act = async (action: "deploy" | "stop") => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(API, {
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
  const inApp = status?.inAppPath || IN_APP;

  return (
    <div className="pane-body tools-body">
      <div className="tools-card">
        <h3 className="tools-title">Lightwell Beacon Swagger</h3>
        <p className="muted tools-copy">
          OpenAPI 3.0 for validated / remediated packages and advisory fixes.
        </p>
        <p>
          <span className={running ? "dot on" : "dot"} />{" "}
          {running ? `Running on :${status?.port}` : "Stopped"}
        </p>
        <div className="tools-actions">
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void act("deploy")}>
            {busy ? "Working…" : running ? "Redeploy" : "Deploy"}
          </button>
          {running && status?.url ? (
            <a className="btn-ghost" href={status.url} target="_blank" rel="noreferrer">Open Podman UI</a>
          ) : null}
          <a className="btn-ghost" href={inApp} target="_blank" rel="noreferrer">Open in-app</a>
          <button type="button" className="btn-ghost" disabled={busy || !running} onClick={() => void act("stop")}>Stop</button>
          <button type="button" className="btn-ghost" disabled={busy} onClick={() => void refresh()}>Refresh</button>
        </div>
        {error ? <p className="tools-error">{error}</p> : null}
        {status?.url ? <p className="muted"><a href={status.url} target="_blank" rel="noreferrer">{status.url}</a></p> : null}
        <p className="muted tools-hint">Auth: Hybrid Cloud Console service account → BearerAuth in Swagger. Use security_level=remediated|validated.</p>
      </div>
    </div>
  );
}

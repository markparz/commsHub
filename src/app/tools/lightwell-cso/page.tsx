"use client";

import { useCallback, useEffect, useState } from "react";

type Status = {
  running?: boolean;
  url?: string | null;
  port?: number | null;
  error?: string;
  message?: string;
  repoUrl?: string;
};

const FALLBACK_URL = "http://localhost:89/";

export default function LightwellCsoPage() {
  const [status, setStatus] = useState<Status | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/tools/lightwell-cso-dashboard", { cache: "no-store" });
      const data = (await res.json()) as Status;
      if (res.ok) setStatus(data);
    } catch {
      /* keep fallback URL */
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 15_000);
    return () => clearInterval(id);
  }, [refresh]);

  const frameUrl = status?.url || FALLBACK_URL;
  const running = Boolean(status?.running);

  return (
    <div className="lw-cso-shell">
      <header className="lw-cso-banner">
        <div>
          <strong>Lightwell CSO Dashboard</strong>
          <span className="lw-cso-muted">
            {" "}
            — {running ? `live on :${status?.port ?? 89}` : "opens local Podman app on :89"}
          </span>
        </div>
        <div className="lw-cso-actions">
          <a className="lw-cso-btn" href={frameUrl} target="_blank" rel="noreferrer">
            Open full window
          </a>
          <a
            className="lw-cso-btn ghost"
            href={status?.repoUrl || "https://github.com/bmos300/lightwell-cso-dashboard"}
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <button type="button" className="lw-cso-btn ghost" onClick={() => void refresh()}>
            Refresh
          </button>
        </div>
      </header>

      <iframe title="Lightwell CSO Dashboard" src={frameUrl} className="lw-cso-frame" />

      <style>{`
        .lw-cso-shell {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #0b1210;
          color: #e8f0ea;
          font-family: system-ui, sans-serif;
        }
        .lw-cso-banner {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem 1rem;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          border-bottom: 1px solid rgba(184, 212, 196, 0.16);
          background: #121c18;
        }
        .lw-cso-muted { color: #8fa398; }
        .lw-cso-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .lw-cso-btn {
          appearance: none;
          border: 1px solid rgba(184, 212, 196, 0.24);
          background: #1f8f6c;
          color: #e8f0ea;
          text-decoration: none;
          padding: 0.4rem 0.75rem;
          border-radius: 0.35rem;
          font: 600 0.85rem/1.2 system-ui, sans-serif;
          cursor: pointer;
        }
        .lw-cso-btn.ghost { background: transparent; }
        .lw-cso-frame {
          flex: 1;
          width: 100%;
          min-height: calc(100vh - 56px);
          border: 0;
          background: #0b1210;
        }
      `}</style>
    </div>
  );
}

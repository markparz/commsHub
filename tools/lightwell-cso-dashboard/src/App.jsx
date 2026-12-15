import { useEffect, useState, useTransition } from 'react';
import { fetchExposure } from './lib/api.js';
import SeverityBreakdown from './components/SeverityBreakdown.jsx';
import AdvisoriesTable from './components/AdvisoriesTable.jsx';
import CatalogPanels from './components/CatalogPanels.jsx';

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setError(null);
    fetchExposure()
      .then((payload) => {
        startTransition(() => {
          setData(payload);
          setLoading(false);
        });
      })
      .catch((e) => {
        setError(e);
        setData(null);
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const metaCount = (key) => data?.meta?.[key]?.count;
  const sev = data?.severityCounts || {};
  const criticalHigh = (sev.critical || 0) + (sev.high || 0);

  return (
    <div className="app">
      <header className="hero">
        <h1 className="brand">
          Lightwell <span>Exposure Desk</span>
        </h1>
        <p className="lede">
          CSO view of enterprise package exposure across Lightwell Network —
          advisories, remediated vs validated catalog depth, and repository
          posture from the live console.redhat.com APIs.
        </p>
        <div className="meta-row">
          <span className={`pulse ${error ? 'bad' : ''}`} aria-hidden />
          <span>
            {error
              ? 'Auth / API error'
              : loading || isPending
                ? 'Refreshing exposure…'
                : `Synced ${data?.fetchedAt ? new Date(data.fetchedAt).toLocaleString() : '—'}`}
          </span>
          <span>Source: /api/lightwell/v0.1</span>
          <div className="toolbar">
            <button className="primary" type="button" onClick={load} disabled={loading}>
              Refresh
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="state error" role="alert">
          <strong>Could not load exposure data.</strong>
          <p>{error.message}</p>
          <p>
            Set a valid offline token from{' '}
            <a href="https://access.redhat.com/management/api" style={{ color: 'var(--accent)' }}>
              access.redhat.com/management/api
            </a>{' '}
            in <code>cso-dashboard/.env</code> as <code>OFFLINE_TOKEN=…</code> (or in{' '}
            <code>run-sample.sh</code>), then restart the server.
          </p>
          {error.detail && (
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
              {JSON.stringify(error.detail, null, 2)}
            </pre>
          )}
        </div>
      )}

      {loading && !data && !error && <div className="state">Loading Lightwell exposure…</div>}

      {data && (
        <>
          <section className="kpis" aria-label="Exposure KPIs">
            <div className="kpi">
              <div className="label">Advisories (page)</div>
              <div className="value">{data.advisories.length}</div>
              <div className="hint">Total reported: {metaCount('advisories') ?? '—'}</div>
            </div>
            <div className="kpi">
              <div className="label">Critical + High</div>
              <div className="value" style={{ color: criticalHigh ? 'var(--crit)' : 'var(--accent)' }}>
                {criticalHigh}
              </div>
              <div className="hint">On current advisory page</div>
            </div>
            <div className="kpi">
              <div className="label">Remediated packages</div>
              <div className="value">{metaCount('packagesRemediated') ?? data.packagesRemediated.length}</div>
              <div className="hint">security_level=remediated</div>
            </div>
            <div className="kpi">
              <div className="label">Validated packages</div>
              <div className="value">{metaCount('packagesValidated') ?? data.packagesValidated.length}</div>
              <div className="hint">security_level=validated</div>
            </div>
            <div className="kpi">
              <div className="label">Repositories</div>
              <div className="value">{metaCount('repositories') ?? data.repositories.length}</div>
              <div className="hint">Connected catalog sources</div>
            </div>
          </section>

          <div className="layout">
            <SeverityBreakdown counts={sev} />
            <AdvisoriesTable advisories={data.advisories} />
          </div>

          <div className="stack">
            <CatalogPanels data={data} />
          </div>
        </>
      )}
    </div>
  );
}

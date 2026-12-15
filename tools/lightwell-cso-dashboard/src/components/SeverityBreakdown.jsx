const ORDER = ['critical', 'high', 'medium', 'low', 'unknown'];

export default function SeverityBreakdown({ counts }) {
  const total = ORDER.reduce((sum, k) => sum + (counts[k] || 0), 0) || 1;

  return (
    <section className="panel">
      <h2>Severity posture</h2>
      <p className="sub">
        Distribution of advisory severity on the current Lightwell page — primary signal for
        executive exposure triage.
      </p>
      <div className="sev-bars">
        {ORDER.map((key) => {
          const n = counts[key] || 0;
          const pct = Math.max(2, Math.round((n / total) * 100));
          return (
            <div className="sev-row" key={key}>
              <span style={{ textTransform: 'capitalize' }}>{key}</span>
              <div className="bar-track">
                <div className={`bar-fill ${key}`} style={{ width: `${pct}%` }} />
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', textAlign: 'right' }}>{n}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

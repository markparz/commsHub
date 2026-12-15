function sevClass(s) {
  const v = String(s || 'unknown').toLowerCase();
  if (['critical', 'high', 'medium', 'low'].includes(v)) return v;
  return 'unknown';
}

export default function AdvisoriesTable({ advisories }) {
  return (
    <section className="panel">
      <h2>Open advisories</h2>
      <p className="sub">Security fixes and advisory IDs returned by GET /advisories.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Severity</th>
              <th>Advisory</th>
              <th>Package</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {advisories.length === 0 && (
              <tr>
                <td colSpan={4} style={{ color: 'var(--muted)' }}>
                  No advisories in this page.
                </td>
              </tr>
            )}
            {advisories.map((a) => (
              <tr key={`${a.advisory_id}-${a.package_name}-${a.package_version}`}>
                <td>
                  <span className={`sev ${sevClass(a.severity)}`}>{a.severity || 'unknown'}</span>
                </td>
                <td>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                    {a.advisory_id || '—'}
                  </div>
                  <div style={{ color: 'var(--muted)', marginTop: '0.25rem' }}>
                    {(a.summary || '').slice(0, 120)}
                    {(a.summary || '').length > 120 ? '…' : ''}
                  </div>
                </td>
                <td>
                  <div>{a.package_name || '—'}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                    {a.package_version || ''}
                  </div>
                </td>
                <td style={{ fontFamily: 'var(--font-mono)' }}>
                  {a.severity_score ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

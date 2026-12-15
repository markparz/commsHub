function nameOf(pkg) {
  if (pkg.group) return `${pkg.group}:${pkg.name}`;
  return pkg.name || pkg.purl || '—';
}

export default function CatalogPanels({ data }) {
  const repos = data.repositories || [];
  const remediated = data.packagesRemediated || [];
  const validated = data.packagesValidated || [];
  const pvVal = data.packageVersionsValidated || [];
  const pvRem = data.packageVersionsRemediated || [];

  return (
    <>
      <section className="panel">
        <h2>Repository footprint</h2>
        <p className="sub">GET /repositories — connected sources and advisory density.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name / label</th>
                <th>Type</th>
                <th>Advisories</th>
                <th>Introspection</th>
              </tr>
            </thead>
            <tbody>
              {repos.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ color: 'var(--muted)' }}>
                    No repositories returned.
                  </td>
                </tr>
              )}
              {repos.map((r) => (
                <tr key={r.uuid || r.label || r.name}>
                  <td>
                    <div>{r.name || r.label || '—'}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--muted)' }}>
                      {r.uuid || ''}
                    </div>
                  </td>
                  <td>{r.content_type || '—'}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{r.advisory_count ?? '—'}</td>
                  <td>{r.last_introspection_status || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Package security levels</h2>
        <p className="sub">
          GET /packages and /package_versions with security_level filters — remediated vs validated
          coverage for enterprise review.
        </p>
        <div className="chips" style={{ marginBottom: '1rem' }}>
          <span className="chip">
            Packages remediated: <strong>{remediated.length}</strong>
          </span>
          <span className="chip">
            Packages validated: <strong>{validated.length}</strong>
          </span>
          <span className="chip">
            Versions remediated: <strong>{pvRem.length}</strong>
          </span>
          <span className="chip">
            Versions validated: <strong>{pvVal.length}</strong>
          </span>
        </div>
        <div className="layout">
          <div>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem' }}>Remediated packages</h3>
            <div className="chips">
              {remediated.slice(0, 24).map((p) => (
                <span className="chip" key={`r-${p.repository_uuid}-${nameOf(p)}`}>
                  {nameOf(p)}
                </span>
              ))}
              {remediated.length === 0 && (
                <span style={{ color: 'var(--muted)' }}>None on this page.</span>
              )}
            </div>
          </div>
          <div>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem' }}>Validated packages</h3>
            <div className="chips">
              {validated.slice(0, 24).map((p) => (
                <span className="chip" key={`v-${p.repository_uuid}-${nameOf(p)}`}>
                  {nameOf(p)}
                </span>
              ))}
              {validated.length === 0 && (
                <span style={{ color: 'var(--muted)' }}>None on this page.</span>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

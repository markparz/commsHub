export async function fetchExposure() {
  const resp = await fetch('/api/exposure');
  const data = await resp.json();
  if (!resp.ok) {
    const err = new Error(data.error || `HTTP ${resp.status}`);
    err.detail = data.detail;
    throw err;
  }
  return data;
}

export async function fetchHealth() {
  const resp = await fetch('/api/health');
  return resp.json();
}

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const PORT = Number(process.env.PORT || 89);
const LIMIT = Number(process.env.LIMIT || 50);
const SSO_TOKEN_URL =
  'https://sso.redhat.com/auth/realms/redhat-external/protocol/openid-connect/token';
const LIGHTWELL_API = 'https://console.redhat.com/api/lightwell/v0.1';

function loadOfflineToken() {
  const fromEnv = (process.env.OFFLINE_TOKEN || '').trim();
  if (fromEnv && fromEnv !== '...') return fromEnv;

  const runSample = path.join(__dirname, 'run-sample.sh');
  if (fs.existsSync(runSample)) {
    const text = fs.readFileSync(runSample, 'utf8');
    const m = text.match(/export OFFLINE_TOKEN="([^"]*)"/);
    if (m && m[1] && m[1] !== '...') return m[1];
  }
  return '';
}

let cached = { token: null, expiresAt: 0 };

async function getAccessToken() {
  const now = Date.now();
  if (cached.token && now < cached.expiresAt - 30_000) return cached.token;

  const offline = loadOfflineToken();
  if (!offline) {
    const err = new Error(
      'OFFLINE_TOKEN missing. Set it in cso-dashboard/.env or run-sample.sh (from https://access.redhat.com/management/api).',
    );
    err.status = 401;
    throw err;
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: 'rhsm-api',
    refresh_token: offline,
  });

  const resp = await fetch(SSO_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await resp.json();
  if (!data.access_token) {
    const err = new Error(
      data.error_description || data.error || 'Failed to exchange offline token',
    );
    err.status = 401;
    err.detail = data;
    throw err;
  }

  const ttlMs = (Number(data.expires_in) || 900) * 1000;
  cached = { token: data.access_token, expiresAt: now + ttlMs };
  return cached.token;
}

async function lightwellGet(pathname, query = {}) {
  const token = await getAccessToken();
  const url = new URL(`${LIGHTWELL_API}${pathname}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });
  const text = await resp.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!resp.ok) {
    const err = new Error(json?.errors?.[0]?.detail || json?.message || `Lightwell HTTP ${resp.status}`);
    err.status = resp.status;
    err.detail = json;
    throw err;
  }
  return json;
}

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  const hasToken = Boolean(loadOfflineToken());
  res.json({
    ok: true,
    port: PORT,
    offlineTokenConfigured: hasToken,
    api: LIGHTWELL_API,
  });
});

app.get('/api/exposure', async (_req, res) => {
  try {
    const limit = LIMIT;
    const [
      advisories,
      packagesRemediated,
      packagesValidated,
      packageVersionsValidated,
      packageVersionsRemediated,
      repositories,
    ] = await Promise.all([
      lightwellGet('/advisories', { limit }),
      lightwellGet('/packages', { limit, security_level: 'remediated' }),
      lightwellGet('/packages', { limit, security_level: 'validated' }),
      lightwellGet('/package_versions', { limit, security_level: 'validated' }),
      lightwellGet('/package_versions', { limit, security_level: 'remediated' }),
      lightwellGet('/repositories', { limit }),
    ]);

    const advData = advisories.data || [];
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 };
    for (const a of advData) {
      const s = String(a.severity || 'unknown').toLowerCase();
      if (s in severityCounts) severityCounts[s] += 1;
      else severityCounts.unknown += 1;
    }

    res.json({
      fetchedAt: new Date().toISOString(),
      limit,
      meta: {
        advisories: advisories.meta || null,
        packagesRemediated: packagesRemediated.meta || null,
        packagesValidated: packagesValidated.meta || null,
        packageVersionsValidated: packageVersionsValidated.meta || null,
        packageVersionsRemediated: packageVersionsRemediated.meta || null,
        repositories: repositories.meta || null,
      },
      severityCounts,
      advisories: advData,
      packagesRemediated: packagesRemediated.data || [],
      packagesValidated: packagesValidated.data || [],
      packageVersionsValidated: packageVersionsValidated.data || [],
      packageVersionsRemediated: packageVersionsRemediated.data || [],
      repositories: repositories.data || [],
    });
  } catch (e) {
    res.status(e.status || 500).json({
      error: e.message,
      detail: e.detail || null,
    });
  }
});

const dist = path.join(__dirname, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(dist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res
      .status(503)
      .send('Build missing. Run: npm install && npm run build && npm start');
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CSO dashboard listening on http://localhost:${PORT}/`);
  console.log(
    loadOfflineToken()
      ? 'OFFLINE_TOKEN loaded'
      : 'WARNING: OFFLINE_TOKEN not set — paste into .env or run-sample.sh',
  );
});

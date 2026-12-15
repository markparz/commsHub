# Lightwell CSO Exposure Dashboard

React + Node dashboard for a **CSO / security leadership** view of enterprise exposure using [Lightwell Network](https://developers.redhat.com/api-catalog/api/lightwell) APIs on `console.redhat.com`.

The UI summarizes:

- Advisories and severity posture (`GET /advisories`)
- Remediated vs validated packages (`GET /packages?security_level=…`)
- Package versions by security level (`GET /package_versions`)
- Repository footprint (`GET /repositories`)

Live calls are made by a small Express server (not the browser), which:

1. Exchanges your **offline token** for a short-lived access token via Red Hat SSO (`client_id=rhsm-api`)
2. Proxies Lightwell API requests with `Authorization: Bearer <access_token>`

This avoids CORS issues and keeps the offline token **server-side**.

**Never commit** an offline token, access token, or a filled-in `.env` / `run-sample.sh`.

---

## Prerequisites

| Tool | Why |
|------|-----|
| [Node.js](https://nodejs.org/) 20+ | Build the React UI and (optionally) run without containers |
| [Podman](https://podman.io/) | Recommended local deploy (this repo’s default path) |
| `curl`, `jq` | Optional CLI smoke tests via `sample.sh` |
| Red Hat account | To create an offline API token |

Network access required to:

- `sso.redhat.com` (token exchange)
- `console.redhat.com` (Lightwell API)

---

## Obtain an offline token (required)

1. Sign in at **[https://access.redhat.com/management/api](https://access.redhat.com/management/api)**
2. Open **Connect with offline tokens**
3. Copy **Your API token**

That value is the **offline token** (refresh token for `client_id=rhsm-api`). It is **not**:

- An `ocm token` / short-lived OCM Bearer JWT
- A Hybrid Cloud Console service-account `client_credentials` access token

Using the wrong token type yields SSO `invalid_grant` / `Invalid refresh token`.

Store it locally only:

```bash
cp .env.example .env
# edit .env — set OFFLINE_TOKEN=...

# or edit run-sample.sh:
# export OFFLINE_TOKEN="..."
```

---

## Deploy with Podman (recommended)

Default host port: **89** → container port **89**.

```bash
git clone https://github.com/bmos300/lightwell-cso-dashboard.git
cd lightwell-cso-dashboard

# Put your offline token in .env or run-sample.sh (see above)

chmod +x run-podman.sh
./run-podman.sh
```

What `run-podman.sh` does:

1. Loads `OFFLINE_TOKEN` from `.env`, else `run-sample.sh`, else the environment
2. Runs `npm install` + `npm run build` (Vite → `dist/`)
3. Builds image `localhost/lightwell-cso-dashboard:local`
4. Recreates container `lightwell-cso-dashboard` with `-p 89:89`
5. Passes `OFFLINE_TOKEN` as a **runtime env var** (not baked into image layers)
6. Prints UI HTTP status and `/api/health`

Open: **http://localhost:89/**

### Useful Podman commands

```bash
podman ps --filter name=lightwell-cso-dashboard
podman logs -f lightwell-cso-dashboard
podman rm -f lightwell-cso-dashboard

# different host port
HOST_PORT=9089 ./run-podman.sh
```

### Port 89 notes

On some systems, binding to ports below 1024 needs elevated privileges. If publish fails:

```bash
HOST_PORT=8089 ./run-podman.sh
# then open http://localhost:8089/
```

Or free whatever is already listening on 89 before deploying.

---

## Deploy without Podman (Node only)

```bash
git clone https://github.com/bmos300/lightwell-cso-dashboard.git
cd lightwell-cso-dashboard
cp .env.example .env   # set OFFLINE_TOKEN
npm install
npm run build
PORT=89 npm start
```

Open http://localhost:89/

---

## Auth & API model

```
OFFLINE_TOKEN  ──refresh_token──►  SSO (rhsm-api)  ──access_token──►  Lightwell API
     ▲                                                                    │
     │                                                              /advisories
run-sample.sh / .env                                                /packages
(local only)                                                        /package_versions
                                                                    /repositories
```

Equivalent token exchange (same as `sample.sh` / server):

```bash
export OFFLINE_TOKEN='...'   # from access.redhat.com/management/api

curl -sS https://sso.redhat.com/auth/realms/redhat-external/protocol/openid-connect/token \
  -d grant_type=refresh_token \
  -d client_id=rhsm-api \
  -d "refresh_token=$OFFLINE_TOKEN" | jq -r .access_token
```

Dashboard endpoints (local):

| Path | Purpose |
|------|---------|
| `GET /` | React CSO UI |
| `GET /api/health` | Liveness + whether offline token is configured |
| `GET /api/exposure` | Aggregated Lightwell lists for the dashboard |

---

## CLI smoke test

```bash
export OFFLINE_TOKEN='...'
./sample.sh
```

Calls SSO then `GET /api/lightwell/v0.1/advisories`.

---

## Project layout

```
Containerfile       # Node 22 Alpine image; serves built UI + API on :89
run-podman.sh       # Build UI, build image, run container with runtime token
server.mjs          # Express: token exchange + Lightwell proxy + static dist/
src/                # React CSO dashboard
sample.sh           # CLI sample (offline token → advisories)
run-sample.sh       # Local env helper (placeholder only in git)
.env.example        # Template for OFFLINE_TOKEN / PORT / LIMIT
```

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `OFFLINE_TOKEN not set` | Add token to `.env` or `run-sample.sh` from [management/api](https://access.redhat.com/management/api) |
| `invalid_grant` / Invalid refresh token | Token wrong type or revoked — generate a new offline token; do not use `ocm token` |
| UI 200 but exposure error | Check `podman logs lightwell-cso-dashboard`; confirm SSO/network from the container |
| Port already in use | `HOST_PORT=8089 ./run-podman.sh` or stop the other listener |
| 401/403 from Lightwell | Access token OK but account lacks Lightwell entitlement / permissions |
| Empty tables | Account may have no catalog data; try raising `LIMIT` via `-e LIMIT=100` |

---

## Security

- Do **not** commit `.env`, real `OFFLINE_TOKEN` values, or tokens in screenshots/chat
- Prefer `.env` (gitignored) over editing tracked `run-sample.sh`
- Rotate/revoke tokens at Red Hat SSO app management if exposed
- Container receives the token only via `-e` at `podman run` time

---

## Related

Swagger UI packaging for the same OpenAPI surface: [bmos300/lightwell-beacon-swagger](https://github.com/bmos300/lightwell-beacon-swagger)

# Lightwell Beacon — local Swagger UI (OpenAPI 3.0)

Local Podman Swagger UI for **Lightwell Beacon / Network** APIs covering **validated**, **remediated**, and security **fixes** (advisories).

## Specs

| Spec | Upstream source |
|------|-----------------|
| `openapi/lightwell-api.openapi.json` | `https://console.redhat.com/api/lightwell/v0.1/openapi.json` ([API Catalog](https://developers.redhat.com/api-catalog/api/lightwell)) |
| `openapi/beacon.openapi.json` | `/lightwell/**` subset of `https://console.redhat.com/api/content-sources/v1.0/openapi.json` (includes `/lightwell/beacon/*`) |

See `openapi/SOURCES.md` for packaging notes. This is **not** Entitlement Gateway.

## Run

```bash
./run.sh
```

Prefers port **8088** (stops legacy `redhat-eg-swagger` if present).

## Authorize

1. Create a Hybrid Cloud Console **service account**.
2. Grant **Repositories viewer** (User Access group).
3. Fetch a short-lived Bearer token (~15 min):

```bash
curl -s https://sso.redhat.com/auth/realms/redhat-external/protocol/openid-connect/token \
  -d grant_type=client_credentials \
  -d client_id="$CLIENT_ID" \
  -d client_secret="$CLIENT_SECRET" | jq -r .access_token
```

4. In Swagger UI → **Authorize** → paste into **BearerAuth**.

Useful try-it-out filters: `security_level=remediated` or `validated` on package endpoints; `/advisories` for fixes.

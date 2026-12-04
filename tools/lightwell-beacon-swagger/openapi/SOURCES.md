# OpenAPI provenance — Lightwell Beacon

| Spec | Source | Notes |
|------|--------|-------|
| `lightwell-api.openapi.json` | `GET https://console.redhat.com/api/lightwell/v0.1/openapi.json` | Matches [API Catalog Lightwell](https://developers.redhat.com/api-catalog/api/lightwell). Covers repositories, packages, package_versions (`security_level=validated\|remediated`), advisories (fixes), clearinghouse, terms. |
| `beacon.openapi.json` | Subset of `GET https://console.redhat.com/api/content-sources/v1.0/openapi.json` (`/lightwell/**`) | Includes literal **Beacon** paths under `/lightwell/beacon/*` plus Network package/advisory endpoints used in [Lightwell Network API access](https://docs.redhat.com/en/documentation/lightwell_network/current/get_started-lightwell_network_api_access). |

Local packaging additions (both specs): `BearerAuth` security scheme, `security_level` enums (`validated`, `remediated`), provenance description. No Entitlement Gateway content.

import Script from "next/script";

export const metadata = {
  title: "Lightwell Beacon Swagger — Comms Hub",
  description: "In-app Swagger UI for Lightwell Beacon / Network OpenAPI.",
};

export default function LightwellBeaconSwaggerPage() {
  return (
    <div className="lw-swagger-shell">
      <div className="lw-swagger-banner">
        <strong>Lightwell Beacon</strong> — in-app OpenAPI 3.0 · Authorize with BearerAuth
      </div>
      <div id="swagger-ui" />
      <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css" />
      <style>{`
        .lw-swagger-shell { min-height: 100vh; background: #f7faf7; color: #132019; }
        .lw-swagger-banner { font: 14px/1.4 system-ui,sans-serif; color:#132019; background:#f3f6f1; border-bottom:1px solid rgba(19,32,25,0.16); padding:10px 16px; }
        .lw-swagger-shell .swagger-ui .topbar { display:none; }
        .lw-swagger-shell .swagger-ui { background: #faf8f2; }
        .lw-swagger-shell .swagger-ui .info .title,
        .lw-swagger-shell .swagger-ui .info p,
        .lw-swagger-shell .swagger-ui .opblock-tag,
        .lw-swagger-shell .swagger-ui .opblock .opblock-summary-description,
        .lw-swagger-shell .swagger-ui .scheme-container { color: #132019; }
      `}</style>
      <Script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js" strategy="afterInteractive" />
      <Script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-standalone-preset.js" strategy="afterInteractive" />
      <Script id="swagger-init" strategy="afterInteractive">{`
        function boot() {
          if (!window.SwaggerUIBundle || !window.SwaggerUIStandalonePreset) { setTimeout(boot, 50); return; }
          window.ui = window.SwaggerUIBundle({
            urls: [
              { url: "/tools/lightwell-beacon/lightwell-api.openapi.json", name: "LightwellAPI (catalog / Network)" },
              { url: "/tools/lightwell-beacon/beacon.openapi.json", name: "Beacon + Network (content-sources)" },
            ],
            "urls.primaryName": "LightwellAPI (catalog / Network)",
            dom_id: "#swagger-ui",
            presets: [window.SwaggerUIBundle.presets.apis, window.SwaggerUIStandalonePreset],
            layout: "StandaloneLayout",
            tryItOutEnabled: true,
            persistAuthorization: true,
            validatorUrl: null,
          });
        }
        boot();
      `}</Script>
    </div>
  );
}

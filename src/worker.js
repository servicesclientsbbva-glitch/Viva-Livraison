export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === "/api/shipments") {
      if (request.method === "GET") {
        const code = (url.searchParams.get("code") || "").trim().toUpperCase();
        if (!code) {
          return new Response(JSON.stringify({ error: "Numéro de suivi requis" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders }
          });
        }

        const raw = await env.VIVA_KV.get("shipment:" + code);
        if (!raw) {
          return new Response(JSON.stringify({ found: false, shipment: null }), {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders }
          });
        }

        return new Response(JSON.stringify({ found: true, shipment: JSON.parse(raw) }), {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }

      if (request.method === "POST") {
        const body = await request.json().catch(() => null);
        if (!body || !body.code) {
          return new Response(JSON.stringify({ error: "Données colis invalides" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders }
          });
        }

        const cleanCode = String(body.code).trim().toUpperCase();
        const shipment = {
          code: cleanCode,
          status: String(body.status || "transit"),
          origin: String(body.origin || ""),
          destination: String(body.destination || ""),
          hub: String(body.hub || ""),
          eta: String(body.eta || ""),
          sender: String(body.sender || ""),
          recipient: String(body.recipient || ""),
          service: String(body.service || "Viva Express Worldwide"),
          weight: String(body.weight || "1 kg"),
          alertNote: String(body.alertNote || ""),
          events: Array.isArray(body.events) ? body.events : [],
          updatedAt: new Date().toISOString()
        };

        await env.VIVA_KV.put("shipment:" + cleanCode, JSON.stringify(shipment));

        return new Response(JSON.stringify({ ok: true, shipment }), {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }

      if (request.method === "DELETE") {
        const code = (url.searchParams.get("code") || "").trim().toUpperCase();
        if (!code) {
          return new Response(JSON.stringify({ error: "Numéro de suivi requis" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders }
          });
        }

        await env.VIVA_KV.delete("shipment:" + code);
        return new Response(JSON.stringify({ ok: true, deleted: code }), {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};

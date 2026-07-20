// api/relay.js
// Relay simples: recebe uma URL (?u=) e opcionalmente um Referer (?ref=),
// busca o conteúdo e devolve puro. Roda no Vercel — fora da rede da
// Cloudflare — pra evitar o bloqueio anti-bot que acontece quando o Worker
// (que é Cloudflare) busca direto um site que também está atrás da Cloudflare.

export default async function handler(req, res) {
  const targetUrl = req.query.u;
  const referer = req.query.ref;

  if (!targetUrl) {
    res.status(400).send("Parâmetro 'u' ausente.");
    return;
  }

  try {
    const headers = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Accept": "*/*",
    };
    if (referer) headers["Referer"] = referer;

    const upstream = await fetch(targetUrl, { headers, redirect: "follow" });
    const contentType = upstream.headers.get("content-type") || "text/html; charset=utf-8";
    const body = await upstream.text();

    res.status(upstream.status);
    res.setHeader("content-type", contentType);
    res.setHeader("x-relay-upstream-status", String(upstream.status));
    res.setHeader("cache-control", "no-store");
    res.send(body);
  } catch (e) {
    res.status(502).send("Erro no relay: " + (e && e.message ? e.message : String(e)));
  }
}

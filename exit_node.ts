const PSK = "57c9ced93fd89e4a90ef7d8848e3f27f9d58c240861d370da6f7f04787247932";

if (PSK === "CHANGE_ME_TO_A_STRONG_SECRET") {
  throw new Error("PSK placeholder not changed");
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ e: "method_not_allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" }
      });
    }

    const auth = request.headers.get("X-PSK");
    if (auth !== PSK) {
      return new Response(JSON.stringify({ e: "unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      });
    }

    try {
      const { url, method, headers, body } = await request.json();
      
      if (url && new URL(url).hostname === new URL(request.url).hostname) {
        return new Response(JSON.stringify({ e: "loop_detected" }), { status: 400 });
      }

      const resp = await fetch(url, {
        method: method || "GET",
        headers: headers || {},
        body: body || undefined
      });

      const respBody = await resp.arrayBuffer();
      const respHeaders: Record<string, string> = {};
      resp.headers.forEach((v, k) => {
        if (!["content-encoding", "transfer-encoding"].includes(k.toLowerCase())) {
          respHeaders[k] = v;
        }
      });

      return new Response(respBody, {
        status: resp.status,
        headers: { ...respHeaders, "Content-Type": respHeaders["content-type"] || "application/octet-stream" }
      });
    } catch (err) {
      return new Response(JSON.stringify({ e: "relay_error", msg: String(err) }), {
        status: 502,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
};
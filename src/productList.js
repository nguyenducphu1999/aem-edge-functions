/// <reference types="@fastly/js-compute" />

const UPSTREAM = "https://www.lg.com/ncms/api/v1/proxy/retrieveProductList";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// Proxy to LG retrieveProductList and return the upstream response as-is.
// Usage: POST /product-list?locale=UK   (locale defaults to UK)
// The JSON body sent by the front-end is forwarded unchanged to LG, e.g.
// { "bizType": "B2C", "productList": [{ "listType": "LGPICK" }], "pageType": "PLP" }
async function productListHandler(req) {
  // CORS preflight (needed when the front-end runs on another origin)
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const locale = (new URL(req.url).searchParams.get("locale") || "UK").toUpperCase();

  const body = await req.text();
  if (!body) {
    return new Response(JSON.stringify({ status: "fail", message: "Request body is required" }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const upstreamRequest = new Request(`${UPSTREAM}?locale=${encodeURIComponent(locale)}`, {
    method: "POST",
    body,
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "ncms-debug-path": `/${locale.toLowerCase()}/`, // UK -> /uk/
      "x-lge-localecode": locale,                     // UK -> UK
    },
  });

  const upstreamResponse = await fetch(upstreamRequest);

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": upstreamResponse.headers.get("Content-Type") || "application/json",
    },
  });
}

export { productListHandler };

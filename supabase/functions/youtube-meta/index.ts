const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function pickMeta(html: string, prop: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`,
    "i",
  );
  const m = html.match(re);
  if (m) return decode(m[1]);
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`,
    "i",
  );
  const m2 = html.match(re2);
  return m2 ? decode(m2[1]) : null;
}

function decode(s: string) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

async function bestThumbnail(id: string): Promise<string> {
  const chain = [
    `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/sddefault.jpg`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  ];
  for (const url of chain) {
    try {
      const r = await fetch(url, { method: "HEAD" });
      if (r.ok && Number(r.headers.get("content-length") || "9999") > 1500) return url;
    } catch (_) { /* try next */ }
  }
  return chain[chain.length - 1];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { videoId } = await req.json();
    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return new Response(JSON.stringify({ error: "Invalid videoId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let title: string | null = null;
    let description: string | null = null;
    let author: string | null = null;

    try {
      const page = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; LovableBot/1.0)" },
      });
      if (page.ok) {
        const html = await page.text();
        title = pickMeta(html, "og:title") || pickMeta(html, "title");
        description = pickMeta(html, "og:description") || pickMeta(html, "description");
        author = pickMeta(html, "author");
      }
    } catch (_) { /* fall back to oembed */ }

    if (!title) {
      try {
        const o = await fetch(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
        );
        if (o.ok) {
          const j = await o.json();
          title = j.title ?? null;
          author = author ?? j.author_name ?? null;
        }
      } catch (_) { /* ignore */ }
    }

    const thumbnail = await bestThumbnail(videoId);

    return new Response(
      JSON.stringify({ videoId, title, description, author, thumbnail }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

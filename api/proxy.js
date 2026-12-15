const ALLOW = [
  /(^|\.)uaserials\.com$/i,
  /(^|\.)uafix\.net$/i,
  /(^|\.)uakino\.best$/,
  /(^|\.)tortuga\.(tw|wtf)$/i,
  /(^|\.)zetvideo\.net$/i,
  /(^|\.)ashdi\.vip$/i
];

const REFERER = [
  [/tortuga\.(tw|wtf)$/i, 'https://uaserials.com/'],
  [/zetvideo\.net$/i, 'https://uafix.net/'],
  [/ashdi\.vip$/, 'https://ashdi.vip/']
];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  let u;

  try {
    const raw = req.query && req.query.url;
    u = new URL(Array.isArray(raw) ? raw[0] : raw);
  } catch (e) {
    res.statusCode = 400;
    return res.end('bad url');
  }

  if (!/^https?:$/.test(u.protocol) || !ALLOW.some((r) => r.test(u.hostname))) {
    res.statusCode = 403;
    return res.end('host not allowed: ' + u.hostname);
  }

  let referer = u.origin + '/';
  let origin = u.origin;

  for (const [pattern, value] of REFERER) {
    if (pattern.test(u.hostname)) {
      referer = value;
      origin = new URL(value).origin;
      break;
    }
  }

  try {
    const upstream = await fetch(u.toString(), {
      headers: {
        'User-Agent': UA,
        'Referer': referer,
        'Origin': origin,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7'
      },
      redirect: 'follow'
    });

    const body = Buffer.from(await upstream.arrayBuffer());
    const contentType = upstream.headers.get('content-type') || 'text/html; charset=utf-8';

    // Діагностичний режим: показує відповідь сайту та справжній HTTP-статус.
    if (String(req.query && req.query.debug || '') === '1') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');

      return res.end(JSON.stringify({
        proxy: 'ok',
        vercelRegion: process.env.VERCEL_REGION || null,
        requestedUrl: u.toString(),
        finalUrl: upstream.url || u.toString(),
        upstreamStatus: upstream.status,
        upstreamOk: upstream.ok,
        upstreamContentType: contentType,
        upstreamServer: upstream.headers.get('server') || '',
        bodyLength: body.length,
        bodyStart: body.toString('utf8', 0, Math.min(body.length, 1800))
      }, null, 2));
    }

    res.statusCode = upstream.status;
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Proxy-Upstream-Status', String(upstream.status));
    res.setHeader('X-Proxy-Upstream-Url', upstream.url || u.toString());
    res.end(body);

  } catch (e) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('fetch failed: ' + (e && e.message ? e.message : String(e)));
  }
};

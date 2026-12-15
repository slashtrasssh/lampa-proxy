const ALLOW = [
  /(^|\.)uaserials\.com$/, /(^|\.)uafix\.net$/,
  /(^|\.)tortuga\.(tw|wtf)$/, /(^|\.)zetvideo\.net$/, /(^|\.)ashdi\.vip$/
];
const REFERER = [
  [/tortuga\.(tw|wtf)$/, 'https://uaserials.com/'],
  [/zetvideo\.net$/, 'https://uafix.net/'],
  [/ashdi\.vip$/, 'https://ashdi.vip/']
];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  let u;
  try { u = new URL(req.query.url); }
  catch (e) { res.statusCode = 400; return res.end('bad url'); }
  if (!/^https?:$/.test(u.protocol) || !ALLOW.some(r => r.test(u.hostname))) {
    res.statusCode = 403; return res.end('host not allowed: ' + u.hostname);
  }
  let ref = u.origin + '/';
  for (const [re, r] of REFERER) if (re.test(u.hostname)) ref = r;
  try {
    const r = await fetch(u.toString(), {
      headers: {
        'User-Agent': UA, 'Referer': ref,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7'
      },
      redirect: 'follow'
    });
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = r.status;
    res.setHeader('Content-Type', r.headers.get('content-type') || 'text/html; charset=utf-8');
    res.end(buf);
  } catch (e) {
    res.statusCode = 502; res.end('fetch failed: ' + e.message);
  }
};

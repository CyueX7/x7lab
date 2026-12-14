const http = require('http');
const fs = require('fs');

const KUMA_URL = process.env.KUMA_URL || 'http://127.0.0.1:3001';
const KEY = process.env.KUMA_API_KEY || '';
const STATE = ['DOWN', 'UP', 'PEND', 'MAINT'];
let cache = {at: 0, data: null};

// 只回傳名稱、狀態、回應時間；網址、主機與金鑰不會傳到前端
async function status(){
  if (Date.now() - cache.at < 30000) return cache.data;
  const r = await fetch(KUMA_URL + '/metrics', {
    headers: {Authorization: 'Basic ' + Buffer.from(':' + KEY).toString('base64')},
    signal: AbortSignal.timeout(5000)
  });
  if (!r.ok) throw new Error('Kuma HTTP ' + r.status);
  const found = {};
  for (const line of (await r.text()).split('\n')){
    const m = line.match(/^monitor_(status|response_time)\{(.*)\} (-?[\d.]+)/);
    const name = m && m[2].match(/monitor_name="((?:[^"\\]|\\.)*)"/);
    if (!name) continue;
    const item = found[name[1]] ||= {name: name[1], status: 'PEND', ms: null};
    if (m[1] === 'status') item.status = STATE[m[3]] || 'PEND';
    else if (+m[3] >= 0) item.ms = Math.round(m[3]);
  }
  cache = {at: Date.now(), data: Object.values(found)};
  return cache.data;
}

const send = (res, body) =>
  res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}).end(body);

http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/api/commands') return send(res, fs.readFileSync(__dirname + '/commands.json'));
    if (req.method === 'GET' && req.url === '/api/status') return send(res, JSON.stringify(await status()));
    res.writeHead(404).end();
  } catch (e) {
    console.error(e.message);
    res.writeHead(502).end();
  }
}).listen(process.env.PORT || 3100, '127.0.0.1');

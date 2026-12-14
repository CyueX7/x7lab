// 錯誤頁在 Cloudflare 邊緣產生，主機離線時也能顯示
const CODES = {
  403: ['拒絕存取', '請求被安全規則擋下。'],
  404: ['找不到頁面', '網址打錯，或頁面已移除。'],
  429: ['請求太頻繁', '短時間內送出太多請求，請稍後再試。'],
  500: ['伺服器內部錯誤', '網站程式發生問題。'],
  502: ['閘道錯誤', '後端服務沒有正確回應。'],
  503: ['服務暫停', '維護中或負載過高。'],
  504: ['閘道逾時', '後端服務回應太慢。'],
  520: ['未知的來源錯誤', '主機回傳了無法理解的內容。'],
  521: ['主機拒絕連線', '網頁伺服器可能沒有啟動。'],
  522: ['連線逾時', 'Cloudflare 連不到主機，常見原因是網路或轉發設定。'],
  523: ['找不到主機', 'Cloudflare 無法路由到主機。'],
  524: ['回應逾時', '已連上主機，但等不到回應。'],
  525: ['TLS 交握失敗', 'Cloudflare 與主機無法建立加密連線。'],
  526: ['憑證無效', '主機憑證過期或不受信任。']
};

const page = (title, body, status) => new Response(`<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060608;color:#f4f4f5;font:16px/1.8 system-ui,sans-serif}
main{max-width:36rem;padding:32px 24px}h1{font-size:4rem;margin:0}a{color:#f4f4f5}section{border-top:1px solid #3a3a40;padding:12px 0}small{color:#9a9aa2}section:target{border-color:#fff;font-size:1.15rem}</style>
</head><body><main>${body}</main></body></html>`,
  {status, headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'}});

function errorPage(request, status){
  const [name, text] = CODES[status] || ['發生錯誤', '請稍後再試。'];
  return page(`${status} ${name}`, `<h1>${status}</h1><h2>${name}</h2><p>${text}</p>
<p><a href="/errors#e${status}">這個錯誤碼是什麼？</a> · <a href="/">回首頁</a></p>
<small>Ray ID: ${request.headers.get('cf-ray') || '-'} · ${new Date().toISOString()}</small>`, status);
}

const explain = () => page('錯誤碼說明', '<h2>錯誤碼說明</h2>' + Object.entries(CODES)
  .map(([c, [n, t]]) => `<section id="e${c}"><b>${c} ${n}</b><br>${t}</section>`).join('') + '<p><a href="/">回首頁</a></p>', 200);

export default {
  async fetch(request){
    if (new URL(request.url).pathname === '/errors') return explain();
    const wantsPage = (request.headers.get('accept') || '').includes('text/html');
    try {
      const res = await fetch(request);
      return res.status >= 400 && wantsPage ? errorPage(request, res.status) : res;
    } catch {
      return errorPage(request, 522);
    }
  }
};

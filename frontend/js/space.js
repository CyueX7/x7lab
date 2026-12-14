// 宇宙背景：白色星星閃爍；白色光點各自飄移、繞著游標旋轉，點擊時炸開
const cv = $('#dots'), ctx = cv.getContext('2d');
let mx = -999, my = -999, w, h, stars = [], dust = [];
const rand = (a, b) => a + Math.random() * (b - a);

function init(){
  const nw = innerWidth, nh = innerHeight;
  // 手機網址列收合只改變高度，畫布夠大就不動
  if (nw === w && nh <= h) return;
  const sx = w ? nw / w : 1, sy = h ? nh / h : 1;
  w = nw; h = nh;
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const d = devicePixelRatio || 1;
  cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  if (stars.length){
    for (const p of [...stars, ...dust]){ p.x *= sx; p.y *= sy; }
    return;
  }
  stars = Array.from({length: Math.min(320, w * h / 4000 | 0)}, () =>
    ({x: rand(0, w), y: rand(0, h), r: rand(.3, .8), p: rand(0, 7), z: rand(4, 30)}));
  dust = Array.from({length: Math.min(160, w * h / 7000 | 0)}, () => {
    const speed = rand(.03, .22), angle = rand(0, Math.PI * 2);
    const bx = Math.cos(angle) * speed, by = Math.sin(angle) * speed;
    return {x: rand(0, w), y: rand(0, h), bx, by, vx: bx, vy: by, r: rand(.6, 1.3)};
  });
}

function circle(x, y, r){ ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

let last = 0, meteor = null, nextMeteor = 3000;
function line(x1, y1, x2, y2, alpha){
  ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function draw(t = 0){
  const dt = Math.min(Math.max((t - last) / (1000 / 60), 0), 3);
  last = t;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  for (const s of stars){
    ctx.globalAlpha = .25 + .1 * Math.sin(t / 3000 + s.p);
    const ox = mx > -999 ? (mx / w - .5) * s.z : 0, oy = my > -999 ? (my / h - .5) * s.z : 0;
    circle(s.x - ox, s.y - oy, s.r * (.6 + s.z / 30));
  }
  ctx.fillStyle = '#fff';
  ctx.globalAlpha = .85;
  for (const p of dust){
    const dx = mx - p.x, dy = my - p.y, dist = Math.hypot(dx, dy) || 1;
    if (dist < 220){
      const f = (1 - dist / 220) * .035 * dt, pull = dist > 60 ? 1 : -1;
      p.vx += (dx / dist * pull - dy / dist * .8) * f;
      p.vy += (dy / dist * pull + dx / dist * .8) * f;
    }
    const ease = 1 - Math.pow(.97, dt);
    p.vx += (p.bx - p.vx) * ease; p.vy += (p.by - p.vy) * ease;
    p.x = (p.x + p.vx * dt + w) % w; p.y = (p.y + p.vy * dt + h) % h;
    circle(p.x, p.y, p.r);
  }
  ctx.strokeStyle = '#fff'; ctx.lineWidth = .6;
  for (let i = 0; i < dust.length; i++) for (let j = i + 1; j < dust.length; j++){
    const a = dust[i], b = dust[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < 80) line(a.x, a.y, b.x, b.y, (1 - d / 80) * .25);
  }
  if (!still){
    if (!meteor && t > nextMeteor) meteor = {x: rand(w * .2, w), y: rand(0, h * .4), life: 1};
    if (meteor){
      const m = meteor;
      line(m.x, m.y, m.x + 90, m.y - 45, m.life * .7);
      m.x -= 7 * dt; m.y += 3.5 * dt; m.life -= .012 * dt;
      if (m.life <= 0){ meteor = null; nextMeteor = t + rand(4000, 10000); }
    }
  }
  ctx.globalAlpha = 1;
  if (!still) requestAnimationFrame(draw);
}

function burst(x, y){
  for (const p of dust){
    const dx = p.x - x, dy = p.y - y, dist = Math.hypot(dx, dy) || 1;
    if (dist < 280){
      const f = (1 - dist / 280) * 3;
      p.vx += dx / dist * f; p.vy += dy / dist * f;
    }
  }
}

init(); draw();
addEventListener('resize', () => { init(); if (still) draw(); });
addEventListener('pointermove', e => {
  if (still) return;
  mx = e.clientX; my = e.clientY;
  const a = $('#avatar'), b = a.getBoundingClientRect();
  const x = (mx - b.left - b.width / 2) / w, y = (my - b.top - b.height / 2) / h;
  a.style.transform = `perspective(500px) rotateY(${x * 30}deg) rotateX(${-y * 30}deg)`;
});
addEventListener('pointerdown', e => { if (!still) burst(e.clientX, e.clientY); });
const leave = () => mx = my = -999;
addEventListener('pointerout', e => { if (!e.relatedTarget) leave(); });
addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave(); });
addEventListener('pointercancel', leave);

// 版權文字：游標離得越近越清楚（160px 內開始變亮）
const foot = $('footer');
function near(e){
  const r = foot.getBoundingClientRect();
  const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
  foot.style.opacity = .18 + .82 * Math.max(0, 1 - dy / 160);
}
const dim = () => foot.style.opacity = '';
addEventListener('pointermove', near);
addEventListener('pointerdown', near);
addEventListener('pointerout', e => { if (!e.relatedTarget) dim(); });
addEventListener('pointerup', e => { if (e.pointerType === 'touch') setTimeout(dim, 1500); });
addEventListener('pointercancel', dim);

const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

$('#year').textContent = new Date().getFullYear();

// 失真效果的文字自動跟著標題，改名字只要改一處
const g = $('.glitch');
g.dataset.text = g.textContent;

// 頭像照片載入成功才取代文字
const img = new Image();
img.alt = 'Cyue.x7 avatar';
img.onload = () => $('#avatar span').replaceWith(img);
img.src = 'avatar.jpg';

let timer;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove('show'), 1800);
}

function menu(open){
  document.body.classList.toggle('open', open);
  $('#burger').setAttribute('aria-expanded', open);
  $('#burger').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
$('#burger').onclick = () => menu(!document.body.classList.contains('open'));
$('#mask').onclick = () => menu(false);
addEventListener('keydown', e => e.key === 'Escape' && menu(false));
$('[data-home]').onclick = () => menu(false);
document.querySelectorAll('[data-soon]').forEach(b => b.onclick = () => toast(b.textContent + ' coming soon'));

// 依訪客當地時間問候
const hr = new Date().getHours();
$('#greet').textContent = hr < 5 ? 'Good night' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';

// 滑過文字時亂碼解碼
function scramble(el){
  if (still || el.dataset.busy) return;
  const text = el.textContent, pool = '!<>-_/[]{}=+*^?#01';
  let i = 0; el.dataset.busy = 1;
  const t = setInterval(() => {
    const v = [...text].map((c, k) => k < i || c === ' ' ? c : pool[Math.random() * pool.length | 0]).join('');
    el.textContent = el.dataset.text = v;
    if (i >= text.length){ clearInterval(t); delete el.dataset.busy; }
    i += .5;
  }, 30);
}
for (const el of [g, $('#greet'), $('#greet ~ p')]) el.addEventListener('pointerenter', () => scramble(el));

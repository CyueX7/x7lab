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

function menu(open){
  document.body.classList.toggle('open', open);
  $('#burger').setAttribute('aria-expanded', open);
  $('#burger').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
$('#burger').onclick = () => menu(!document.body.classList.contains('open'));
$('#mask').onclick = () => menu(false);
addEventListener('keydown', e => e.key === 'Escape' && menu(false));
$('[data-home]').onclick = () => menu(false);
// About me 小卡：按 Esc、× 或點背景關閉
const about = $('#about');
$('[data-about]').onclick = () => { menu(false); about.showModal(); };
$('#about-close').onclick = () => about.close();
about.onclick = e => { if (e.target === about) about.close(); };

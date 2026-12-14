// 偽終端：只顯示預先定義的文字，不會執行任何系統指令
const term = $('#term'), out = $('#tout'), tin = $('#tin');
let remote = {}, loaded = false;
const local = {help: 'show commands', status: 'service status', time: 'current time (UTC+8)',
  history: 'last 5 updates', reload: 'reload page', clear: 'clear screen', exit: 'close terminal'};
const PROMPT = 'visitor@x7lab:~$ ';

const print = text => { out.append(text + '\n'); out.scrollTop = out.scrollHeight; };
const get = async url => {
  const r = await fetch(url, {cache: 'no-store'});
  if (!r.ok) throw new Error(r.status);
  return r;
};

async function openTerm(){
  menu(false);
  term.hidden = false; tin.focus();
  if (loaded) return;
  loaded = true;
  print('x7lab Terminal [Version 1.0]\n(c) cyue.x7. All rights reserved.\n\nType /help to list commands.\n');
  try { remote = await (await get('/api/commands')).json(); } catch {}
}

async function status(){
  print('Querying Uptime Kuma...');
  try {
    const list = await (await get('/api/status')).json();
    if (!list.length) return print('No monitors found.');
    for (const m of list) print(`[${m.status.padEnd(5)}] ${m.name}${m.ms == null ? '' : '  ' + m.ms + 'ms'}`);
    print(`${list.filter(m => m.status === 'UP').length}/${list.length} up`);
  } catch { print('status unavailable'); }
}

// 彩蛋：只回傳文字，不會執行任何東西
let denied = 0;
function egg(cmd){
  const [name, ...args] = cmd.split(/\s+/);
  let msg;
  if (name === 'sudo' || name === 'doas')
    msg = ++denied < 3 ? 'Permission denied.' : 'visitor is not in the sudoers file. This incident will be reported.';
  else if (name === 'su') msg = 'su: Authentication failure';
  else if (name === 'passwd') msg = 'passwd: Authentication token manipulation error';
  else if (name === 'rm' && args.some(a => /^-\w*r/.test(a))) msg = 'rm: nice try. Permission denied 😏';
  else if (cmd === 'cat /etc/shadow') msg = 'cat: /etc/shadow: Permission denied';
  else if (name === 'reboot' || name === 'shutdown') msg = name + ': Permission denied';
  if (!msg) return false;
  print(msg);
  if (!still) term.animate({translate: ['0', '-8px', '8px', '-4px', '0']}, 300);
  return true;
}

async function run(raw){
  const cmd = raw.trim().replace(/^\//, '').toLowerCase();
  print(PROMPT + raw);
  if (!cmd || egg(cmd)) return;
  if (cmd === 'clear') out.textContent = '';
  else if (cmd === 'exit') term.hidden = true;
  else if (cmd === 'reload') location.reload();
  else if (cmd === 'status') await status();
  else if (cmd === 'time')
    print(new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ').replace(/-/g, '/') + ' UTC+8');
  else if (cmd === 'history'){
    try { print((await (await get('/history.txt')).text()).trim()); }
    catch { print('history unavailable'); }
  }
  else if (cmd === 'help'){
    for (const [n, d] of Object.entries(local)) print('/' + n.padEnd(10) + d);
    for (const [n, c] of Object.entries(remote)) print('/' + n.padEnd(10) + c.desc);
  }
  else if (Object.hasOwn(remote, cmd)) print(remote[cmd].output);
  else print(`bash: ${cmd}: command not found`);
}

$('[data-term]').onclick = openTerm;
$('#tclose').onclick = () => term.hidden = true;
tin.onkeydown = e => { if (e.key === 'Enter'){ run(tin.value); tin.value = ''; } };
addEventListener('keydown', e => {
  if (e.key === 'Escape') term.hidden = true;
  else if (e.key === '/' && term.hidden){ e.preventDefault(); openTerm(); tin.value = '/'; }
});

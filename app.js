const $ = s => document.querySelector(s);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};
const randInt = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

/* ---------- shared ---------- */
function go(screen) {
  document.body.dataset.screen = screen;
  store.set('screen', screen);
  if (screen !== 'home') keepAwake();
}
document.querySelectorAll('[data-go]').forEach(b => (b.onclick = () => go(b.dataset.go)));

// Keep the screen on while playing.
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && document.body.dataset.screen !== 'home') keepAwake();
});

let muted = store.get('muted', false), ac;
function tone(freqs, step = 0.12, type = 'triangle') {
  if (muted) return;
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  freqs.forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * step;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + step * 1.8);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + step * 2);
  });
}
function speak(text) {
  if (muted || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'tr-TR'; u.rate = 0.9;
  const v = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('tr'));
  if (v) u.voice = v;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// Second tap within 3 s confirms; avoids browser dialogs.
function confirmTap(btn, fn) {
  const label = btn.dataset.label ??= btn.textContent;
  if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; fn(); return; }
  btn.dataset.armed = 1; btn.textContent = 'Emin misin?';
  setTimeout(() => { delete btn.dataset.armed; btn.textContent = label; }, 3000);
}

function renderCard(el, grid, cls, onTap) {
  el.innerHTML = '';
  grid.flat().forEach(n => {
    const cell = document.createElement(n && onTap ? 'button' : 'div');
    cell.className = n ? 'num ' + cls(n) : 'blank';
    if (n) { cell.textContent = n; cell.dataset.n = n; }
    if (n && onTap) cell.onclick = () => onTap(n, cell);
    el.append(cell);
  });
}

function celebrate(text) {
  const party = $('#party');
  $('#partyText').textContent = text;
  party.querySelectorAll('.confetti').forEach(c => c.remove());
  const colors = ['#f6c453', '#d7263d', '#fff3d9', '#5ad1a4', '#7aa7ff'];
  for (let i = 0; i < (text === 'TOMBALA' ? 160 : 90); i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 5]};--dx:${Math.random() * 30 - 15}vw;` +
      `--rot:${Math.random() * 1080}deg;animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * 0.6}s`;
    party.append(c);
  }
  party.hidden = false;
  tone(text === 'TOMBALA' ? [523, 659, 784, 1047, 784, 1047, 1319] : [523, 659, 784, 1047], 0.13, 'square');
  navigator.vibrate?.([200, 80, 200, 80, 400]);
  setTimeout(() => speak({ '1. ÇİNKO': 'Birinci çinko!', '2. ÇİNKO': 'İkinci çinko!', TOMBALA: 'Tombala!' }[text]), 900); // after the fanfare
  clearTimeout(celebrate.t);
  celebrate.t = setTimeout(() => (party.hidden = true), 3500);
}
$('#party').onclick = () => ($('#party').hidden = true);

/* ---------- host (caller) ---------- */
let drawn = store.get('drawn', []), rolling = false;
const board = $('#board'), ball = $('#ball'), ballNum = $('#ballNum');
for (let n = 1; n <= 90; n++) {
  const d = document.createElement('div');
  d.textContent = n; d.id = 'b' + n;
  board.append(d);
}
function renderHost() {
  $('#count').textContent = drawn.length;
  board.querySelectorAll('div').forEach(d => (d.className = ''));
  drawn.forEach(n => $('#b' + n).classList.add('on'));
  const last = drawn.at(-1);
  if (last) $('#b' + last).classList.add('last');
  ballNum.textContent = last ?? '?';
  $('#recent').innerHTML = drawn.slice(-6, -1).reverse().map((n, i) => `<span style="--i:${i}">${n}</span>`).join('');
  $('#draw').disabled = drawn.length === 90;
  $('#mute').textContent = muted ? '🔇' : '🔊';
  renderMine();
}
// The caller's own card marks itself from the drawn numbers.
let showMine = store.get('showMine', false), mineCode;
function renderMine() {
  $('#host').classList.toggle('mine', showMine);
  $('#mine').setAttribute('aria-pressed', showMine);
  if (!showMine) return;
  if (!me) newCard('Ben');
  const el = $('#hostCard');
  if (mineCode !== me.code) { mineCode = me.code; renderCard(el, genCard(me.code), () => ''); }
  el.querySelectorAll('[data-n]').forEach(c => c.classList.toggle('mark', drawn.includes(+c.dataset.n)));
}
$('#mine').onclick = () => { showMine = !showMine; store.set('showMine', showMine); renderMine(); };
function draw() {
  if (rolling || drawn.length === 90) return;
  rolling = true;
  const left = Array.from({ length: 90 }, (_, i) => i + 1).filter(n => !drawn.includes(n));
  const n = left[randInt(left.length)];
  ball.classList.remove('land');
  ball.classList.add('rolling');
  const spin = setInterval(() => { ballNum.textContent = left[randInt(left.length)]; tone([300 + randInt(300)], 0.04, 'sine'); }, 80);
  setTimeout(() => {
    clearInterval(spin);
    const myBefore = showMine && me ? fullRows(genCard(me.code), x => drawn.includes(x)) : 0;
    drawn.push(n);
    store.set('drawn', drawn);
    ball.classList.remove('rolling');
    void ball.offsetWidth; // restart the landing animation
    ball.classList.add('land');
    renderHost();
    tone([523, 659, 784]);
    setTimeout(() => speak(String(n)), 250);
    const myAfter = showMine && me ? fullRows(genCard(me.code), x => drawn.includes(x)) : 0;
    if (myAfter > myBefore) setTimeout(() => celebrate(STAGES[myAfter]), 1800); // after the number is read out
    rolling = false;
  }, 1200);
}
ball.onclick = draw;
$('#draw').onclick = draw;
$('#mute').onclick = () => { muted = !muted; store.set('muted', muted); renderHost(); };
$('#reset').onclick = e => confirmTap(e.currentTarget, () => { drawn = []; store.set('drawn', drawn); renderHost(); });

$('#checkBtn').onclick = () => {
  $('#codeIn').value = ''; $('#checkCard').innerHTML = ''; $('#checkRes').textContent = '';
  $('#check').hidden = false;
  $('#codeIn').focus();
};
$('#closeCheck').onclick = () => ($('#check').hidden = true);
$('#codeIn').oninput = e => {
  const v = (e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4));
  $('#checkCard').innerHTML = ''; $('#checkRes').textContent = '';
  if (v.length < 4) return;
  e.target.blur(); // close the keyboard so the card is visible
  const grid = genCard(v), has = n => drawn.includes(n);
  renderCard($('#checkCard'), grid, n => (has(n) ? 'hit' : ''));
  const k = fullRows(grid, has);
  $('#checkRes').textContent = k ? `✅ ${k} sıra tamam: ${STAGES[k]} geçerli` : '❌ Tamamlanmış sıra yok';
};

/* ---------- player (card) ---------- */
let me = store.get('me', null), grid;
function newCard(name) {
  me = { name: name || me?.name || 'Oyuncu', code: String(1000 + randInt(9000)), marks: [] };
  store.set('me', me);
}
function status() {
  const has = n => me.marks.includes(n), k = fullRows(grid, has);
  if (k === 3) return '🎉 <b>TOMBALA!</b> Kartı sunucuya göster.';
  const missing = Math.min(...grid.map(r => r.filter(n => n && !has(n)).length).filter(x => x > 0));
  return `${STAGES[k + 1]} için <b>${missing}</b> sayı kaldı`;
}
function renderPlayer() {
  $('#pname').textContent = me.name;
  $('#pcode').textContent = me.code;
  grid = genCard(me.code);
  renderCard($('#card'), grid, n => (me.marks.includes(n) ? 'mark' : ''), (n, cell) => {
    const has = x => me.marks.includes(x), before = fullRows(grid, has);
    me.marks = has(n) ? me.marks.filter(x => x !== n) : [...me.marks, n];
    store.set('me', me);
    cell.classList.toggle('mark', has(n));
    const after = fullRows(grid, has);
    if (after > before) celebrate(STAGES[after]);
    else if (has(n)) { tone([880], 0.06, 'sine'); navigator.vibrate?.(30); }
    $('#status').innerHTML = status();
  });
  $('#status').innerHTML = status();
}
$('#toPlayer').onclick = () => {
  const name = $('#nameIn').value.trim();
  if (!me) newCard(name);
  else if (name) { me.name = name; store.set('me', me); }
  renderPlayer();
  go('player');
};
$('#newCard').onclick = e => confirmTap(e.currentTarget, () => { newCard(); renderPlayer(); });
$('#toHost').onclick = () => { renderHost(); go('host'); };

/* ---------- start ---------- */
$('#nameIn').value = me?.name ?? '';
const start = store.get('screen', 'home');
if (start === 'player' && me) { renderPlayer(); go('player'); }
else if (start === 'host') { renderHost(); go('host'); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

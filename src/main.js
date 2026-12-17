import { Conversation } from '@elevenlabs/client';

const AGENT_ID = 'agent_8001ma04yn0yfz2banefrtcx3adm';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = document.documentElement;
const setVol = (v) => root.style.setProperty('--vol', v.toFixed(3));

/* ---------- discs ---------- */
const G = (rot) => `conic-gradient(from ${rot}deg, var(--b0), var(--b1) 12%, var(--b2) 24%, var(--b0) 38%, var(--b3) 52%, var(--b1) 62%, var(--b4) 76%, var(--b0) 90%, var(--b0))`;
function disc(host, d, z, rot, i = 0) {
  const el = document.createElement('div');
  el.className = 'slice';
  el.style.cssText = `width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;background:${G(rot)};transform:translateZ(${z}px);animation-delay:${i * 12}ms`;
  host.appendChild(el);
  return el;
}

/* hero bell: one smooth dome */
const heroSlices = (() => {
  const host = $('#bell'), N = 21, H = 176, R = 190, out = [disc(host, 470, 0, 0)];
  for (let i = 0; i < N; i++) out.push(disc(host, 2 * R * Math.sqrt(1 - (i / N) ** 2), 8 + (i * H) / N, i * 17, i + 1));
  for (let k = 0; k < 5; k++) out.push(disc(host, 40, H + 8 + k * 7, 200 + k * 30, N + 1 + k));
  out.push(disc(host, 60, H + 44, 90, N + 6));
  return out;
})();

/* services stack: seven clean slabs that separate */
const SIN = Math.sin((66 * Math.PI) / 180), COS = Math.cos((66 * Math.PI) / 180);
const SLABS = Array.from({ length: 7 }, (_, k) => ({ r: 190 * Math.sqrt(1 - (k / 7.4) ** 2), zA: 12 + k * 24, zX: 18 + k * 58 }));
const parts = [];
(() => {
  const host = $('#parts');
  const add = (d, zA, zX, rot, g) => { const el = disc(host, d, zA, rot); parts.push({ el, zA, zX, g }); el.addEventListener('click', () => g >= 0 && pick(g === tab ? -1 : g)); };
  add(470, 0, 0, 0, -1);
  SLABS.forEach((s, k) => { for (let t = 0; t < 3; t++) add(2 * s.r, s.zA + t * 5, s.zX + t * 5, k * 43 + t * 9, k); });
  const top = SLABS[6];
  for (let j = 0; j < 4; j++) add(40, top.zA + 16 + j * 7, top.zX + 16 + j * 7, 200 + j * 30, 6);
  add(60, top.zA + 46, top.zX + 46, 90, 6);
})();

/* ---------- sound ---------- */
let ac;
function audio() {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    ac = ac || new C();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  } catch (e) { return null; }
}
function ding() {
  const a = audio(); if (!a) return;
  const t = a.currentTime + 0.01, out = a.createGain(), lp = a.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 7000; out.gain.value = 0.5; out.connect(lp); lp.connect(a.destination);
  [[1, 0.5, 2.6], [1.003, 0.25, 2.6], [2.76, 0.16, 1.5], [5.4, 0.07, 0.8], [8.93, 0.03, 0.35]].forEach(([m, g, d]) => {
    const o = a.createOscillator(), v = a.createGain();
    o.frequency.value = 1397 * m;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v); v.connect(out); o.start(t); o.stop(t + d + 0.05);
  });
}
function tick() {
  const a = audio(); if (!a) return;
  const t = a.currentTime + 0.005, o = a.createOscillator(), v = a.createGain();
  o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(330, t + 0.09);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.1, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + 0.16);
}

/* ---------- hero ---------- */
const LINES = ['It answers back.', 'Thanks for calling! How can I help you today?', 'Sure, I can get you in Thursday at two fifteen. Does that work for you?', "You're all set. I just texted you the confirmation.", 'Now try it yourself. Tap Talk to it live.'];
const NAMED = { 1: (n) => `Thanks for calling ${n}! How can I help you today?`, 3: (n) => `You're all set. Thanks for choosing ${n}.` };
const named = {};
function prefetch() {
  const n = bizName();
  if (n.length < 3) return;
  [1, 3].forEach((l) => {
    const k = n + '|' + l;
    if (k in named) return;
    const a = new Audio(`/api/say?line=${l}&name=${encodeURIComponent(n)}`);
    a.preload = 'auto'; a.addEventListener('error', () => { named[k] = null; });
    named[k] = a; a.load();
  });
}
const live = { state: 'idle', convo: null };
let rings = 0, ringClips = null, ringRun = 0;
async function ring() {
  ding();
  heroSlices.forEach((el) => { el.classList.remove('rung'); void el.offsetWidth; el.classList.add('rung'); });
  if (live.state !== 'idle') return;
  stopAll();
  const mine = ++ringRun;
  rings = rings >= 4 ? 1 : rings + 1;
  $('#ringBtn').textContent = 'Ring again';
  if (!ringClips) ringClips = [1, 2, 3].map((n) => { const a = new Audio(`/audio/ring${n}.mp3`); a.preload = 'auto'; return a; });
  ringClips.forEach((c) => { try { c.pause(); } catch (e) {} });
  if (rings > 3) { $('#say').textContent = LINES[4]; return; }
  $('#say').textContent = '';
  await sleep(650);
  if (mine !== ringRun || live.state !== 'idle') return;
  let el = ringClips[rings - 1], text = LINES[rings];
  const n = bizName(), custom = named[n + '|' + rings];
  if (custom) {
    if (custom.readyState < 2) await Promise.race([new Promise((r) => custom.addEventListener('canplay', r, { once: true })), sleep(1500)]);
    if (mine !== ringRun || live.state !== 'idle') return;
    if (custom.readyState >= 2 && !custom.error) { el = custom; text = NAMED[rings](n); }
  }
  $('#say').textContent = text;
  fake = !hook(el); playing = true; meter();
  try { el.currentTime = 0; await el.play(); await new Promise((res) => { waiters.push(res); el.addEventListener('ended', res, { once: true }); }); } catch (e) {}
  if (mine === ringRun) playing = false;
}
$('#hit').addEventListener('click', ring);
$('#ringBtn').addEventListener('click', ring);
const hero = $('#hero'), tilt = $('#tilt');
let raf = 0, tx = 0, ty = 0;
hero.addEventListener('pointerdown', audio);
hero.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const r = hero.getBoundingClientRect();
  ty = ((e.clientX - r.left) / r.width - 0.5) * 26; tx = ((e.clientY - r.top) / r.height - 0.5) * -16;
  if (raf) return;
  raf = requestAnimationFrame(() => { raf = 0; tilt.style.transform = `rotateX(${64 + tx}deg) rotateY(${ty}deg)`; });
});

/* ---------- business name: used by the live agent and the samples ---------- */
const biz = $('#biz');
const bizName = () => biz.value.trim().replace(/[<>{}]/g, '').slice(0, 40);
let typing = 0;
biz.addEventListener('input', () => { $$('[data-biz]').forEach((n) => { n.textContent = bizName() || 'Lakeview Dental'; }); clearTimeout(typing); typing = setTimeout(prefetch, 800); });
biz.addEventListener('blur', prefetch);

/* ---------- services ---------- */
const TABS = [
  ['Websites', 'Business, e-commerce and landing pages, built to convert.'],
  ['AI receptionist', 'Answers every call, books the job and logs the caller. Press play, then talk to it yourself.'],
  ['AI chatbot', 'Answers questions on your site and captures the lead. Text it like a customer would.'],
  ['CRM', 'Every lead, call and booking in one place, kept tidy for you.'],
  ['Review automation', 'Asks for the review after every job, automatically.'],
  ['Ads management', 'Google and Meta campaigns with tracking set up properly.'],
  ['Local SEO', 'Show up when people nearby search for what you do.']
];
const tabsEl = $('#tabs'), panel = $('#panel'), rig = $('#rig');
let tab = -1, run = 0;
const labs = TABS.map(([label], k) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'tab'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = `<span class="cap">0${k + 1}</span>`; b.append(label);
  b.addEventListener('click', () => pick(k === tab ? -1 : k));
  tabsEl.appendChild(b);
  const l = document.createElement('button');
  l.type = 'button'; l.className = 'lab'; l.tabIndex = -1; l.setAttribute('aria-hidden', 'true');
  l.innerHTML = `0${k + 1}<span>&nbsp;${label}</span>`;
  const z = SLABS[k].zX + 5, p = 1500 / (1500 - z * COS);
  l.style.left = SLABS[k].r * p + 12 + 'px'; l.style.top = -z * SIN * p + 'px';
  l.addEventListener('click', () => pick(k === tab ? -1 : k));
  rig.appendChild(l);
  return l;
});
function pick(k) {
  tick(); tab = k; stopAll();
  tabsEl.classList.toggle('picked', k >= 0);
  $$('.tab', tabsEl).forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
  labs.forEach((l, i) => l.classList.toggle('on', i === k));
  parts.forEach((p) => { p.el.style.opacity = k < 0 ? 1 : p.g === k ? 1 : p.g < 0 ? 0.35 : 0.14; });
  panel.hidden = k < 0;
  if (k < 0) return;
  $('#desc').textContent = TABS[k][1];
  $$('.sample', panel).forEach((s) => { s.hidden = Number(s.dataset.s) !== k; });
  if (window.matchMedia('(max-width:900px)').matches) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (k === 1 && live.state === 'idle') playSample();
  if (k === 2) startChat();
  if (k === 3) playBoard();
  if (k === 4) playReview();
}
new IntersectionObserver((es, io) => {
  if (!es.some((e) => e.isIntersecting)) return;
  parts.forEach((p) => { p.el.style.transform = `translateZ(${p.zX}px)`; });
  rig.classList.add('open'); io.disconnect();
}, { threshold: 0.25 }).observe($('.stage'));

/* ---------- voice sample: recorded ElevenLabs voices ---------- */
const CONV = [
  ['Caller', 'My furnace quit overnight. Can someone come out today?'],
  ['AI receptionist', 'Oh no, sorry to hear that. I can get a tech out to you between one and three today. Does that work?'],
  ['Caller', 'Yes, please. That would be great.'],
  ['AI receptionist', "Perfect, you're booked. What's the address?"],
  ['Caller', 'Two fourteen Maple Street.'],
  ['AI receptionist', "Got it. I'm texting you the confirmation right now. We'll see you this afternoon."]
];
const wave = $('#wave');
for (let i = 0; i < 30; i++) {
  const s = document.createElement('span');
  s.style.setProperty('--k', (0.6 + 1.6 * Math.abs(Math.sin(i * 0.5) * Math.cos(i * 0.19))).toFixed(2));
  wave.appendChild(s);
}
let clips = null, analyser = null, buf = null, playing = false, fake = false, waiters = [];
const hooked = new WeakSet();
function hook(el) {
  const a = audio(); if (!a) return false;
  try {
    if (!analyser) { analyser = a.createAnalyser(); analyser.fftSize = 256; analyser.connect(a.destination); buf = new Uint8Array(analyser.fftSize); }
    if (!hooked.has(el)) { a.createMediaElementSource(el).connect(analyser); hooked.add(el); }
    return true;
  } catch (e) { return false; }
}
function meter() {
  let v = 0;
  if (live.convo) {
    try { v = Math.max(live.convo.getOutputVolume() || 0, (live.convo.getInputVolume() || 0) * 0.6); } catch (e) {}
  } else if (playing) {
    if (fake || !analyser) v = 0.35 + 0.3 * Math.sin(performance.now() / 90);
    else { analyser.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const x = (buf[i] - 128) / 128; s += x * x; } v = Math.min(1, Math.sqrt(s / buf.length) * 3.4); }
  }
  setVol(Math.min(1, v));
  if (live.convo || playing) requestAnimationFrame(meter); else setVol(0);
}
function show(who, text, ai) { $('#who').textContent = who; $('#who').style.color = ai ? 'var(--pink)' : 'var(--bone)'; $('#text').textContent = text; wave.classList.toggle('ai', !!ai); }
function stopAll() {
  run++; playing = false;
  ringRun++;
  [...(clips || []), ...(ringClips || []), ...Object.values(named).filter(Boolean)].forEach((c) => { try { c.pause(); } catch (e) {} });
  waiters.splice(0).forEach((r) => r());
}
async function playSample() {
  stopAll();
  const mine = run;
  if (!clips) clips = CONV.map((_, i) => { const a = new Audio(`/audio/line${i + 1}.mp3`); a.preload = 'auto'; return a; });
  for (let i = 0; i < CONV.length; i++) {
    if (mine !== run) return;
    const el = clips[i], ai = i % 2 === 1;
    show(CONV[i][0], CONV[i][1], ai);
    fake = !hook(el); playing = true; meter();
    try {
      el.currentTime = 0;
      await el.play();
      await new Promise((res) => { waiters.push(res); el.addEventListener('ended', res, { once: true }); });
    } catch (e) { await sleep(2400); }
    if (mine !== run) return;
    playing = false;
    await sleep(260);
  }
}
$('#replay').addEventListener('click', () => { if (live.state === 'idle') playSample(); });

/* ---------- chatbot: text it like a customer ---------- */
const msgs = $('#msgs'), quick = $('#quick');
let chat = null;
function bubble(text, me) {
  const b = document.createElement('div');
  b.className = 'bub' + (me ? ' me' : ''); b.textContent = text;
  msgs.appendChild(b); msgs.scrollTop = msgs.scrollHeight;
  return b;
}
async function bot(text, mine) {
  const d = document.createElement('div');
  d.className = 'bub'; d.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
  msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
  await sleep(650 + Math.min(900, text.length * 14));
  if (mine !== run) { d.remove(); return; }
  d.textContent = text; msgs.scrollTop = msgs.scrollHeight;
}
function chips(list) {
  quick.innerHTML = '';
  list.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => said(t)); quick.appendChild(b); });
}
const START = ['Do you take walk-ins?', 'What are your hours?', 'Book a cleaning', 'Do you take my insurance?'];
function answer(t) {
  const s = t.toLowerCase(), c = chat;
  if (c.step === 'day') { c.day = t; c.step = 'time'; chips(['Morning', 'Afternoon']); return `${t} works. Morning or afternoon?`; }
  if (c.step === 'time') { c.time = t; c.step = 'name'; chips([]); return 'Got it. What name should I put it under?'; }
  if (c.step === 'name') { c.step = ''; chips(START); return `Thanks, ${t}. You're down for ${c.day}, ${c.time.toLowerCase()}. I just texted you the details.`; }
  if (c.step === 'phone') { c.step = ''; chips(START); return 'Perfect. Someone from the front desk will text you shortly.'; }
  if (/book|appointment|cleaning|schedule|come in|yes|sure|ok/.test(s)) { c.step = 'day'; chips(['Tomorrow', 'Thursday', 'Next week']); return 'Happy to. What day works for you?'; }
  if (/walk/.test(s)) { chips(['Yes, hold a spot', 'What are your hours?']); return 'We do, until 4 pm on weekdays. Want me to hold a spot so you are not waiting?'; }
  if (/hour|open|close|when/.test(s)) { chips(['Book a cleaning', 'Do you take walk-ins?']); return 'Monday to Friday, 8 to 5, and Saturday mornings. Want me to book you in?'; }
  if (/insur|price|cost|how much|pay/.test(s)) { c.step = 'phone'; chips([]); return 'That depends on your plan, so I will have the front desk check and text you. What is the best number?'; }
  if (/hi|hello|hey/.test(s)) { chips(START); return 'Hi there! What can I help you with today?'; }
  c.step = 'phone'; chips([]);
  return 'Good question. I will pass that to the front desk so you get an exact answer. What is the best number to text you?';
}
async function said(t) {
  if (!t.trim() || !chat || chat.busy) return;
  const mine = run;
  chat.busy = true; bubble(t.trim(), true); tick();
  await sleep(250);
  await bot(answer(t.trim()), mine);
  if (chat) chat.busy = false;
}
function startChat() {
  const mine = run;
  chat = { step: '', busy: true }; msgs.innerHTML = ''; chips([]);
  bot(`Hi! This is the assistant for ${bizName() || 'Lakeview Dental'}. Ask me anything, or tap a question below.`, mine).then(() => { if (mine === run) { chat.busy = false; chips(START); } });
}
$('#send').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#msg'); const v = i.value; i.value = ''; said(v); });

/* ---------- CRM: a cursor drags jobs across the board ---------- */
const board = $('#board'), mouse = $('#mouse');
let kards = null;
function layout(cols) {
  cols.forEach((col, c) => {
    $('#c' + c).textContent = '(' + col.length + ')';
    col.forEach((k, r) => { k.el.style.left = `calc(${c * 33.33}% + 4px)`; k.el.style.top = 30 + r * 40 + 'px'; k.el.classList.toggle('won', c === 2); });
  });
}
function hover(k) { mouse.style.left = k.el.offsetLeft + k.el.offsetWidth * 0.55 + 'px'; mouse.style.top = k.el.offsetTop + 14 + 'px'; }
function slot(c, r) { return { left: (board.clientWidth * c) / 3 + 4, top: 30 + r * 40 }; }
async function playBoard() {
  const mine = run;
  if (!kards) kards = ['Move-out clean', 'Consultation', 'Furnace repair', 'Deep clean'].map((t) => { const el = document.createElement('div'); el.className = 'kard'; el.textContent = t; board.appendChild(el); return { el }; });
  while (mine === run) {
    const cols = [[kards[0], kards[1]], [kards[2]], [kards[3]]];
    layout(cols); mouse.style.left = '70%'; mouse.style.top = '120px';
    await sleep(900);
    for (const [from, to] of [[0, 1], [1, 2], [0, 1], [1, 2]]) {
      if (mine !== run) return;
      const k = cols[from][0];
      hover(k); await sleep(850); if (mine !== run) return;
      k.el.classList.add('held'); await sleep(260);
      const p = slot(to, cols[to].length);
      k.el.style.left = p.left + 'px'; k.el.style.top = p.top + 'px';
      mouse.style.left = p.left + k.el.offsetWidth * 0.55 + 'px'; mouse.style.top = p.top + 14 + 'px';
      await sleep(820); if (mine !== run) return;
      k.el.classList.remove('held');
      cols[from].shift(); cols[to].push(k); layout(cols);
      await sleep(700);
    }
    await sleep(1400);
  }
}

/* ---------- reviews: the ask goes out, the stars come in ---------- */
async function playReview() {
  const mine = run, card = $('#revCard'), stars = $$('#stars i');
  card.hidden = true; stars.forEach((s) => s.classList.remove('lit'));
  await sleep(1300); if (mine !== run) return;
  card.hidden = false; card.style.animation = 'rise .3s ease both';
  for (const s of stars) { await sleep(220); if (mine !== run) return; s.classList.add('lit'); }
}

/* ---------- live agent (ElevenLabs) ---------- */
const LABEL = { idle: 'Talk to it live', connecting: 'Connecting', listening: 'Hang up', speaking: 'Hang up' };
function setLive(state, note) {
  live.state = state === 'error' ? 'idle' : state;
  const on = live.state === 'listening' || live.state === 'speaking';
  $$('[data-live-btn]').forEach((b) => { b.textContent = LABEL[live.state]; b.disabled = live.state === 'connecting'; });
  const msg = state === 'error' ? note : state === 'connecting' ? 'Connecting. Allow the microphone if your browser asks.' : state === 'listening' ? 'Listening. Say hello.' : state === 'speaking' ? 'Speaking.' : '';
  $('#say').textContent = msg || LINES[0];
  $$('[data-live-note]').forEach((n) => { n.textContent = msg || 'Live talk uses your microphone. Your browser will ask first.'; });
  if (on) show(state === 'speaking' ? 'AI receptionist' : 'You', state === 'speaking' ? 'Speaking' : 'Listening', state === 'speaking');
  if (!on && !playing) setVol(0);
}
async function toggleLive() {
  if (live.convo) { const c = live.convo; live.convo = null; try { await c.endSession(); } catch (e) {} setLive('idle'); return; }
  if (live.state === 'connecting') return;
  stopAll(); audio(); setLive('connecting');
  try {
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    mic.getTracks().forEach((t) => t.stop());
    live.convo = await Conversation.startSession({
      agentId: AGENT_ID,
      connectionType: 'webrtc',
      ...(bizName() ? { overrides: { agent: { firstMessage: `Thanks for calling ${bizName()}! This is the front desk. How can I help you today?` } } } : {}),
      onConnect: () => setLive('listening'),
      onDisconnect: () => { live.convo = null; setLive('idle'); },
      onError: (m) => { live.convo = null; setLive('error', 'Could not connect: ' + m); },
      onModeChange: ({ mode }) => { if (live.convo) setLive(mode === 'speaking' ? 'speaking' : 'listening'); }
    });
    if (live.state === 'connecting') setLive('listening');
    meter();
  } catch (e) {
    live.convo = null;
    setLive('error', e && e.name === 'NotAllowedError' ? 'Microphone blocked. Allow it in your browser and try again.' : 'Could not start the call: ' + ((e && e.message) || e));
  }
}
$$('[data-live-btn]').forEach((b) => b.addEventListener('click', toggleLive));

/* ---------- calculator ---------- */
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const SL = [
  { id: 'missed', label: 'Calls you miss each week', min: 0, max: 60, step: 1, value: 12, fmt: (v) => String(v) },
  { id: 'value', label: 'What one job is worth', min: 50, max: 5000, step: 50, value: 350, fmt: money },
  { id: 'close', label: 'Callers who become customers', min: 5, max: 100, step: 5, value: 40, fmt: (v) => v + '%' }
];
function calc() {
  const [m, v, c] = SL.map((s) => Number($('#' + s.id).value));
  SL.forEach((s) => { $('#' + s.id + 'v').textContent = s.fmt(Number($('#' + s.id).value)); });
  $('#lost').textContent = money(m * v * (c / 100) * 4.33);
  $('#formula').textContent = `${m} missed calls x ${money(v)} x ${c}% x 4.33 weeks in a month`;
}
SL.forEach((s) => {
  const w = document.createElement('div');
  w.className = 'sl';
  w.innerHTML = `<div><label for="${s.id}">${s.label}</label><b id="${s.id}v"></b></div><input id="${s.id}" type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.value}">`;
  $('#sliders').appendChild(w);
  $('input', w).addEventListener('input', calc);
});
calc();

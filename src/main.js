import { Conversation } from '@elevenlabs/client';

const AGENT_ID = 'agent_8001ma04yn0yfz2banefrtcx3adm';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- the bell ---------- */
const G = (rot) => `conic-gradient(from ${rot}deg, #0B0B0D, #F5F0E6 12%, #FF4FD8 24%, #0B0B0D 38%, #FFB23E 52%, #F5F0E6 62%, #B9A7FF 76%, #0B0B0D 90%, #0B0B0D)`;
const RAW = (() => {
  const N = 21, H = 176, R = 190, out = [{ d: 470, z: 0, rot: 0, g: 0 }];
  for (let i = 0; i < N; i++) out.push({ d: 2 * R * Math.sqrt(1 - (i / N) ** 2), z: 8 + (i * H) / N, rot: i * 17, g: Math.floor(i / 3) });
  for (let k = 0; k < 5; k++) out.push({ d: 40, z: H + 8 + k * 7, rot: 200 + k * 30, g: 6 });
  out.push({ d: 60, z: H + 44, rot: 90, g: 6 });
  return out;
})();
function build(host) {
  return RAW.map((s, i) => {
    const el = document.createElement('div');
    el.className = 'slice';
    el.style.cssText = `width:${s.d}px;height:${s.d}px;margin:${-s.d / 2}px 0 0 ${-s.d / 2}px;background:${G(s.rot)};transform:translateZ(${s.z}px);animation-delay:${i * 12}ms`;
    host.appendChild(el);
    return el;
  });
}
const heroSlices = build($('#bell'));
const partSlices = build($('#parts'));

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
const LINES = ['It answers back.', 'Thanks for calling. How can I help?', 'I can get you in Thursday at 2:15.', 'You are booked. Confirmation is on its way.', 'That was a recording. Now talk to the real one.'];
let rings = 0;
function ring() {
  ding();
  heroSlices.forEach((el) => { el.classList.remove('rung'); void el.offsetWidth; el.classList.add('rung'); });
  if (live.state === 'idle') {
    rings = rings >= 4 ? 1 : rings + 1;
    $('#say').textContent = LINES[rings];
    $('#ringBtn').textContent = rings >= 4 ? 'Ring again' : 'Ring again';
  }
}
$('#hit').addEventListener('click', ring);
$('#ringBtn').addEventListener('click', ring);
const hero = $('#hero'), tilt = $('#tilt');
let raf = 0, tx = 0, ty = 0;
hero.addEventListener('pointerdown', audio);
hero.addEventListener('pointermove', (e) => {
  const r = hero.getBoundingClientRect();
  ty = ((e.clientX - r.left) / r.width - 0.5) * 26; tx = ((e.clientY - r.top) / r.height - 0.5) * -16;
  if (raf) return;
  raf = requestAnimationFrame(() => { raf = 0; tilt.style.transform = `rotateX(${64 + tx}deg) rotateY(${ty}deg)`; });
});

/* ---------- services ---------- */
const TABS = [
  ['Websites', 'Business, e-commerce and landing pages, built to convert.'],
  ['AI receptionist', 'Answers every call, books the job and logs the caller.'],
  ['AI chatbot', 'Answers questions on your site and captures the lead.'],
  ['CRM', 'Every lead, call and booking in one place, kept tidy for you.'],
  ['Review automation', 'Asks for the review after every job, automatically.'],
  ['Ads management', 'Google and Meta campaigns with tracking set up properly.'],
  ['Local SEO', 'Show up when people nearby search for what you do.']
];
const tabsEl = $('#tabs'), panel = $('#panel');
let tab = -1;
TABS.forEach(([label], k) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'tab'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = `<span class="cap">0${k + 1}</span>`; b.append(label);
  b.addEventListener('click', () => pick(k === tab ? -1 : k));
  tabsEl.appendChild(b);
});
function pick(k) {
  tick(); tab = k; stopSample();
  tabsEl.classList.toggle('picked', k >= 0);
  $$('.tab', tabsEl).forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
  partSlices.forEach((el, i) => { el.style.opacity = k < 0 || RAW[i].g === k ? 1 : 0.16; });
  panel.hidden = k < 0;
  if (k < 0) return;
  $('#desc').textContent = TABS[k][1];
  $$('.sample', panel).forEach((s) => { s.hidden = Number(s.dataset.s) !== k; });
  if (k === 1 && live.state === 'idle') playSample();
}
new IntersectionObserver((es, io) => {
  if (!es.some((e) => e.isIntersecting)) return;
  partSlices.forEach((el, i) => { el.style.transform = `translateZ(${RAW[i].z + RAW[i].g * 48}px)`; });
  io.disconnect();
}, { threshold: 0.3 }).observe($('#services'));

/* ---------- sample call (device voice) ---------- */
const CONV = [['Caller', 'My furnace quit overnight. Can someone come out today?'], ['AI receptionist', 'Sorry to hear that. I can get a tech to you between 1 and 3. Does that work?'], ['Caller', 'Yes, please.'], ['AI receptionist', 'You are booked. What is the address?'], ['Caller', '214 Maple Street.'], ['AI receptionist', 'Got it. A confirmation text is on its way.']];
const wave = $('#wave');
for (let i = 0; i < 30; i++) {
  const s = document.createElement('span');
  s.style.height = 28 + Math.round(72 * Math.abs(Math.sin(i * 0.5) * Math.cos(i * 0.19))) + '%';
  s.style.animationDuration = (0.6 + ((i * 7) % 5) * 0.1).toFixed(2) + 's';
  s.style.animationDelay = '-' + (((i * 13) % 10) / 10).toFixed(1) + 's';
  wave.appendChild(s);
}
let run = 0, wait = 0;
function show(who, text, ai) { $('#who').textContent = who; $('#who').style.color = ai ? 'var(--pink)' : 'var(--bone)'; $('#text').textContent = text; wave.classList.toggle('ai', !!ai); }
function stopSample() {
  run++; clearTimeout(wait);
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
  wave.classList.remove('on');
}
function playSample() {
  stopSample();
  const mine = run;
  const say = (i) => {
    if (mine !== run) return;
    if (i >= CONV.length) { wave.classList.remove('on'); return; }
    const ai = i % 2 === 1;
    show(CONV[i][0], CONV[i][1], ai); wave.classList.add('on');
    const next = () => { clearTimeout(wait); if (mine === run) wait = setTimeout(() => say(i + 1), 350); };
    let spoke = false;
    try {
      const ss = window.speechSynthesis;
      if (ss && window.SpeechSynthesisUtterance) {
        const u = new SpeechSynthesisUtterance(CONV[i][1]);
        const vs = ss.getVoices().filter((v) => /^en/i.test(v.lang));
        const choose = (re, k) => vs.find((v) => re.test(v.name)) || vs[k] || vs[0];
        const v = ai ? choose(/Samantha|Jenny|Aria|Zira|Google US English/i, 0) : choose(/Daniel|Aaron|Alex|Guy|David|Male/i, 1);
        if (v) u.voice = v;
        u.pitch = ai ? 1.1 : 0.9; u.rate = 1.03; u.onend = next; u.onerror = next;
        ss.speak(u); spoke = true; wait = setTimeout(next, 9000);
      }
    } catch (e) {}
    if (!spoke) wait = setTimeout(() => say(i + 1), 2600);
  };
  say(0);
}
$('#replay').addEventListener('click', () => { if (live.state === 'idle') playSample(); });

/* ---------- live agent (ElevenLabs) ---------- */
const live = { state: 'idle', convo: null };
const LABEL = { idle: 'Talk to it live', connecting: 'Connecting', listening: 'Hang up', speaking: 'Hang up' };
function setLive(state, note) {
  live.state = state === 'error' ? 'idle' : state;
  const on = live.state === 'listening' || live.state === 'speaking';
  $$('[data-live-btn]').forEach((b) => { b.textContent = LABEL[live.state]; b.disabled = live.state === 'connecting'; });
  const msg = state === 'error' ? note : state === 'connecting' ? 'Connecting. Allow the microphone if your browser asks.' : state === 'listening' ? 'Listening. Say hello.' : state === 'speaking' ? 'Speaking.' : '';
  $('#say').textContent = msg || (state === 'idle' ? LINES[0] : '');
  $$('[data-live-note]').forEach((n) => { n.textContent = msg || 'Live talk uses your microphone. Your browser will ask first.'; });
  wave.classList.toggle('live', on); wave.classList.toggle('ai', state === 'speaking');
  if (on) show(state === 'speaking' ? 'AI receptionist' : 'You', state === 'speaking' ? 'Speaking' : 'Listening', state === 'speaking');
  if (!on) document.documentElement.style.setProperty('--vol', 0);
}
function meter() {
  if (!live.convo) return;
  let v = 0;
  try { v = Math.max(live.convo.getOutputVolume() || 0, (live.convo.getInputVolume() || 0) * 0.6); } catch (e) {}
  document.documentElement.style.setProperty('--vol', Math.min(1, v).toFixed(3));
  requestAnimationFrame(meter);
}
async function toggleLive() {
  if (live.convo) { try { await live.convo.endSession(); } catch (e) {} live.convo = null; setLive('idle'); return; }
  if (live.state === 'connecting') return;
  stopSample(); audio(); setLive('connecting');
  try {
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    mic.getTracks().forEach((t) => t.stop());
    live.convo = await Conversation.startSession({
      agentId: AGENT_ID,
      connectionType: 'webrtc',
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

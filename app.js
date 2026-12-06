/* Vem bor var? — djur och deras bon i gläntan.
   Tre djur väntar på marken och tre bon står i gläntan. Barnet drar varje djur till
   sitt bo: fågeln till boet, räven till grytet, ugglan till hålan, myrorna till stacken,
   biet till kupan, grodan till dammen. Fel bo ger ett vänligt nej och djuret går tillbaka.
   Tränar: omvärldskunskap (djurs hem) och ordförråd för bon — bo, gryt, håla, stack,
   kupa, damm. Lgr22: naturvetenskap och språk, ord för företeelser i naturen.
   Ingen förlust, ingen tidspress, ingen text att läsa (bilden och rösten bär). */
'use strict';

const cv = document.getElementById('c');
// Skolappar's snippet (kotten.js from skolappar.org): anonymous counts of rounds for class mode
const report = (name, value) => window.skolappar?.event(name, value);
const ctx = cv.getContext('2d');

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky1: '#bfe3ef', sky2: '#e6f3e4', grass: '#a8cf8e', grassD: '#8bbb74', moss: '#c8e2b0',
  pine: '#5f8f5b', pineD: '#47713f', trunk: '#9a7038', trunkD: '#75532a',
  wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616', sun: '#ffd75e',
  soil: '#a97f52', soilD: '#83603a', soilL: '#c39a6b',
  water: '#7cc0dd', waterD: '#4f97b6', dark: '#3b2f2a'
};

/* ---------------- paren: djur och deras bo ---------------- */
const PAR = [
  {
    djur: 'fagel', bo: 'bo', boNamn: 'boet',
    fraga: 'Var bor fågeln?', ratt: 'Fågeln bor i boet!', fel: 'Här bor inte fågeln. Prova igen!'
  },
  {
    djur: 'rav', bo: 'gryt', boNamn: 'grytet',
    fraga: 'Var bor räven?', ratt: 'Räven bor i grytet!', fel: 'Här bor inte räven. Prova igen!'
  },
  {
    djur: 'uggla', bo: 'hala', boNamn: 'hålan',
    fraga: 'Var bor ugglan?', ratt: 'Ugglan bor i hålan!', fel: 'Här bor inte ugglan. Prova igen!'
  },
  {
    djur: 'myra', bo: 'stack', boNamn: 'stacken',
    fraga: 'Var bor myrorna?', ratt: 'Myrorna bor i stacken!', fel: 'Här bor inte myrorna. Prova igen!'
  },
  {
    djur: 'bi', bo: 'kupa', boNamn: 'kupan',
    fraga: 'Var bor biet?', ratt: 'Biet bor i kupan!', fel: 'Här bor inte biet. Prova igen!'
  },
  {
    djur: 'groda', bo: 'damm', boNamn: 'dammen',
    fraga: 'Var bor grodan?', ratt: 'Grodan bor i dammen!', fel: 'Här bor inte grodan. Prova igen!'
  }
];

const ROST = {
  start: 'Vem bor var?',
  hjalp: 'Dra djuret till dess bo!',
  alla: 'Alla har hittat hem!',
  klar: 'Bra jobbat! Nu kan du alla bon.'
};

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1, T0 = performance.now();
const L = {};
const G = {
  screen: 'intro', runda: 0, hem: [], djur: [], flyg: [], t: 0, hits: [], conf: [],
  drag: null, until: 0, misses: 0, fest: -9, pulse: 0
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.top = H * 0.055;
  L.titleFs = clamp(Math.min(W * 0.036, H * 0.026), 13, 21);
  L.medY = H * (L.portrait ? 0.122 : 0.112);
  L.medR = clamp(Math.min(W, H) * 0.030, 13, 24);

  // bon: tre stycken i en rad
  const nH = Math.max(1, G.hem.length);
  L.homeS = clamp(Math.min((W * 0.90) / nH * 0.92, H * 0.24), 74, 230);
  L.homeY = H * (L.portrait ? 0.315 : 0.335);
  L.homeX = (i) => {
    const gap = W * 0.90 / nH;
    return W / 2 - (nH - 1) * gap / 2 + i * gap;
  };
  L.capFs = clamp(L.homeS * 0.105, 11, 18);
  L.capY = L.homeY + L.homeS * 0.60;

  // djuren: tre stycken på marken
  const nD = Math.max(1, G.djur.length);
  L.djurS = clamp(Math.min((W * 0.86) / nD * 0.86, H * 0.155), 56, 150);
  L.djurY = H * (L.portrait ? 0.80 : 0.795);
  L.djurX = (i) => {
    const gap = W * 0.86 / nD;
    return W / 2 - (nD - 1) * gap / 2 + i * gap;
  };
  L.groundY = L.djurY + L.djurS * 0.42;

  L.kW = clamp(Math.min(W * (L.portrait ? 0.13 : 0.14), H * 0.18), 60, 170);
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.06, 'sine', 0.026),
  lyft: () => tone(620, 0.07, 'triangle', 0.03),
  plats: () => { tone(784, 0.11, 'triangle', 0.045); tone(1046, 0.12, 'triangle', 0.035, 0.06); },
  fel: () => { tone(400, 0.12, 'sine', 0.03, 0, 300); tone(300, 0.13, 'sine', 0.022, 0.11, 230); },
  kvitter: () => { tone(1200, 0.06, 'sine', 0.024); tone(1600, 0.06, 'sine', 0.02, 0.07); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.1)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- tecknade djur (ruta -50..50, fötterna kring y=40) ---------------- */
const DJUR = {
  fagel() {
    // blåmes: blå hjässa, gul buk
    el(0, 12, 27, 22, '#7fb7d9');
    el(2, 20, 18, 13, '#f5d76e');
    el(-16, 6, 15, 16, '#6ea8cc');
    el(14, -10, 17, 16, '#8fc0dd');
    el(14, -20, 16, 10, '#5b9bc6');
    tri([28, -10], [42, -6], [28, -2], '#f0a33c');
    el(18, -13, 3.6, 4, COL.ink);
    el(19, -14, 1.2, 1.4, 'rgba(255,255,255,.85)');
    el(-6, 8, 12, 7, '#5b9bc6');
    ctx.strokeStyle = '#f0a33c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, 32); ctx.lineTo(-3, 40); ctx.moveTo(8, 32); ctx.lineTo(9, 40); ctx.stroke();
    tri([-16, 4], [-38, -8], [-24, 14], '#5b9bc6');
  },
  rav() {
    // sittande räv
    // a big bushy tail with a white tip, curling up behind the body
    ctx.beginPath();
    ctx.moveTo(-10, 34); ctx.quadraticCurveTo(-56, 34, -48, -4);
    ctx.quadraticCurveTo(-44, -22, -34, -20);
    ctx.quadraticCurveTo(-30, 8, -8, 14); ctx.closePath();
    ctx.fillStyle = '#e2803f'; ctx.fill();
    ctx.strokeStyle = '#c96b34'; ctx.lineWidth = 2; ctx.stroke();
    el(-41, -14, 9, 8, '#fbf3e6');
    el(0, 16, 22, 20, '#e2803f');
    el(6, 22, 13, 12, '#fbf3e6');
    el(4, -10, 20, 18, '#e8873f');
    tri([-12, -22], [-16, -42], [-1, -26], '#e8873f');
    tri([20, -22], [24, -42], [9, -26], '#e8873f');
    tri([-10, -24], [-12, -36], [-4, -26], '#3b2f2a');
    tri([18, -24], [20, -36], [12, -26], '#3b2f2a');
    el(9, -6, 10, 8, '#fbf3e6');
    el(4, -12, 3.4, 4, COL.ink); el(16, -12, 3.4, 4, COL.ink);
    el(11, -2, 4, 3, COL.dark);
    el(18, 24, 12, 9, '#fbf3e6');
    el(-4, 32, 9, 4, '#c96b34'); el(16, 32, 9, 4, '#c96b34');
  },
  uggla() {
    el(0, 8, 26, 30, '#a8835c');
    el(0, 18, 18, 18, '#c9a87c');
    tri([-24, -16], [-26, -40], [-6, -24], '#8d6a46');
    tri([24, -16], [26, -40], [6, -24], '#8d6a46');
    el(-9, -8, 11, 11, '#fbf3e6'); el(9, -8, 11, 11, '#fbf3e6');
    el(-9, -7, 5, 5.4, COL.ink); el(9, -7, 5, 5.4, COL.ink);
    el(-10.6, -9, 1.6, 1.8, '#fff'); el(7.4, -9, 1.6, 1.8, '#fff');
    tri([0, 0], [-5, 8], [5, 8], '#e8a33c');
    el(0, 14, 10, 12, '#dcc09a');
    ctx.strokeStyle = '#8d6a46'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-12, 8 + i * 6); ctx.lineTo(-4, 12 + i * 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, 8 + i * 6); ctx.lineTo(4, 12 + i * 6); ctx.stroke();
    }
    ctx.strokeStyle = '#e8a33c'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-7, 37); ctx.lineTo(-10, 43); ctx.moveTo(7, 37); ctx.lineTo(10, 43); ctx.stroke();
  },
  myra() {
    el(0, 6, 18, 15, '#4a3a34');
    el(-20, 0, 12, 11, '#4a3a34');
    el(-32, -2, 10, 9, '#3b2f2a');
    el(-3, 2, 8, 6, '#6b544a');
    el(-35, -5, 2.6, 3, '#fbf3e6');
    ctx.strokeStyle = '#3b2f2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    [[-10, 18], [-2, 19], [6, 18], [14, 16]].forEach(([x, y], i) => {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4 + i, y + 12); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(-34, -10); ctx.lineTo(-44, -22); ctx.moveTo(-32, -9); ctx.lineTo(-26, -24); ctx.stroke();
    el(-44, -23, 2.2, 2.2, '#3b2f2a');
  },
  bi() {
    // see-through wings with an edge, so they show on a light background
    ctx.strokeStyle = '#8fb8cc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(-8, -16, 15, 10, -0.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(200,232,246,.9)'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(8, -16, 13, 9, 0.4, 0, Math.PI * 2); ctx.fillStyle = 'rgba(200,232,246,.8)'; ctx.fill(); ctx.stroke();
    el(0, 6, 22, 17, '#f5d76e');
    ctx.fillStyle = '#3b2f2a';
    [-6, 4, 14].forEach(x => { rr(x - 2, 6 - 15, 4.4, 30, 2); ctx.fill(); });
    el(-20, 4, 10, 11, '#3b2f2a');
    el(-25, 2, 3.4, 3.8, '#fbf3e6');
    ctx.strokeStyle = '#3b2f2a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(-30, -18); ctx.stroke();
    el(-31, -19, 2.4, 2.4, '#3b2f2a');
    tri([20, 2], [32, 6], [20, 10], '#3b2f2a');
  },
  groda() {
    el(0, 16, 30, 20, '#7cb85f');
    el(0, 24, 20, 11, '#c8e39b');
    el(-18, -2, 12, 12, '#7cb85f');
    el(14, -4, 12, 12, '#7cb85f');
    el(-18, -4, 9, 9, '#fbf3e6');
    el(14, -6, 9, 9, '#fbf3e6');
    el(-18, -4, 4.4, 4.8, COL.ink);
    el(14, -6, 4.4, 4.8, COL.ink);
    ctx.strokeStyle = '#4e8a3e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 14, 13, 0.35, Math.PI - 0.35); ctx.stroke();
    el(-9, 20, 1.8, 1.8, '#4e8a3e'); el(9, 20, 1.8, 1.8, '#4e8a3e');
    ctx.strokeStyle = '#5f9c48'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-22, 26); ctx.quadraticCurveTo(-38, 30, -30, 38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, 26); ctx.quadraticCurveTo(38, 30, 30, 38); ctx.stroke();
    el(-22, 38, 8, 4, '#7cb85f'); el(22, 38, 8, 4, '#7cb85f');
  }
};

/* ---------------- tecknade bon (samma ruta, marken vid y=42) ---------------- */
const BO = {
  bo() {
    // kvist med fågelbo
    ctx.strokeStyle = COL.trunk; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-48, 36); ctx.quadraticCurveTo(-10, 30, 30, 22); ctx.stroke();
    ctx.strokeStyle = COL.trunkD; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-20, 33); ctx.lineTo(-4, 8); ctx.stroke();
    // boet
    el(0, 18, 34, 16, '#b58a52');
    el(0, 10, 31, 13, '#8d6636');
    el(0, 8, 26, 9, '#5c4023');
    el(-8, 6, 7, 4.4, '#dcecdf');
    el(9, 8, 7, 4.4, '#dcecdf');
    el(-8, 7, 3, 1.6, 'rgba(150,180,165,.9)');
    el(9, 9, 3, 1.6, 'rgba(150,180,165,.9)');
    ctx.strokeStyle = '#93683c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.95 + i * Math.PI * 0.10;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 22, 16 + Math.sin(a) * 9);
      ctx.lineTo(Math.cos(a) * 34, 20 + Math.sin(a) * 13);
      ctx.stroke();
    }
    // löv
    el(-30, -8, 12, 7, '#6ea94f'); el(-20, -18, 11, 6, '#7fbb5c');
  },
  gryt() {
    // jordhög med öppning
    ctx.beginPath();
    ctx.moveTo(-48, 42);
    ctx.quadraticCurveTo(-34, -6, 0, -10);
    ctx.quadraticCurveTo(34, -6, 48, 42);
    ctx.closePath(); ctx.fillStyle = COL.soil; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-44, 42);
    ctx.quadraticCurveTo(-26, 6, 6, 12);
    ctx.quadraticCurveTo(-4, 34, -44, 42);
    ctx.closePath(); ctx.fillStyle = COL.soilL; ctx.fill();
    // öppningen
    ctx.beginPath();
    ctx.moveTo(-20, 42);
    ctx.quadraticCurveTo(-20, 18, 0, 18);
    ctx.quadraticCurveTo(20, 18, 20, 42);
    ctx.closePath(); ctx.fillStyle = COL.dark; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13, 42);
    ctx.quadraticCurveTo(-13, 26, 0, 26);
    ctx.quadraticCurveTo(13, 26, 13, 42);
    ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
    // stenar och gräs
    el(-38, 34, 7, 5, '#b9b2a6'); el(36, 36, 8, 5, '#c4bdb0');
    el(26, 30, 5, 4, '#9c958c');
    ctx.strokeStyle = '#6fa650'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    [[-44, 42], [44, 42], [30, 42]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 12); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 10); ctx.stroke();
    });
  },
  hala() {
    // ihålig trädstam
    ctx.fillStyle = COL.trunk;
    rr(-30, -34, 60, 78, 8); ctx.fill();
    el(0, -34, 30, 9, '#c39a6b');
    el(0, -34, 22, 6, '#8d6636');
    ctx.strokeStyle = COL.trunkD; ctx.lineWidth = 3; ctx.lineCap = 'round';
    [-20, -8, 6, 20].forEach(x => {
      ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + (x < 0 ? 2 : -2), 40); ctx.stroke();
    });
    el(0, 8, 15, 19, '#3b2f2a');
    el(0, 4, 11, 14, 'rgba(0,0,0,.5)');
    // löv
    el(-32, -30, 13, 8, '#6ea94f'); el(34, -24, 12, 7, '#7fbb5c');
    el(-20, 42, 10, 3, '#8d6636'); el(22, 42, 10, 3, '#8d6636');
  },
  stack() {
    // myrstack
    ctx.beginPath();
    ctx.moveTo(-46, 42);
    ctx.quadraticCurveTo(-16, -36, 0, -38);
    ctx.quadraticCurveTo(16, -36, 46, 42);
    ctx.closePath(); ctx.fillStyle = '#a8763f'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-40, 42);
    ctx.quadraticCurveTo(-12, -22, 4, -24);
    ctx.quadraticCurveTo(-2, 0, -40, 42);
    ctx.closePath(); ctx.fillStyle = '#bd8a4d'; ctx.fill();
    // barrstrån
    ctx.strokeStyle = '#8a5c30'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    [[-30, 20, -38, 34], [20, 10, 30, 24], [-12, -12, -20, 4], [14, 28, 24, 40], [0, 6, -8, 22]].forEach(([a, b, c, d]) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
    });
    // öppning
    el(0, 26, 8, 9, '#5c3a1e');
    el(0, 27, 5, 6, '#3b2f2a');
    // myror på stacken
    ctx.fillStyle = '#3b2f2a';
    [[-20, 10], [16, 16], [6, -6], [-4, 34]].forEach(([x, y]) => {
      el(x, y, 3.4, 2.6, '#3b2f2a');
      el(x + 5, y, 2, 1.8, '#3b2f2a');
    });
    el(-46, 42, 8, 3, '#6fa650'); el(44, 42, 8, 3, '#6fa650');
  },
  kupa() {
    // stapelbar bikupa på en ställning
    ctx.fillStyle = COL.woodD;
    ctx.fillRect(-26, 34, 6, 10); ctx.fillRect(20, 34, 6, 10);
    ctx.fillRect(-34, 32, 68, 6);
    const rings = [[-32, 6, 64, 27], [-27, -14, 54, 22], [-21, -32, 42, 20]];
    rings.forEach(([x, y, w, h], i) => {
      rr(x, y, w, h, h * 0.42);
      ctx.fillStyle = i === 1 ? '#e8b552' : '#f0c463'; ctx.fill();
      ctx.lineWidth = 2.6; ctx.strokeStyle = '#b8843a'; ctx.stroke();
      rr(x + 5, y + 4, w - 10, h * 0.22, h * 0.12);
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
    });
    el(0, 18, 5, 4.4, '#6b4a20');
    el(0, 17, 3, 2.4, '#3b2f2a');
    // bin
    el(-40, -6, 3.4, 2.6, '#3b2f2a'); el(-40, -8, 3, 1.6, 'rgba(255,255,255,.7)');
    el(40, 6, 3.4, 2.6, '#3b2f2a'); el(40, 4, 3, 1.6, 'rgba(255,255,255,.7)');
  },
  damm() {
    // liten damm med näckrosor och vass
    el(0, 24, 46, 20, '#8fbf6f');
    el(0, 24, 41, 16, COL.water);
    el(0, 25, 34, 12, '#96d0e6');
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, 20); ctx.quadraticCurveTo(-12, 17, 0, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 30); ctx.quadraticCurveTo(20, 27, 32, 30); ctx.stroke();
    // näckrosor
    el(-18, 22, 9, 5, '#5fae4e');
    el(-18, 21, 3.4, 2.4, '#f5f0e0');
    el(16, 28, 8, 4.4, '#6fbe58');
    // vass
    ctx.strokeStyle = '#4e8a3e'; ctx.lineWidth = 3;
    [[-42, 20], [-36, 22], [40, 18]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x - 2, y - 22); ctx.stroke();
      el(x - 2, y - 24, 3, 7, '#8d6636');
    });
  }
};

function drawBo(namn, x, y, s) {
  const f = BO[namn];
  if (!f) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  try { f(); } catch (e) { window.__errs.push('bo ' + namn + ': ' + e.message); }
  ctx.restore();
}
function drawDjur(namn, x, y, s) {
  const f = DJUR[namn];
  if (!f) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  try { f(); } catch (e) { window.__errs.push('djur ' + namn + ': ' + e.message); }
  ctx.restore();
}

/* ---------------- bakgrund ---------------- */
function drawBg() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky1);
  g.addColorStop(0.55, COL.sky2);
  g.addColorStop(1, COL.moss);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // sol
  const sunR = Math.min(W, H) * 0.055;
  const sunX = Math.max(W * 0.10, 84 + sunR);
  el(sunX, H * 0.075, sunR, sunR, 'rgba(255,231,150,.85)');
  el(sunX, H * 0.075, sunR * 0.7, sunR * 0.7, COL.sun);

  // moln
  el(W * 0.72, H * 0.10, W * 0.055, H * 0.026, 'rgba(255,255,255,.72)');
  el(W * 0.78, H * 0.09, W * 0.040, H * 0.022, 'rgba(255,255,255,.66)');

  // skogsbryn
  const py = H * 0.50;
  const tr = Math.min(W, H) * 0.062;
  [[W * 0.04, 1.0], [W * 0.13, 0.78], [W * 0.24, 0.62], [W * 0.78, 0.66], [W * 0.88, 0.82], [W * 0.97, 0.95]].forEach(([x, k], i) => {
    const r = tr * k;
    ctx.fillStyle = COL.trunk;
    ctx.fillRect(x - r * 0.10, py - r * 0.1, r * 0.2, r * 0.6);
    for (let j = 0; j < 3; j++) {
      tri([x - r * (1 - j * 0.22), py - r * (0.15 + j * 0.42)],
        [x + r * (1 - j * 0.22), py - r * (0.15 + j * 0.42)],
        [x, py - r * (1.28 - j * 0.05)], (i + j) % 2 ? COL.pine : COL.pineD);
    }
  });

  // ängen där bon står
  ctx.fillStyle = '#b7dc9a';
  ctx.beginPath();
  ctx.moveTo(-10, H * 0.455);
  ctx.quadraticCurveTo(W * 0.5, H * 0.435, W + 10, H * 0.455);
  ctx.lineTo(W + 10, H); ctx.lineTo(-10, H); ctx.closePath(); ctx.fill();

  // marken där djuren väntar
  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(-10, H * 0.70);
  ctx.quadraticCurveTo(W * 0.5, H * 0.675, W + 10, H * 0.70);
  ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COL.grassD;
  ctx.fillRect(-10, H * 0.925, W + 20, H * 0.08);

  // grästuvor
  ctx.strokeStyle = 'rgba(70,120,55,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const x = W * (0.03 + i * 0.104), y = H * 0.86 + (i % 3) * 5;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 10);
    ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 8);
    ctx.stroke();
  }
}

/* ---------------- Kotten ---------------- */
function drawKotten(x, feet, size, wave) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.26, size * 0.055, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet, size, { wave: !!wave });
  ctx.restore();
}

function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  if (typ === 'play') {
    tri([cx - r * 0.24, cy - r * 0.36], [cx - r * 0.24, cy + r * 0.36], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0.6, Math.PI * 2 - 0.35); ctx.stroke();
    const a = Math.PI * 2 - 0.5;
    tri([cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42 - r * 0.02],
      [cx + Math.cos(a) * r * 0.10, cy + Math.sin(a) * r * 0.20 - r * 0.30],
      [cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.52], '#fffaf3');
  }
  return { id: typ === 'play' ? 'start' : 'igen', x: cx, y: cy, r: r * p + 10 };
}

/* ---------------- hem och djur på spelplan ---------------- */
function drawMedaljer() {
  const n = G.djur.length;
  if (!n) return;
  const gap = L.medR * 2.6;
  const x0 = W / 2 - (n - 1) * gap / 2;
  G.djur.forEach((p, i) => {
    const x = x0 + i * gap, y = L.medY;
    el(x, y, L.medR, L.medR, p.klar ? '#fffaf3' : 'rgba(255,255,255,.45)');
    ctx.beginPath(); ctx.arc(x, y, L.medR, 0, Math.PI * 2);
    ctx.lineWidth = p.klar ? 2.5 : 2;
    ctx.strokeStyle = p.klar ? COL.woodD : 'rgba(120,110,95,.35)';
    if (!p.klar) ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (p.klar) {
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, L.medR - 1, 0, Math.PI * 2); ctx.clip();
      drawDjur(p.djur, x, y, L.medR * 1.9);
      ctx.restore();
    } else {
      text('?', x, y + 1, L.medR * 1.1, 'rgba(120,110,95,.45)', 'center');
    }
  });
}

function drawHem() {
  G.hem.forEach((p, i) => {
    const x = L.homeX(i), y = L.homeY, s = L.homeS;
    const hot = G.drag && G.drag.over === i;
    const done = p.klar;

    // mjuk platta under boet
    el(x, y + s * 0.44, s * 0.55, s * 0.14, 'rgba(70,110,55,.16)');

    ctx.save();
    ctx.shadowColor = 'rgba(60,50,40,.22)';
    ctx.shadowBlur = hot ? 26 : done ? 18 : 8;
    ctx.shadowOffsetY = hot ? 10 : 4;
    el(x, y + s * 0.02, s * (hot ? 0.47 : 0.44), s * (hot ? 0.47 : 0.44), 'rgba(255,253,247,.92)');
    ctx.restore();

    drawBo(p.bo, x, y - s * 0.02, s * 0.92);

    if (done) {
      // en stjärna + djuret som tittar fram
      const pr = 1 + 0.06 * Math.sin(G.t * 4 + i);
      el(x + s * 0.32, y - s * 0.30, s * 0.13 * pr, s * 0.13 * pr, COL.star);
      starPath(x + s * 0.32, y - s * 0.305, s * 0.09 * pr);
      ctx.fillStyle = '#fff6d8'; ctx.fill();
    }

    const capFs = fitFont(p.boNamn, L.capFs, s * 0.9, 10);
    text(p.boNamn, x, L.capY, capFs, done ? COL.mintD : COL.dim, 'center');

    G.hits.push({ id: 'hem:' + i, x: x, y: y, w: s * 0.96, h: s * 1.02 });
  });
}

function drawVantan() {
  G.djur.forEach((p, i) => {
    if (p.klar) return;
    if (G.drag && G.drag.i === i) return;
    const x = L.djurX(i), y = L.djurY;
    const bob = Math.sin(G.t * 2 + i * 1.7) * L.djurS * 0.025;
    el(x, y + L.djurS * 0.40, L.djurS * 0.30, L.djurS * 0.055, 'rgba(60,80,50,.20)');
    drawDjur(p.djur, x, y + bob, L.djurS);
    G.hits.push({ id: 'djur:' + i, x: x, y: y + L.djurS * 0.06, w: L.djurS * 1.16, h: L.djurS * 1.24 });
  });
}

function drawDrag() {
  const d = G.drag;
  if (!d) return;
  const p = G.djur[d.i];
  ctx.save();
  el(d.x, d.y + L.djurS * 0.40, L.djurS * 0.30, L.djurS * 0.055, 'rgba(60,80,50,.20)');
  drawDjur(p.djur, d.x, d.y, L.djurS * 1.06);
  ctx.restore();
}

function drawFlyg() {
  G.flyg.forEach(f => {
    const k = clamp((G.t - f.t0) / 0.42, 0, 1);
    const e = 1 - Math.pow(1 - k, 3);
    const x = f.x0 + (f.x1 - f.x0) * e;
    const y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * 40;
    const s = L.djurS * (1 - 0.62 * e);
    ctx.save();
    ctx.globalAlpha = 1 - 0.35 * e;
    drawDjur(f.djur, x, y, s);
    ctx.restore();
    if (k >= 1 && !f.pling) {
      f.pling = true;
      SND.kvitter();
      konfetti(f.x1, f.y1, 12);
    }
  });
  G.flyg = G.flyg.filter(f => G.t - f.t0 < 0.5);
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  drawBg();
  const titleFs = clamp(Math.min(W * 0.080, H * 0.072), 24, 46);
  const ty = H * (L.portrait ? 0.10 : 0.105);
  text('Vem bor var?', W / 2, ty, titleFs, COL.ink, 'center');
  text('Dra djuret till dess bo', W / 2, ty + titleFs * 0.95, clamp(titleFs * 0.36, 12, 18), COL.dim, 'center');

  // exempelkort: räven och grytet
  const cw = L.portrait ? Math.min(W * 0.62, H * 0.30) : Math.min(W * 0.30, H * 0.44);
  const ch = cw * 0.80;
  const cx = W / 2, cy = H * (L.portrait ? 0.40 : 0.44);
  ctx.save();
  ctx.shadowColor = 'rgba(60,50,40,.16)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  rr(cx - cw / 2, cy - ch / 2, cw, ch, cw * 0.09);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.restore();
  rr(cx - cw / 2, cy - ch / 2, cw, ch, cw * 0.09);
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();

  drawBo('gryt', cx + cw * 0.22, cy - ch * 0.02, cw * 0.44);
  drawDjur('rav', cx - cw * 0.22, cy + ch * 0.02, cw * 0.34);
  ctx.strokeStyle = COL.mintD; ctx.lineWidth = Math.max(3, cw * 0.012); ctx.lineCap = 'round';
  ctx.beginPath();
  const ax = cx - cw * 0.03, ay = cy - ch * 0.10;
  ctx.moveTo(ax - cw * 0.07, ay); ctx.lineTo(ax + cw * 0.07, ay);
  ctx.moveTo(ax + cw * 0.02, ay - cw * 0.035); ctx.lineTo(ax + cw * 0.07, ay);
  ctx.lineTo(ax + cw * 0.02, ay + cw * 0.035);
  ctx.stroke();
  text('gryt', cx + cw * 0.22, cy + ch * 0.40, clamp(cw * 0.10, 12, 20), COL.dim, 'center');

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.078 : 0.088), 34, 62);
  const by = L.portrait ? H * 0.755 : H * 0.795;
  G.hits.push(drawVidare(W / 2, by, r, 'play', COL.mint));
  text('Tryck för att börja', W / 2, by + r + clamp(H * 0.028, 12, 22), clamp(Math.min(W, H) * 0.026, 11, 17), COL.dim, 'center');

  if (L.portrait) drawKotten(W * 0.14, H * 0.985, L.kW * 1.05, true);
  else drawKotten(W * 0.10, H * 0.90, L.kW * 1.1, true);
}

function drawSpel() {
  drawBg();
  text('Vem bor var?', Math.max(W * 0.045, 84), L.top, L.titleFs, COL.dim, 'left');
  drawKotten(W - L.kW * 0.60, H * 0.028 + L.kW * 0.80, L.kW * 0.80, true);

  drawMedaljer();
  drawHem();
  drawVantan();
  drawDrag();
  drawFlyg();

  // liten hjälprad under bon
  if (!G.drag && G.djur.some(p => !p.klar)) {
    const fs = clamp(Math.min(W, H) * 0.026, 11, 17);
    text('Dra djuret till rätt bo', W / 2, L.capY + Math.max(26, H * 0.055), fs, 'rgba(90,105,70,.85)', 'center');
  }
}

function drawFest() {
  drawBg();
  const titleFs = clamp(Math.min(W * 0.072, H * 0.062), 20, 40);
  text('Alla har hittat hem!', W / 2, H * (L.portrait ? 0.075 : 0.08), titleFs, COL.ink, 'center');

  const cols = L.portrait ? 2 : 3;
  const rows = Math.ceil(PAR.length / cols);
  const availW = W * (L.portrait ? 0.86 : 0.72);
  const availH = H * (L.portrait ? 0.62 : 0.60);
  const cw = Math.min(availW / cols - 10, availH / rows - 10, 210);
  const ch = cw * 0.78;
  const gapX = 10, gapY = 10;
  const totalW = cols * cw + (cols - 1) * gapX;
  const totalH = rows * ch + (rows - 1) * gapY;
  const x0 = W / 2 - totalW / 2 + cw / 2;
  const y0 = H * (L.portrait ? 0.155 : 0.17) + ch / 2;

  PAR.forEach((p, i) => {
    const c = i % cols, rw = Math.floor(i / cols);
    const x = x0 + c * (cw + gapX), y = y0 + rw * (ch + gapY);
    const bob = Math.sin(G.t * 2 + i) * 2;
    rr(x - cw / 2, y - ch / 2 + bob, cw, ch, cw * 0.10);
    ctx.fillStyle = COL.paper; ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = G.fest === i ? COL.mintD : 'rgba(150,113,70,.32)';
    ctx.stroke();
    drawBo(p.bo, x + cw * 0.23, y + bob, cw * 0.40);
    drawDjur(p.djur, x - cw * 0.23, y + ch * 0.03 + bob, cw * 0.30);
    G.hits.push({ id: 'fest:' + i, x: x, y: y, w: cw, h: ch });
  });

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.068 : 0.078), 28, 54);
  const by = H - r - 26;
  G.hits.push(drawVidare(W * (L.portrait ? 0.5 : 0.86), by, r, 'igen', COL.coral));
  if (!L.portrait) drawKotten(W * 0.06, H * 0.985, L.kW * 0.9, true);
}

/* ---------------- spel ---------------- */
function start() {
  G.screen = 'spel';
  G.runda = 0;
  G.conf = []; G.fest = -9; G.until = 0;
  speak(ROST.start, true);
  nyrRunda();
}

function nyrRunda() {
  const start = G.runda * 3;
  const val = PAR.slice(start, start + 3);
  G.hem = shuffle(val.map(p => ({ ...p, klar: false })));
  G.djur = shuffle(val.map(p => ({ ...p, klar: false })));
  G.drag = null; G.flyg = []; G.misses = 0; G.until = 0;
  report('round_start');
  layout();
  const forsta = G.djur[Math.floor(Math.random() * G.djur.length)];
  setTimeout(() => { if (G.screen === 'spel') speak(ROST.hjalp); }, 900);
  setTimeout(() => { if (G.screen === 'spel') speak(forsta.fraga); }, 2300);
}

function konfetti(x, y, n) {
  for (let i = 0; i < n; i++) {
    G.conf.push({
      x: x + (Math.random() - 0.5) * W * 0.3, y: y + (Math.random() - 0.5) * H * 0.12,
      vy: -70 - Math.random() * 130, vx: (Math.random() - 0.5) * 110,
      a: Math.random() * 6, va: (Math.random() - 0.5) * 8, s: 7 + Math.random() * 9,
      col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 1.8
    });
  }
}

/* djuret släpps över ett bo: rätt bo = flyg in, fel = tillbaka */
function slapp(i, x, y) {
  const d = G.djur[i];
  if (!d || d.klar || G.until) return;
  let traff = -1;
  G.hem.forEach((h, k) => {
    const s = L.homeS;
    if (Math.abs(x - L.homeX(k)) <= s * 0.58 && Math.abs(y - L.homeY) <= s * 0.62) traff = k;
  });
  if (traff < 0) { SND.lyft(); return; }

  const h = G.hem[traff];
  if (h.bo !== d.bo) {
    G.misses++;
    if (!d.missed) { d.missed = true; report('hint'); }
    SND.fel();
    d.skaka = G.t;
    speak(d.fel, true);
    return;
  }

  d.klar = true; h.klar = true;
  const x0 = L.djurX(i), y0 = L.djurY;
  G.flyg.push({ djur: d.djur, x0: x0, y0: y0, x1: L.homeX(traff), y1: L.homeY - L.homeS * 0.02, t0: G.t });
  SND.plats();
  speak(d.ratt, true);
  G.fest = -9;

  const kvar = G.djur.filter(p => !p.klar).length;
  if (kvar === 0) {
    report('round_done', Math.round(G.djur.filter(p => !p.missed).length * 100 / G.djur.length));
    G.until = G.t + 3.2;
    SND.win();
    setTimeout(() => {
      if (G.screen !== 'spel') return;
      speak(G.runda < 1 ? ROST.alla : ROST.klar, true);
    }, 1500);
    for (let k = 0; k < 24; k++) konfetti(W / 2, H * 0.42, 1);
  }
}

function nastaRunda() {
  if (G.runda < 1) {
    G.runda++;
    G.screen = 'spel';
    nyrRunda();
  } else {
    G.screen = 'fest';
    G.fest = -9;
    SND.win();
    speak(ROST.klar, true);
    for (let i = 0; i < 30; i++) {
      G.conf.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
        vy: 60 + Math.random() * 90, vx: (Math.random() - 0.5) * 40,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 6, s: 7 + Math.random() * 10,
        col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 7
      });
    }
  }
}

function update(dt) {
  G.t = (performance.now() - T0) / 1000;
  if (G.screen === 'spel' && G.until && G.t > G.until) { G.until = 0; nastaRunda(); }
  for (const c of G.conf) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.a += c.va * dt; c.liv -= dt;
  }
  G.conf = G.conf.filter(c => c.liv > 0 && c.y < H + 40);
}

/* ---------------- pek ---------------- */
function hitAt(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (h.r != null) {
      if ((x - h.x) ** 2 + (y - h.y) ** 2 <= h.r * h.r) return h;
    } else if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2) return h;
  }
  return null;
}

function onDown(x, y) {
  audio();
  const h = hitAt(x, y);
  if (!h) return;
  const id = String(h.id);
  if (id === 'start' || id === 'igen') { SND.tryck(); start(); return; }
  if (id.indexOf('fest:') === 0) {
    const p = PAR[+id.split(':')[1]];
    if (p) { SND.tryck(); G.fest = +id.split(':')[1]; speak(p.ratt, true); }
    return;
  }
  if (id.indexOf('djur:') === 0) {
    const i = +id.split(':')[1];
    const d = G.djur[i];
    if (!d || d.klar || G.until) return;
    G.drag = { i: i, x: x, y: y, over: -1, sx: x, sy: y, moved: false };
    SND.lyft();
    speak(d.fraga);
    return;
  }
  if (id.indexOf('hem:') === 0) {
    const k = +id.split(':')[1];
    const p = G.hem[k];
    if (p) speak(p.boNamn);
  }
}

function onMove(x, y) {
  const d = G.drag;
  if (!d) return;
  d.x = x; d.y = y;
  if (Math.abs(x - d.sx) + Math.abs(y - d.sy) > 8) d.moved = true;
  d.over = -1;
  G.hem.forEach((h, k) => {
    const s = L.homeS;
    if (Math.abs(x - L.homeX(k)) <= s * 0.60 && Math.abs(y - L.homeY) <= s * 0.64) d.over = k;
  });
}

function onUp(x, y) {
  const d = G.drag;
  if (!d) return;
  G.drag = null;
  if (!d.moved) return;           // ett tryck utan drag: djuret står kvar och frågan hörs
  slapp(d.i, x, y);
  layout();
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointermove', (e) => {
  if (!G.drag) return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onMove(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointercancel', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    G.hits = [];
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();
    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.fillStyle = c.col;
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
T0 = performance.now();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__vb = {
  state() {
    return {
      screen: G.screen, runda: G.runda,
      hem: G.hem.map(h => ({ bo: h.bo, klar: h.klar })),
      djur: G.djur.map(d => ({ djur: d.djur, bo: d.bo, klar: d.klar })),
      kvar: G.djur.filter(d => !d.klar).length,
      misses: G.misses, until: G.until, hits: G.hits.length,
      errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  djurPos(djur) {
    const i = G.djur.findIndex(d => d.djur === djur);
    return i < 0 ? null : { i: i, x: L.djurX(i), y: L.djurY };
  },
  hemPos(bo) {
    const i = G.hem.findIndex(h => h.bo === bo);
    return i < 0 ? null : { i: i, x: L.homeX(i), y: L.homeY };
  },
  dragDjur(djur, bo) {
    const p = this.djurPos(djur), h = this.hemPos(bo);
    if (!p || !h) return null;
    onDown(p.x, p.y);
    onMove((p.x + h.x) / 2, (p.y + h.y) / 2);
    onMove(h.x, h.y);
    onUp(h.x, h.y);
    return this.state();
  },
  tap(x, y) { onDown(x, y); onUp(x, y); return this.state(); },
  skip() { G.until = G.t - 1; },
  pause() { G.pause = true; }
};
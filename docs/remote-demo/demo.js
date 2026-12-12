// Satcom Remote guest demo: everything here is simulated in the browser (no radio, no box, nothing transmitted).
"use strict";

/* ---------------- pages ---------------- */
let turnHid = 0;
const $ = id => document.getElementById(id);
function show(v) {
  for (const id of ["vLogin", "vHome", "vPower", "vIcom"]) $(id).classList.toggle("hide", id !== v);
  if (v === "vIcom") { fit(); icomOn = true; } else icomOn = false;
  if (v === "vPower") drawSocks();
  if (v === "vHome") homeInfo();
  try { history.replaceState(null, "", "#" + v.slice(1).toLowerCase()); } catch (e) {}
  window.scrollTo(0, 0);
}
function doLogin() {
  const c = $("lCall").value.trim().toUpperCase() || "GUEST";
  if ($("lPass").value.length < 1) { $("lMsg").className = "msg e"; $("lMsg").textContent = "Type any password (demo)"; return; }
  CALL = c.replace(/[^A-Z0-9\/-]/g, "").slice(0, 15) || "GUEST";
  $("hCall").textContent = CALL;
  try { sessionStorage.setItem("sr.call", CALL); } catch (e) {}
  show("vHome");
}
function logout() { try { sessionStorage.removeItem("sr.call"); } catch (e) {} audioStop(); show("vLogin"); }
function homeInfo() {
  const n = SOCK.filter(s => s.on).length;
  $("hPow").textContent = n + " of 4 sockets ON";
}
function dialog(title, text, buttons) {
  $("dT").textContent = title; $("dP").textContent = text;
  const b = $("dB"); b.innerHTML = "";
  for (const [lbl, cls, fn] of buttons) {
    const e = document.createElement("button"); e.textContent = lbl; e.className = cls;
    e.onclick = () => { $("dlg").classList.add("hide"); if (fn) fn(); };
    b.appendChild(e);
  }
  $("dlg").classList.remove("hide");
}
let CALL = "GUEST";

/* ---------------- POWER (4 sockets) ---------------- */
const SOCK = [
  { name: "Shack", note: "lights, PC, rotator", on: true, amp: false, since: Date.now() },
  { name: "Radio PSU", note: "13.8 V for the IC-7300", on: true, amp: false, since: Date.now() },
  { name: "HF amplifier", note: "amplifier: asks first", on: false, amp: true, since: 0 },
  { name: "QO-100 amplifier", note: "amplifier: asks first", on: false, amp: true, since: 0 },
];
let seqBusy = false, seqWait = -1;
function hhmm(t) { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
function drawSocks() {
  const box = $("socks"); box.innerHTML = "";
  SOCK.forEach((s, i) => {
    const r = document.createElement("div"); r.className = "sock";
    r.innerHTML = `<div class="lamp ${seqWait === i ? "wait" : s.on ? "on" : ""}"></div>
      <div class="nm"><b>${i + 1}. <span class="sn"></span><i title="rename">✎</i></b><span>${s.on ? "ON since " + hhmm(s.since) : "OFF"} · ${s.note}</span></div>`;
    r.querySelector(".sn").textContent = s.name;
    r.querySelector("i").onclick = () => { const n = prompt("Name for socket " + (i + 1), s.name); if (n && n.trim()) { s.name = n.trim().slice(0, 24); drawSocks(); } };
    const b = document.createElement("button");
    b.textContent = s.on ? "OFF" : "ON"; b.className = s.on ? "r" : "g"; b.disabled = seqBusy;
    b.onclick = () => sockTap(i);
    r.appendChild(b); box.appendChild(r);
  });
  const n = SOCK.filter(s => s.on).length;
  $("pCount").textContent = n + " / 4 ON"; $("pCount").className = "pill" + (n ? " on" : "");
  $("bAllOn").disabled = $("bAllOff").disabled = seqBusy;
}
function setSock(i, on) { SOCK[i].on = on; SOCK[i].since = Date.now(); if (i === 1 && !on) { tx(false); } drawSocks(); }
function sockTap(i) {
  const s = SOCK[i];
  if (s.on) {
    if (i === 1 && (SOCK[2].on || SOCK[3].on))
      return dialog("Radio socket OFF", "The amplifiers are ON. They switch OFF first, then the radio.", [["CANCEL", "o"], ["SWITCH OFF", "r", () => runSeq([[3, false], [2, false], [1, false]], "")]]);
    return setSock(i, false);
  }
  if (s.amp) {
    if (!SOCK[1].on) return dialog("Radio is OFF", "An amplifier only switches ON when the radio socket (2) is ON.", [["OK", "y"]]);
    return dialog("Switch ON " + s.name + "?", "Amplifiers never switch on by themselves. Check the antenna and the radio power before you go on.", [["CANCEL", "o"], ["SWITCH ON", "g", () => setSock(i, true)]]);
  }
  setSock(i, true);
}
function runSeq(steps, done) {
  steps = steps.filter(([i, on]) => SOCK[i].on !== on);
  if (!steps.length) { $("seq").textContent = done || ""; return; }
  seqBusy = true; let k = 0;
  const next = () => {
    if (k >= steps.length) { seqBusy = false; seqWait = -1; $("seq").textContent = done; drawSocks(); homeInfo(); return; }
    const [i, on] = steps[k++];
    seqWait = i; drawSocks();
    $("seq").textContent = `Socket ${i + 1} ${SOCK[i].name} ${on ? "ON" : "OFF"}...`;
    setTimeout(() => { seqWait = -1; setSock(i, on); setTimeout(next, on ? 1600 : 900); }, 700);
  };
  next();
}
function allOn() {
  dialog("ALL ON", "Sockets 1 and 2 switch on in order. Include the amplifiers (3, 4)?", [
    ["CANCEL", "o"],
    ["RADIO ONLY", "y", () => runSeq([[0, true], [1, true]], "Shack and radio ON")],
    ["WITH AMPS", "g", () => runSeq([[0, true], [1, true], [2, true], [3, true]], "All 4 ON")],
  ]);
}
function allOff() { runSeq([[3, false], [2, false], [1, false], [0, false]], "All OFF (amplifiers went first)"); }

/* ---------------- the simulated band ---------------- */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(a, b, c) { let h = (a * 374761393 + b * 668265263 + c * 2246822519) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function vnoise(x, id) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, id, 7) * (1 - u) + hash(i + 1, id, 7) * u; }

const BANDS = [
  { n: "160 m", lo: 1810e3, hi: 2000e3, cw: [1810e3, 1838e3], dig: [1838e3, 1843e3], ssb: [1843e3, 2000e3], ft8: 1840e3, f: 1900e3, md: "LSB", fl: -108, act: .6 },
  { n: "80 m", lo: 3500e3, hi: 3900e3, cw: [3500e3, 3570e3], dig: [3570e3, 3600e3], ssb: [3600e3, 3900e3], ft8: 3573e3, f: 3700e3, md: "LSB", fl: -110, act: .8 },
  { n: "40 m", lo: 7000e3, hi: 7200e3, cw: [7000e3, 7040e3], dig: [7040e3, 7060e3], ssb: [7060e3, 7200e3], ft8: 7074e3, f: 7150e3, md: "LSB", fl: -115, act: 1 },
  { n: "30 m", lo: 10100e3, hi: 10150e3, cw: [10100e3, 10130e3], dig: [10130e3, 10150e3], ssb: null, ft8: 10136e3, f: 10116e3, md: "CW", fl: -117, act: .8 },
  { n: "20 m", lo: 14000e3, hi: 14350e3, cw: [14000e3, 14070e3], dig: [14070e3, 14100e3], ssb: [14100e3, 14350e3], ft8: 14074e3, f: 14200e3, md: "USB", fl: -120, act: 1 },
  { n: "17 m", lo: 18068e3, hi: 18168e3, cw: [18068e3, 18095e3], dig: [18095e3, 18111e3], ssb: [18111e3, 18168e3], ft8: 18100e3, f: 18130e3, md: "USB", fl: -121, act: .7 },
  { n: "15 m", lo: 21000e3, hi: 21450e3, cw: [21000e3, 21070e3], dig: [21070e3, 21150e3], ssb: [21150e3, 21450e3], ft8: 21074e3, f: 21300e3, md: "USB", fl: -122, act: .8 },
  { n: "12 m", lo: 24890e3, hi: 24990e3, cw: [24890e3, 24915e3], dig: [24915e3, 24930e3], ssb: [24930e3, 24990e3], ft8: 24915e3, f: 24950e3, md: "USB", fl: -123, act: .5 },
  { n: "10 m", lo: 28000e3, hi: 29700e3, cw: [28000e3, 28070e3], dig: [28070e3, 28200e3], ssb: [28300e3, 29700e3], ft8: 28074e3, f: 28500e3, md: "USB", fl: -124, act: .7 },
  { n: "6 m", lo: 50000e3, hi: 54000e3, cw: [50000e3, 50100e3], dig: [50300e3, 50350e3], ssb: [50100e3, 50300e3], ft8: 50313e3, f: 50150e3, md: "USB", fl: -125, act: .4 },
];
const SPANS = [10e3, 25e3, 50e3, 100e3, 200e3, 500e3];
const CWTXT = ["CQ CQ CQ TEST", "TU 5NN 5NN", "RST 599 599 QTH", "QRZ QRZ", "GM OM TNX FER CALL", "CQ DX CQ DX", "73 TU EE", "VVV VVV"];
const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----." };
function morseBits(txt) {
  const b = [], ends = {};
  for (const w of txt.split(" ")) {
    for (const ch of w) { const m = MORSE[ch]; if (!m) continue; for (const s of m) { for (let k = 0; k < (s === "." ? 1 : 3); k++) b.push(1); b.push(0); } b.push(0, 0); ends[b.length - 1] = ch; }
    b.push(0, 0, 0, 0); ends[b.length - 1] = " ";
  }
  for (let k = 0; k < 14; k++) b.push(0);
  const u = Uint8Array.from(b); u.ends = ends; return u;
}
let sigId = 1;
function makeStations(bi) {
  const B = BANDS[bi], r = rng(1234 + bi * 77), S = [];
  const pick = (a, b) => a + (b - a) * r();
  const nCw = Math.round(Math.min(9, (B.cw[1] - B.cw[0]) / 5e3) * B.act) + 2;
  for (let i = 0; i < nCw; i++) {
    const wpm = Math.round(pick(14, 30));
    S.push({ id: sigId++, t: "cw", f: Math.round(pick(B.cw[0] + 1e3, B.cw[1] - 1e3) / 10) * 10, db: pick(-112, -72) - (r() < .4 ? 0 : 8), dot: 1.2 / wpm, bits: morseBits(CWTXT[Math.floor(r() * CWTXT.length)]), off: r() * 100 });
  }
  if (bi === 3) S.push({ id: sigId++, t: "cw", f: B.f, db: -84, dot: 1.2 / 20, bits: morseBits("CQ CQ TEST"), off: 0 });
  if (bi === 8) for (let i = 0; i < 3; i++) S.push({ id: sigId++, t: "cw", f: 28200e3 + 15e3 + i * 22e3, db: pick(-110, -95), dot: .07, bits: morseBits("VVV VVV TEST"), off: r() * 50 });
  if (B.dig && bi !== 9) {
    const rf = Math.round((B.dig[0] + (B.dig[1] - B.dig[0]) * .3) / 100) * 100 + 2295;
    S.push({ id: sigId++, t: "rtty", f: rf, db: -88, txt: "RYRYRYRY CQ CQ CQ DE DEMO2R DEMO2R DEMO2R PSE K   ", off: r() * 40, T: 70 });
  }
  const nFt = Math.round(16 * B.act);
  for (let i = 0; i < nFt; i++) S.push({ id: sigId++, t: "ft8", f: B.ft8 + Math.round(pick(250, 2850)), db: pick(-118, -92), par: r() < .5 ? 0 : 1, use: pick(.4, .9) });
  if (B.ssb) {
    const g = Math.max(1, Math.round(Math.min(9, (B.ssb[1] - B.ssb[0]) / 18e3) * B.act));
    const fs = [B.f];
    for (let i = 0; i < g; i++) fs.push(Math.round(pick(B.ssb[0] + 3e3, Math.min(B.ssb[1], B.ssb[0] + 400e3) - 3e3) / 1e3) * 1e3);
    fs.forEach((f, gi) => {
      const n = 2 + (r() < .4 ? 1 : 0), turns = [];
      let T = 0;
      for (let k = 0; k < n; k++) { const len = pick(14, 40); turns.push([T, T + len]); T += len + pick(1.5, 4); }
      for (let k = 0; k < n; k++) S.push({ id: sigId++, t: "ssb", f, sb: B.md === "LSB" ? -1 : 1, db: gi === 0 ? (k ? -94 : -80) : pick(-112, -66), T, on: turns[k], p0: pick(95, 210), off: gi * 17.3 });
    });
  }
  return S;
}
const STN = BANDS.map(() => null);
function stations(bi) { return STN[bi] || (STN[bi] = makeStations(bi)); }

// a station's state at time t: { a: amplitude 0..1 }
function cwKey(s, t) { const i = Math.floor((t + s.off) / s.dot) % s.bits.length; return s.bits[i]; }
function ssbEnv(s, t) {
  const u = (t + s.off) % s.T;
  if (u < s.on[0] || u > s.on[1]) return 0;
  const syl = vnoise((t + s.off) * 4.2, s.id), word = vnoise((t + s.off) * 0.9, s.id + 99);
  const e = Math.max(0, syl * 1.25 - 0.18) * (word > .22 ? 1 : .15);
  return Math.min(1, e);
}
function ft8On(s, t) {
  const cyc = Math.floor(t / 15), u = t - cyc * 15;
  if ((cyc & 1) !== s.par || u < .5 || u > 13.14) return -1;
  if (hash(cyc, s.id, 3) > s.use) return -1;
  return Math.floor(hash(cyc, s.id, Math.floor((u - .5) / .16)) * 8);
}

const RT_BD = 45.45, RT_CB = 7.5;
function rttyOn(s, t) { return ((t + s.off) % s.T) < s.T * .72; }
function rttyChar(s, t) { return Math.floor((t + s.off) * RT_BD / RT_CB); }
function rttyBit(s, t) {
  const u = (t + s.off) * RT_BD, ci = Math.floor(u / RT_CB), b = Math.floor(u - ci * RT_CB);
  if (b === 0) return 0; if (b >= 6) return 1;
  const code = s.txt.charCodeAt(ci % s.txt.length); return (code >> (b - 1)) & 1;
}

/* ---------------- radio state ---------------- */
const R = {
  bi: 2, f: 7150e3, md: "LSB", span: 200e3, wlo: 7000e3, step: 1000,
  fil: 1, agc: 1, tone: 0, nr: 15, vol: 40, mute: false, lock: false,
  rit: 0, xit: 0, pw: 5, mic: 30, eq: false, unit: "S", vox: false,
  tx: false, two: false, txT: 0, pop: null, tools: 0, toast: "", toastT: 0,
  swr: null, mem: {},
};
const FIL = { SSB: [1800, 2400, 3000], CW: [250, 500, 1200], AM: [3000, 6000, 9000] };
const AGCN = ["FAST", "MED", "SLOW"], TONEN = ["FLAT", "BASS", "TREBLE"], NRV = [0, 5, 10, 15];
const STEPS = [10, 100, 1000, 10000];
function filKind() { return R.md === "CW" ? "CW" : R.md === "AM" ? "AM" : "SSB"; }
function filHz() { return FIL[filKind()][R.fil]; }
function B() { return BANDS[R.bi]; }
function spanMax() { const w = B().hi - B().lo; return SPANS.find(s => s >= w) || 500e3; }
function rxF() { return R.f + R.rit; }
// the passband in RF: [lo, hi]
function passband(f) {
  const w = filHz();
  if (R.md === "USB") return [f + 200, f + 200 + w];
  if (R.md === "LSB") return [f - 200 - w, f - 200];
  if (R.md === "CW") return [f - w / 2, f + w / 2];
  return [f - w / 2, f + w / 2];
}
function toast(t) { R.toast = t; R.toastT = performance.now() + 2600; }
function fixWindow() {
  const sp = R.span, b = B();
  if (R.f < R.wlo || R.f > R.wlo + sp) R.wlo = Math.round((R.f - sp / 2) / 5e3) * 5e3;
  R.wlo = Math.max(Math.min(R.wlo, b.hi - sp), b.lo - (sp > b.hi - b.lo ? 0 : 0));
  if (sp >= b.hi - b.lo) R.wlo = b.lo;
}
function tune(f) {
  if (R.lock) { toast("LOCK is on"); return; }
  const b = B();
  R.f = Math.max(b.lo - 0, Math.min(b.hi, Math.round(f / 10) * 10));
  fixWindow();
}
function bandGo(i) {
  R.mem[R.bi] = { f: R.f, md: R.md, span: R.span };
  R.bi = i; const m = R.mem[i], b = BANDS[i];
  R.f = m ? m.f : b.f; R.md = m ? m.md : b.md;
  R.span = Math.min(m ? m.span : 200e3, spanMax());
  R.wlo = Math.max(b.lo, Math.min(b.hi - R.span, Math.round((R.f - R.span / 2) / 5e3) * 5e3)); fixWindow(); R.rit = R.xit = 0; wfClear();
  if (R.tx) tx(false);
}

/* ---------------- spectrum (475 points per sweep, like the IC-7300 over CI-V) ---------------- */
const NP = 475;
let nr = rng(99);
function expRand() { return -Math.log(1 - nr() * .999999); }
function sweep(t) {
  const lo = R.wlo, sp = R.span, ch = sp / NP, fl = B().fl, out = new Float32Array(NP);
  const nl = Math.pow(10, fl / 10);
  for (let i = 0; i < NP; i++) out[i] = nl * (expRand() + expRand() + expRand()) / 3;
  const add = (f, p) => { const x = Math.floor((f - lo) / ch); if (x >= 0 && x < NP) out[x] += p; };
  const sc = Math.min(1, ch / 400);
  if (SOCK[1].on) for (const s of stations(R.bi)) {
    if (s.f < lo - 4e3 || s.f > lo + sp + 4e3) continue;
    const p = Math.pow(10, s.db / 10);
    if (s.t === "cw") { if (cwKey(s, t)) add(s.f, p); }
    else if (s.t === "ft8") { const k = ft8On(s, t); if (k >= 0) add(s.f + k * 6.25, p * .9); }
    else if (s.t === "rtty") { if (rttyOn(s, t)) { add(s.f, p * .5); add(s.f - 170, p * .5); } }
    else if (s.t === "ssb") {
      const e = ssbEnv(s, t); if (e <= 0.01) continue;
      for (let b = 300; b < 2700; b += Math.min(ch, 150)) {
        const sh = Math.exp(-Math.pow((b - 700) / 500, 2)) + .5 * Math.exp(-Math.pow((b - 1700) / 500, 2)) + .08;
        add(s.f + s.sb * b, p * e * e * sh * sc * (.4 + .6 * vnoise(t * 9 + b / 300, s.id)) * Math.min(1, 150 / ch + 0.0) * (ch < 150 ? 1 : ch / 150) / 2.2);
      }
    }
  }
  if (R.tx) {           // own TX on the scope
    const ft = R.f + R.xit, e = R.two ? 1 : txEnv(t), p = Math.pow(10, (-28 + 10 * Math.log10(R.pw / 100)) / 10);
    if (D.cwtx) { if (cwKeyNow(t)) add(ft, p); }
    else if (R.ftx) add(ft + R.ftx, p);
    else if (R.two) { add(ft + R.sbSign() * 700, p); add(ft + R.sbSign() * 1900, p); }
    else for (let b = 300; b < 2700; b += Math.min(ch, 150)) add(ft + R.sbSign() * b, p * e * e * sc * (.5 + .5 * vnoise(t * 9 + b / 300, 5)) * (ch < 150 ? 1 : ch / 150) / 2.2);
  }
  for (let i = 0; i < NP; i++) out[i] = 10 * Math.log10(out[i]);
  return out;
}
R.sbSign = () => (R.md === "LSB" ? -1 : 1);
function txEnv(t) { return R.two ? 1 : Math.min(1, Math.max(0, vnoise(t * 4.5, 777) * 1.3 - .15) * (vnoise(t * .8, 778) > .25 ? 1 : .1)); }

// signal power in the RX passband (dBm) and the noise in it
function rxLevel(t) {
  const [a, b] = passband(rxF()), fl = B().fl;
  let noise = Math.pow(10, fl / 10) * Math.max(1, (b - a) / 400), sig = 0;
  if (!SOCK[1].on) return { sig: -140, noise: -140 };
  for (const s of stations(R.bi)) {
    if (s.f < a - 3e3 || s.f > b + 3e3) continue;
    const p = Math.pow(10, s.db / 10);
    if (s.t === "cw") { if (s.f >= a && s.f <= b && cwKey(s, t)) sig += p; }
    else if (s.t === "ft8") { const k = ft8On(s, t); if (k >= 0 && s.f >= a && s.f <= b) sig += p; }
    else if (s.t === "rtty") { if (rttyOn(s, t) && s.f - 170 >= a && s.f <= b) sig += p; }
    else { const e = ssbEnv(s, t); if (e <= 0) continue; const lo = s.sb > 0 ? s.f + 300 : s.f - 2700, hi = lo + 2400, ov = Math.max(0, Math.min(b, hi) - Math.max(a, lo)) / 2400; sig += p * e * e * ov * 2.2; }
  }
  return { sig: 10 * Math.log10(sig + noise), noise: 10 * Math.log10(noise) };
}

/* ---------------- audio (LISTEN) ---------------- */
let actx = null, proc = null, anal = null, listening = false;
const ph = new Map();
let agcG = 1, nzS = [0, 0, 0, 0, 0, 0, 0, 0], keyG = new Map();
function biq(type, f, sr) {
  const w = 2 * Math.PI * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * 0.707);
  let b0, b1, b2; const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  if (type === "lp") { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function audioStart() {
  if (listening) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    actx.resume();
    proc = actx.createScriptProcessor(2048, 0, 1);
    anal = actx.createAnalyser(); anal.fftSize = 4096; anal.smoothingTimeConstant = .6;
    proc.onaudioprocess = audioBlock;
    proc.connect(anal); anal.connect(actx.destination);
    listening = true;
  } catch (e) { toast("No sound in this browser"); }
}
function audioStop() { if (proc) { try { proc.disconnect(); anal.disconnect(); } catch (e) {} } proc = null; listening = false; }
function audioBlock(ev) {
  const out = ev.outputBuffer.getChannelData(0), N = out.length, sr = actx.sampleRate;
  const t0 = performance.now() / 1000;
  if (R.tx || R.mute || !SOCK[1].on) { out.fill(0); return; }
  const f = rxF(), [pa, pb] = passband(f), md = R.md;
  const toAudio = rf => md === "USB" ? rf - f : md === "LSB" ? f - rf : md === "CW" ? rf - f + 600 : Math.abs(rf - f);
  let alo, ahi;
  if (md === "CW") { alo = 600 - filHz() / 2; ahi = 600 + filHz() / 2; } else if (md === "AM") { alo = 80; ahi = filHz() / 2; } else { alo = 200; ahi = 200 + filHz(); }
  const comps = [];        // [amp, freqFn or freq, phaseKey, gateFn]
  const ref = -73;          // S9 -> amplitude 1
  for (const s of stations(R.bi)) {
    if (s.f < pa - 4e3 || s.f > pb + 4e3) continue;
    const A = Math.pow(10, (s.db - ref) / 20);
    if (s.t === "cw") { const af = toAudio(s.f); if (af > alo - 50 && af < ahi + 50) comps.push({ A: A * .9, f: af, k: s.id, cw: s }); }
    else if (s.t === "ft8") { const af0 = toAudio(s.f); if (af0 > alo - 60 && af0 < ahi + 60) comps.push({ A: A * .8, k: s.id, ft: s, af0 }); }
    else if (s.t === "rtty") { const am = toAudio(s.f), as = toAudio(s.f - 170); if (Math.min(am, as) > alo - 80 && Math.max(am, as) < ahi + 80) comps.push({ A: A * .8, k: s.id, rt: s, am, as }); }
    else {
      const e0 = ssbEnv(s, t0); if (e0 <= 0) continue;
      const p = s.p0 * (1 + .12 * Math.sin(t0 * 1.7 + s.id) + .08 * (vnoise(t0 * 3, s.id + 5) - .5));
      const v = Math.floor((t0 + s.off) * 4.2);
      const F1 = 300 + 500 * hash(v, s.id, 11), F2 = 900 + 1400 * hash(v, s.id, 12);
      for (let h = 1; h * p < 3000; h++) {
        const bb = h * p, af = toAudio(s.f + s.sb * bb);
        if (af < alo || af > ahi) continue;
        const am = (Math.exp(-Math.pow((bb - F1) / 160, 2)) + .7 * Math.exp(-Math.pow((bb - F2) / 260, 2)) + .06) * A * .55;
        comps.push({ A: am, f: af, k: s.id * 100 + h, env: s });
      }
    }
  }
  const nAmp = Math.pow(10, (B().fl - ref) / 20) * Math.sqrt(Math.max(1, (ahi - alo) / 400)) * 1.4 * Math.pow(10, -NRV.indexOf(R.nr) * 0 - R.nr / 20 * .8);
  const hp = biq("hp", Math.max(60, alo), sr), lp = biq("lp", Math.min(sr / 2 - 100, ahi), sr);
  // AGC on the block's level
  const lv = rxLevel(t0), lin = Math.pow(10, (lv.sig - ref) / 20);
  const tgt = 0.22 / Math.max(0.02, lin), tc = [0.5, 0.15, 0.05][R.agc];
  agcG += (Math.min(tgt, 40) - agcG) * (tgt < agcG ? Math.max(tc, .4) : tc);
  const vol = Math.pow(R.vol / 100, 1.6) * 0.9;
  const tone = R.tone;
  let tb = 0;
  for (let i = 0; i < N; i++) {
    const t = t0 + i / sr;
    // noise in the passband (two biquads each side)
    let x = (Math.random() * 2 - 1) * nAmp;
    let y = hp[0] * x + hp[1] * nzS[0] + hp[2] * nzS[1] - hp[3] * nzS[2] - hp[4] * nzS[3]; nzS[1] = nzS[0]; nzS[0] = x; nzS[3] = nzS[2]; nzS[2] = y;
    let z = lp[0] * y + lp[1] * nzS[4] + lp[2] * nzS[5] - lp[3] * nzS[6] - lp[4] * nzS[7]; nzS[5] = nzS[4]; nzS[4] = y; nzS[7] = nzS[6]; nzS[6] = z;
    let sm = z;
    for (const c of comps) {
      let fr = c.f, a = c.A;
      if (c.cw) { const g0 = keyG.get(c.k) || 0, kt = cwKey(c.cw, t); const ng = g0 + (kt - g0) * .004; keyG.set(c.k, ng); a *= ng; if (ng < 1e-3) { continue; } }
      else if (c.ft) { const sy = ft8On(c.ft, t); if (sy < 0) continue; fr = c.af0 + (md === "LSB" ? -1 : 1) * sy * 6.25; }
      else if (c.rt) { if (!rttyOn(c.rt, t)) continue; fr = rttyBit(c.rt, t) ? c.am : c.as; }
      else if (c.env) { if ((i & 63) === 0) c.e = ssbEnv(c.env, t); a *= c.e || 0; }
      let p = ph.get(c.k) || 0; p += 2 * Math.PI * fr / sr; if (p > 6.283185307) p -= 6.283185307; ph.set(c.k, p);
      sm += a * Math.sin(p);
    }
    if (tone === 1) { tb += 0.05 * (sm - tb); sm = sm + tb * 0.8; } else if (tone === 2) { tb += 0.05 * (sm - tb); sm = sm - tb * 0.5; }
    let o = sm * agcG * vol;
    o = o > 1 ? 1 : o < -1 ? -1 : o;
    out[i] = o;
  }
}

/* ---------------- drawing ---------------- */
const cv = $("cv"), g = cv.getContext("2d"), W = 1456, H = 864;
const PX = 14, PW = 1428, FT = 302, FB = 585, WT = 588, WB = 792, WFH = WB - WT;
const wfc = document.createElement("canvas"); wfc.width = NP; wfc.height = WFH; const wg = wfc.getContext("2d");
const logo = new Image(); logo.src = "logo.png";
let icomOn = false, specEma = null, floorDb = null, lastSweep = null, wfLast = null;
const PAL = (() => {
  const st = [[0, [4, 10, 70]], [.25, [10, 40, 170]], [.45, [20, 90, 235]], [.6, [240, 230, 70]], [.75, [250, 140, 20]], [.88, [235, 30, 20]], [1, [255, 255, 255]]];
  const p = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const v = i / 255; let k = 0; while (k < st.length - 2 && v > st[k + 1][0]) k++;
    const [a, ca] = st[k], [b, cb] = st[k + 1], u = (v - a) / (b - a);
    for (let c = 0; c < 3; c++) p[i * 3 + c] = ca[c] + (cb[c] - ca[c]) * u;
  }
  return p;
})();
function wfClear() { wg.fillStyle = "#04083a"; wg.fillRect(0, 0, NP, WFH); specEma = null; floorDb = null; wfLast = null; }
wfClear();
function wfRows(cols) {
  const sorted = Array.from(cols).sort((a, b) => a - b), med = sorted[sorted.length >> 1];
  floorDb = floorDb === null ? med : floorDb + .05 * (med - floorDb);
  if (!specEma) specEma = Float32Array.from(cols);
  else for (let x = 0; x < NP; x++) { const c = cols[x], e = specEma[x]; specEma[x] = e + (c > e + 10 ? .6 : c < e - 10 ? .4 : .2) * (c - e); }
  const lo = floorDb - 3, hi = floorDb + 42;
  wg.drawImage(wfc, 0, 0, NP, WFH - 3, 0, 3, NP, WFH - 3);
  const im = wg.createImageData(NP, 3);
  for (let r = 0; r < 3; r++) for (let x = 0; x < NP; x++) {
    const v = wfLast && r > 0 ? (r === 1 ? (cols[x] * 2 + wfLast[x]) / 3 : (cols[x] + wfLast[x] * 2) / 3) : cols[x];
    let k = Math.round((v - lo) / (hi - lo) * 255); k = k < 0 ? 0 : k > 255 ? 255 : k;
    const o = (r * NP + x) * 4; im.data[o] = PAL[k * 3]; im.data[o + 1] = PAL[k * 3 + 1]; im.data[o + 2] = PAL[k * 3 + 2]; im.data[o + 3] = 255;
  }
  wg.putImageData(im, 0, 0);
  wfLast = cols;
}

// keys: hit areas built while drawing
let HITS = [];
function hit(x, y, w, h, fn, extra) { HITS.push({ x, y, w, h, fn, ...extra }); }
function rr(x, y, w, h, r, fill, stroke, lw) {
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.5; g.stroke(); }
}
function txt(s, x, y, font, col, al, bl) { g.font = font; g.fillStyle = col; g.textAlign = al || "left"; g.textBaseline = bl || "middle"; g.fillText(s, x, y); }
const F = (px, w) => `${w || 700} ${px}px "DejaVu Sans", "Segoe UI", Roboto, Arial, sans-serif`;
const FM = px => `700 ${px}px "DejaVu Sans Mono", Consolas, "Roboto Mono", "Courier New", monospace`;
function key(x, y, w, h, l1, l2, fn, o) {
  o = o || {};
  rr(x, y, w, h, 7, o.bg || "#1f2633", o.bd || "#3a4458", o.bd ? 2 : 1.2);
  if (l2 !== undefined && l2 !== null) { txt(l1, x + w / 2, y + h * .33, F(o.f1 || 17), o.c1 || "#e6ebf5", "center"); txt(l2, x + w / 2, y + h * .72, F(o.f2 || 14, 700), o.c2 || "#c9d2e3", "center"); }
  else txt(l1, x + w / 2, y + h / 2 + 1, F(o.f1 || 19), o.c1 || "#e6ebf5", "center");
  if (fn) hit(x, y, w, h, fn);
}
function chip(x, y, w, h, small, big, fn, on) {
  rr(x, y, w, h, 7, on ? "#2a5c2f" : "#273041", "#3b465b", 1);
  if (small) { g.font = F(13); const sw = g.measureText(small).width; g.font = F(19); const bw = g.measureText(big).width; const x0 = x + (w - sw - bw - 7) / 2; txt(small, x0, y + h / 2 + 2, F(13), "#a9b4c8"); txt(big, x0 + sw + 7, y + h / 2 + 1, F(19), "#f1f4fa"); }
  else txt(big, x + w / 2, y + h / 2 + 1, F(18), on ? "#d9ffd9" : "#b8c2d6", "center");
  hit(x, y, w, h, fn);
}
function fmtF(f) {
  const mhz = Math.floor(f / 1e6), khz = Math.floor(f / 1e3) % 1000, hz = Math.floor(f % 1000 / 10);
  return mhz + "." + String(khz).padStart(3, "0") + "." + String(hz).padStart(2, "0");
}
function dbmToS(d) { if (d <= -73) { const s = Math.max(0, (d + 127) / 6); return { s, txt: "S" + Math.max(0, Math.round(s)) }; } const o = d + 73; return { s: 9 + o / 10, txt: "S9+" + Math.round(o) }; }
let meterS = 0, meterPo = 0, poPeak = 0, poPeakT = 0, snr = 0, lastLv = { sig: -130, noise: -130 };

function draw() {
  HITS = [];
  const now = performance.now(), t = now / 1000;
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  // header
  if (logo.complete && logo.naturalWidth) g.drawImage(logo, 16, 12, 34 * logo.naturalWidth / logo.naturalHeight, 34);
  txt("ICOM IC-7300", 200, 37, F(25), "#55d66b");
  const d = new Date();
  const ds = String(d.getUTCDate()).padStart(2, "0") + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + d.getUTCFullYear();
  txt(ds + "   " + CALL, 710, 38, F(21), "#e9edf5", "center");
  rr(880, 18, 110, 36, 8, "#3b2a00", "#ffd34d", 1.5); txt("DEMO", 935, 37, F(19), "#ffd34d", "center");
  hit(880, 18, 110, 36, () => toast("Demo: simulated radio, nothing is transmitted"));
  rr(1000, 18, 150, 36, 8, R.help ? "#20406e" : "#1f2633", "#5a7fc0", 1.5); txt("? HOW TO", 1075, 37, F(17), "#e6ebf5", "center");
  hit(1000, 18, 150, 36, () => { R.help = !R.help; R.pop = null; });
  rr(1255, 14, 190, 42, 8, listening ? "#1d6b2f" : "#1f2633", listening ? "#5fe07a" : "#566078", 2);
  txt(listening ? "🔊 LISTENING" : "🔈 LISTEN", 1350, 36, F(18), listening ? "#dfffe3" : "#e6ebf5", "center");
  hit(1255, 14, 190, 42, () => { listening ? audioStop() : audioStart(); });
  if (R.lock) txt("🔒", 1225, 36, F(22), "#ffd34d", "center");

  // frequency box
  rr(18, 64, 787, 186, 12, "#11151d", "#2d3442", 1.5);
  const fs = fmtF(R.f);
  g.font = FM(92); let x = 38; const fy = 130;
  const digitVal = [];            // place values for the digits, left to right
  { const mhzLen = String(Math.floor(R.f / 1e6)).length; let pv = []; for (let i = mhzLen - 1; i >= 0; i--) pv.push(1e6 * Math.pow(10, i)); pv.push(null, 1e5, 1e4, 1e3, null, 100, 10); digitVal.push(...pv); }
  for (let i = 0; i < fs.length; i++) {
    const ch = fs[i], cw = g.measureText(ch).width, pv = digitVal[i];
    txt(ch, x, fy, FM(92), R.tx ? "#ffb4b4" : "#ffffff", "left", "middle");
    if (pv && pv === R.step) { g.fillStyle = "#f0a030"; g.fillRect(x + 4, fy + 44, cw - 8, 6); }
    if (pv) { hit(x, 74, cw, 56, () => tune(R.f + pv)); hit(x, 130, cw, 56, () => tune(R.f - pv)); HITS[HITS.length - 1].wheel = HITS[HITS.length - 2].wheel = pv; }
    x += cw * (ch === "." ? .75 : 1);
  }
  rr(686, 85, 88, 33, 6, R.tx ? "#b3261e" : "#2c7a3d"); txt(R.tx ? "TX" : "RX", 730, 102, F(21), "#fff", "center");
  txt("MHz", 730, 155, F(30, 400), "#e6ebf5", "center");
  const fk = filKind();
  chip(38, 195, 113, 46, "FILTER", (filHz() >= 1000 ? (filHz() / 1000).toFixed(1) + "k" : filHz()), () => { R.fil = (R.fil + 1) % 3; });
  chip(157, 195, 100, 46, "AGC", AGCN[R.agc], () => { R.agc = (R.agc + 1) % 3; });
  chip(264, 195, 113, 46, "TONE", TONEN[R.tone], () => { R.tone = (R.tone + 1) % 3; });
  chip(384, 195, 88, 46, null, "MUTE", () => { R.mute = !R.mute; }, R.mute);
  chip(479, 195, 88, 46, null, "VOX", () => { R.vox = !R.vox; toast(R.vox ? "VOX on: the real unit keys from your phone or PC mic" : "VOX off"); }, R.vox);
  chip(574, 195, 89, 46, null, "2-TONE", () => { if (R.tx && R.two) tx(false); else { R.two = true; tx(true); } }, R.tx && R.two);
  chip(670, 195, 108, 46, "VOL", R.vol + "%", () => { R.vol = R.vol >= 100 ? 0 : R.vol + 10; });

  // info boxes
  const ib = (y, l, v, col, fn) => { rr(818, y, 259, 33, 6, "#1b202a", "#2d3442", 1); txt(l, 832, y + 17, F(18), "#e6ebf5"); if (v) txt(v, 1066, y + 17, F(18), col || "#e6ebf5", "right"); if (fn) hit(818, y, 259, 33, fn); };
  ib(64, "RADIO", SOCK[1].on ? "IC-7300" : "OFF", SOCK[1].on ? "#55d66b" : "#ff6b6b");
  ib(102, "POWER", "", null, () => popPower());
  rr(922, 114, 70, 9, 4, "#0b0e14", "#4a5368", 1); g.fillStyle = "#f0a030"; g.fillRect(923, 115, 68 * R.pw / 100, 7);
  txt(R.pw + " W", 1066, 119, F(18), "#f0a030", "right");
  ib(140, "BAND", B().n, null, () => popBand());
  ib(178, "SPAN", (R.span / 1e3) + " kHz", null, () => popSpan());
  rr(818, 216, 117, 33, 6, "#1b202a", "#2d3442", 1); rr(938, 216, 139, 33, 6, "#1b202a", "#2d3442", 1);
  const hh = (n) => String(n).padStart(2, "0");
  txt("UTC", 826, 233, F(17), "#e6ebf5"); txt(hh(d.getUTCHours()) + ":" + hh(d.getUTCMinutes()), 928, 234, F(16), "#e6ebf5", "right");
  const ist = new Date(d.getTime() + 5.5 * 3600e3); let ih = ist.getUTCHours(); const pm = ih >= 12; ih = ih % 12 || 12;
  txt("IST", 946, 233, F(17), "#e6ebf5"); txt(ih + ":" + hh(ist.getUTCMinutes()) + (pm ? " PM" : " AM"), 1069, 234, F(16), "#e6ebf5", "right");

  // meter
  drawMeter(t);

  // scale + band plan
  const lo = R.wlo, sp = R.span, xf = f => PX + (f - lo) / sp * PW;
  const stp = sp <= 10e3 ? 1e3 : sp <= 25e3 ? 5e3 : sp <= 50e3 ? 5e3 : sp <= 100e3 ? 10e3 : sp <= 200e3 ? 20e3 : 50e3;
  g.save(); g.beginPath(); g.rect(0, 250, W, 30); g.clip();
  for (let f = Math.ceil(lo / stp) * stp; f <= lo + sp + 1; f += stp) {
    const lab = (f / 1e6).toFixed(stp < 10e3 ? 3 : 2);
    txt(lab, Math.min(Math.max(xf(f), 30), W - 30), 262, F(15), "#e6ebf5", "center");
  }
  g.restore();
  const seg = (a, b, col, l) => { if (!a) return; const x0 = Math.max(PX, xf(a)), x1 = Math.min(PX + PW, xf(b)); if (x1 <= x0) return; g.fillStyle = col; g.fillRect(x0, 278, x1 - x0, 22); if (x1 - x0 > 60) txt(l, (x0 + x1) / 2, 290, F(12), "#e8eef8", "center"); };
  g.fillStyle = "#1a2433"; g.fillRect(PX, 278, PW, 22);
  const b = B();
  seg(b.cw[0], b.cw[1], "#26883a", "CW"); seg(b.dig[0], b.dig[1], "#7d8590", "DIGITAL");
  if (b.ssb) seg(b.ssb[0], b.ssb[1], "#2f5f8f", "SSB");
  seg(b.ft8, b.ft8 + 3e3, "#d0782a", "");

  // FFT
  const grd = g.createLinearGradient(0, FT, 0, FB); grd.addColorStop(0, "#1a38a8"); grd.addColorStop(1, "#2a5ad6");
  g.fillStyle = grd; g.fillRect(PX, FT, PW, FB - FT);
  g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1;
  for (let f = Math.ceil(lo / stp) * stp; f <= lo + sp + 1; f += stp) { const xx = Math.round(xf(f)) + .5; g.beginPath(); g.moveTo(xx, FT); g.lineTo(xx, FB); g.stroke(); }
  const top = floorDb !== null ? floorDb + 70 : -45, bot = floorDb !== null ? floorDb - 8 : -125;
  const yd = v => FT + (top - v) / (top - bot) * (FB - FT);
  for (let v = Math.ceil(bot / 10) * 10 + 10; v < top; v += 10) txt(String(v), PX + 6, yd(v), F(15), "#dfe6f4");
  // passband
  const [pa, pb] = passband(rxF());
  g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(xf(pa), FT, Math.max(2, xf(pb) - xf(pa)), FB - FT);
  if (specEma) {
    g.beginPath(); g.moveTo(PX, FB);
    for (let i = 0; i < NP; i++) { const v = Math.max(bot, Math.min(top, specEma[i])); g.lineTo(PX + (i + .5) / NP * PW, yd(v)); }
    g.lineTo(PX + PW, FB); g.closePath();
    const fg = g.createLinearGradient(0, FT, 0, FB); fg.addColorStop(0, "rgba(235,235,255,.95)"); fg.addColorStop(1, "rgba(150,170,255,.55)");
    g.fillStyle = fg; g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 1.3; g.stroke();
  }
  // waterfall
  g.imageSmoothingEnabled = true; g.drawImage(wfc, 0, 0, NP, WFH, PX, WT, PW, WFH);
  // dial line
  const dx = Math.round(xf(R.f)) + .5;
  if (dx >= PX && dx <= PX + PW) { g.strokeStyle = R.tx ? "#ff4040" : "#ff3030"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx, FT); g.lineTo(dx, WB); g.stroke(); }
  if (R.rit) { const rx = Math.round(xf(rxF())) + .5; g.strokeStyle = "#ffd34d"; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(rx, FT); g.lineTo(rx, FB); g.stroke(); g.setLineDash([]); }
  hit(PX, FT, PW, WB - FT, null, { scope: true });

  if (!SOCK[1].on) {
    rr(430, 360, 600, 150, 14, "rgba(20,10,10,.92)", "#ff6b6b", 2);
    txt("Radio socket is OFF", 730, 400, F(26), "#ff8a80", "center");
    txt("Switch it ON in POWER (socket 2)", 730, 440, F(18, 400), "#f0d0d0", "center");
    key(620, 458, 220, 40, "SWITCH ON", null, () => { setSock(1, true); }, { bg: "#1f6b31", bd: "#5fe07a" });
  }

  // keys on the waterfall
  key(22, 729, 157, 55, "", null, () => { R.tools = R.tools ? 0 : 1; R.pop = null; }, { bg: R.tools ? "#20406e" : "rgba(14,24,48,.88)", bd: "#5a7fc0" });
  g.strokeStyle = "#d8dee9"; g.lineWidth = 2.5; g.beginPath(); g.arc(52, 768, 17, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  g.strokeStyle = "#f0a030"; g.beginPath(); g.moveTo(52, 768); g.lineTo(64, 752); g.stroke();
  txt("TOOLS", 86, 748, F(19), "#fff"); txt("IC-7300", 86, 770, F(13, 400), "#b8c2d6");
  key(441, 732, 136, 52, "VOL +", null, () => { R.vol = Math.min(100, R.vol + 10); });
  key(588, 732, 136, 52, "VOL –", null, () => { R.vol = Math.max(0, R.vol - 10); });
  key(736, 732, 136, 52, "UP ▲", null, () => tune(R.f + R.step));
  key(883, 732, 136, 52, "DOWN ▼", null, () => tune(R.f - R.step));
  key(1031, 732, 136, 52, (R.lock ? "🔒 " : "🔓 ") + "LOCK", null, () => { R.lock = !R.lock; }, R.lock ? { bg: "#5a4300", bd: "#ffd34d" } : null);
  key(1267, 720, 170, 63, "TX", "PTT", () => { if (R.tx) tx(false); else { R.two = false; tx(true); } }, { bg: R.tx ? "#b3261e" : "#3a1214", bd: R.tx ? "#ff9a9a" : "#d04848", c1: R.tx ? "#fff" : "#ff6a6a", c2: "#e8c8c8", f1: 21, f2: 16 });

  // bottom row
  const by = 808, bh = 48;
  const kn = [["MENU", "SETTINGS", () => popMenu()], ["MODE", R.md, () => modeStep(), "hold"], ["NR", R.nr ? R.nr + " DB" : "OFF", () => { R.nr = NRV[(NRV.indexOf(R.nr) + 1) % NRV.length]; }],
    ["BAND", B().n.toUpperCase().replace(" ", " "), () => popBand()], ["STEP", R.step >= 1000 ? R.step / 1000 + " KHZ" : R.step + " HZ", () => { R.step = STEPS[(STEPS.indexOf(R.step) + 1) % STEPS.length]; }],
    ["MIC GAIN", R.mic + "%", () => { R.mic = R.mic >= 90 ? 10 : R.mic + 10; }], ["TX EQ", R.eq ? "ON" : "OFF", () => { R.eq = !R.eq; }],
    ["RIT", R.rit ? (R.rit > 0 ? "+" : "") + R.rit + " HZ" : "OFF", () => { R.rit = nextOfs(R.rit); }], ["XIT", R.xit ? (R.xit > 0 ? "+" : "") + R.xit + " HZ" : "OFF", () => { R.xit = nextOfs(R.xit); }]];
  const xs = [9, 143, 276, 410, 543, 677, 811, 945, 1079];
  kn.forEach((k, i) => { key(xs[i], by, 121, bh, k[0], k[1], k[2], { f1: 16, f2: 13 }); if (k[3]) HITS[HITS.length - 1].hold = () => decOpen(); });
  key(1213, by, 114, bh, "STOP", null, () => { tx(false); R.pop = null; R.tools = 0; if (R.swr && R.swr.run) swrStop("stopped"); }, { bg: "#3a1214", bd: "#d04848", c1: "#ffffff" });
  key(1338, by, 110, bh, "EXIT", null, () => { tx(false); R.pop = null; R.tools = 0; show("vHome"); }, { bg: "#2a2008", bd: "#f0a030", c1: "#ffd34d" });

  if (R.dec) drawDec(t);
  if (R.tools) drawTools(t);
  if (R.pop) drawPop();
  if (R.help) drawHelp();
  if (R.toast && now < R.toastT) { g.font = F(19); const w = g.measureText(R.toast).width + 40; rr(730 - w / 2, 318, w, 44, 10, "rgba(10,14,22,.94)", "#ffd34d", 1.5); txt(R.toast, 730, 341, F(19), "#ffe9a6", "center"); }
}
function nextOfs(v) { const L = [0, 100, 200, 500, -100, -200, -500]; return L[(L.indexOf(v) + 1) % L.length]; }

function drawMeter(t) {
  const x0 = 1087, y0 = 64;
  rr(x0, y0, 360, 186, 12, "#11151d", "#2d3442", 1.5);
  const units = ["dBm", "dBµV", "S"];
  units.forEach((u, i) => { const on = !R.tx && R.unit === u; rr(1096, 84 + i * 38, 62, 30, 6, on ? "#2c7a3d" : "#232b39", "#3b465b", 1); txt(u, 1127, 99 + i * 38, F(15), on ? "#fff" : "#c9d2e3", "center"); hit(1096, 84 + i * 38, 62, 30, () => { R.unit = u; }); });
  const cx = 1300, cy = 226, rad = 98, a0 = Math.PI * 1.15, a1 = Math.PI * 1.85;
  const ang = v => a0 + (a1 - a0) * v;
  let v, label;
  if (R.tx) {
    // TX face: watts
    const scale = R.pw <= 10 ? 10 : R.pw <= 25 ? 25 : R.pw <= 50 ? 50 : 100;
    g.lineWidth = 4; g.strokeStyle = "#e8e8e8"; g.beginPath(); g.arc(cx, cy, rad, ang(0), ang(1)); g.stroke();
    for (let k = 0; k <= 5; k++) { const a = ang(k / 5); txt(String(Math.round(scale * k / 5)), cx + Math.cos(a) * (rad + 18), cy + Math.sin(a) * (rad + 18), F(13), "#e6ebf5", "center"); }
    txt("Po (W)", 1265, 77, F(13, 400), "#a9b4c8", "center");
    v = Math.min(1, meterPo / scale); label = meterPo.toFixed(1) + " W";
  } else {
    g.lineWidth = 4; g.strokeStyle = "#e8e8e8"; g.beginPath(); g.arc(cx, cy, rad, ang(0), ang(.6)); g.stroke();
    g.strokeStyle = "#ee3b3b"; g.beginPath(); g.arc(cx, cy, rad, ang(.6), ang(1)); g.stroke();
    [[1, 0.0], [3, .13], [5, .27], [7, .4], [9, .6]].forEach(([n, p]) => { const a = ang(p); txt(String(n), cx + Math.cos(a) * (rad + 18), cy + Math.sin(a) * (rad + 18), F(14), "#e6ebf5", "center"); });
    [["+20", .73], ["+40", .86], ["+60", 1]].forEach(([n, p]) => { const a = ang(p); txt(n, cx + Math.cos(a) * (rad + 20), cy + Math.sin(a) * (rad + 18), F(13), "#ff5252", "center"); });
    const s = meterS; v = s <= 9 ? s / 9 * .6 : .6 + Math.min(1, (s - 9) / 6) * .4;
    const dbm = lastLv.sig;
    label = R.unit === "S" ? dbmToS(dbm).txt : R.unit === "dBm" ? Math.round(dbm) + " dBm" : Math.round(dbm + 107) + " dBµV";
    txt("SNR " + snr.toFixed(1) + " dB", 1265, 77, F(13, 400), "#a9b4c8", "center");
  }
  txt(label, 1438, 76, F(17), "#ffffff", "right");
  const a = ang(Math.max(0, Math.min(1, v)));
  g.strokeStyle = "#f0a030"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); g.lineTo(cx + Math.cos(a) * (rad + 6), cy + Math.sin(a) * (rad + 6)); g.stroke();
  // bar
  rr(1098, 228, 338, 15, 4, "#0b0e14", "#4a5368", 1);
  g.fillStyle = R.tx ? "#f0a030" : "#ee3b3b"; g.fillRect(1100, 230, 334 * Math.max(0, Math.min(1, v)), 11);
  hit(x0 + 80, y0, 280, 186, () => { R.tools = 2; R.pop = null; });
}

/* ---------------- popups ---------------- */
function popBand() { R.pop = { t: "BAND", items: BANDS.map((b, i) => [b.n, i === R.bi, () => bandGo(i)]) }; R.tools = 0; }
function popMode() { R.pop = { t: "MODE", items: ["LSB", "USB", "CW", "AM"].map(m => [m, R.md === m, () => { R.md = m; R.fil = 1; }]).concat([["FM", false, () => toast("FM comes in a later build")]]) }; R.tools = 0; }
function popSpan() { const mx = spanMax(); R.pop = { t: "SPAN", items: SPANS.filter(s => s <= mx).map(s => [(s / 1e3) + " kHz", R.span === s, () => { R.span = s; R.wlo = B().lo; fixWindow(); wfClear(); }]) }; R.tools = 0; }
function popPower() { R.pop = { t: "TX POWER", items: [5, 10, 25, 50, 100].map(w => [w + " W", R.pw === w, () => { R.pw = w; }]) }; R.tools = 0; }
function popMenu() {
  const nf = () => toast("This setting is in the full unit");
  R.pop = { t: "MENU  (IC-7300 settings)", items: [["IC-7300 settings", false, nf], ["Audio", false, nf], ["RX (NB, notch)", false, nf], ["TOT", false, nf], ["CAT", false, nf], ["Brightness", false, nf]] };
  R.tools = 0;
}
function drawPop() {
  const p = R.pop, n = p.items.length, cols = n > 6 ? 4 : 3, rows = Math.ceil(n / cols), bw = 200, bh = 58, gap = 12;
  const w = cols * bw + (cols + 1) * gap, h = rows * (bh + gap) + gap + 56, x = 728 - w / 2, y = 330;
  hit(0, 0, W, H, () => { R.pop = null; });     // outside closes
  rr(x, y, w, h, 12, "rgba(12,18,30,.97)", "#5a7fc0", 2);
  hit(x, y, w, h, () => {});
  txt(p.t, x + 20, y + 28, F(19), "#ffd34d");
  key(x + w - 52, y + 8, 40, 38, "✕", null, () => { R.pop = null; }, { f1: 18 });
  p.items.forEach((it, i) => {
    const cx = x + gap + (i % cols) * (bw + gap), cy = y + 56 + Math.floor(i / cols) * (bh + gap);
    key(cx, cy, bw, bh, it[0], null, () => { it[2](); R.pop = null; }, it[1] ? { bg: "#2c7a3d", bd: "#5fe07a", f1: 19 } : { f1: 19 });
  });
}

/* ---------------- TOOLS ---------------- */
function swrAt(f) { const b = B(), fr = b.lo + (b.hi - b.lo) * .58, half = Math.max(40e3, (b.hi - b.lo) * .7); return 1.06 + 2.2 * Math.pow((f - fr) / half, 2) + .02 * Math.sin(f / 3e3); }
function swrStart() {
  const lo = R.wlo, hi = R.wlo + R.span, n = 25;
  R.swr = { lo, hi, n, pts: [], run: true, why: "" };
  let i = 0;
  const step = () => {
    if (!R.swr || !R.swr.run) return;
    if (i >= n) { swrStop("done"); return; }
    const f = lo + (hi - lo) * i / (n - 1);
    R.swr.pts.push([f, swrAt(f)]); R.swr.cur = f; i++;
    setTimeout(step, 450);
  };
  step();
}
function swrStop(why) { if (R.swr) { R.swr.run = false; R.swr.why = why; } }
function drawTools(t) {
  const x = 22, y = 306, w = 560, h = 412;
  hit(x, y, w, h, () => {});
  rr(x, y, w, h, 12, "rgba(10,16,30,.96)", "#5a7fc0", 2);
  const tabs = ["METER", "AUDIO SCOPE", "SWR GRAPH", "VOICE"];
  tabs.forEach((tb, i) => {
    const on = R.tools === i + 1, dis = i === 3;
    rr(x + 10 + i * 136, y + 10, 128, 38, 7, on ? "#2c7a3d" : "#1f2633", "#3b465b", 1);
    txt(tb, x + 74 + i * 136, y + 30, F(14), dis ? "#6b7488" : "#e6ebf5", "center");
    hit(x + 10 + i * 136, y + 10, 128, 38, () => { if (dis) toast("Voice memories come later"); else R.tools = i + 1; });
  });
  key(x + w - 46, y + h - 46, 36, 36, "✕", null, () => { R.tools = 0; }, { f1: 16 });
  const cx = x + 20, cy = y + 64, cw = w - 40;
  if (R.tools === 1 || R.tools === 2 && false) {}
  if (R.tools === 1) {
    const po = R.tx ? meterPo : 0, swr = R.tx ? swrAt(R.f + R.xit) : 1, alc = R.tx ? Math.max(0, (R.mic - 40) / 60) * txEnv(t) : 0;
    const comp = R.tx && R.eq ? 6 * txEnv(t) : 0, id = R.tx ? .9 + po / 13.8 / .45 : .9, vd = 13.8 - (R.tx ? po / 100 * .5 : 0);
    const rows = [["Po", po, R.pw <= 10 ? 10 : 100, po.toFixed(1) + " W"], ["SWR", swr - 1, 2, swr.toFixed(2)], ["ALC", alc, 1, Math.round(alc * 100) + " %"], ["COMP", comp, 20, comp.toFixed(0) + " dB"], ["Id", id, 25, id.toFixed(1) + " A"], ["Vd", vd, 16, vd.toFixed(1) + " V"]];
    rows.forEach((r, i) => {
      const yy = cy + 6 + i * 50;
      txt(r[0], cx, yy + 14, F(18), "#e6ebf5");
      rr(cx + 70, yy, 330, 26, 5, "#0b0e14", "#4a5368", 1);
      g.fillStyle = i === 1 && swr > 2 ? "#ee3b3b" : i === 2 && alc > .7 ? "#ee3b3b" : "#f0a030"; g.fillRect(cx + 72, yy + 2, 326 * Math.max(0, Math.min(1, r[1] / r[2])), 22);
      txt(r[3], cx + cw, yy + 14, F(18), "#fff", "right");
    });
    txt(R.tx ? "Live while you transmit" : "Press TX PTT or 2-TONE to see the TX meters", cx, cy + 318, F(14, 400), "#a9b4c8");
  } else if (R.tools === 2) {
    rr(cx, cy, cw, 290, 6, "#050a18", "#2d3442", 1);
    if (!listening) { txt("Press 🔈 LISTEN (top right)", cx + cw / 2, cy + 130, F(18), "#ffd34d", "center"); txt("to hear the band and see its audio here", cx + cw / 2, cy + 160, F(15, 400), "#c9d2e3", "center"); }
    else {
      const a = new Uint8Array(anal.frequencyBinCount); anal.getByteFrequencyData(a);
      const sr = actx.sampleRate, maxHz = 3500, nb = Math.floor(maxHz / (sr / anal.fftSize));
      g.beginPath(); g.moveTo(cx, cy + 290);
      for (let i = 0; i < nb; i++) g.lineTo(cx + i / nb * cw, cy + 290 - a[i] / 255 * 280);
      g.lineTo(cx + cw, cy + 290); g.closePath(); g.fillStyle = "rgba(120,170,255,.55)"; g.fill(); g.strokeStyle = "#cfe0ff"; g.lineWidth = 1; g.stroke();
      for (let k = 0; k <= 3; k++) txt(k + " kHz", cx + k * 1000 / maxHz * cw + 4, cy + 280, F(12, 400), "#a9b4c8");
    }
    txt("Audio of the radio: what you hear, 0 to 3.5 kHz", cx, cy + 318, F(14, 400), "#a9b4c8");
  } else if (R.tools === 3) {
    const s = R.swr, gx = cx + 40, gy = cy + 6, gw = cw - 50, gh = 220;
    rr(gx, gy, gw, gh, 4, "#050a18", "#2d3442", 1);
    const lo = s ? s.lo : R.wlo, hi = s ? s.hi : R.wlo + R.span;
    for (let v = 1; v <= 3; v += .5) { const yy = gy + gh - (v - 1) / 2 * gh; g.strokeStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.moveTo(gx, yy); g.lineTo(gx + gw, yy); g.stroke(); txt(v.toFixed(1), gx - 6, yy, F(12, 400), "#a9b4c8", "right"); }
    txt((lo / 1e6).toFixed(3), gx, gy + gh + 14, F(12, 400), "#a9b4c8"); txt((hi / 1e6).toFixed(3), gx + gw, gy + gh + 14, F(12, 400), "#a9b4c8", "right");
    if (s && s.pts.length) {
      g.beginPath(); s.pts.forEach(([f, v], i) => { const px = gx + (f - lo) / (hi - lo) * gw, py = gy + gh - Math.min(2, v - 1) / 2 * gh; i ? g.lineTo(px, py) : g.moveTo(px, py); });
      g.strokeStyle = "#ffd34d"; g.lineWidth = 2.5; g.stroke();
      s.pts.forEach(([f, v]) => { const px = gx + (f - lo) / (hi - lo) * gw, py = gy + gh - Math.min(2, v - 1) / 2 * gh; g.fillStyle = v < 1.5 ? "#55d66b" : v < 2 ? "#f0a030" : "#ee3b3b"; g.beginPath(); g.arc(px, py, 3.5, 0, 7); g.fill(); });
      const best = s.pts.reduce((m, p) => p[1] < m[1] ? p : m);
      txt(s.run ? "Sweeping... carrier 5 W (simulated)" : `Best SWR ${best[1].toFixed(2)} at ${(best[0] / 1e6).toFixed(3)} MHz`, cx, cy + 254, F(15), s.run ? "#ff9a9a" : "#55d66b");
    } else txt("Sweeps the scope span with a 5 W carrier", cx, cy + 254, F(15, 400), "#c9d2e3");
    key(cx, cy + 272, 140, 44, s && s.run ? "STOP" : "START", null, () => { if (s && s.run) swrStop("stopped"); else { tx(false); swrStart(); } }, s && s.run ? { bg: "#3a1214", bd: "#d04848" } : { bg: "#1f6b31", bd: "#5fe07a" });
    txt("Restores your frequency, mode and power after", cx + 156, cy + 294, F(13, 400), "#a9b4c8");
  }
}

/* ---------------- TX ---------------- */
let txTimer = 0;
function tx(on, quiet) {
  if (on && !SOCK[1].on) { toast("Radio socket is OFF"); return; }
  if (on && R.swr && R.swr.run) swrStop("TX");
  R.tx = on; if (!on) R.two = false;
  clearTimeout(txTimer);
  if (!on && D.cwtx) D.cwtx = null;
  if (on) { if (!quiet) toast("Demo TX: nothing is transmitted"); txTimer = setTimeout(() => { if (R.tx) { tx(false); toast("Demo TX stops after 60 s"); } }, 60000); }
}

/* ---------------- input ---------------- */
function toCanvas(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
function findHit(x, y) { for (let i = HITS.length - 1; i >= 0; i--) { const h = HITS[i]; if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) return h; } return null; }
let drag = null, holdK = null;
cv.addEventListener("pointerdown", e => {
  const [x, y] = toCanvas(e), h = findHit(x, y);
  if (!h) return;
  if (h.scope) { drag = { x0: x, f0: R.f, moved: false }; cv.setPointerCapture(e.pointerId); return; }
  if (h.hold) { holdK = { h, long: false, tm: setTimeout(() => { holdK.long = true; h.hold(); }, 600) }; e.preventDefault(); return; }
  if (h.fn) { h.fn(); }
  e.preventDefault();
});
cv.addEventListener("pointermove", e => {
  if (!drag) return;
  const [x] = toCanvas(e), dx = x - drag.x0;
  if (Math.abs(dx) > 8) drag.moved = true;
  if (drag.moved) { const nf = drag.f0 - dx / PW * R.span; if (!R.lock) { R.f = Math.max(B().lo, Math.min(B().hi, Math.round(nf / R.step) * R.step)); } }
});
cv.addEventListener("pointerup", e => {
  if (holdK) { clearTimeout(holdK.tm); if (!holdK.long) holdK.h.fn(); holdK = null; return; }
  if (!drag) return;
  const [x] = toCanvas(e);
  if (!drag.moved) { const f = R.wlo + (x - PX) / PW * R.span; const s = R.step >= 1000 ? 100 : R.step; tune(Math.round(f / s) * s); }
  else { fixWindow(); if (R.lock) toast("LOCK is on"); }
  drag = null;
});
cv.addEventListener("wheel", e => {
  e.preventDefault();
  const [x, y] = toCanvas(e), h = findHit(x, y), dir = e.deltaY < 0 ? 1 : -1;
  if (h && h.wheel) tune(R.f + dir * h.wheel);
  else if (y > 60 && y < WB) tune(R.f + dir * R.step);
}, { passive: false });
window.addEventListener("keydown", e => {
  if (!icomOn) return;
  if (e.key === "ArrowRight" || e.key === "ArrowUp") { tune(R.f + R.step * (e.key === "ArrowUp" ? 10 : 1)); e.preventDefault(); }
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { tune(R.f - R.step * (e.key === "ArrowDown" ? 10 : 1)); e.preventDefault(); }
  else if (e.key === "Escape") { R.pop = null; R.tools = 0; R.help = false; tx(false); }
  else if (e.key === " " && !e.repeat) { e.preventDefault(); if (R.tx) tx(false); else { R.two = false; tx(true); } }
});

function fit() {
  const vw = window.innerWidth, vh = window.innerHeight, s = Math.min(vw / W, vh / H);
  cv.style.width = Math.floor(W * s) + "px"; cv.style.height = Math.floor(H * s) + "px";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  $("turn").classList.toggle("hide", !(vh > vw * 1.1) || !!turnHid);
}
window.addEventListener("resize", fit);
function openIcom() { show("vIcom"); }

/* ---------------- main loop ---------------- */
let nextSweep = 0;
function loop() {
  const now = performance.now(), t = now / 1000;
  if (icomOn) {
    if (now >= nextSweep) {
      nextSweep = now + 140;               // ~7 sweeps a second, as the IC-7300 over CI-V
      wfRows(sweep(t));
      decTick(t);
      const lv = rxLevel(t); lastLv = lv;
      const s = dbmToS(lv.sig).s; meterS += (s - meterS) * (s > meterS ? .6 : .25);
      snr += ((lv.sig - lv.noise) - snr) * .3;
      if (R.tx) { const po = R.pw * (D.cwtx ? cwKeyNow(t) * .98 : (R.two || R.ftx) ? .98 : txEnv(t)) * (R.mic / 50 > 1 ? 1 : .6 + .4 * R.mic / 50); if (po >= poPeak) { poPeak = po; poPeakT = now; } else if (now - poPeakT > 1500) poPeak *= .7; meterPo = Math.max(po, poPeak); }
      else { meterPo = 0; poPeak = 0; }
    }
    draw();
  }
  requestAnimationFrame(loop);
}
// start
try { const c = sessionStorage.getItem("sr.call"); if (c) { CALL = c; $("hCall").textContent = c; } } catch (e) {}
const start = (location.hash || "").slice(1);
if (CALL !== "GUEST" || start) show(start === "icom" ? "vIcom" : start === "power" ? "vPower" : start === "home" ? "vHome" : "vLogin"); else show("vLogin");
requestAnimationFrame(loop);

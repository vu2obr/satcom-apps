// Satcom Remote demo, PHONE PAGE: a pretend P4 behind the real phone page (phone-ui.js).
// The band, the radio, the decoders and every key are simulated here (demo.js / dec.js do the band);
// nothing is sent anywhere and nothing is transmitted.
"use strict";

var PHONE = true;
const CAL = 0;                                  // S.s is already dBm here
let connected = true, lastMsg = 0, S = null;
let vLo = 7.0, vHi = 7.2;
const WF = { w: NP }, WF_ROWS = WFH, recent = [];
const KEY = { BEACON: "band", NR: "nr", MODE: "mode" };
const specCal = () => 0;
const fftTop = (fl, ylo) => ylo + 29;
const dxS = () => (S && S.hf && S.hf.dx ? S.hf.dx : null);
const dxCol = k => k === 1 ? "#6fd36f" : k === 2 ? "#5ec8f0" : "#f0c040";
const phIcom = () => true;
const toolsPop = () => (S && S.hf && S.hf.tools ? S.hf.tools.p : 0);
const swrCol = s100 => (s100 < 150 ? "#3ddc84" : s100 < 200 ? "#ffb020" : "#ff5a4a");
const khzTxt = f => `${Math.floor(f / 1000)}.${String(f % 1000).padStart(3, "0")}`;
function micPrime() {}
function txLevel() { return R.pw; }
function setTx(v) { R.pw = Math.max(2, Math.min(100, Math.round(v))); }
function txFs() { const w = R.pw; return w * 1.2 <= 10 ? 10 : w * 1.2 <= 25 ? 25 : w * 1.2 <= 50 ? 50 : 100; }
function fmtFreq(hz) { const h = Math.round(hz); return `${Math.floor(h / 1e6)}.${String(Math.floor(h / 1e3) % 1000).padStart(3, "0")}.${String(Math.floor(h % 1000 / 10)).padStart(2, "0")}`; }
function snapTune(mhz) { const st = Math.min(R.step, 1000); send(`tune ${Math.round(mhz * 1e6 / st) * st}`); }
const listenBtn = { click() { if (listening) { audioStop(); try { actx.close(); } catch (e) {} actx = null; } else audioStart(); } };

/* ---------------- the pretend P4 ---------------- */
const P = { dec: 0, tools: 0, meter1: 0, band: false, dxOn: true, qon: true, busy: 0, rev: false, baud: 0, kb: null, txAt: 0, sm: -120 };
function hstr(s) { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2654435761); return ((h ^ h >>> 15) >>> 0) / 4294967296; }
function utc6(sec) { return utcStr(sec).replace(/:/g, ""); }
function me() { return CALL === "GUEST" ? "VU2DEMO" : CALL; }

// FT8 / FT4 as the P4 does it: CQ, tap to answer, AUTO sequence, HUNT MANUAL / AUTO, NEW / BAND marks
const PF8 = { lines: [], cnt: 0, tx: 0, msg: "", af: 1500, odd: 1, auto: true, hunt: 0, huntAt: 0, huntQ: 0, tried: new Set(), worked: new Set(), q: null, last: null, tries: 0 };
const ftL = () => (P.dec === 3 ? 7500 : 15000);
function mark(call) {
  if (!call || call === me() || PF8.worked.has(call)) return 1;
  const h = hstr(call);
  return h < 0.12 ? 3 : h < 0.3 ? 2 : 1;
}
function sender(msg) { const w = msg.split(" "); return w[0] === "CQ" ? (w.length >= 4 ? w[2] : w[1]) : w[1]; }
function ftLine(cyc, snr, hz, msg) { return [utc6(Math.round(cyc * ftL() / 1000)), snr, Math.round(2 + hstr(msg) * 4), hz, msg, mark(sender(msg)), cyc]; }
function ftNote(t) { toast(t); }
function ftLog(call) {
  if (PF8.worked.has(call)) return;
  PF8.worked.add(call);
  if (PF8.q && PF8.q.hunt) PF8.huntQ++;
  ftNote(`QSO ${call} ${P.dec === 3 ? "FT4" : "FT8"} saved (demo LOGBOOK)`);
}
function ftAnswer(line, hunt) {          // call the sender of a CQ (or of any line)
  const call = sender(line[4]);
  if (!call || call === me()) return;
  PF8.q = { role: "ans", call, step: 0, hz: line[3], snr: line[1], hunt: !!hunt };
  PF8.af = line[3]; PF8.tries = 0;
  PF8.odd = 1 - (line[6] & 1);             // the other half than the line we heard
  PF8.msg = `${call} ${me()} ${MYGRID}`; PF8.tx = 1;
  if (hunt) { PF8.tried.add(call); ftNote(`AUTO HUNT: calling ${call} (${line[5] === 3 ? "NEW DXCC" : "NEW BAND"})`); }
}
function ftNext() {                       // their answer came: our next message
  const q = PF8.q; if (!q) return;
  PF8.tries = 0;
  if (q.role === "ans") {
    if (q.step === 1) PF8.msg = `${q.call} ${me()} R${rpt(q.snr)}`;
    else if (q.step === 2) { ftLog(q.call); PF8.msg = `${q.call} ${me()} 73`; }      // their RR73: logged at once (183z159c)
  } else {
    if (q.step === 1) PF8.msg = `${q.call} ${me()} ${rpt(q.snr)}`;
    else if (q.step === 2) PF8.msg = `${q.call} ${me()} RR73`;
  }
  PF8.tx = 1;
}
function rpt(n) { n = Math.max(-24, Math.min(20, n)); return (n < 0 ? "-" : "+") + String(Math.abs(n)).padStart(2, "0"); }
function ftTick() {
  if (P.dec !== 2 && P.dec !== 3) return;
  const L = ftL(), now = Date.now(), cyc = Math.floor(now / L), ms = now % L;
  if (PF8.hunt && now - PF8.huntAt > 30 * 60000) huntSet(0, "time");
  if (PF8.last === null) PF8.last = cyc;
  if (cyc !== PF8.last) {
    const ended = cyc - 1; PF8.last = cyc;
    // our message just went out: the answer comes in the next half
    let L2 = [];
    if (ftReady() && SOCK[1].on) {
      L2 = ftDecode(ended).filter(l => !(PF8.q && l.call === PF8.q.call)).map(l => ftLine(ended, l.db, l.hz, l.msg.replace(/ (-?\d+)$/, (m, n) => " " + rpt(+n))));
      const q = PF8.q;
      if (q && q.wantAt === ended && PF8.tx !== 0) {       // their answer to what we sent
        q.wantAt = null;
        let msg;
        if (q.role === "ans") msg = q.step === 0 ? `${me()} ${q.call} ${rpt(-8 - Math.round(hstr(q.call) * 8))}` : q.step === 1 ? `${me()} ${q.call} RR73` : null;
        else {
          if (q.step === 0 && !q.call) { q.snr = -9 - Math.floor(hstr(String(ended)) * 9); q.call = "DEMO" + (2 + Math.floor(hstr(String(ended)) * 8)) + String.fromCharCode(65 + Math.floor(hstr(String(ended + 1)) * 26)) + "Q"; q.grid = gridOf(ended % 97); }
          msg = q.step === 0 ? `${me()} ${q.call} ${q.grid}` : q.step === 1 ? `${me()} ${q.call} R${rpt(-11)}` : q.step === 2 ? `${me()} ${q.call} 73` : null;
        }
        if (msg) {
          const line = ftLine(ended, q.snr || -9, q.hz || PF8.af, msg);
          PF8.reply = line;
          if (q.step < 2 || q.role === "ans") { q.step++; q.heard = line; if (PF8.auto) ftNext(); else PF8.tx = 0; }   // MANUAL sequence: tap their line
        }
      }
    }
    PF8.cnt = L2.length;
    L2.sort((a, b) => a[3] - b[3]);
    if (PF8.reply) { L2.push(PF8.reply); PF8.reply = null; }   // the answer to us: last, red
    PF8.lines = PF8.lines.concat(L2).slice(-60);
    // AUTO HUNT: nothing running = the best NEW / BAND CQ of this slot
    if (PF8.hunt && !PF8.tx && !PF8.q) {
      const c = L2.filter(l => l[4].startsWith("CQ ") && (l[5] === 3 || l[5] === 2) && !PF8.tried.has(sender(l[4])) && !/^CQ (NA|EU|SA|AF|OC|JA) /.test(l[4]))
        .sort((a, b) => b[5] - a[5] || b[1] - a[1]);
      if (c.length) ftAnswer(c[0], true);
    }
  }
  // our TX: at the start of our half
  if (PF8.tx === 1 && (cyc & 1) === PF8.odd && ms < 2000 && PF8.sentCyc !== cyc) {
    PF8.sentCyc = cyc; PF8.tx = 2; PF8.air = PF8.msg;
    R.ftx = PF8.af; tx(true, true);
    setTimeout(ftSent, Math.max(500, L * 0.84 - ms));
  }
}
function ftSent() {
  if (PF8.tx !== 2) return;
  R.ftx = 0; if (R.tx) tx(false, true);
  const q = PF8.q, cyc = Math.floor(Date.now() / ftL());
  PF8.tx = 1; PF8.tries++;
  if (!q) {                               // our CQ without a QSO yet
  } else if ((q.role === "ans" && q.step >= 2) || (q.role === "cq" && q.step >= 2 && /RR73$/.test(PF8.air))) {
    if (q.role === "cq") ftLog(q.call);
    PF8.tx = 0; PF8.msg = ""; PF8.q = null; return;
  }
  if (q) q.wantAt = cyc;                  // they answer in the half that starts now
  if (PF8.tries >= (q && q.role === "cq" && q.step === 0 ? 10 : 6)) { PF8.tx = 0; ftNote("FT8: no answer, TX stopped"); PF8.q = null; }
}
function ftHalt() { if (PF8.tx === 2) { R.ftx = 0; if (R.tx) tx(false, true); } PF8.tx = 0; PF8.q = null; }
function huntSet(on, why) {
  if (on) { PF8.hunt = 1; PF8.auto = true; PF8.huntAt = Date.now(); PF8.huntQ = 0; PF8.tried.clear(); ftNote("AUTO HUNT on: calls NEW / BAND CQs, 30 min, HALT stops"); }
  else if (PF8.hunt) { PF8.hunt = 0; ftNote(`AUTO HUNT off${why ? " (" + why + ")" : ""}: ${PF8.huntQ} QSO${PF8.huntQ === 1 ? "" : "s"}, back to MANUAL`); }
}
function ftTap(n) {
  const l = PF8.lines[n]; if (!l) return;
  const w = l[4].split(" ");
  if (PF8.q && w[0] === me() && w[1] === PF8.q.call && l === PF8.q.heard && !PF8.auto) { ftNext(); return; }
  if (w[0] === me()) return;
  if (PF8.tx === 2) ftHalt();
  ftAnswer(l, false);
}

// the decoder tabs: the P4 sets the radio up for each (FT8 / FT4: USB on the FT8 frequency in this demo)
function decSet(p) {
  if (P.dec === p) return;
  ftHalt(); cwStop();
  P.dec = p; R.dec = p > 0;
  const b = B();
  if (p === 2 || p === 3) { D.tab = "FT8"; R.md = "USB"; R.fil = 2; tune(b.ft8); PF8.last = null; }
  else if (p === 1) {
    D.tab = "CW"; R.md = "CW"; R.fil = 1;
    const c = stations(R.bi).filter(s => s.t === "cw" && s.f >= R.wlo && s.f <= R.wlo + R.span).sort((a, b) => b.db - a.db)[0];
    if (c) tune(c.f);
  } else if (p === 8) {
    D.tab = "RTTY"; R.md = "LSB"; R.fil = 1;
    const r = stations(R.bi).find(s => s.t === "rtty");
    if (r) tune(r.f + 1000);
  }
  if (p === 0) { R.dec = false; if (PF8.hunt) huntSet(0, null); }
}
function cwView() {
  const c = D.cwtx; if (!c) return { on: false, t: "", sent: 0, wpm: D.cwWpm };
  const i = Math.floor((performance.now() / 1000 - c.t0) / c.dot);
  let n = 0; for (const k in c.bits.ends) if (+k <= i) n++;
  return { on: true, t: c.text, sent: Math.min(n, c.text.length), wpm: D.cwWpm };
}

// DX cluster spots of the band (made-up DEMO calls)
const DXC = {};
function spots() {
  if (DXC[R.bi]) return DXC[R.bi];
  const b = B(), out = [], st = stations(R.bi);
  st.filter(s => s.t === "cw").slice(0, 4).forEach(s => out.push([s.f, callOf(s.id), `CW ${Math.round(1.2 / s.dot)} WPM`, 1]));
  out.push([b.ft8 + 1000, callOf(st.find(s => s.t === "ft8").id + 1), "FT8 -12 dB", 2]);
  const r = st.find(s => s.t === "rtty"); if (r) out.push([r.f, "DEMO2R", "RTTY 45 Bd", 2]);
  st.filter(s => s.t === "ssb").filter((s, i, a) => a.findIndex(x => x.f === s.f) === i).slice(0, 3).forEach(s => out.push([s.f, callOf(s.id + 50), "59 QSL? good signal", 0]));
  return (DXC[R.bi] = out.map((s, i) => [s[0], s[1], s[2], callOf(i * 13 + 5), "", 2 + Math.floor(hstr(s[1]) * 25), s[3]]));
}

// the AUDIO SCOPE line: 0 .. 3 kHz, 0 .. 100 per bin (as hex pairs)
function scopeHex(t) {
  const n = 64, v = new Array(n).fill(0).map(() => 14 + Math.random() * 8);
  const put = (af, lv) => { const i = Math.round(af / 3000 * n); if (i >= 0 && i < n) v[i] = Math.max(v[i], lv); };
  if (R.tx) { for (let i = 3; i < 50; i++) v[i] = Math.max(v[i], 30 + 40 * txEnv(t) * Math.exp(-Math.pow((i - 14) / 12, 2)) + Math.random() * 8); }
  else {
    const f = rxF(), [a, b2] = passband(f), md = R.md, fl = B().fl;
    const toA = rf => md === "USB" ? rf - f : md === "LSB" ? f - rf : md === "CW" ? rf - f + 600 : Math.abs(rf - f);
    for (const s of stations(R.bi)) {
      if (s.f < a - 3e3 || s.f > b2 + 3e3) continue;
      const lv = Math.min(95, 30 + (s.db - fl) * 1.4);
      if (s.t === "cw") { if (s.f >= a && s.f <= b2 && cwKey(s, t)) put(toA(s.f), lv); }
      else if (s.t === "ft8") { const k = ft8On(s, t); if (k >= 0 && s.f >= a && s.f <= b2) put(toA(s.f) + k * 6.25, lv); }
      else if (s.t === "rtty") { if (rttyOn(s, t)) put(toA(rttyBit(s, t) ? s.f : s.f - 170), lv); }
      else { const e = ssbEnv(s, t); if (e > 0.05) for (let af = 300; af < 2700; af += 47) { const rf = s.f + s.sb * af; if (rf >= a && rf <= b2) put(toA(rf), lv * e * (0.6 + 0.4 * Math.random())); } }
    }
  }
  return v.map(x => Math.max(0, Math.min(100, Math.round(x))).toString(16).padStart(2, "0")).join("");
}

let scopeAt = 0, scopeTxt = "";
function scopeNow(t) { if (performance.now() - scopeAt > 250) { scopeAt = performance.now(); scopeTxt = scopeHex(t); } return scopeTxt; }   // 4 a second, as the P4
let pkAt = 0, pkV = -40;
function scopePk() { if (performance.now() - pkAt > 1500) { pkAt = performance.now(); pkV = Math.round(-50 + Math.random() * 20); } return pkV; }
function send(c) {
  const a = c.split(" "), n = +a[1];
  lastCmd = c;
  if (a[0] === "tune") { tune(n); return; }
  if (c === "chip FILTER") { R.fil = (R.fil + 1) % 3; return; }
  if (c === "chip STEP") { R.step = STEPS[(STEPS.indexOf(R.step) + 1) % STEPS.length]; return; }
  if (c === "chip AGC") { R.agc = (R.agc + 1) % 3; return; }
  if (c === "chip TONE") { R.tone = (R.tone + 1) % 3; toast("TONE " + TONEN[R.tone]); return; }
  if (c === "chip VOL-" || c === "chip VOL+") { R.vol = Math.max(0, Math.min(100, R.vol + (c.endsWith("+") ? 10 : -10))); toast(`VOL ${R.vol} %`); return; }
  if (a[0] === "mute") { R.mute = n === 1; return; }
  if (c === "flock -1") { R.lock = !R.lock; return; }
  if (a[0] === "ispan") {
    const i = SPANS.indexOf(R.span), j = Math.max(1, Math.min(SPANS.length - 1, i + n));
    if (SPANS[j] <= spanMax() && j !== i) { R.span = SPANS[j]; R.wlo = Math.round((R.f - R.span / 2) / 5e3) * 5e3; fixWindow(); wfClear(); }
    return;
  }
  if (a[0] === "hfpop") { if (n === 100) P.band = false; else { bandGo(n); P.band = false; P.dec && decSet(0); } return; }
  if (c === "txtoggle") { if (R.tx) tx(false); else { R.two = false; tx(true); } P.txAt = performance.now(); return; }
  if (a[0] === "set" && a[1] === "txlevel") { setTx(+a[2]); return; }
  if (a[0] === "decpop") {
    if (n === 6) { decSet(R.md === "CW" ? 1 : 2); return; }
    if (n === 5) { decSet(0); return; }
    if (n === 1 || n === 2 || n === 3) { P.dec = -1; decSet(n); return; }
    if (n === 37) { decSet(8); return; }
    if (n === 4) { PF8.lines = []; D.cw = ""; D.rt = ""; return; }
    if (n === 7) { ftHalt(); PF8.q = { role: "cq", step: 0, call: "", hz: PF8.af }; PF8.msg = `CQ ${me()} ${MYGRID}`; PF8.tries = 0; const L = ftL(), now = Date.now(); PF8.odd = (Math.floor(now / L) + (now % L < 2000 ? 0 : 1)) & 1; PF8.tx = 1; return; }
    if (n === 8) { PF8.auto = !PF8.auto; return; }
    if (n === 9) { ftHalt(); if (PF8.hunt) huntSet(0, "HALT"); return; }
    if (n === 38) { huntSet(!PF8.hunt, null); return; }
    if (n === 39) { if (PF8.tx !== 2) PF8.odd ^= 1; return; }
    if (n === 70) { P.rev = !P.rev; return; }
    if (n === 71) { P.baud = (P.baud + 1) % 3; return; }
    if (n >= 72 && n <= 75) { cwSend([`CQ CQ DE ${me()} ${me()} K`, me(), "5NN", "TU 73"][n - 72]); return; }
    if (n === 76) { P.kb = ""; return; }
    if (n === 77 || n === 78) { D.cwWpm = Math.max(8, Math.min(40, D.cwWpm + (n === 78 ? 2 : -2))); return; }
    if (n === 79) { cwStop(); return; }
    return;
  }
  if (a[0] === "kb") { if (P.kb === null) return; if (n === 3) { if (P.kb.trim()) cwSend(P.kb.trim()); P.kb = null; } else P.kb += String.fromCharCode(n); return; }
  if (a[0] === "decline") { ftTap(n); return; }
  if (a[0] === "tools") {
    const map = { 1: 2, 2: 3, 3: 4, 7: 5, 9: 6 };
    if (n === 0) P.tools = 1; else if (n === 100) P.tools = 0; else if (map[n]) P.tools = map[n];
    else if (n === 5) { if (R.tx) tx(false); swrStart(); } else if (n === 6) swrStop("STOP");
    else if (n === 13) P.qon = !P.qon; else if (n === 14) P.busy = performance.now() + 2500;
    else if (n === 300) P.meter1 = performance.now();
    return;
  }
  if (a[0] === "dx") {
    const s = spots()[n]; if (!s) return;
    if (P.dec) decSet(0);
    R.md = s[6] === 1 ? "CW" : s[6] === 2 ? "USB" : B().md; R.fil = 1;
    tune(s[0] - (s[6] === 2 ? 1000 : 0)); return;
  }
  if (a[0] === "dxcfg") { if (a[1] === "0" || a[1] === "1") P.dxOn = a[1] === "1"; else toast("Demo: the cluster host is not used"); return; }
}
let lastCmd = "";
function tap(k) {
  if (k === "band") P.band = true;
  else if (k === "nr") R.nr = NRV[(NRV.indexOf(R.nr) + 1) % NRV.length];
  else if (k === "mode") { modeStep(); R.fil = 1; }
}

// the P4's JSON, built every frame from the simulation
let smDbm = -120, poNow = 0;
function buildS(t) {
  const b = B(), ftp = P.dec === 2 || P.dec === 3;
  const m1 = performance.now() - P.meter1 < 6000;
  const sw = R.swr;
  S = {
    scr: "main", pfm: false, rtl: false, f: R.f, mode: R.md, filt: filHz(), step: R.step, nr: R.nr, agc: AGCN[R.agc],
    flk: R.lock, mute: R.mute, tx: R.tx, rtxs: 0, s: smDbm, rpwr: R.pw, txl: R.pw,
    tot: R.tx && !R.ftx && !D.cwtx ? Math.max(0, 60 - Math.floor((performance.now() - P.txAt) / 1000)) : -1,
    po: R.tx ? poNow : -1, swr: R.tx ? swrAt(R.f) : -1, alc: R.tx ? Math.round(20 + 60 * Math.min(1, poNow / Math.max(1, R.pw))) : -1,
    comp: R.tx && m1 ? 4 + 10 * Math.min(1, poNow / Math.max(1, R.pw)) : -1, ida: R.tx && m1 ? 1.2 + poNow * 0.2 : -1, vd: 13.8 - (R.tx ? poNow * 0.006 : 0),
    pdec: P.dec, dcall: me(), dtime: true, dslot: Date.now() % 15000, dcnt: PF8.cnt,
    dl: PF8.lines.map(l => [l[0], l[1], l[2], l[3], l[4], mark(sender(l[4]))]), dtx: PF8.tx, dtxm: PF8.tx === 2 ? PF8.air : PF8.msg, dtxaf: PF8.af, dodd: !!PF8.odd, dauto: PF8.auto,
    dhunt: [PF8.hunt, PF8.hunt ? Math.ceil((30 * 60000 - (Date.now() - PF8.huntAt)) / 60000) : 0, PF8.huntQ],
    dcw: P.dec === 8 ? D.rt : D.cw, dwpm: P.dec === 8 ? [4545, 5000, 7500][P.baud] : D.cwWpmRx || 0, dtone: 600, drev: P.rev, cwtx: cwView(),
    hf: {
      icom: "IC-7300", band: b.n,
      pop: P.band ? { rows: BANDS.map(x => [x.n, "", (x.f / 1e6).toFixed(3), x.md]), cur: R.bi } : null,
      dx: { on: P.dxOn, s: P.dxOn ? spots().map(s => s.concat([mark(s[1])])) : [], l: P.dxOn ? `demo cluster: ${spots().length} spots on ${b.n}` : "the DX cluster is OFF", h: "", port: 0 },
      tools: {
        p: P.tools, tx: R.tx, pk: scopePk(), sp: P.tools === 3 ? scopeNow(t) : "",
        sw: sw ? { r: sw.run, n: sw.n, g: sw.pts.length, po: 50, e: sw.run ? "" : sw.why === "done" ? "done" : "stopped", lo: Math.round(sw.lo / 1000), hi: Math.round(sw.hi / 1000), v: sw.pts.map(p => Math.round(p[1] * 100)), atu: 0 }
          : { n: 25, lo: Math.round(R.wlo / 1000), hi: Math.round((R.wlo + R.span) / 1000) },
        dxl: { n: [57 + PF8.worked.size, 121, 63], c: [30, 108, 15], cty: "country list: 340 entities (demo)", l: ["SD card log", "Club Log (demo numbers)", "QRZ logbook (demo numbers)"], tok: true, qon: P.qon, busy: performance.now() < P.busy },
      },
    },
  };
}

/* ---------------- the loop ---------------- */
let nextSw = 0;
const tst = document.getElementById("toast");
function frame() {
  const now = performance.now(), t = now / 1000;
  if (now >= nextSw) {
    nextSw = now + 140;                    // ~7 sweeps a second, as the IC-7300 over CI-V
    wfRows(sweep(t));
    decTick(t);
    ftTick();
    const lv = rxLevel(t);
    smDbm += (lv.sig - smDbm) * (lv.sig > smDbm ? 0.6 : 0.25);
    poNow = R.tx ? R.pw * (D.cwtx ? cwKeyNow(t) * 0.98 : (R.two || R.ftx) ? 0.98 : txEnv(t)) : 0;
  }
  vLo = R.wlo / 1e6; vHi = (R.wlo + R.span) / 1e6;
  buildS(t);
  lastMsg = now;
  phFrame();
  if (!PH.titled) { PH.titled = true; document.title = "Satcom Remote - phone page demo"; }
  const on = R.toastT > now;
  tst.classList.toggle("on", on);
  if (on && tst.textContent !== R.toast) tst.textContent = R.toast;
  requestAnimationFrame(frame);
}

// start: the radio socket is on, 40 m LSB
SOCK.forEach(s => { s.on = true; s.since = Date.now(); });
try { const c = sessionStorage.getItem("sr.call"); if (c) CALL = c; } catch (e) {}
try { history.replaceState(null, "", location.pathname); } catch (e) {}
requestAnimationFrame(frame);

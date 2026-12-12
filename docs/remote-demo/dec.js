// Satcom Remote demo: the DECODER (hold MODE), as on the P4: FT8 with tap-to-reply, CW and RTTY text, help card.
"use strict";

const D = { tab: "FT8", ft: [], cw: "", rt: "", lastCyc: null, cwLast: {}, rtLast: {}, qso: null, txOn: false, cwtx: null, cwWpm: 20, nDec: 0 };
const TABS = ["CW", "FT8", "FT4", "RTTY", "SSTV", "KG-STV"];
let modeHint = 0;
function modeStep() {
  const L = ["LSB", "USB", "CW", "AM"]; R.md = L[(L.indexOf(R.md) + 1) % L.length]; R.fil = 1;
  if (!modeHint++) toast("Tip: HOLD the MODE key to open the decoders");
}
function decOpen() { R.dec = true; R.pop = null; R.tools = 0; R.help = false; D.tab = R.md === "CW" ? "CW" : D.tab === "CW" ? "FT8" : D.tab; }
function decClose() { R.dec = false; cwStop(); }

/* made-up demo callsigns (never real ones) */
function callOf(id) { return "DEMO" + (id % 9 + 1) + String.fromCharCode(65 + (id * 7) % 26); }
function gridOf(id) { return String.fromCharCode(65 + id % 18) + String.fromCharCode(65 + (id * 5) % 18) + (id % 10) + ((id * 3) % 10); }
const MYGRID = "MK82";
function utcStr(sec) { const d = new Date(sec * 1000); return [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(n => String(n).padStart(2, "0")).join(":"); }
function ftReady() { const b = B(); return R.md === "USB" && Math.abs(R.f - b.ft8) < 2500; }

function ftDecode(cyc) {
  const b = B(), lines = [], fl = b.fl;
  for (const s of stations(R.bi)) {
    if (s.t !== "ft8" || (cyc & 1) !== s.par || hash(cyc, s.id, 3) > s.use) continue;
    const hz = Math.round(s.f - R.f); if (hz < 200 || hz > 3000) continue;
    const me = callOf(s.id), k = hash(cyc, s.id, 9), other = callOf(s.id + 3 + Math.floor(k * 20));
    const msg = k < .35 ? `CQ ${me} ${gridOf(s.id)}` : k < .55 ? `${other} ${me} ${gridOf(s.id)}` : k < .7 ? `${other} ${me} ${Math.round(-20 + k * 20)}` : k < .85 ? `${other} ${me} RR73` : `${other} ${me} 73`;
    const snr = Math.max(-24, Math.min(20, Math.round(s.db - fl - 24 + (hash(cyc, s.id, 4) - .5) * 4)));
    lines.push({ t: cyc * 15, db: snr, dt: (hash(cyc, s.id, 5) * 1.2 - .2).toFixed(1), hz, msg, cq: k < .35, call: me, par: cyc & 1 });
  }
  return lines;
}
function ftTx(msg, hz) {
  D.txOn = true; R.ftx = hz; tx(true, true);
  D.ft.unshift({ t: Math.floor(Date.now() / 15000) * 15, db: "", dt: "", hz, msg, tx: true });
  setTimeout(() => { D.txOn = false; R.ftx = 0; if (R.tx) tx(false); }, 12600);
}
function decTick(t) {
  const cyc = Math.floor(Date.now() / 1000 / 15), u = Date.now() / 1000 - cyc * 15;
  if (D.lastCyc === null) D.lastCyc = cyc;
  if (cyc !== D.lastCyc) {
    const ended = cyc - 1;
    D.lastCyc = cyc;
    if (R.dec && D.tab === "FT8" && ftReady() && SOCK[1].on) {
      const L = ftDecode(ended), q = D.qso;
      if (q && (ended & 1) === q.theirPar && q.sent > q.got && q.sent < 3) {
        L.unshift({ t: ended * 15, db: -8, dt: "0.3", hz: q.hz, msg: `${CALL} ${q.call} ${q.sent === 1 ? "-12" : "RR73"}`, me: true });
        q.got = q.sent;
      }
      D.nDec = L.length;
      D.ft = L.concat(D.ft).slice(0, 40);
      if (q && (cyc & 1) === q.ourPar && q.sent === q.got && q.sent < 3) {
        ftTx(`${q.call} ${CALL} ${["", "R-09", "73"][q.sent] || MYGRID}`.replace(/ $/, "") + (q.sent === 0 ? "" : ""), q.hz);
        if (q.sent === 0) D.ft[0].msg = `${q.call} ${CALL} ${MYGRID}`;
        q.sent++;
        if (q.sent === 3) { const c = q.call; D.qso = null; setTimeout(() => toast(`QSO with ${c} saved in the LOGBOOK`), 13000); }
      }
    }
  }
  // CW decoder: the strongest keyed station in the passband
  if (R.dec && D.tab === "CW" && R.md === "CW" && !R.tx) {
    const [a, b] = passband(rxF()); let best = null;
    for (const s of stations(R.bi)) if (s.t === "cw" && s.f >= a - 40 && s.f <= b + 40 && (!best || s.db > best.db)) best = s;
    if (best) {
      const pos = Math.floor((t + best.off) / best.dot), last = D.cwLast[best.id];
      if (last !== undefined && pos > last) for (let k = last + 1; k <= Math.min(pos, last + 400); k++) { const c = best.bits.ends[k % best.bits.length]; if (c && !(c === " " && D.cw.endsWith(" "))) D.cw += c; }
      D.cwLast[best.id] = pos; D.cwWpmRx = Math.round(1.2 / best.dot);
      if (D.cw.length > 600) D.cw = D.cw.slice(-400);
    }
  }
  // RTTY decoder: both tones in the passband
  if (R.dec && D.tab === "RTTY" && (R.md === "LSB" || R.md === "USB") && !R.tx) {
    const [a, b] = passband(rxF());
    for (const s of stations(R.bi)) {
      if (s.t !== "rtty" || s.f - 170 < a || s.f > b) continue;
      const ci = rttyChar(s, t), last = D.rtLast[s.id];
      if (rttyOn(s, t) && last !== undefined && ci > last) for (let k = last + 1; k <= Math.min(ci, last + 50); k++) D.rt += s.txt[k % s.txt.length];
      D.rtLast[s.id] = ci;
      if (D.rt.length > 600) D.rt = D.rt.slice(-400);
    }
  }
}

/* CW sending (preview of the next build) */
function cwSend(text) {
  if (!SOCK[1].on) return toast("Radio socket is OFF");
  if (R.md !== "CW") { R.md = "CW"; R.fil = 1; }
  const bits = morseBits(text.toUpperCase());
  D.cwtx = { text: text.toUpperCase(), bits, t0: performance.now() / 1000, dot: 1.2 / D.cwWpm };
  tx(true, true);
}
function cwStop() { if (D.cwtx) { D.cwtx = null; if (R.tx) tx(false); } }
function cwKeyNow(t) {
  const c = D.cwtx; if (!c) return 0;
  const i = Math.floor((t - c.t0) / c.dot);
  if (i >= c.bits.length) { cwStop(); return 0; }
  return c.bits[i];
}

/* drawing */
function wrapLines(s, maxW, font) {
  g.font = font; const out = []; let line = "";
  for (const w of s.split(/(?<= )/)) {
    if (g.measureText(line + w).width > maxW && line) { out.push(line); line = ""; }
    line += w;
    while (g.measureText(line).width > maxW) { let k = line.length; while (k > 1 && g.measureText(line.slice(0, k)).width > maxW) k--; out.push(line.slice(0, k)); line = line.slice(k); }
  }
  out.push(line); return out;
}
function goBtn(x, y, label, fn) { key(x, y, 240, 44, label, null, fn, { bg: "#1f6b31", bd: "#5fe07a", f1: 17 }); }
function drawDec(t) {
  const x = 510, y = 285, w = 908, h = 497;
  hit(x, y, w, h, () => {});
  rr(x, y, w, h, 14, "rgba(10,12,18,.97)", "#f0a030", 2);
  txt("DECODER", x + 32, y + 28, F(22), "#c9d2e3");
  txt(CALL + "  " + MYGRID, x + 160, y + 28, F(16), "#55d66b");
  let tx0 = x + 300;
  for (const tb of TABS) {
    g.font = F(15); const tw = Math.max(60, g.measureText(tb).width + 26), on = D.tab === tb;
    rr(tx0, y + 10, tw, 36, 18, on ? "#1d4a2a" : "#1f2633", on ? "#5fe07a" : "#3b465b", 1.5);
    txt(tb, tx0 + tw / 2, y + 29, F(15), on ? "#fff" : "#a9b4c8", "center");
    hit(tx0, y + 10, tw, 36, () => { D.tab = tb; if (tb === "CW" && R.md !== "CW") toast("CW decoder: set MODE to CW"); });
    tx0 += tw + 6;
  }
  key(x + w - 118, y + 10, 104, 38, "EXIT", null, () => decClose(), { f1: 17 });
  const fmt = (R.f / 1e6).toFixed(5).slice(0, -1);
  txt(fmt.replace(/(\.\d{3})(\d)/, "$1.$2") + "0  " + R.md, x + 32, y + 78, F(19), "#fff");
  const bx = x + 20, by = y + 116, bw = w - 40, bh = 300;
  rr(bx, by, bw, bh, 6, "#04060b", "#2d3442", 1);
  key(x + w - 160, y + h - 58, 140, 44, "CLEAR", null, () => { D.ft = []; D.cw = ""; D.rt = ""; }, { bg: "#2a2008", bd: "#f0a030", c1: "#ffd34d", f1: 17 });

  if (D.tab === "FT8") {
    const u = (Date.now() / 1000) % 15;
    txt(ftReady() ? D.nDec + " decodes" : "not on FT8", x + 330, y + 78, F(17), ftReady() ? "#55d66b" : "#f0a030");
    rr(x + 540, y + 70, 330, 12, 6, "#2a3040"); g.fillStyle = D.txOn ? "#e03030" : "#f0a030"; g.fillRect(x + 542, y + 72, 326 * u / 15, 8);
    txt(D.txOn ? "TX " + (15 - u).toFixed(1) + " s" : "next " + (15 - u).toFixed(1) + " s", x + 870, y + 98, F(13, 400), "#a9b4c8", "right");
    if (!ftReady()) {
      txt("FT8 on " + B().n + " is " + (B().ft8 / 1e6).toFixed(3) + " MHz USB.", bx + 30, by + 60, F(18, 400), "#c9d2e3");
      goBtn(bx + 30, by + 90, "GO " + (B().ft8 / 1e6).toFixed(3) + " USB", () => { R.md = "USB"; R.fil = 2; tune(B().ft8); });
      txt("Decodes appear every 15 s. Tap a CQ line to answer it.", bx + 30, by + 170, F(16, 400), "#a9b4c8");
    } else {
      const cols = [bx + 12, bx + 130, bx + 200, bx + 270, bx + 350];
      ["UTC", "dB", "DT", "Hz", "MESSAGE"].forEach((c, i) => txt(c, cols[i], by - 12, F(13, 400), "#a9b4c8"));
      D.ft.slice(0, 11).forEach((l, i) => {
        const yy = by + 16 + i * 26;
        if (l.cq || l.me || l.tx) { g.fillStyle = l.tx ? "#3a2a08" : l.me ? "#3a1030" : "#163a20"; g.fillRect(bx + 4, yy - 12, bw - 8, 24); }
        const col = l.tx ? "#ffd34d" : l.me ? "#ff9ad8" : l.cq ? "#7ef09a" : "#e6ebf5";
        txt(utcStr(l.t), cols[0], yy, FM(16), col); txt(l.tx ? "TX" : (l.db > 0 ? "+" : "") + l.db, cols[1], yy, FM(16), col);
        txt(String(l.dt), cols[2], yy, FM(16), col); txt(String(l.hz), cols[3], yy, FM(16), col); txt(l.msg, cols[4], yy, FM(16), col);
        if (l.cq && !D.qso) hit(bx, yy - 12, bw, 24, () => {
          const cyc = Math.floor(Date.now() / 15000);
          D.qso = { call: l.call, hz: l.hz, theirPar: l.par, ourPar: 1 - l.par, sent: 0, got: 0 };
          toast(`Calling ${l.call}: you TX in the next slot`);
          if ((cyc & 1) === D.qso.ourPar && (Date.now() / 1000) % 15 < 4) { ftTx(`${l.call} ${CALL} ${MYGRID}`, l.hz); D.qso.sent = 1; }
        });
      });
      if (!D.ft.length) txt("Waiting for the end of the 15 s slot...", bx + 30, by + 60, F(16, 400), "#a9b4c8");
    }
    txt(D.qso ? `QSO with ${D.qso.call}: answer every 15 s, saved in the LOGBOOK at 73` : "Tap a green CQ line to answer it (demo TX, nothing is sent)", x + 32, y + h - 36, F(15, 400), D.qso ? "#ffd34d" : "#a9b4c8");
    if (D.qso) key(x + w - 320, y + h - 58, 140, 44, "STOP QSO", null, () => { D.qso = null; if (D.txOn) { D.txOn = false; R.ftx = 0; tx(false); } }, { bg: "#3a1214", bd: "#d04848", f1: 15 });
  } else if (D.tab === "CW") {
    txt(R.md === "CW" ? "CW  " + (D.cwWpmRx ? D.cwWpmRx + " WPM" : "") : "set MODE CW", x + 330, y + 78, F(17), R.md === "CW" ? "#55d66b" : "#f0a030");
    if (R.md !== "CW" || !D.cw) {
      const s = stations(R.bi).filter(s => s.t === "cw").sort((a, b) => b.db - a.db)[0];
      txt(R.md !== "CW" ? "CW decode works in MODE CW." : "Tune onto a CW signal (dots and dashes on the waterfall).", bx + 30, by + 40, F(17, 400), "#c9d2e3");
      if (s) goBtn(bx + 30, by + 66, "GO " + (s.f / 1e6).toFixed(4) + " CW", () => { R.md = "CW"; R.fil = 1; tune(s.f); D.cw = ""; });
    }
    const L = wrapLines(D.cw, bw - 30, FM(20)).slice(-6);
    L.forEach((l, i) => txt(l, bx + 16, by + (D.cw ? 24 : 140) + i * 28, FM(20), "#e6ebf5"));
    // CW sending (preview)
    const sy = by + 190;
    g.fillStyle = "#2d3442"; g.fillRect(bx + 10, sy - 8, bw - 20, 1);
    txt("CW SEND  (preview: comes in the next build)", bx + 14, sy + 10, F(14), "#ffd34d");
    const macros = [["CQ", `CQ CQ CQ DE ${CALL} ${CALL} K`], ["599", `599 599 TU`], ["TU 73", `TU 73 DE ${CALL} EE`], ["TYPE...", null]];
    macros.forEach((m, i) => key(bx + 14 + i * 128, sy + 28, 118, 44, m[0], null, () => {
      if (D.cwtx) return;
      let s = m[1]; if (!s) { s = prompt("Text to send in CW", "") || ""; s = s.replace(/[^A-Za-z0-9 ]/g, "").slice(0, 60); if (!s) return; }
      cwSend(s);
    }, { f1: 16 }));
    key(bx + 530, sy + 28, 54, 44, "–", null, () => { D.cwWpm = Math.max(10, D.cwWpm - 2); }, { f1: 20 });
    txt(D.cwWpm + " WPM", bx + 640, sy + 50, F(17), "#fff", "center");
    key(bx + 696, sy + 28, 54, 44, "+", null, () => { D.cwWpm = Math.min(35, D.cwWpm + 2); }, { f1: 20 });
    if (D.cwtx) {
      const c = D.cwtx, i = Math.floor((performance.now() / 1000 - c.t0) / c.dot);
      let done = 0; for (const k in c.bits.ends) if (+k <= i) done++;
      txt("Sending: ", bx + 14, sy + 92, F(16), "#ff9a9a");
      g.font = FM(17); const sent = c.text.replace(/ +/g, " ").slice(0, done);
      txt(sent, bx + 100, sy + 92, FM(17), "#ffd34d"); txt(c.text.replace(/ +/g, " ").slice(done), bx + 100 + g.measureText(sent).width, sy + 92, FM(17), "#6b7488");
      key(x + w - 320, y + h - 58, 140, 44, "STOP", null, () => cwStop(), { bg: "#3a1214", bd: "#d04848", f1: 17 });
    }
  } else if (D.tab === "RTTY") {
    const [a, b2] = passband(rxF());
    const st = stations(R.bi).find(s => s.t === "rtty");
    const on = st && st.f - 170 >= a && st.f <= b2;
    txt(on ? "RTTY 45 Bd  shift 170" : "not on RTTY", x + 330, y + 78, F(17), on ? "#55d66b" : "#f0a030");
    if (!on && st) {
      txt("RTTY is decoded from the radio's audio (mark 2125 Hz, LSB).", bx + 30, by + 40, F(17, 400), "#c9d2e3");
      goBtn(bx + 30, by + 66, "GO " + ((st.f + 2125) / 1e6).toFixed(4) + " LSB", () => { R.md = "LSB"; R.fil = 2; tune(st.f + 2125); D.rt = ""; });
    } else if (!st) txt("No RTTY on this band in the demo. Try 40 m or 20 m.", bx + 30, by + 40, F(17, 400), "#c9d2e3");
    const L = wrapLines(D.rt, bw - 30, FM(20)).slice(-8);
    L.forEach((l, i) => txt(l, bx + 16, by + (on ? 24 : 150) + i * 28, FM(20), "#e6ebf5"));
  } else {
    const info = { FT4: ["FT4 works like FT8 with 7.5 s slots.", "Try the FT8 tab in this demo."],
      SSTV: ["SSTV pictures decode here and can be sent back", "(14.230 MHz USB). Pictures are not in the demo."],
      "KG-STV": ["KG-STV pictures decode here and can be sent back.", "Pictures are not in the demo."] }[D.tab];
    info.forEach((l, i) => txt(l, bx + 30, by + 50 + i * 30, F(18, 400), "#c9d2e3"));
  }
}

function drawHelp() {
  const x = 230, y = 120, w = 1000, h = 600;
  hit(0, 0, W, H, () => { R.help = false; });
  rr(x, y, w, h, 14, "rgba(10,14,24,.98)", "#5a7fc0", 2);
  hit(x, y, w, h, () => {});
  txt("HOW TO", x + 28, y + 34, F(24), "#ffd34d");
  key(x + w - 60, y + 12, 44, 40, "✕", null, () => { R.help = false; }, { f1: 18 });
  const rows = [
    ["PTT", "Tap TX PTT (bottom right), or press SPACE on a PC keyboard. Your phone or PC mic goes over the network to the radio's USB audio. A Bluetooth mic button works too."],
    ["DIGITAL", "HOLD the MODE key (0.6 s) to open the DECODER: FT8, FT4, RTTY, SSTV, KG-STV, CW. Tap a CQ line to answer it; the box sends from the radio, no PC."],
    ["CW", "MODE CW, then the CW tab decodes the signal you tune. CW sending from macros and the keyboard is coming (preview in the demo)."],
    ["TUNE", "Tap the waterfall, drag it, use the mouse wheel, or tap the top / bottom half of a digit. STEP sets the underlined digit."],
    ["TOOLS", "Meters (Po, SWR, ALC, COMP, Id, Vd), the audio scope and the SWR graph of your antenna."],
    ["POWER", "EXIT, then POWER: the 4 shack sockets, ALL ON in order and ALL OFF in reverse."],
  ];
  let yy = y + 80;
  for (const [k, v] of rows) {
    txt(k, x + 28, yy + 12, F(18), "#55d66b");
    const L = wrapLines(v, w - 200, F(17, 400));
    L.forEach((l, i) => txt(l, x + 160, yy + 12 + i * 24, F(17, 400), "#e6ebf5"));
    yy += Math.max(1, L.length) * 24 + 26;
  }
}

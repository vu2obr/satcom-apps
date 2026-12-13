// Satcom Remote demo: the IC-7300 PHONE PAGE (/phone) of the Satcom P4 build 183z160, unchanged except:
// icomOn() -> phIcom() (the demo has its own icomOn), FULL PAGE links -> the demo, no own frame loop.
"use strict";
const PH = { built: false, cv: null, g: null, drag: null, tuneAt: 0, txHeld: null, sheet: "", lastKey: "" };
function phPct(k) { try { const v = +localStorage.getItem(k); return v >= 50 && v <= 300 ? v : 100; } catch (e) { return 100; } }
function phRxK() { if (!PHONE) return 1; const p = phPct("satcom_ph_rx") / 100; return p * p; }
function phMicK() { return PHONE ? phPct("satcom_ph_mic") / 100 : 1; }
function phEl(id) { return document.getElementById(id); }
function phBuild() {
  PH.built = true;
  document.title = "Satcom phone";
  const st = document.createElement("style");
  st.textContent = `
  html,body{margin:0;height:auto!important;overflow-x:hidden!important;overflow-y:auto!important;background:#05070b;color:#e8eefc;font-family:system-ui,Segoe UI,Roboto,sans-serif;-webkit-user-select:none;user-select:none;-webkit-text-size-adjust:100%;text-size-adjust:100%}
  #ph,#ph *{box-sizing:border-box}
  #ph{width:100%;max-width:560px;margin:0 auto;padding:6px 8px calc(96px + env(safe-area-inset-bottom));overflow:hidden}
  #ph .top{display:flex;align-items:center;gap:8px;font-size:14px;color:#9fb3d6;min-width:0}
  #ph .top>*{flex:0 0 auto} #ph .top .sp{flex:1 1 0;min-width:0}
  #ph .top b{color:#3ddc84;font-size:15px}
  #ph .top .sp{flex:1}
  #ph .dot{width:9px;height:9px;border-radius:50%;background:#555}
  #ph .dot.on{background:#3ddc84}
  #ph .btn{background:#13233d;border:1px solid #2f4a75;color:#e8eefc;border-radius:10px;font-size:15px;font-weight:600;padding:9px 4px;text-align:center;cursor:pointer;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #ph .btn.on{background:#1d5a2c;border-color:#3ddc84}
  #ph .btn.red{background:#5a1414;border-color:#ff5a4a}
  #ph .btn.dim{opacity:.45}
  #ph .tx{display:none;background:#d02020;color:#fff;border-radius:6px;padding:2px 8px;font-weight:700}
  #ph .tx.on{display:inline-block}
  #ph .freq{text-align:center;margin:18px 0 10px;white-space:nowrap;color:#fff}
  #ph .freq .fd{display:inline-block;font:700 min(54px,13.5vw)/1 "DejaVu Sans Mono",Consolas,"Courier New",monospace;transform:scaleY(1.3);transform-origin:50% 100%;padding-bottom:3px}
  #ph .freq u{text-decoration:none;border-bottom:4px solid #ffb020;border-radius:2px}
  #ph .freq .mhz{font-size:16px;margin-left:8px;vertical-align:middle}
  #ph .freq.lk{color:#ffb020}
  #ph .row{display:grid;gap:6px;margin:6px 0}
  #ph .r4{grid-template-columns:repeat(4,minmax(0,1fr))} #ph .r3{grid-template-columns:repeat(3,minmax(0,1fr))} #ph .r2{grid-template-columns:repeat(2,minmax(0,1fr))}
  #ph .chip{font-size:13px;padding:6px 2px} #ph .chip i{display:block;font-style:normal;font-size:10px;color:#9fb3d6;font-weight:400}
  #ph .meter{display:flex;align-items:center;gap:8px;font:600 15px ui-monospace,monospace;margin:4px 0;white-space:nowrap}
  #ph .mbar{flex:1;height:12px;background:#1b2533;border-radius:6px;overflow:hidden}
  #ph .mbar div{height:100%;width:0;background:#3ddc84}
  #ph canvas{width:100%;height:240px;display:block;border-radius:8px;background:#000;touch-action:none}
  #ph .ptt{position:fixed;left:0;right:0;bottom:0;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:#05070be8}
  #ph .ptt div{max-width:540px;margin:0 auto;height:64px;border-radius:14px;background:#7a1010;border:2px solid #ff5a4a;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:24px;font-weight:800;touch-action:none}
  #ph .ptt div.on{background:#d02020;border-color:#fff}
  #ph .ptt div small{font-size:11px;font-weight:400;color:#ffd0c8}
  #ph .sheet{position:fixed;left:0;right:0;bottom:0;width:100%;max-height:62vh;overflow-x:hidden;overflow-y:auto;background:#0d1522;border-top:2px solid #ffb020;border-radius:16px 16px 0 0;padding:10px 12px 18px;display:none;z-index:5}
  #ph .sheet.on{display:block}
  #ph .sheet .btn{padding:8px 3px}
  #ph .sheet h3{margin:0 0 6px;font-size:16px;display:flex;justify-content:space-between;align-items:center}
  #ph .tabs{display:flex;gap:6px;margin-bottom:8px} #ph .tabs .btn{flex:1;font-size:13px}
  #ph .dtxt{background:#05080d;border:1px solid #1c2a44;border-radius:8px;min-height:56px;max-height:18vh;overflow:auto;padding:8px;font:15px/1.35 ui-monospace,monospace;word-break:break-all;white-space:pre-wrap}
  #ph .ftl{display:grid;grid-template-columns:44px 34px 1fr;gap:4px;padding:5px 4px;border-bottom:1px solid #1c2a44;font:13px ui-monospace,monospace}
  #ph .ftl.cq{background:#123020} #ph .ftl.me{background:#6a1a1a}
  #ph .dxm{display:inline-block;margin-left:6px;padding:0 5px;border-radius:4px;font:bold 11px sans-serif;color:#fff;vertical-align:1px}
  #ph .dxm.n{background:#8a1c1c;border:1px solid #ff5050} #ph .dxm.b{background:#6a4a10;border:1px solid #f0c040}
  #ph .cwline{font:15px ui-monospace,monospace;margin:6px 0;min-height:18px;word-break:break-all} #ph .cwline b{color:#fff} #ph .cwline span{color:#ffb020}
  #ph .dxr{display:grid;grid-template-columns:minmax(0,92px) 66px minmax(0,1fr) 34px;gap:6px;padding:9px 4px;border-bottom:1px solid #1c2a44;font-size:14px;cursor:pointer}
  #ph .dxr span,#ph .dxr b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis} #ph .dxr span:nth-child(3){color:#9fb3d6;font-size:12px} #ph .dxr i{color:#7d8aa5;font-style:normal;font-size:12px;text-align:right}
  #ph .band{display:grid;grid-template-columns:60px 1fr 60px;padding:11px 6px;border-bottom:1px solid #1c2a44;font-size:15px}
  #ph .band.cur{color:#ffb020}
  #ph input{background:#05080d;border:1px solid #2f4a75;color:#fff;border-radius:8px;font-size:17px;padding:8px;width:100%;min-width:0;text-transform:uppercase}
  #ph .note{font-size:12px;color:#9fb3d6;margin:6px 2px}
  #ph .slr{display:grid;grid-template-columns:84px minmax(0,1fr) 54px;align-items:center;gap:8px;margin:8px 2px;font-size:14px}
  #ph .slr input{width:100%;padding:0;border:0;background:none;accent-color:#ffb020} #ph .slr b{text-align:right;font-size:13px}
  #ph .wait{text-align:center;margin-top:30vh;color:#9fb3d6;font-size:16px}
  #ph a{color:#8fc0ff}
  #ph .lbl{font-size:10px;color:#6b7a90;letter-spacing:.08em;margin:6px 2px 0}
  #ph .pg .btn{padding:6px 2px 7px} #ph .pg .ic{display:block;font-size:17px;line-height:1.15;font-style:normal}
  #ph .mt{display:grid;grid-template-columns:44px minmax(0,1fr) 66px;align-items:center;gap:8px;margin:3px 0;font:600 12.5px ui-monospace,monospace;white-space:nowrap}
  #ph .mt.big{grid-template-columns:58px minmax(0,1fr) 74px;font-size:15px} #ph .mt.big .b{height:13px}
  #ph .mt .b{height:11px;background:#1b2533;border-radius:6px;position:relative;overflow:hidden}
  #ph .mt .b div{position:absolute;left:0;top:0;bottom:0;border-radius:6px}
  #ph .mt .b i{position:absolute;top:0;bottom:0;width:3px;background:#fff;border-radius:1px;display:none}
  #ph .mt .b s{position:absolute;top:0;bottom:0;left:70%;width:1px;background:#ffffff40}
  #ph .mt span:last-child{text-align:right;color:#cfe0ff;font-size:12px} #ph .mt.big span:last-child{color:#9fb3d6}
  #ph .mt.off span{color:#56627a}
  #ph .mblk{background:#0a1018;border:1px solid #1c2a44;border-radius:10px;padding:4px 8px;margin:4px 0}
  #ph .ti{display:grid;grid-template-columns:42px minmax(0,1fr) 16px;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid #1c2a44;cursor:pointer}
  #ph .ti .ic{width:40px;height:40px;border-radius:10px;background:#13233d;border:1px solid #2f4a75;display:flex;align-items:center;justify-content:center;font-size:19px}
  #ph .ti b{font-size:15px;display:block} #ph .ti span{font-size:11.5px;color:#9fb3d6} #ph .ti em{font-style:normal;color:#6b7a90;font-size:18px}
  #ph .ti.off{opacity:.45}
  #ph .dpg{display:flex;flex-direction:column}
  #ph .dhd{display:flex;align-items:center;gap:8px;margin:8px 2px 2px;white-space:nowrap}
  #ph .dhd .f{font:700 22px ui-monospace,"DejaVu Sans Mono",monospace;color:#fff} #ph .dhd .m{font-size:12px;color:#9fb3d6}
  #ph .dhd .mbar{flex:1;height:8px} #ph .dhd .s{font:600 12px ui-monospace,monospace;color:#9fb3d6;min-width:44px;text-align:right}
  #ph .slot{display:flex;align-items:center;gap:8px;font:600 12px ui-monospace,monospace;color:#9fb3d6;margin:4px 2px;white-space:nowrap}
  #ph .slot .bar{flex:1;height:8px;background:#1b2533;border-radius:4px;overflow:hidden} #ph .slot .bar div{height:100%;background:#3d8bff}
  #ph .txrow{border:1.5px solid #ffb020;background:#2a1e06;border-radius:10px;padding:6px 10px;margin:4px 0;font:13px ui-monospace,monospace}
  #ph .txrow.snd{background:#5a1414;border-color:#ff5a4a} #ph .txrow.idle{border-color:#2f4a75;background:#0d1522}
  #ph .txrow b{color:#ffb020;font:700 11px system-ui,sans-serif;letter-spacing:.06em} #ph .txrow.snd b{color:#ffd0c8} #ph .txrow.idle b{color:#9fb3d6}
  #ph .txrow .m{font-size:15px;color:#fff;margin-top:2px;font-weight:700;min-height:19px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #ph .dlist{border:1px solid #1c2a44;border-radius:8px;background:#070b12;overflow-y:auto;overflow-x:hidden}
  #ph .dpg .dtxt{max-height:none}
  #ph .bigk{padding:12px 2px}
  #ph .scv{width:100%;height:170px;display:block;border-radius:8px;background:#0a0e14;margin:4px 0}`;
  document.head.appendChild(st);
  const d = document.createElement("div");
  d.id = "ph";
  d.innerHTML = `
  <div id="phwait" class="wait">Connecting to the radio...</div>
  <div id="phmain" style="display:none">
    <div class="top"><span class="dot" id="phdot"></span><b id="phname">IC-7300</b><span id="phband"></span><span class="tx" id="phtx">TX</span><span class="sp"></span>
      <span class="btn" id="phlisten" style="padding:6px 10px;flex:0 0 auto">🔈 Listen</span></div>
    <div class="freq" id="phfreq">-</div>
    <div id="phmtr"></div>
    <div class="row r4">
      <div class="btn chip" id="phmode">USB<i>MODE</i></div>
      <div class="btn chip" id="phbandk">BAND<i>list</i></div>
      <div class="btn chip" id="phfil">2.4k<i>FILTER</i></div>
      <div class="btn chip" id="phstep">1 kHz<i>STEP</i></div>
    </div>
    <canvas id="phcv"></canvas>
    <div class="row r3">
      <div class="btn" id="phdn">◀ <span class="phst">1 kHz</span></div>
      <div class="btn" id="phlock">LOCK</div>
      <div class="btn" id="phup"><span class="phst">1 kHz</span> ▶</div>
    </div>
    <div id="phq"><div class="lbl">QUICK</div>
    <div class="row r4">
      <div class="btn chip" id="phnr">OFF<i>NR</i></div>
      <div class="btn chip" id="phagc">-<i>AGC</i></div>
      <div class="btn chip" id="phpw">- W<i>POWER</i></div>
      <div class="btn chip" id="phspan">-<i>− SPAN +</i></div>
    </div><div class="lbl">PAGES</div></div>
    <div class="row r4 pg">
      <div class="btn chip" id="phdigi"><b class="ic">📶</b>DIGI / CW<i>FT8 CW RTTY</i></div>
      <div class="btn chip" id="phdx"><b class="ic">🌍</b>DX<i>cluster</i></div>
      <div class="btn chip" id="phtools"><b class="ic">🛠</b>TOOLS<i>meter swr ...</i></div>
      <div class="btn chip" id="phmore"><b class="ic">⋯</b>MORE<i>vol mic ...</i></div>
    </div>
    <div class="note" id="phnote"></div>
  </div>
  <div id="phdec" class="dpg" style="display:none"></div>
  <div class="ptt" id="phpttw" style="display:none"><div id="phptt">PTT<small>hold to talk · tap to lock</small></div></div>
  <div class="sheet" id="phsheet"></div>`;
  document.body.appendChild(d);
  PH.cv = phEl("phcv"); PH.g = PH.cv.getContext("2d");
  const on = (id, f) => phEl(id).addEventListener("click", f);
  on("phlisten", () => { listenBtn.click(); });
  on("phbandk", () => { if (S && S.hf && S.hf.pop) send("hfpop 100"); else tap(KEY.BEACON); });
  on("phfil", () => send("chip FILTER"));
  on("phstep", () => send("chip STEP"));
  on("phdn", () => phStep(-1));
  on("phup", () => phStep(1));
  on("phlock", () => send("flock -1"));
  on("phdigi", () => { if (S && S.pdec) send("decpop 5"); else send("decpop 6"); });
  on("phnr", () => tap(KEY.NR));
  on("phagc", () => send("chip AGC"));
  on("phpw", () => { PH.sheet = PH.sheet === "power" ? "" : "power"; PH.lastKey = ""; });
  phEl("phspan").addEventListener("click", e => {
    const r = phEl("phspan").getBoundingClientRect();
    send(`ispan ${e.clientX - r.left < r.width / 2 ? -1 : 1}`);
  });
  on("phtools", () => { PH.sheet = ""; send(toolsPop() ? "tools 100" : "tools 0"); });
  phEl("phdec").addEventListener("click", phSheetClick);
  on("phmore", () => { PH.sheet = PH.sheet === "more" ? "" : "more"; PH.lastKey = ""; });
  on("phdx", () => { PH.sheet = PH.sheet === "dx" ? "" : "dx"; PH.lastKey = ""; });
  on("phfreq", () => { PH.sheet = "freq"; PH.lastKey = ""; });
  const m = phEl("phmode");
  let mh = null;
  m.addEventListener("pointerdown", () => { mh = { long: false, t: setTimeout(() => { mh.long = true; send("decpop 6"); }, 600) }; });
  m.addEventListener("pointerup", () => { if (!mh) return; clearTimeout(mh.t); if (!mh.long) tap(KEY.MODE); mh = null; });
  m.addEventListener("pointercancel", () => { if (mh) { clearTimeout(mh.t); mh = null; } });
  m.addEventListener("contextmenu", e => e.preventDefault());
  PH.cv.addEventListener("pointerdown", e => {
    PH.cv.setPointerCapture(e.pointerId);
    PH.drag = { x: e.clientX, f: S ? S.f : 0, moved: false, long: false };
    const d = PH.drag, r = PH.cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width;
    d.t = setTimeout(() => { if (PH.drag === d && !d.moved && S) { d.long = true; snapTune(vLo + (vHi - vLo) * fx); setTimeout(() => send("ispan -1"), 150); } }, 600);
  });
  PH.cv.addEventListener("contextmenu", e => e.preventDefault());
  PH.cv.addEventListener("pointermove", e => {
    if (!PH.drag || !S) return;
    const dx = e.clientX - PH.drag.x;
    if (Math.abs(dx) > 8) PH.drag.moved = true;
    if (!PH.drag.moved) return;
    PH.drag.last = e.clientX;
    if (performance.now() - PH.tuneAt < 120) return;
    PH.tuneAt = performance.now();
    const fixed = !!(S.hf), sg = fixed ? 1 : -1;
    const hz = PH.drag.f + sg * dx / PH.cv.clientWidth * (vHi - vLo) * 1e6, st = Math.min(S.step || 1000, 1000);
    send(`tune ${Math.round(hz / st) * st}`);
  });
  PH.cv.addEventListener("pointerup", e => {
    if (PH.drag) clearTimeout(PH.drag.t);
    if (PH.drag && PH.drag.long) { PH.drag = null; return; }
    if (PH.drag && PH.drag.moved && S) {
      const dx = e.clientX - PH.drag.x, hz = PH.drag.f + (S.hf ? 1 : -1) * dx / PH.cv.clientWidth * (vHi - vLo) * 1e6, st = Math.min(S.step || 1000, 1000);
      send(`tune ${Math.round(hz / st) * st}`);
    }
    if (PH.drag && !PH.drag.moved && S) {
      const r = PH.cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      const hit = (PH.dxl || []).find(l => px >= l.x - 6 && px <= l.x + l.w + 6 && py >= l.y - 6 && py <= l.y + 19);
      if (hit) send(`dx ${hit.i}`);
      else snapTune(vLo + (vHi - vLo) * px / r.width);
    }
    PH.drag = null;
  });
  const p = phEl("phptt");
  p.addEventListener("pointerdown", e => {
    e.preventDefault();
    if (!S) return;
    if (S.tx) { send("txtoggle"); PH.txHeld = null; return; }
    micPrime(); send("txtoggle"); PH.txHeld = performance.now();
  });
  const up = () => { if (PH.txHeld !== null && performance.now() - PH.txHeld > 500) send("txtoggle"); PH.txHeld = null; };
  p.addEventListener("pointerup", up);
  p.addEventListener("pointercancel", up);
  p.addEventListener("contextmenu", e => e.preventDefault());
  addEventListener("pagehide", () => { if (S && S.tx) send("txtoggle"); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && S && S.tx) send("txtoggle"); });
  phEl("phsheet").addEventListener("click", phSheetClick);
}
function phStep(dir) {
  if (!S) return;
  const st = S.step || 1000;
  send(`tune ${(dir > 0 ? Math.floor(S.f / st) + 1 : Math.ceil(S.f / st) - 1) * st}`);
}
const phStepTxt = st => st >= 1000 ? `${st / 1000} kHz` : `${st} Hz`;
function phFreqTxt(hz) {
  const t = fmtFreq(hz), n = Math.round(Math.log10(Math.max(10, (S && S.step) || 10)));
  let out = "", d = 0, idx = -1;
  for (let i = t.length - 1, c = 1; i >= 0; i--) if (/\d/.test(t[i])) { if (c === n) { idx = i; break; } c++; }
  for (let i = 0; i < t.length; i++) out += i === idx ? `<u>${t[i]}</u>` : t[i];
  return `<span class="fd">${out}</span><span class="mhz">MHz</span>`;
}
function phSmBg(frac) {
  const s9 = 54 / 114;
  if (frac <= s9) return "#3ddc84";
  const k = (s9 / frac * 100).toFixed(1);
  return `linear-gradient(90deg,#3ddc84 0 ${k}%,#ff3b30 ${k}% 100%)`;
}
function phParseFreq(t) {
  t = t.trim().replace(/,/g, ".").replace(/\s+/g, "");
  const p = t.split(".");
  if (p.length === 3 && p.every(x => /^\d+$/.test(x)) && p[1].length === 3)
    return +p[0] * 1e6 + +p[1] * 1e3 + +(p[2] + "000").slice(0, 3);
  const v = parseFloat(t);
  return !(v > 0) || p.length > 2 ? NaN : v < 1000 ? v * 1e6 : v * 1e3;
}
function phSet(id, html) { const e = phEl(id); if (e && e.innerHTML !== html) e.innerHTML = html; }
function phFrame() {
  if (!PH.built) phBuild();
  const live = connected && S && performance.now() - lastMsg < 3000;
  const main = live && S.scr === "main" && !S.pfm && S.f;
  const decpg = main && !!S.pdec;
  phEl("phwait").style.display = main ? "none" : "block";
  phEl("phmain").style.display = main && !decpg ? "block" : "none";
  phEl("phdec").style.display = decpg ? "flex" : "none";
  phEl("phpttw").style.display = main && (!S.rtl || phIcom()) ? "block" : "none";
  if (!main) {
    phSet("phwait", !live ? "Connecting to the radio..." :
      `The radio is not on its receive screen.<br><br>Open the ICOM HUB (or a program) on the radio,<br>or use the <a href="index.html">full page</a>.`);
    phEl("phsheet").classList.remove("on");
    return;
  }
  phEl("phdot").classList.toggle("on", live);
  phSet("phname", S.hf && S.hf.icom ? S.hf.icom : S.hf ? "HF" : "QO-100");
  phSet("phband", S.hf && S.hf.band ? S.hf.band : "");
  phEl("phtx").classList.toggle("on", !!(S.tx || S.rtxs));
  phSet("phlisten", typeof actx !== "undefined" && actx ? "🔊 On" : "🔈 Listen");
  phEl("phlisten").classList.toggle("on", typeof actx !== "undefined" && !!actx);
  phSet("phfreq", phFreqTxt(S.f));
  phEl("phfreq").classList.toggle("lk", !!S.flk);
  phSet("phbandk", S.hf && S.hf.band ? `${S.hf.band}<i>BAND</i>` : "BAND<i>list</i>");
  phSet("phmode", `${S.mode || "-"}<i>MODE</i>`);
  phSet("phfil", `${S.filt ? (S.filt / 1000).toFixed(1) + "k" : "-"}<i>FILTER</i>`);
  phSet("phstep", `${phStepTxt(S.step || 1000)}<i>STEP</i>`);
  document.querySelectorAll("#ph .phst").forEach(e => { const t = phStepTxt(S.step || 1000); if (e.textContent !== t) e.textContent = t; });
  phEl("phlock").classList.toggle("on", !!S.flk);
  phSet("phlock", S.flk ? "LOCKED" : "LOCK");
  phEl("phdigi").classList.toggle("on", !!S.pdec);
  phEl("phmore").classList.toggle("on", PH.sheet === "more");
  phEl("phdx").classList.toggle("dim", !phIcom());
  phEl("phdx").classList.toggle("on", PH.sheet === "dx" || toolsPop() === 5);
  phEl("phtools").classList.toggle("dim", !phIcom());
  phEl("phtools").classList.toggle("on", toolsPop() !== 0);
  phEl("phq").style.display = "";
  phSet("phnr", `${S.nr ? S.nr : "OFF"}<i>NR</i>`);
  phEl("phnr").classList.toggle("on", !!S.nr);
  phSet("phagc", `${phEsc(S.agc || "-")}<i>AGC</i>`);
  phSet("phpw", `${txLevel()} W<i>POWER</i>`);
  phEl("phpw").classList.toggle("dim", !phIcom());
  phEl("phpw").classList.toggle("on", PH.sheet === "power");
  const spk = Math.round((vHi - vLo) * 1000);
  phSet("phspan", `${spk >= 1000 ? spk / 1000 + "M" : spk + "k"}<i>− SPAN +</i>`);
  phEl("phspan").classList.toggle("dim", !phIcom());
  phMeters();
  const ptt = phEl("phptt");
  ptt.classList.toggle("on", !!S.tx);
  phSet("phptt", S.tx ? `TX ON<small>tap to stop${S.tot >= 0 ? ` · TOT ${Math.floor(S.tot / 60)}:${String(S.tot % 60).padStart(2, "0")}` : ""}</small>` : `PTT<small>hold to talk · tap to lock</small>`);
  phSet("phnote", S.flk ? "LOCK is on: the dial stays where it is." : "Tap the waterfall to tune, drag to move. Tap the frequency to type one. Hold MODE: decoders.");
  phSheet();
  if (decpg) { phDecPage(); return; }
  phLayout();
  phDraw();
}
function phLayout() {
  const cv = PH.cv, sh = phEl("phsheet"), open = sh.classList.contains("on");
  if (open && !PH.wasOpen) window.scrollTo(0, 0);
  PH.wasOpen = open;
  const top = cv.getBoundingClientRect().top + window.scrollY;
  let h;
  if (open) h = innerHeight - sh.offsetHeight - top - 6;
  else {
    const below = phEl("phnote").getBoundingClientRect().bottom - cv.getBoundingClientRect().bottom;
    h = innerHeight - top - below - phEl("phpttw").offsetHeight - 6;
  }
  h = Math.round(Math.max(open ? 90 : phEl("phmtr").offsetHeight > 40 ? 110 : 160, h));
  if (Math.abs(cv.clientHeight - h) > 2) cv.style.height = h + "px";
}
function phDraw() {
  const cv = PH.cv, dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (!w) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g2 = PH.g;
  g2.setTransform(dpr, 0, 0, dpr, 0, 0);
  g2.fillStyle = "#000"; g2.fillRect(0, 0, w, h);
  const fh = Math.round(h * 0.36), wy = fh + 2, wh = h - wy;
  g2.imageSmoothingEnabled = !(S && S.hf && S.hf.icom);
  g2.drawImage(wfc, 0, 0, WF.w, S && S.hf && S.hf.icom ? WF_ROWS : Math.min(WF_ROWS, Math.round(WF_ROWS * 0.6)), 0, wy, w, wh);
  g2.imageSmoothingEnabled = true;
  const span = vHi - vLo, fx = mhz => (mhz - vLo) / span * w, d = S.f / 1e6, bw = (S.filt || 2400) / 1e6;
  const lsb = /^LSB/.test(S.mode || ""), cw = /^CW/.test(S.mode || "");
  const a = fx(cw ? d - bw / 2 : lsb ? d - bw : d), b = fx(cw ? d + bw / 2 : lsb ? d : d + bw);
  g2.fillStyle = "rgba(255,176,32,0.16)"; g2.fillRect(Math.min(a, b), 0, Math.max(2, Math.abs(b - a)), fh);
  const cols = specEma || recent[recent.length - 1];
  if (cols) {
    const fl = (floorDb === null ? -60 : floorDb) + specCal(), ylo = fl - 6, yhi = fftTop(fl, ylo), k = specCal();
    g2.beginPath();
    for (let x = 0; x < cols.length; x++) {
      const v = cols[x];
      if (isNaN(v)) continue;
      const y = fh - Math.max(0, Math.min(1, (v + k - ylo) / (yhi - ylo))) * (fh - 4);
      const px = x / cols.length * w;
      if (x === 0) g2.moveTo(px, y); else g2.lineTo(px, y);
    }
    g2.strokeStyle = "#7fd0ff"; g2.lineWidth = 1.2; g2.stroke();
  }
  g2.fillStyle = "#1c2a44"; g2.fillRect(0, fh, w, 2);
  const dx = fx(d);
  g2.fillStyle = S.tx ? "#ff5a4a" : "#ffb020"; g2.fillRect(Math.round(dx) - 1, 0, 2, h);
  PH.dxl = [];
  const ds = dxS();
  if (phIcom() && ds && ds.on && ds.s) {
    const end = [-1e9, -1e9, -1e9];
    g2.font = "11px system-ui"; g2.textBaseline = "middle"; g2.textAlign = "left";
    ds.s.map((sp, i) => [sp, i]).sort((a, b) => a[0][0] - b[0][0]).forEach(([sp, i]) => {
      const m = sp[0] / 1e6;
      if (m <= vLo || m >= vHi) return;
      const x = fx(m), lw = g2.measureText(sp[1]).width + 6;
      let tx = x + 2;
      if (tx + lw > w - 2) tx = x - 2 - lw;
      for (let r = 0; r < 3; r++) if (tx > end[r] + 4) {
        end[r] = tx + lw;
        const ly = 16 + r * 15, c = dxCol(sp[6]);
        g2.fillStyle = c; g2.globalAlpha = 0.8; g2.fillRect(Math.round(x), 0, 1, ly + 12); g2.globalAlpha = 0.7;
        g2.fillStyle = "#0a0e14"; g2.fillRect(tx, ly, lw, 13); g2.globalAlpha = 1;
        g2.fillStyle = c; g2.fillText(sp[1], tx + 3, ly + 7);
        PH.dxl.push({ i, x: tx, y: ly, w: lw });
        break;
      }
    });
  }
  g2.font = "11px system-ui"; g2.fillStyle = "#9fb3d6"; g2.textBaseline = "top";
  g2.textAlign = "left"; g2.fillText((vLo * 1000).toFixed(0), 4, 3);
  g2.textAlign = "right"; g2.fillText((vHi * 1000).toFixed(0), w - 4, 3);
}
PH.pk = {};
function phBar(id, n, fr, val, opt) {
  opt = opt || {};
  fr = Math.max(0, Math.min(1, fr || 0));
  const now = performance.now(), p = PH.pk[id] || (PH.pk[id] = { v: 0, t: 0 });
  if (fr >= p.v || now - p.t > 2500) { p.v = fr; p.t = now; }
  const red = opt.red !== undefined ? opt.red : 0.7;
  const bg = opt.col ? opt.col : fr <= red ? "#3ddc84" : `linear-gradient(90deg,#3ddc84 0 ${(red / fr * 100).toFixed(1)}%,#ff3b30 ${(red / fr * 100).toFixed(1)}% 100%)`;
  const pc = p.v > red ? "#ff8a80" : "#fff";
  return `<div class="mt${opt.big ? " big" : ""}${opt.off ? " off" : ""}"><span>${n}</span><div class="b">${opt.mark === false ? "" : `<s style="left:${red * 100}%"></s>`}` +
    `<div style="width:${(fr * 100).toFixed(1)}%;background:${bg}"></div><i style="left:calc(${(p.v * 100).toFixed(1)}% - 2px);background:${pc};display:${p.v > 0.005 ? "block" : "none"}"></i></div><span>${val}</span></div>`;
}
function phMeterRows(tx) {
  const has = v => v !== undefined && v >= 0, out = [];
  if (tx) {
    const fs = txFs();
    out.push(phBar("po", "Po", has(S.po) ? S.po / fs * 0.85 : 0, has(S.po) ? `${S.po.toFixed(1)} W` : "-- W"));
    out.push(phBar("swr", "SWR", S.swr >= 1 ? (S.swr - 1) * 0.7 : 0, S.swr >= 1 ? S.swr.toFixed(1) : "--"));
    out.push(phBar("alc", "ALC", has(S.alc) ? S.alc / 120 * 0.7 : 0, has(S.alc) ? `${Math.round(S.alc * 100 / 120)} %` : "--"));
    out.push(phBar("comp", "COMP", has(S.comp) ? S.comp / 30 : 0, has(S.comp) ? `${S.comp.toFixed(0)} dB` : "--", { off: !has(S.comp) }));
    out.push(phBar("ida", "Id", has(S.ida) ? S.ida / 25 : 0, has(S.ida) ? `${S.ida.toFixed(1)} A` : "--", { off: !has(S.ida) }));
  } else out.push(phSBar(false));
  out.push(phBar("vd", "Vd", has(S.vd) ? (S.vd - 10) / 6 : 0, has(S.vd) ? `${S.vd.toFixed(1)} V` : "--", has(S.vd) && S.vd < 12 ? { col: "#ff3b30", off: false } : { off: !has(S.vd) }));
  return out.join("");
}
function phSBar(big) {
  const dbm = S.s + CAL, over = dbm + 73, frac = Math.max(0, Math.min(1, (dbm + 127) / 114));
  const t1 = over >= 0.5 ? `S9+${over.toFixed(0)}` : `S${Math.max(1, Math.min(9, Math.floor((dbm + 121) / 6) + 1))}`;
  return phBar("s", t1, frac, `${dbm.toFixed(0)} dBm`, { big, red: 54 / 114, mark: false });
}
function phMeters() {
  const tx = !!(S.tx || S.rtxs), txm = tx && phIcom() && S.po !== undefined && (S.po >= 0 || S.swr >= 0 || S.alc >= 0);
  if (txm && performance.now() - (PH.keepAt || 0) > 2000) { PH.keepAt = performance.now(); send("tools 300"); }
  const html = txm ? `<div class="mblk">${phMeterRows(true)}</div>` : tx ? phBar("po", "TX", 1, "", { big: true, col: "#ff5a4a", mark: false }) : phSBar(true);
  const e = phEl("phmtr");
  if (e.innerHTML !== html) e.innerHTML = html;
}
function phDecPage() {
  const dec = S.pdec, pg = phEl("phdec"), ft = dec === 2 || dec === 3;
  const tabs = [["CW", 1, 1], ["FT8", 2, 2], ["FT4", 3, 3]].concat(phIcom() ? [["RTTY", 37, 8]] : []);
  const dbm = S.s + CAL, sf = Math.max(0, Math.min(1, (dbm + 127) / 114)), over = dbm + 73;
  const st = over >= 0.5 ? `S9+${over.toFixed(0)}` : `S${Math.max(1, Math.min(9, Math.floor((dbm + 121) / 6) + 1))}`;
  let top = `<div class="top"><span class="btn" data-c="decpop 5" style="padding:5px 9px;font-size:13px;flex:0 0 auto">◀ RADIO</span><b>${phEsc(S.hf && S.hf.icom ? S.hf.icom : S.hf ? "HF" : "QO-100")}</b>` +
    `<span>${phEsc(S.hf && S.hf.band ? S.hf.band : "")}${phIcom() ? " · " + txLevel() + " W" : ""}</span>${S.tx || S.rtxs ? '<span class="tx on">TX</span>' : ""}<span class="sp"></span>` +
    `<span class="btn${typeof actx !== "undefined" && actx ? " on" : ""}" data-c="listen" style="padding:5px 10px;flex:0 0 auto">${typeof actx !== "undefined" && actx ? "🔊 On" : "🔈 Listen"}</span></div>` +
    `<div class="dhd"><span class="f">${phEsc(fmtFreq(S.f))}</span><span class="m">${phEsc(S.mode || "")}</span>` +
    `<div class="mbar"><div style="width:${Math.round(sf * 100)}%;background:${phSmBg(sf)}"></div></div><span class="s">${st}</span></div>` +
    `<div class="tabs">${tabs.map(([n, c, p]) => `<div class="btn${dec === p ? " on" : ""}" data-c="decpop ${c}">${n}</div>`).join("")}</div>`;
  let body = "", foot = "";
  if (!ft) {
    body = phDecBody(dec);
  } else {
    const slot = dec === 2 ? 15000 : 7500, ms = (S.dslot || 0) % slot, cur = Math.floor(Date.now() / slot) % 2;
    body += S.dtime ? `<div class="slot"><span>RX ${cur ? "2nd" : "1st"}</span><div class="bar"><div style="width:${(ms / slot * 100).toFixed(0)}%"></div></div><span>${((slot - ms) / 1000).toFixed(0)} s</span><span style="color:#ffb020">TX ${S.dodd ? "2nd" : "1st"}</span></div>`
      : `<div class="slot" style="color:#ffb020">No UTC time: needs GPS or internet</div>`;
    const sending = S.dtx === 2, hu = S.dhunt || [0, 0, 0], rxo = S.rtl && !phIcom();
    if (!rxo) {
      const lab = sending ? "SENDING" : S.dtx ? "TX NEXT" + (S.dauto ? " · AUTO" : "") : hu[0] ? "AUTO HUNT" : "TX";
      const msg = S.dtxm ? phEsc(S.dtxm) : hu[0] ? "waiting for a NEW / BAND CQ" : "tap a CQ line to answer, or CQ";
      body += `<div class="txrow${sending ? " snd" : S.dtx || hu[0] ? "" : " idle"}"><b>${lab} · ${S.dtxaf || 0} Hz · ${S.dodd ? "2nd" : "1st"}</b><div class="m"${S.dtxm ? "" : ' style="color:#9fb3d6;font-weight:400;font-size:13px"'}>${msg}</div></div>`;
    }
    const all = S.dl || [], rows = all.slice(-40);
    body += `<div class="dlist" id="phdl">` + (rows.length ? rows.map((m, i) => {
      const me = S.dcall && m[4].includes(S.dcall), cq = m[4].startsWith("CQ ");
      return `<div class="ftl${me ? " me" : cq ? " cq" : ""}" data-c="decline ${(all.length - rows.length) + i}"><span>${(m[1] >= 0 ? "+" : "") + m[1]}</span><span>${m[3]}</span><span>${phEsc(m[4])}${phTag(m[5])}</span></div>`;
    }).join("") : `<div class="dtxt" style="border:0">${S.dcnt ? "" : "waiting for the next slot..."}</div>`) + `</div>`;
    foot = `<div class="note">${hu[0] ? "AUTO HUNT calls NEW / BAND CQs by itself (" + hu[2] + " QSO" + (hu[2] === 1 ? "" : "s") + "). HALT stops." : "Tap a CQ line to answer it. NEW = country never worked, BAND = new on this band. QSOs go to the LOGBOOK by themselves."}</div>`;
    if (!rxo) foot += `<div class="row r4"><div class="btn bigk" data-c="decpop 7">CQ</div><div class="btn bigk${S.dauto ? " on" : ""}" data-c="decpop 8">AUTO</div><div class="btn bigk${S.dtx ? " red" : ""}" data-c="decpop 9">HALT</div>` +
      `<div class="btn chip${hu[0] ? " red" : ""}" data-c="decpop 38" style="padding:6px 2px;font-size:14px">HUNT<i${hu[0] ? ' style="color:#ffd0c8"' : ""}>${hu[0] ? "AUTO " + hu[1] + "'" : "MANUAL"}</i></div></div>` +
      `<div class="row r3"${S.tx || S.rtxs ? "" : ""}><div class="btn" data-c="pwsheet" style="font-size:13px">POWER ${txLevel()} W</div><div class="btn" data-c="decpop 39" style="font-size:13px">TX ${S.dodd ? "2nd" : "1st"} ⇄</div><div class="btn" data-c="decpop 4" style="font-size:13px">CLEAR</div></div>`;
    else foot += `<div class="row r2"><div class="btn" data-c="decpop 4">CLEAR</div></div>`;
  }
  const html = top + body + foot;
  if (html !== PH.decKey) {
    const dl = phEl("phdl"), stick = !dl || dl.scrollTop + dl.clientHeight >= dl.scrollHeight - 30, keep = phEl("phcwin") ? phEl("phcwin").value : null;
    const foc = document.activeElement && document.activeElement.id;
    pg.innerHTML = html; PH.decKey = html;
    if (keep !== null && phEl("phcwin")) phEl("phcwin").value = keep;
    if (foc && phEl(foc)) phEl(foc).focus();
    const d2 = phEl("phdl"); if (d2 && stick) d2.scrollTop = d2.scrollHeight;
    const dt = phEl("phdtxt"); if (dt) dt.scrollTop = dt.scrollHeight;
  }
  const grow = phEl("phdl") || phEl("phdtxt");
  if (grow) {
    const used = pg.getBoundingClientRect().height - grow.getBoundingClientRect().height, avail = innerHeight - phEl("phpttw").offsetHeight - 12;
    const h = Math.max(120, Math.round(avail - used - 6));
    if (Math.abs(grow.clientHeight - h) > 2) grow.style.height = h + "px";
  }
}
function phDecBody(dec) {
  let html = "";
  if (dec === 1 || dec === 8) {
    const info = dec === 1 ? `${S.dwpm ? S.dwpm + " WPM" : "-- WPM"}${S.dtone ? " · " + S.dtone + " Hz" : ""}` : `${S.drev ? "REV · " : ""}${S.dwpm ? (S.dwpm / 100).toFixed(2) + " Bd" : ""}`;
    html += `<div class="note">${info}</div><div class="dtxt" id="phdtxt">${phEsc(S.dcw || "")}</div>`;
    if (dec === 8) html += `<div class="row r3"><div class="btn bigk" data-c="decpop 70">REV</div><div class="btn bigk" data-c="decpop 71">BAUD</div><div class="btn bigk" data-c="decpop 4">CLEAR</div></div>`;
    if (dec === 1 && phIcom()) {
      const c = S.cwtx || {}, t = c.t || "", s = Math.min(c.sent || 0, t.length);
      html += `<div class="cwline">${c.on ? `<b>${phEsc(t.slice(0, s))}</b><span>${phEsc(t.slice(s))}</span>` : `<span style="color:#9fb3d6">tap a key below to send</span>`}</div>
        <div class="row r4"><div class="btn bigk" data-c="decpop 72">CQ</div><div class="btn bigk" data-c="decpop 73">MY CALL</div><div class="btn bigk" data-c="decpop 74">599</div><div class="btn bigk" data-c="decpop 75">TU 73</div></div>
        <div class="row r4"><div class="btn" data-c="decpop 77">WPM −</div><div class="btn">${c.wpm || 20} WPM</div><div class="btn" data-c="decpop 78">WPM +</div><div class="btn red" data-c="decpop 79">STOP</div></div>
        <div class="row" style="grid-template-columns:minmax(0,1fr) 80px"><input id="phcwin" placeholder="type CW text" maxlength="60" autocomplete="off" autocapitalize="characters"><div class="btn" data-c="cwsend">SEND</div></div>
        <div class="row r2"><div class="btn" data-c="decpop 4">CLEAR</div><div class="btn" data-c="pwsheet">POWER ${txLevel()} W</div></div>`;
    } else if (dec === 1) html += `<div class="row r2"><div class="btn" data-c="decpop 4">CLEAR</div></div>`;
  } else html += `<div class="dtxt" id="phdtxt">This decoder is on the full page.</div><div class="row r2"><a class="btn" href="index.html" style="text-decoration:none">FULL PAGE</a><div class="btn" data-c="decpop 4">CLEAR</div></div>`;
  return html;
}
const PH_TOOLS = [["⏲", "METER", "Po SWR ALC COMP Id Vd as bars, peak hold", 1], ["〰", "AUDIO SCOPE", "RX audio or your mic, live spectrum", 2],
  ["📈", "SWR GRAPH", "sweep the band at 5 W, STOP any time", 3], ["🌍", "DX CLUSTER", "spots of this band, tap one to tune", 7],
  ["📒", "DXCC LOGS", "Club Log / QRZ, NEW and BAND marks", 9], ["🎙", "VOICE T1-T8", "the radio's voice memories (later)", -1]];
function phToolsHtml(p) {
  const x = `<span class="btn" data-c="tools 100" style="padding:4px 12px">✕</span>`, t = S.hf.tools || {};
  if (p === 1) return `<h3>TOOLS ${x}</h3>` + PH_TOOLS.map(([ic, n, sub, c]) =>
    `<div class="ti${c < 0 ? " off" : ""}"${c < 0 ? "" : ` data-c="tools ${c}"`}><div class="ic">${ic}</div><div><b>${n}</b><span>${sub}</span></div><em>›</em></div>`).join("");
  if (p === 2) {
    const tx = !!(S.tx || S.rtxs);
    return `<h3>METER ${tx ? "(TX)" : "(RX)"} ${x}</h3><div class="mblk">${phMeterRows(tx)}</div>` +
      `<div class="note">The radio's own meters, 5 a second. Red = over 70 %, the white tick holds the peak 2.5 s. RX: S-meter and Vd; TX: all six.</div>`;
  }
  if (p === 3) {
    const pk = t.pk === undefined ? -120 : t.pk;
    return `<h3>AUDIO SCOPE ${x}</h3><div class="note">${t.tx ? "TX: your microphone after the P4's EQ / processor" : "RX audio, 0 - 3 kHz"} · ${pk > -100 ? `peak ${pk} dBFS` : "peak --"}</div>` +
      `<canvas class="scv" id="phscv"></canvas>`;
  }
  if (p === 4) {
    const sw = t.sw || {}, run = !!sw.r, fin = !run && sw.e === "done";
    const stt = run ? `point ${sw.g} of ${sw.n} · Po ${((sw.po || 0) / 10).toFixed(1)} W` : fin ? "finished" : sw.e ? phEsc(sw.e.slice(0, 40)) : sw.n ? `START: ${sw.n} points, about ${Math.floor(sw.n * 4 / 5)} s` : "tune into a ham band first";
    return `<h3>SWR GRAPH ${x}</h3><canvas class="scv" id="phscv"></canvas><div class="note">${stt}${sw.atu === 1 ? " · ATU ON" : sw.atu === 0 ? " · ATU OFF" : ""}</div>` +
      `<div class="row r2"><div class="btn bigk${run ? "" : " on"}" data-c="tools 5">START</div><div class="btn bigk red" data-c="tools 6">STOP</div></div>` +
      `<div class="note">A 5 W carrier at each point of the band, then the radio goes back to its frequency, mode and power.</div>`;
  }
  if (p === 6) {
    const d = t.dxl || { n: [-1, -1, -1], c: [0, 0, 0], cty: "", l: ["", "", ""] }, cnt = (n, c) => n < 0 ? "--" : `${n} / ${c}`;
    const r = (n, i) => `<div class="band" style="grid-template-columns:96px 80px minmax(0,1fr)"><b>${n}</b><span style="color:${d.n[i] >= 0 ? "#3ddc84" : "#9fb3d6"}">${cnt(d.n[i], d.c[i])}</span><span style="font-size:12px;color:#9fb3d6">${phEsc(d.l[i] || "")}</span></div>`;
    return `<h3>DXCC LOGS ${x}</h3><div class="note">worked / confirmed · ${phEsc(d.cty || "")}</div>` + r("SD LOG", 0) + r("CLUB LOG", 1) + r("QRZ", 2) +
      `<div class="row r3" style="margin-top:8px"><div class="btn${d.tok ? " on" : ""}" style="font-size:12px">TOKEN: ${d.tok ? "stored" : "not set"}</div><div class="btn${d.qon ? " on" : ""}" data-c="tools 13" style="font-size:12px">QRZ READ ${d.qon ? "ON" : "OFF"}</div><div class="btn" data-c="tools 14" style="font-size:12px">${d.busy ? "UPDATING..." : "UPDATE NOW"}</div></div>` +
      `<div class="note">The Club Log token is typed once on the full page (TOOLS > DXCC LOGS). ${phTag(3)} country never worked, ${phTag(2)} new on this band.</div>`;
  }
  return "";
}
function phToolsDraw(p) {
  const cv = phEl("phscv");
  if (!cv) return;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (!w) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext("2d"), t = S.hf.tools || {};
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#0a0e14"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#1e2836"; for (let k = 1; k < 5; k++) { c.fillRect(0, Math.round(h * k / 5), w, 1); c.fillRect(Math.round(w * k / 5), 0, 1, h); }
  c.font = "10px system-ui"; c.fillStyle = "#6b7a90"; c.textBaseline = "bottom";
  if (p === 3) {
    const sp = t.sp || "", nb = sp.length / 2;
    c.strokeStyle = "#ffdc3c"; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < nb; i++) { const v = parseInt(sp.substr(2 * i, 2), 16), x = w * (i + 0.5) / nb, y = h - 2 - (h - 14) * v / 100; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    for (let k = 0; k <= 5; k++) { c.textAlign = k === 0 ? "left" : k === 5 ? "right" : "center"; c.fillText(k ? `${(k * 0.6).toFixed(1)}k` : "0", w * k / 5, h - 1); }
    return;
  }
  const sw = t.sw || {}, v = sw.v || [], n = sw.n || v.length, lo = sw.lo || 0, hi = sw.hi || 0;
  const yOf = s100 => 4 + (h - 22) * (1 - Math.max(0, Math.min(1, (s100 - 100) / 200)));
  c.textAlign = "left"; c.textBaseline = "middle";
  [300, 250, 200, 150, 100].forEach(s1 => c.fillText((s1 / 100).toFixed(1), 3, Math.max(8, Math.min(h - 26, yOf(s1)))));
  if (lo && hi) { c.textBaseline = "bottom"; c.fillText(khzTxt(lo), 3, h - 1); c.textAlign = "right"; c.fillText(khzTxt(hi), w - 3, h - 1); }
  c.fillStyle = "#ff3b3060"; c.fillRect(0, yOf(200), w, 1);
  let pts = [];
  v.forEach((s100, i) => { if (s100 >= 100) pts.push([n > 1 ? 18 + (w - 26) * i / (n - 1) : w / 2, yOf(s100), s100]); });
  c.strokeStyle = "#7fd0ff"; c.lineWidth = 1.6; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  pts.forEach(([x, y, s]) => { c.fillStyle = swrCol(s); c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); });
}
function phTag(mk, first) { return mk === 3 || mk === 2 ? `<b class="dxm ${mk === 3 ? "n" : "b"}"${first ? ' style="margin:0 6px 0 0"' : ""}>${mk === 3 ? "NEW" : "BAND"}</b>` : ""; }
function phEsc(s) { return String(s).replace(/[&<>]/g, c => c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"); }
function phSheet() {
  const sh = phEl("phsheet");
  const band = S.hf && S.hf.pop, dec = S.pdec, tp = toolsPop();
  if (band && band.rows) PH.sheetNow = "band";
  else if (dec) PH.sheetNow = "";
  else if (tp === 5) PH.sheetNow = "dx";
  else if (tp) PH.sheetNow = "tool" + tp;
  else PH.sheetNow = PH.sheet;
  const kind = PH.sheetNow;
  sh.classList.toggle("on", !!kind);
  if (!kind) { PH.lastKey = ""; return; }
  let html = "";
  if (kind === "band") {
    html = `<h3>BANDS <span class="btn" data-c="hfpop 100" style="padding:4px 12px">✕</span></h3>` +
      band.rows.map((q, r) => `<div class="band${r === band.cur ? " cur" : ""}" data-c="hfpop ${r}"><b>${phEsc(q[0])}</b><span>${phEsc(q[2])} MHz</span><span>${phEsc(q[3])}</span></div>`).join("");
  } else if (kind === "dec") {
    const tabs = [["CW", 1, 1], ["FT8", 2, 2], ["FT4", 3, 3]].concat(phIcom() ? [["RTTY", 37, 8]] : []);
    html = `<h3>DECODER <span class="btn" data-c="decpop 5" style="padding:4px 12px">✕</span></h3><div class="tabs">` +
      tabs.map(([n, c, p]) => `<div class="btn${dec === p ? " on" : ""}" data-c="decpop ${c}">${n}</div>`).join("") + `</div>`;
    if (dec === 1 || dec === 8) {
      const info = dec === 1 ? `${S.dwpm ? S.dwpm + " WPM" : "-- WPM"}${S.dtone ? " · " + S.dtone + " Hz" : ""}` : `${S.drev ? "REV · " : ""}${S.dwpm ? (S.dwpm / 100).toFixed(2) + " Bd" : ""}`;
      html += `<div class="note">${info}</div><div class="dtxt" id="phdtxt">${phEsc(S.dcw || "")}</div>`;
      if (dec === 8) html += `<div class="row r3"><div class="btn" data-c="decpop 70">REV</div><div class="btn" data-c="decpop 71">BAUD</div><div class="btn" data-c="decpop 4">CLEAR</div></div>`;
      if (dec === 1 && phIcom()) {
        const c = S.cwtx || {}, t = c.t || "", s = Math.min(c.sent || 0, t.length);
        html += `<div class="cwline">${c.on ? `<b>${phEsc(t.slice(0, s))}</b><span>${phEsc(t.slice(s))}</span>` : `<span style="color:#9fb3d6">tap a key below to send</span>`}</div>
        <div class="row r4"><div class="btn" data-c="decpop 72">CQ</div><div class="btn" data-c="decpop 73">MY CALL</div><div class="btn" data-c="decpop 74">599</div><div class="btn" data-c="decpop 75">TU 73</div></div>
        <div class="row r4"><div class="btn" data-c="decpop 77">WPM −</div><div class="btn">${c.wpm || 20} WPM</div><div class="btn" data-c="decpop 78">WPM +</div><div class="btn red" data-c="decpop 79">STOP</div></div>
        <div class="row" style="grid-template-columns:minmax(0,1fr) 80px"><input id="phcwin" placeholder="type CW text" maxlength="60" autocomplete="off" autocapitalize="characters"><div class="btn" data-c="cwsend">SEND</div></div>`;
      } else if (dec === 1) html += `<div class="row r2"><div class="btn" data-c="decpop 4">CLEAR</div></div>`;
    } else {
      const rows = (S.dl || []).slice(-14), hu = S.dhunt || [0, 0, 0];
      html += `<div class="note">${S.dtx ? "TX armed" + (S.dtxm ? ": " + phEsc(S.dtxm) : "") : "tap a CQ line to answer it"}</div>` +
        (rows.length ? rows.map((m, i) => {
          const me = S.dcall && m[4].includes(S.dcall), cq = m[4].startsWith("CQ ");
          return `<div class="ftl${me ? " me" : cq ? " cq" : ""}" data-c="decline ${(S.dl.length - rows.length) + i}"><span>${(m[1] >= 0 ? "+" : "") + m[1]}</span><span>${m[3]}</span><span>${phEsc(m[4])}${phTag(m[5])}</span></div>`;
        }).join("") : `<div class="dtxt">waiting for the next slot...</div>`) +
        (S.rtl && !phIcom() ? "" : `<div class="row r3" style="margin-top:8px"><div class="btn" data-c="decpop 7">CQ</div><div class="btn${S.dauto ? " on" : ""}" data-c="decpop 8">AUTO</div><div class="btn${S.dtx ? " red" : ""}" data-c="decpop 9">HALT</div></div>` +
          `<div class="row r2"><div class="btn${hu[0] ? " red" : ""}" data-c="decpop 38">${hu[0] ? "AUTO HUNT " + hu[1] + "'" : "HUNT: MANUAL"}</div><div class="btn" data-c="decpop 4">CLEAR</div></div>` +
          `<div class="note">${hu[0] ? "AUTO HUNT calls NEW / BAND CQs by itself (" + hu[2] + " QSO" + (hu[2] === 1 ? "" : "s") + "). HALT stops." : "MANUAL: NEW / BAND lines are marked, tap one to call. HUNT = AUTO HUNT."}</div>`) +
        (S.rtl && !phIcom() ? `<div class="row r2" style="margin-top:8px"><div class="btn" data-c="decpop 4">CLEAR</div></div>` : "");
    }
  } else if (kind.startsWith("tool")) {
    html = phToolsHtml(+kind.slice(4));
  } else if (kind === "power") {
    html = `<h3>POWER ${phIcom() ? phEsc(S.hf.icom) : ""} <span class="btn" data-c="x" style="padding:4px 12px">✕</span></h3>
    <div class="row r3"><div class="btn bigk" data-c="pw -5">− 5 W</div><div class="btn bigk">${txLevel()} W</div><div class="btn bigk" data-c="pw 5">+ 5 W</div></div>
    <div class="row r4"><div class="btn" data-c="pwset 5">5 W</div><div class="btn" data-c="pwset 10">10 W</div><div class="btn" data-c="pwset 50">50 W</div><div class="btn" data-c="pwset 100">100 W</div></div>
    <div class="note">The radio's RF POWER. Digital modes and CW start at 10 % by themselves.</div>`;
  } else if (kind === "more") {
    html = `<h3>MORE <span class="btn" data-c="x" style="padding:4px 12px">✕</span></h3>
    <div class="row r3"><div class="btn" data-c="k NR">NR ${S.nr ? S.nr : "OFF"}</div><div class="btn" data-c="chip AGC">AGC ${phEsc(S.agc || "")}</div><div class="btn" data-c="chip TONE">TONE</div></div>
    <div class="row r3"><div class="btn" data-c="chip VOL-">VOL −</div><div class="btn${S.mute ? " on" : ""}" data-c="mute">${S.mute ? "MUTED" : "MUTE"}</div><div class="btn" data-c="chip VOL+">VOL +</div></div>` +
      (phIcom() ? `<div class="row r3"><div class="btn" data-c="pw -5">POWER −</div><div class="btn">${txLevel()} W</div><div class="btn" data-c="pw 5">POWER +</div></div>
    <div class="row r2"><div class="btn" data-c="ispan -1">SPAN −</div><div class="btn" data-c="ispan 1">SPAN +</div></div>` : "") +
      `<div class="slr"><span>RX boost</span><input type="range" id="phrxb" min="50" max="300" step="10"><b id="phrxv"></b></div>
    <div class="slr"><span>Mic boost</span><input type="range" id="phmicb" min="50" max="300" step="10"><b id="phmicv"></b></div>
    <div class="note">Boost: this phone only (100 % = normal). TOT (TX time limit) and MIC GAIN are in the radio's MENU. SWR over 2 for 1 s stops TX by itself.</div>
    <div class="note">Voice TX needs the microphone: in Chrome on a phone the page must be https or allowed in chrome://flags (see README). CW and FT8 TX need no microphone.</div>
    <div class="row r2"><a class="btn" href="index.html" style="text-decoration:none">FULL PAGE</a><div class="btn" data-c="x">CLOSE</div></div>`;
  } else if (kind === "dx") {
    const d = dxS() || { on: false, s: [], l: "" };
    html = `<h3>DX CLUSTER <span class="btn" data-c="${toolsPop() === 5 ? "tools 100" : "x"}" style="padding:4px 12px">✕</span></h3>
    <div class="note">${phEsc(d.l || "")}</div>` +
      (d.s && d.s.length ? d.s.map((q, i) => `<div class="dxr" data-c="dxgo ${i}"><b style="color:${dxCol(q[6])}">${phEsc(q[1])}</b><span>${(q[0] / 1e3).toFixed(1)}</span><span>${phTag(q[7], 1)}${phEsc(q[2])}</span><i>${q[5]}m</i></div>`).join("")
        : `<div class="dtxt">${d.on ? "no spots on this band yet" : "the DX cluster is OFF"}</div>`) +
      `<div class="row r2" style="margin-top:8px"><div class="btn${d.on ? " on" : ""}" data-c="dxcfg ${d.on ? 0 : 1}">${d.on ? "CLUSTER ON" : "CLUSTER OFF"}</div><div class="btn" data-c="dxhost">${d.port ? phEsc(d.h || "") + ":" + d.port : "CLUSTER: AUTO"}</div></div>
    <div class="note">Tap a spot: the radio tunes there (CW, USB for FT8 / digital, else SSB). Green CW, blue digital, amber SSB.</div>`;
  } else if (kind === "freq") {
    html = `<h3>FREQUENCY <span class="btn" data-c="x" style="padding:4px 12px">✕</span></h3>
    <div class="row" style="grid-template-columns:minmax(0,1fr) 80px"><input id="phfin" inputmode="decimal" placeholder="kHz, e.g. 7074"><div class="btn" data-c="fgo">GO</div></div>
    <div class="note">Type kHz (7074), MHz (7.074) or as the dial (7.123.45).</div>`;
  }
  if (kind === "tool3" || kind === "tool4") html += `<!--${JSON.stringify((S.hf.tools || {}).sw || {})}-->`;
  if (html !== PH.lastKey) {
    const keep = phEl("phcwin") ? phEl("phcwin").value : null, fk = phEl("phfin") ? phEl("phfin").value : null;
    const foc = document.activeElement && document.activeElement.id;
    sh.innerHTML = html; PH.lastKey = html;
    if (keep !== null && phEl("phcwin")) phEl("phcwin").value = keep;
    if (fk !== null && phEl("phfin")) phEl("phfin").value = fk;
    if (foc && phEl(foc)) phEl(foc).focus();
    const dt = phEl("phdtxt"); if (dt) dt.scrollTop = dt.scrollHeight;
    [["phrxb", "phrxv", "satcom_ph_rx"], ["phmicb", "phmicv", "satcom_ph_mic"]].forEach(([i, l, k]) => {
      const el = phEl(i); if (!el) return;
      const show = () => { phEl(l).textContent = `${el.value} %`; };
      el.value = phPct(k); show();
      el.addEventListener("input", () => { try { localStorage.setItem(k, el.value); } catch (e) { } show(); });
    });
  }
  if (kind === "tool3" || kind === "tool4") phToolsDraw(+kind.slice(4));
}
function phSheetClick(e) {
  const t = e.target.closest("[data-c]");
  if (!t) return;
  const c = t.dataset.c;
  if (c === "x") { PH.sheet = ""; return; }
  if (c === "k NR") { tap(KEY.NR); return; }
  if (c === "mute") { send(`mute ${S && S.mute ? 0 : 1}`); return; }
  if (c.startsWith("pw ")) { setTx(txLevel() + +c.slice(3)); PH.lastKey = ""; return; }
  if (c === "cwsend") {
    const v = (phEl("phcwin").value || "").toUpperCase().replace(/[^A-Z0-9/?.,=+\- ]/g, "").replace(/ +/g, " ").trim().slice(0, 60);
    if (!v) return;
    const q = ["decpop 76"].concat([...v].map(ch => `kb ${ch.charCodeAt(0)}`), ["kb 3"]);
    const t = setInterval(() => { if (!q.length) { clearInterval(t); return; } send(q.shift()); }, 70);
    phEl("phcwin").value = "";
    return;
  }
  if (c.startsWith("dxgo ")) { send(`dx ${c.slice(5)}`); PH.sheet = ""; if (toolsPop() === 5) send("tools 100"); return; }
  if (c === "listen") { listenBtn.click(); return; }
  if (c === "pwsheet") { PH.sheet = "power"; PH.lastKey = ""; return; }
  if (c.startsWith("pwset ")) { setTx(+c.slice(6)); PH.lastKey = ""; return; }
  if (c === "dxhost") {
    const d = dxS() || {}, v = prompt("DX cluster host:port (AUTO = try the known clusters)", d.port ? `${d.h}:${d.port}` : "AUTO");
    if (!v) return;
    if (/^auto$/i.test(v.trim())) { send("dxcfg -1 AUTO 0"); PH.lastKey = ""; return; }
    const m = v.trim().match(/^([A-Za-z0-9.\-]+)(?::(\d+))?$/);
    if (m) send(`dxcfg -1 ${m[1]} ${m[2] || 23}`);
    PH.lastKey = "";
    return;
  }
  if (c === "fgo") {
    const hz = phParseFreq(phEl("phfin").value || "");
    if (!(hz > 0)) return;
    send(`tune ${Math.round(hz)}`);
    PH.sheet = "";
    return;
  }
  send(c);
}


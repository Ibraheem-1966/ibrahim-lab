/* ===== Player engine: every app opens a working interactive page (like /lab/<slug>) ===== */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const ENGINES = {};
const def = (slug, fn) => { ENGINES[slug] = fn; };
let cleanupFns = [], currentApp = null, stars = +(localStorage.getItem("ib-stars") || 0);
function onCleanup(fn){ cleanupFns.push(fn); }
function loop(fn){ let run = true; const tick = t => { if(!run) return; fn(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); onCleanup(()=>{ run = false; }); }
function every(ms, fn){ const id = setInterval(fn, ms); onCleanup(()=>clearInterval(id)); }
function slider(controls, label, min, max, val, unit, oninput){
  const row = document.createElement("div"); row.className = "ctl-row";
  row.innerHTML = `<label><span>${label}</span><b></b></label><input type="range" min="${min}" max="${max}" value="${val}">`;
  const input = row.querySelector("input"), b = row.querySelector("b");
  const show = () => { b.textContent = ar(input.value) + (unit||""); };
  input.addEventListener("input", () => { show(); oninput(+input.value); }); show();
  controls.appendChild(row); oninput(+input.value);
  return input;
}
function btn(controls, text, cls, onclick){
  const b = document.createElement("button"); b.className = "pill ctl-btn " + (cls||"ghost"); b.textContent = text;
  b.addEventListener("click", onclick); controls.appendChild(b); return b;
}
function board(stage, cols){
  const d = document.createElement("div"); d.className = "mini-board";
  d.style.gridTemplateColumns = `repeat(${cols}, minmax(0,1fr))`; d.style.width = "min(92%, 460px)";
  stage.appendChild(d); return d;
}
function cell(parent, text, cls){
  const c = document.createElement("button"); c.className = "mini-cell " + (cls||""); c.textContent = text; parent.appendChild(c); return c;
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

function startPlayer(app){
  cleanupFns.forEach(f => { try{f();}catch(e){} }); cleanupFns = [];
  currentApp = app;
  document.querySelector("main > section:not(#playerView), main > .page-head, .bento")?.classList.add("hidden");
  document.querySelectorAll("main > *").forEach(el => { if(el.id !== "playerView" && el.tagName !== "FOOTER") el.classList.add("hidden"); });
  const pv = $("#playerView"); pv.classList.remove("hidden");
  $("#playerThumb").innerHTML = art(app);
  $("#playerTitle").textContent = app.title;
  $("#playerMeta").innerHTML = meta(app);
  $("#playerDesc").textContent = app.desc;
  $("#playerStars").textContent = "⭐ " + ar(stars);
  const pcImg = $("#playerCoverImg"), pcBox = $("#playerCover");
  if(pcImg && pcBox){
    pcBox.classList.remove("hidden");
    pcImg.onerror = () => pcBox.classList.add("hidden");
    pcImg.src = `assets/covers/${app.slug}.svg`;
    pcImg.alt = app.title;
  }
  const iconCanvas = $("#icon3dCanvas");
  if(iconCanvas && window.mount3DIcon){
    if(window.__icon3dCleanup) window.__icon3dCleanup();
    try { window.__icon3dCleanup = window.mount3DIcon(iconCanvas, app, {speed:1, scale:1, glow:1}); } catch(e){ window.__icon3dCleanup = null; }
  }
  const stage = $("#stage"), controls = $("#controls");
  stage.innerHTML = ""; stage.style.background = "";
  controls.innerHTML = "";
  const api = {
    app, stage, controls,
    setHint(t){ $("#playerHint").textContent = t; },
    toast(m){ if(window.toast) toast(m); },
    done(auto){
      stars += 20; localStorage.setItem("ib-stars", stars);
      $("#playerStars").textContent = "⭐ " + ar(stars);
      if(window.markDone) markDone(app);
      api.toast("🎉 أحسنت! أكملت المهمة وحصلت على ⭐ +٢٠ نجمة");
      const b = $("#playerDone"); b.textContent = "✓ تمت المهمة — أحسنت!";
      setTimeout(()=>{ b.textContent = "أكملت المهمة ⭐ +٢٠"; }, 2200);
    }
  };
  api.setHint("جارٍ تحميل التطبيق التفاعلي… " + app.desc);
  const engine = ENGINES[app.slug] || genericPlayer(app);
  try { engine(stage, controls, api); } catch(e){ console.error(e); genericPlayer(app)(stage, controls, api); }
  window.scrollTo({top:0, behavior:"instant"});
}
window.startPlayer = startPlayer;

/* Deep link: ?app=<slug> opens that app directly (like /lab/<slug>) */
(function(){
  const q = new URLSearchParams(location.search).get("app");
  if(q){ const a = (window.APPS||[]).find(x => x.slug === q); if(a) setTimeout(() => startPlayer(a), 80); }
})();

$("#backBtn").addEventListener("click", () => {
  if(window.__icon3dCleanup){ window.__icon3dCleanup(); window.__icon3dCleanup = null; }
  cleanupFns.forEach(f => { try{f();}catch(e){} }); cleanupFns = [];
  $("#playerView").classList.add("hidden");
  document.querySelectorAll("main > *").forEach(el => { if(el.id !== "playerView") el.classList.remove("hidden"); });
  window.scrollTo({top:0});
});
$("#playerRestart").addEventListener("click", () => { if(currentApp) startPlayer(currentApp); });
$("#playerDone").addEventListener("click", () => { if(currentApp && window.__playerDone) window.__playerDone(); });

/* ================= Generic 3D explorer (all remaining apps) ================= */
function genericPlayer(app){
  return (stage, controls, api) => {
    stage.style.background = `radial-gradient(700px 380px at 50% 0%, ${app.g1}66, transparent), radial-gradient(600px 400px at 80% 100%, ${app.g2}55, transparent), #141414`;
    stage.innerHTML = `<div class="sim-scene"><div class="sim-main">${app.icon}</div><canvas class="sim-3d"></canvas><div class="sim-stars"></div></div>`;
    const main = stage.querySelector(".sim-main"), starBox = stage.querySelector(".sim-stars");
    let speed = 1, size = 100, glow = 0, collected = 0, rot = 0;
    const st3 = {speed:1, scale:1, glow:1};
    slider(controls, "سرعة الدوران ثلاثي الأبعاد", 0, 10, 3, "", v => { speed = v; st3.speed = v/3; });
    slider(controls, "حجم الأيقونة", 60, 170, 100, "%", v => { size = v; st3.scale = v/100; });
    slider(controls, "التوهّج الأسطوري", 0, 10, 3, "", v => { glow = v; st3.glow = v/3; });
    const cv3 = stage.querySelector(".sim-3d");
    if(cv3 && window.mount3DIcon){ try { const cl3 = window.mount3DIcon(cv3, app, st3); if(cl3){ onCleanup(cl3); main.style.opacity = ".15"; } } catch(e){} }
    const readout = document.createElement("p"); readout.className = "muted";
    controls.appendChild(readout);
    const goal = 5;
    function readoutTxt(){ readout.textContent = `⭐ نجوم المهمة: ${ar(collected)} / ${ar(goal)} — اضغط النجوم الذهبية المتطايرة في المشهد`; }
    readoutTxt();
    function spawnStar(){
      const s = document.createElement("button"); s.className = "sim-star"; s.textContent = "⭐";
      s.style.left = (8 + Math.random()*84) + "%"; s.style.top = (8 + Math.random()*78) + "%";
      s.addEventListener("click", () => { s.remove(); collected++; readoutTxt(); if(collected >= goal){ api.done(); collected = 0; readoutTxt(); setTimeout(spawnStar, 300); } });
      starBox.appendChild(s);
      onCleanup(()=>s.remove());
    }
    for(let i=0;i<goal;i++) setTimeout(spawnStar, 250*(i+1));
    loop(() => {
      rot += speed * .6;
      main.style.transform = `perspective(700px) rotateY(${rot}deg) rotateX(${Math.sin(rot*Math.PI/180)*10}deg) scale(${size/100})`;
      main.style.filter = `drop-shadow(0 24px 18px rgba(0,0,0,.5)) drop-shadow(0 0 ${glow*3}px ${app.g2})`;
    });
    btn(controls, "⭐ أظهر نجمة جديدة", "ghost", () => collected < goal && spawnStar());
    api.setHint(`استكشف «${app.title}»: دوّر الأيقونة ثلاثي الأبعاد بالمنزلقات، ثم اجمع ${ar(goal)} نجوم متطايرة لإكمال المهمة. ${app.desc}`);
  };
}

/* ================= Fifteen puzzle ================= */
def("fifteen-puzzle", (stage, controls, api) => {
  let tiles = [], empty = 15, moves = 0;
  const b = board(stage, 4); const moveTxt = document.createElement("p"); moveTxt.className = "muted"; controls.appendChild(moveTxt);
  function render(){
    b.innerHTML = "";
    tiles.forEach((v, i) => {
      const c = cell(b, v === 0 ? "" : ar(v), v === 0 ? "sum" : "");
      if(v === 0) c.style.visibility = "hidden";
      c.addEventListener("click", () => {
        const [r1,c1] = [Math.floor(i/4), i%4], [r2,c2] = [Math.floor(empty/4), empty%4];
        if(Math.abs(r1-r2) + Math.abs(c1-c2) === 1){ [tiles[i], tiles[empty]] = [tiles[empty], tiles[i]]; empty = i; moves++; moveTxt.textContent = "الحركات: " + ar(moves); render();
          if(tiles.every((x,idx)=> x === (idx+1)%16)) { api.done(); api.setHint("🎉 رتّبتَ الشبكة كلها! اضغط «إعادة التشغيل» للعب من جديد."); } }
      });
    });
  }
  function newGame(){
    tiles = Array.from({length:16}, (_,i)=>i); empty = 15; moves = 0;
    for(let k=0;k<40;k++){ const opts = [empty-1, empty+1, empty-4, empty+4].filter(i => i>=0 && i<16 && Math.abs(Math.floor(i/4)-Math.floor(empty/4)) + Math.abs(i%4 - empty%4) === 1);
      const n = opts[Math.floor(Math.random()*opts.length)]; [tiles[n], tiles[empty]] = [tiles[empty], tiles[n]]; empty = n; }
    moveTxt.textContent = "الحركات: ٠"; render();
  }
  btn(controls, "↺ خلط جديد", "primary", newGame);
  newGame();
  api.setHint("رتّب الأرقام من ١ إلى ١٥ بترتيب تصاعدي. اضغط بلاطة بجانب الفراغ لتحريكها.");
});

/* ================= Sudoku 6×6 ================= */
def("sudoku", (stage, controls, api) => {
  const sol = [], giv = [];
  for(let r=0;r<6;r++){ sol.push([]); giv.push([]); for(let c=0;c<6;c++){ sol[r].push(((r%3)*2 + Math.floor(r/3) + c) % 6 + 1); } }
  // build givens: keep ~20 cells
  const keep = new Set(shuffle([...Array(36).keys()]).slice(0,20));
  let sel = null;
  const b = board(stage, 6);
  const cells = [];
  for(let r=0;r<6;r++){ cells.push([]); for(let c=0;c<6;c++){
    const isGiven = keep.has(r*6+c);
    const cellEl = cell(b, isGiven ? ar(sol[r][c]) : "", isGiven ? "given" : "");
    cellEl.dataset.r = r; cellEl.dataset.c = c;
    cellEl.addEventListener("click", () => { if(isGiven) return; document.querySelectorAll(".mini-cell.sel").forEach(x=>x.classList.remove("sel")); cellEl.classList.add("sel"); sel = cellEl; });
    cells[r].push(cellEl);
  }}
  const pad = document.createElement("div"); pad.className = "pad"; stage.appendChild(pad);
  for(let n=1;n<=6;n++){ const p = document.createElement("button"); p.className = "pill ghost"; p.textContent = ar(n);
    p.addEventListener("click", () => { if(!sel) return; sel.textContent = ar(n); sel.style.color = "#fff";
      let ok = true; for(let r=0;r<6;r++) for(let c=0;c<6;c++){ const t = cells[r][c].textContent; if(!t || +t.replace(/[٠-٩]/g, d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)) !== sol[r][c]) ok = false; }
      if(ok) api.done(); }); pad.appendChild(p); }
  btn(controls, "✕ امسح الخلية المحددة", "ghost", () => { if(sel){ sel.textContent = ""; sel.classList.remove("sel"); sel = null; } });
  api.setHint("اختر خلية فارغة ثم رقمًا من الأسفل. كل صف وعمود ومربع 3×2 يجب أن يحتوي ١–٦ مرة واحدة.");
});

/* ================= Minesweeper ================= */
def("minesweeper", (stage, controls, api) => {
  const N = 9, MINES = 10; let mines = new Set(), revealed = new Set(), flags = new Set(), started = false, flagMode = false, over = false;
  const b = board(stage, N);
  const btnMode = btn(controls, "🚩 وضع العلم: مطفأ", "ghost", () => { flagMode = !flagMode; btnMode.textContent = "🚩 وضع العلم: " + (flagMode ? "مشتغل" : "مطفأ"); });
  const info = document.createElement("p"); info.className = "muted"; controls.appendChild(info);
  function neighbors(i){ const r = Math.floor(i/N), c = i%N, out = []; for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++){ const rr=r+dr, cc=c+dc; if(rr>=0&&rr<N&&cc>=0&&cc<N) out.push(rr*N+cc); } return out; }
  function countAt(i){ return neighbors(i).filter(n => mines.has(n)).length; }
  function reveal(i){
    if(revealed.has(i) || flags.has(i) || over) return;
    revealed.add(i);
    if(countAt(i) === 0 && !mines.has(i)) neighbors(i).forEach(reveal);
  }
  function render(){
    b.innerHTML = "";
    for(let i=0;i<N*N;i++){
      const c = cell(b, "", "");
      if(flags.has(i)) c.textContent = "🚩";
      else if(revealed.has(i)){ c.classList.add("filled"); c.textContent = mines.has(i) ? "💣" : (countAt(i) || ""); if(mines.has(i)) c.classList.add("bad"); }
      else if(over && mines.has(i)) c.textContent = "💣";
      c.addEventListener("click", () => {
        if(over) return;
        if(flagMode){ flags.has(i) ? flags.delete(i) : flags.add(i); render(); return; }
        if(!started){ started = true; mines = new Set(); while(mines.size < MINES){ const m = Math.floor(Math.random()*N*N); if(Math.abs(Math.floor(m/N)-Math.floor(i/N)) + Math.abs(m%N - i%N) > 1) mines.add(m); } }
        if(mines.has(i)){ over = true; revealed.add(i); render(); api.setHint("💥 انفجر اللغم! اضغط «إعادة التشغيل» وحاول مجددًا — تذكّر: الرقم = عدد الألغام حول الخلية."); return; }
        reveal(i); render();
        info.textContent = `الخلايا المكشوفة: ${ar(revealed.size)} / ${ar(N*N-MINES)}`;
        if(revealed.size === N*N-MINES){ over = true; render(); api.done(); }
      });
    }
    info.textContent = `الخلايا المكشوفة: ${ar(revealed.size)} / ${ar(N*N-MINES)}`;
  }
  render();
  api.setHint("اضغط خلية لكشفها. الرقم يخبرك بعدد الألغام المجاورة. فعّل «وضع العلم» لتعليم الألغام، واكشف كل الخلايا الآمنة للفوز.");
});

/* ================= Nonogram 5×5 ================= */
def("nonogram", (stage, controls, api) => {
  const pic = ["01110","10001","10001","01110","00100"]; // heart-ish
  const grid = Array.from({length:5}, ()=>Array(5).fill(0));
  const clues = arr => { const out = []; let n = 0; for(const v of arr){ if(v==="1") n++; else if(n){ out.push(n); n=0; } } if(n) out.push(n); return out.join(" ") || "٠"; };
  const rowClues = pic.map(r => clues(r.split("")));
  const colClues = [0,1,2,3,4].map(c => clues(pic.map(r=>r[c])));
  const wrap = document.createElement("div"); wrap.style.direction = "ltr"; stage.appendChild(wrap);
  const head = document.createElement("div"); head.className = "mini-board"; head.style.gridTemplateColumns = "70px repeat(5,1fr)"; head.style.width = "min(92%,460px)"; wrap.appendChild(head);
  head.appendChild(document.createElement("span"));
  colClues.forEach(cl => { const d = document.createElement("div"); d.style.textAlign="center"; d.style.fontWeight="800"; d.style.color="#a5b4fc"; d.style.whiteSpace="pre"; d.textContent = cl.replace(/ /g,"\n"); head.appendChild(d); });
  const b = board(wrap, 5); b.style.marginTop = "6px";
  // prepend row clue cells by rebuilding: simpler — overlay clues as first column via grid trick
  const rowsWrap = document.createElement("div"); rowsWrap.style.display="grid"; rowsWrap.style.gridTemplateColumns="70px 1fr"; rowsWrap.style.gap="6px"; rowsWrap.style.width="min(92%,460px)"; rowsWrap.style.marginTop="6px"; wrap.appendChild(rowsWrap);
  const clueCol = document.createElement("div"); clueCol.style.display="grid"; clueCol.style.gap="5px";
  rowClues.forEach(cl => { const d = document.createElement("div"); d.style.display="grid"; d.style.placeItems="center"; d.style.fontWeight="800"; d.style.color="#a5b4fc"; d.style.aspectRatio="1"; d.textContent = cl.replace(/ /g," · "); clueCol.appendChild(d); });
  rowsWrap.appendChild(clueCol); b.remove(); rowsWrap.appendChild(b);
  function check(){
    let ok = true;
    for(let r=0;r<5;r++) for(let c=0;c<5;c++){ if((grid[r][c]===1) !== (pic[r][c]==="1")) ok = false; }
    if(ok) api.done();
  }
  for(let r=0;r<5;r++) for(let c=0;c<5;c++){
    const cellEl = cell(b, "", "");
    cellEl.addEventListener("click", () => { grid[r][c] = (grid[r][c]+1)%3;
      cellEl.className = "mini-cell" + (grid[r][c]===1 ? " filled" : grid[r][c]===2 ? " xmark" : "");
      cellEl.textContent = grid[r][c]===2 ? "✕" : ""; check(); });
  }
  api.setHint("الأرقام على الأعلى واليسار تخبرك بسلاسل الخلايا الملوّنة في كل عمود وصف. اضغط للتلوين، واضغط مجددًا لعلامة ✕. كوّن الصورة المخبأة!");
});

/* ================= Numble ================= */
def("numble", (stage, controls, api) => {
  const ops = ["+","-","×"]; const op = ops[Math.floor(Math.random()*3)];
  let a = 3 + Math.floor(Math.random()*12), c2 = 2 + Math.floor(Math.random()*9);
  let ans, target;
  if(op==="-"){ if(a < c2) [a,c2] = [c2,a]; ans = a - c2; } else if(op==="+") ans = a + c2; else { a = 3+Math.floor(Math.random()*8); c2 = 2+Math.floor(Math.random()*8); ans = a*c2; }
  target = `${a}${op}${c2}=${ans}`;
  let tries = 0; const MAX = 6;
  const area = document.createElement("div"); area.style.textAlign = "center"; stage.appendChild(area);
  area.innerHTML = `<p class="muted">خمّن المعادلة المخبأة (${ar(target.length)} رموز) — لديك ${ar(MAX)} محاولات. مثال صيغة الإدخال: 7+5=12</p>`;
  const rows = document.createElement("div"); rows.style.display="flex"; rows.style.flexDirection="column"; rows.style.gap="6px"; rows.style.alignItems="center"; area.appendChild(rows);
  const input = document.createElement("input"); input.maxLength = 8; input.placeholder = "مثال: 7+5=12"; input.style.maxWidth = "220px"; input.style.textAlign="center"; controls.appendChild(input);
  function submit(){
    if(tries >= MAX) return;
    let g = input.value.trim().replace(/\s/g,"").replace("x","×").replace("*","×");
    if(!/^[\d+\-×÷=]+$/.test(g) || !g.includes("=")){ api.toast("اكتب معادلة مثل: 7+5=12"); return; }
    tries++;
    const row = document.createElement("div"); row.style.display="flex"; row.style.gap="4px";
    for(let i=0;i<target.length;i++){
      const t = document.createElement("span"); t.className = "mini-cell"; t.style.width="38px"; t.style.height="38px";
      const ch = g[i] || "·"; t.textContent = ch === "×" ? "×" : ch;
      if(ch === target[i]) t.style.background = "#16a34a";
      else if(target.includes(ch)) t.style.background = "#ca8a04";
      else t.style.background = "#404040";
      row.appendChild(t);
    }
    rows.prepend(row); input.value = ""; input.focus();
    if(g === target){ api.done(); api.setHint(`🎉 المعادلة هي ${target} — أحسنت في ${ar(tries)} محاولات!`); }
    else if(tries >= MAX){ api.setHint(`انتهت المحاولات! المعادلة كانت: ${target}. اضغط «إعادة التشغيل».`); }
    else api.setHint(`المحاولة ${ar(tries)} من ${ar(MAX)}: أخضر = صحيح في مكانه، أصفر = موجود في المعادلة بمكان آخر.`);
  }
  btn(controls, "✓ تحقق من المعادلة", "primary", submit);
  input.addEventListener("keydown", e => { if(e.key === "Enter") submit(); });
  setTimeout(()=>input.focus(), 50);
  api.setHint("تلميح: المعادلة من رقمين وعملية واحدة وناتج. جرّب أرقامًا لتضييق الاحتمالات كل محاولة.");
});

/* ================= Geography quiz ================= */
def("geography", (stage, controls, api) => {
  const DB = [["المملكة العربية السعودية","الرياض","🇸🇦"],["مصر","القاهرة","🇪🇬"],["فرنسا","باريس","🇫🇷"],["اليابان","طوكيو","🇯🇵"],["البرازيل","برازيليا","🇧🇷"],["كندا","أوتاوا","🇨🇦"],["أستراليا","كانبرا","🇦🇺"],["الصين","بكين","🇨🇳"],["الهند","نيودلهي","🇮🇳"],["إيطاليا","روما","🇮🇹"],["ألمانيا","برلين","🇩🇪"],["تركيا","أنقرة","🇹🇷"]];
  let round = 0, score = 0; const TOTAL = 5;
  const box = document.createElement("div"); box.style.textAlign="center"; stage.appendChild(box);
  const opts = document.createElement("div"); opts.className="pad"; stage.appendChild(opts);
  function newRound(){
    if(round >= TOTAL){ if(score >= 4) api.done(); api.setHint(`انتهت الجولة! نتيجتك ${ar(score)} من ${ar(TOTAL)}. أعد التشغيل لتحدٍّ جديد.`); return; }
    const correct = DB[Math.floor(Math.random()*DB.length)];
    const wrongs = shuffle(DB.filter(d=>d!==correct)).slice(0,3);
    box.innerHTML = `<div style="font-size:5rem;line-height:1.2">${correct[2]}</div><h3>ما عاصمة هذه الدولة؟</h3><p class="muted">${correct[0]} — الجولة ${ar(round+1)} من ${ar(TOTAL)}</p>`;
    opts.innerHTML = "";
    shuffle([correct, ...wrongs]).forEach(d => {
      const b = document.createElement("button"); b.className = "pill ghost"; b.textContent = d[1];
      b.addEventListener("click", () => {
        if(d === correct){ score++; b.style.background = "#16a34a"; api.toast("✓ صحيح! العاصمة " + correct[1]); }
        else { b.style.background = "#dc2626"; api.toast("✗ الإجابة الصحيحة: " + correct[1]); }
        round++; setTimeout(newRound, 700);
      });
      opts.appendChild(b);
    });
  }
  newRound();
  api.setHint("انظر إلى العلم وخمّن العاصمة من بين الاختيارات الأربعة. أحصل على ٤ إجابات صحيحة من ٥ لإكمال المهمة.");
});

/* ================= Pipes ================= */
def("pipes", (stage, controls, api) => {
  // path: snake through 5x5 from (2,0) to (2,4)
  const pathCells = [[2,0],[2,1],[1,1],[1,2],[1,3],[2,3],[2,4]];
  const DIRS = [[-1,0],[1,0],[0,-1],[0,1]]; // U D L R
  function portsFor(r,c){
    const idx = pathCells.findIndex(p=>p[0]===r&&p[1]===c);
    if(idx === -1) return null;
    const prev = pathCells[idx-1], next = pathCells[idx+1];
    const ports = [];
    [prev,next].forEach(q => { if(!q) return; const dr = q[0]-r, dc = q[1]-c; ports.push(DIRS.findIndex(d=>d[0]===dr&&d[1]===dc)); });
    return ports;
  }
  const tiles = [];
  const b = board(stage, 5);
  function drawTile(el, ports, rot){
    el.innerHTML = "";
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS,"svg"); svg.setAttribute("viewBox","0 0 80 80"); svg.style.width="85%"; svg.style.height="85%";
    const g = document.createElementNS(svgNS,"g"); g.setAttribute("transform", `rotate(${rot} 40 40)`);
    // base ports drawn in canonical orientation then rotated: determine canonical by ports normalized at rot 0 solution orientation stored
    svg.appendChild(g); el.appendChild(svg);
    return g;
  }
  // Each tile: shape straight (ports opposite) or elbow; store solution ports; rot = current rotation offset 0|90|180|270 applied to solution drawing
  const shapeOf = ports => (ports.length===2 && ((ports[0]+2)%4===ports[1] || (ports[1]+2)%4===ports[0])) ? "straight" : "elbow";
  function portsAt(t){ return t.ports.map(p => (p + t.rot/90) % 4); }
  function render(){
    b.innerHTML = "";
    tiles.forEach((t, i) => {
      const el = cell(b, "", "");
      el.style.background = "#1f2937";
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS,"svg"); svg.setAttribute("viewBox","0 0 80 80"); svg.style.width="88%"; svg.style.height="88%";
      const g = document.createElementNS(svgNS,"g"); g.setAttribute("transform", `rotate(${t.rot} 40 40)`);
      const mk = (x1,y1,x2,y2,w,col) => { const l = document.createElementNS(svgNS,"line"); l.setAttribute("x1",x1); l.setAttribute("y1",y1); l.setAttribute("x2",x2); l.setAttribute("y2",y2); l.setAttribute("stroke",col); l.setAttribute("stroke-width",w); l.setAttribute("stroke-linecap","round"); g.appendChild(l); };
      // canonical: use solution ports as drawn (rot 0 = solved orientation)
      t.ports.forEach(p => {
        const to = {0:[40,40,40,4],1:[40,40,40,76],2:[40,40,4,40],3:[40,40,76,40]}[p];
        mk(...to, 17, "#0ea5e9"); mk(...to, 9, "#7dd3fc");
      });
      const circ = document.createElementNS(svgNS,"circle"); circ.setAttribute("cx",40); circ.setAttribute("cy",40); circ.setAttribute("r",10); circ.setAttribute("fill","#0284c7"); g.appendChild(circ);
      svg.appendChild(g); el.appendChild(svg);
      el.addEventListener("click", () => { t.rot = (t.rot + 90) % 360; render(); check(); });
    });
  }
  function flowOK(){
    const start = 2*5+0, at = i => tiles[i];
    let cur = start, from = 2, seen = new Set([cur]), steps = 0;
    while(steps++ < 40){
      const r = Math.floor(cur/5), c = cur%5;
      const exits = portsAt(at(cur)).filter(p => p !== from);
      if(exits.length === 0) return false;
      const d = DIRS[exits[0]]; const nr = r + d[0], nc = c + d[1];
      if(nr<0||nr>4||nc<0||nc>4) return false;
      const ni = nr*5+nc;
      const back = DIRS.findIndex(x=>x[0]===-d[0]&&x[1]===-d[1]);
      if(!portsAt(at(ni)).includes(back)) return false;
      if(ni === 2*5+4) return true;
      if(seen.has(ni)) return false;
      seen.add(ni); from = back; cur = ni;
    }
    return false;
  }
  function check(){ if(flowOK()){ api.done(); api.setHint("💧 وصل الماء من المصدر إلى الهدف عبر كل الأنابيب!"); } }
  function newGame(){
    tiles.length = 0;
    for(let r=0;r<5;r++) for(let c=0;c<5;c++){
      const ports = portsFor(r,c);
      if(ports) tiles.push({ports, rot: [0,90,180,270][Math.floor(Math.random()*4)], shape:"path"});
      else { const straight = Math.random()<.5; tiles.push({ports: straight ? [3,2] : [1,3], rot: [0,90,180,270][Math.floor(Math.random()*4)], shape:"decoy"}); }
    }
    render();
  }
  btn(controls, "↺ خلط جديد", "primary", newGame);
  newGame();
  api.setHint("اضغط أي بلاطة لتدويرها ٩٠°. أوصل الأنابيب من المصدر (يسار) إلى الهدف (يمين) في مسار متصل واحد.");
});

/* ================= Hashi (bridges) simplified ================= */
def("hashi", (stage, controls, api) => {
  // islands: [r,c,value]
  const islands = [[0,0,2],[0,3,3],[2,1,4],[2,4,2],[4,2,3],[4,4,1]];
  const solution = peaks => peaks;
  const solEdges = [[0,1],[1,3],[2,0],[2,3],[3,4],[4,5]];
  // note island indices: 0(0,0) 1(0,3) 2(2,1) 3(2,4) 4(4,2) 5(4,4)
  const solPairs = ["0-1","0-2","1-3","2-3","2-4","3-5","4-5"];
  const edges = new Map(); // "a-b" -> count 1|2
  let sel = null;
  const N = 5;
  const b = board(stage, N);
  const gridCells = [];
  function key(a,b2){ return a < b2 ? a+"-"+b2 : b2+"-"+a; }
  function islandAt(r,c){ return islands.findIndex(([ir,ic]) => ir===r && ic===c); }
  function aligned(a,b2){ const [r1,c1] = islands[a], [r2,c2] = islands[b2]; return r1===r2 || c1===c2; }
  function crossing(a,b2){
    const [r1,c1] = islands[a], [r2,c2] = islands[b2];
    for(const k of edges.keys()){ const [x,y] = k.split("-").map(Number); const [r3,c3]=islands[x],[r4,c4]=islands[y];
      const horiz = r1===r2, horiz2 = r3===r4;
      if(horiz && !horiz2){ const col = c1; if(col > Math.min(c3,c4) && col < Math.max(c3,c4) && r3 > Math.min(r1,r2) && r3 < Math.max(r1,r2)) return true; }
      if(!horiz && horiz2){ const row = r1; if(row > Math.min(r3,r4) && row < Math.max(r3,r4) && c3 > Math.min(c1,c2) && c3 < Math.max(c1,c2)) return true; }
    } return false;
  }
  function render(){
    b.innerHTML = "";
    for(let r=0;r<N;r++) for(let c=0;c<N;c++){
      const idx = islandAt(r,c);
      const el = cell(b, "", "");
      if(idx >= 0){
        const used = [...edges.entries()].filter(([k])=>k.split("-").map(Number).includes(idx)).reduce((s,[,v])=>s+v,0);
        el.textContent = ar(islands[idx][2]);
        el.style.borderRadius = "50%"; el.style.background = sel===idx ? "#4f46e5" : "#374151";
        el.style.fontSize = "1.15rem";
        if(used > islands[idx][2]) el.style.background = "#7f1d1d";
        el.addEventListener("click", () => {
          if(sel === null){ sel = idx; render(); return; }
          if(sel === idx){ sel = null; render(); return; }
          if(aligned(sel, idx) && !crossing(sel, idx)){
            const k = key(sel, idx); const cur = edges.get(k) || 0;
            if(cur >= 2) edges.delete(k); else edges.set(k, cur+1);
          }
          sel = null; render(); check();
        });
      } else {
        // bridge visual: if a horizontal/vertical bridge passes here, tint
        let bc = "";
        edges.forEach((v,k) => { const [x,y] = k.split("-").map(Number); const [r1,c1]=islands[x],[r2,c2]=islands[y];
          if(r1===r2 && r===r1 && c>Math.min(c1,c2) && c<Math.max(c1,c2)) bc = v===2 ? "🌉🌉" : "🌉";
          if(c1===c2 && c===c1 && r>Math.min(r1,r2) && r<Math.max(r1,r2)) bc = v===2 ? "🌉🌉" : "🌉"; });
        el.textContent = bc; el.style.fontSize = ".8rem"; el.style.background = "transparent"; el.style.borderColor = "transparent";
      }
    }
  }
  function check(){
    const used = islands.map((_,i)=>[...edges.entries()].filter(([k])=>k.split("-").map(Number).includes(i)).reduce((s,[,v])=>s+v,0));
    if(used.every((u,i)=>u===islands[i][2])) api.done();
  }
  btn(controls, "↺ مسح الجسور", "ghost", () => { edges.clear(); sel = null; render(); });
  render();
  api.setHint("اضغط جزيرة ثم جزيرة أخرى في نفس الصف أو العمود لبناء جسر (اضغط مجددًا لجسر مزدوج). الرقم داخل الجزيرة = عدد الجسور المطلوبة. لا تتقاطع الجسور!");
});

/* ================= Marble slides ================= */
def("marbleslides", (stage, controls, api) => {
  const cv = document.createElement("canvas"); cv.width = 760; cv.height = 420; stage.appendChild(cv);
  const ctx = cv.getContext("2d");
  let A = 0.6, B = -4, ball = null, round = 0, hits = 0, anim = null;
  const targets = [{x:560,y:150},{x:620,y:250},{x:520,y:320}];
  const status = document.createElement("p"); status.className = "muted"; controls.appendChild(status);
  slider(controls, "المعامل a (انحناء القطع)", -20, 20, 6, "", v => { A = v/10; draw(); });
  slider(controls, "المعامل b (الميل)", -30, 30, -8, "", v => { B = v/4; draw(); });
  function yAt(x){ const X = (x-380)/100; return 300 - (A*X*X*10 + B*X*10) * 8; }
  function draw(ballX){
    ctx.clearRect(0,0,760,420);
    const grd = ctx.createLinearGradient(0,0,0,420); grd.addColorStop(0,"#1e1b4b"); grd.addColorStop(1,"#0b0b14"); ctx.fillStyle = grd; ctx.fillRect(0,0,760,420);
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1;
    for(let x=80;x<760;x+=80){ ctx.beginPath(); ctx.moveTo(x,20); ctx.lineTo(x,400); ctx.stroke(); }
    for(let y=60;y<420;y+=60){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(760,y); ctx.stroke(); }
    // parabola
    ctx.strokeStyle = "#818cf8"; ctx.lineWidth = 4; ctx.beginPath();
    for(let x=40;x<=720;x+=3){ const y = yAt(x); x===40 ? ctx.moveTo(x,y) : ctx.lineTo(x,y); }
    ctx.stroke();
    // launcher
    ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(60, yAt(60), 16, 0, 7); ctx.fill();
    // target star
    const t = targets[round];
    ctx.font = "44px serif"; ctx.fillText("⭐", t.x-22, t.y+16);
    ctx.font = "bold 20px Arial"; ctx.fillStyle = "#facc15"; ctx.fillText("الهدف", t.x-26, t.y-34);
    if(ballX !== null && ballX !== undefined){
      const bx = ballX, by = yAt(bx);
      ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(bx, by-14, 14, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.arc(bx-5, by-19, 4, 0, 7); ctx.fill();
    }
    status.textContent = `الجولة ${ar(round+1)} من ٣ — إصابات: ${ar(hits)}`;
  }
  btn(controls, "🚀 أطلق الكرة", "primary", () => {
    if(anim) cancelAnimationFrame(anim);
    let x = 60;
    const step = () => {
      x += 9; draw(x);
      const t = targets[round];
      if(Math.hypot(x - t.x, yAt(x) - 14 - t.y) < 42){
        hits++; api.toast("🎯 إصابة! أصبْتَ النجمة");
        if(hits >= 3){ api.done(); round = targets.length - 1; }
        else round = Math.min(round+1, targets.length-1);
        draw(); return;
      }
      if(x < 730) anim = requestAnimationFrame(step);
      else { draw(); api.toast("فات الهدف — عدّل a و b وجرّب مجددًا"); }
    };
    anim = requestAnimationFrame(step);
  });
  draw();
  onCleanup(()=>anim && cancelAnimationFrame(anim));
  api.setHint("حرّك المنزلقات لتغيّر معادلة القطع المكافئ a×x² + b×x، ثم أطلق الكرة لتصيب النجمة الذهبية. أصِب ٣ أهداف للفوز.");
});

/* ================= Lineup (order numbers) ================= */
def("lineup", (stage, controls, api) => {
  const sets = [
    [["١/٢",0.5],["٣/٤",0.75],["٠٫٢٥",0.25],["٥/١٠",0.5],["٧٥٪",0.75]],
    [["٢",2],["١٠",10],["٥",5],["١",1],["٧",7]],
    [["٠٫١",0.1],["١/٣",1/3],["٥٠٪",0.5],["٢/٣",2/3],["٠٫٩",0.9]],
  ];
  let items, nextIdx, round = 0;
  const box = document.createElement("div"); box.style.textAlign="center"; stage.appendChild(box);
  const row = document.createElement("div"); row.className="pad"; box.appendChild(row);
  function newRound(){
    if(round >= sets.length){ api.done(); return; }
    items = shuffle(sets[round].map(([t,v])=>({t,v})));
    nextIdx = 0;
    box.querySelector("h3, p")?.remove();
    const h = document.createElement("p"); h.innerHTML = `<h3>رتّب من الأصغر إلى الأكبر — الجولة ${ar(round+1)}</h3>`; box.prepend(h);
    render();
  }
  function render(){
    row.innerHTML = "";
    items.forEach(it => {
      const b = document.createElement("button"); b.className="pill ghost"; b.textContent = it.t;
      if(it.done){ b.style.background = "#14532d"; b.disabled = true; }
      b.addEventListener("click", () => {
        const sorted = [...items].sort((x,y)=>x.v-y.v);
        if(it === sorted[nextIdx]){ it.done = true; nextIdx++; render(); if(nextIdx === items.length){ round++; setTimeout(newRound, 500); } }
        else { b.style.background = "#7f1d1d"; setTimeout(render, 450); api.toast("ليس هذا التالي — فكّر في القيمة الأصغر المتبقية"); }
      });
      row.appendChild(b);
    });
  }
  newRound();
  api.setHint("اضغط الأعداد بالترتيب من الأصغر إلى الأكبر. انتبه: الكسور والنسب المئوية والعشريات قد تتساوى قيمتها!");
});

/* ================= Tumble block ================= */
def("tumble-block", (stage, controls, api) => {
  // state: {x,y,dx,dy,dz} dims along axes; standing dx=dy=1,dz=2
  let s, moves = 0;
  const N = 4, target = [3,3];
  const wrap = document.createElement("div"); wrap.style.textAlign="center"; stage.appendChild(wrap);
  const b = board(wrap, N); b.style.width = "min(92%,380px)";
  const movesTxt = document.createElement("p"); movesTxt.className="muted"; controls.appendChild(movesTxt);
  function roll(dir){
    const {x,y,dx,dy,dz} = s; let ns;
    if(dir==="R"){ ns = dz===2||dx===1&&dy===1 ? {x:x+dx+ (dz===2?0:0), y, dx:dz, dy, dz:dx, } : null;
      // generic roll east: new x = x + dx + (coming from lying along x? ) use standard:
      ns = {x: x + dx + (dz===2 ? 0 : 0), y, dx: dz, dy, dz: dx};
      if(dx===2) ns.x = x + 2; else if(dz===2) ns.x = x + 1; else ns.x = x + 2;
      // simpler correct rules below override
    }
    // Standard rolling block rules:
    if(dir==="R"){
      if(dz===2) ns = {x:x+1, y, dx:2, dy:1, dz:1};
      else if(dx===2) ns = {x:x+2, y, dx:1, dy:1, dz:2};
      else ns = {x:x+1, y, dx:1, dy:1, dz:2}; // lying along y -> standing east
      if(dy===2) ns = {x:x+1, y, dx:1, dy:2, dz:1};
    } else if(dir==="L"){
      if(dz===2) ns = {x:x-2, y, dx:2, dy:1, dz:1};
      else if(dx===2) ns = {x:x-1, y, dx:1, dy:1, dz:2};
      else if(dy===2) ns = {x:x-1, y, dx:1, dy:2, dz:1};
      else ns = {x:x-1, y, dx:1, dy:1, dz:2};
    } else if(dir==="D"){
      if(dz===2) ns = {x, y:y+1, dx:1, dy:2, dz:1};
      else if(dy===2) ns = {x, y:y+2, dx:1, dy:1, dz:2};
      else if(dx===2) ns = {x, y:y+1, dx:2, dy:1, dz:1};
      else ns = {x, y:y+1, dx:1, dy:1, dz:2};
    } else { // U
      if(dz===2) ns = {x, y:y-2, dx:1, dy:2, dz:1};
      else if(dy===2) ns = {x, y:y-1, dx:1, dy:1, dz:2};
      else if(dx===2) ns = {x, y:y-1, dx:2, dy:1, dz:1};
      else ns = {x, y:y-1, dx:1, dy:1, dz:2};
    }
    // validate bounds: block occupies dx*dy footprint at x..x+dx-1
    if(ns.x < 0 || ns.y < 0 || ns.x + ns.dx - 1 > N-1 || ns.y + ns.dy - 1 > N-1){ api.toast("لا يمكن الخروج من اللوحة!"); return; }
    s = ns; moves++; movesTxt.textContent = "الحركات: " + ar(moves); render();
    if(s.dz===2 && s.x===target[0] && s.y===target[1]){ api.done(); }
  }
  function render(){
    b.innerHTML = "";
    for(let r=0;r<N;r++) for(let c=0;c<N;c++){
      const elx = cell(b, "", "");
      elx.style.background = "#263";
      if(r===target[1] && c===target[0]){ elx.textContent = "🕳️"; elx.style.fontSize = "1.4rem"; }
      const inside = c >= s.x && c < s.x + s.dx && r >= s.y && r < s.y + s.dy;
      if(inside){ elx.style.background = "#7c3aed"; elx.textContent = s.dz===2 ? "⬆" : "▬"; elx.style.color = "#fff"; }
    }
  }
  [["◀ يسار","L"],["▲ فوق","U"],["▼ تحت","D"],["يمين ▶","R"]].forEach(([t,d]) => btn(controls, t, "ghost", () => roll(d)));
  s = {x:0,y:0,dx:1,dy:1,dz:2}; render();
  movesTxt.textContent = "الحركات: ٠";
  api.setHint("دحرج الكتلة بالأسهم. عندما تكون واقفة (⬆) تتحرك خطوة واحدة وتنام؛ وعندما تنام (▬) تحتاج خطوتين لتقف. الهدف: قِف فوق الحفرة 🕳️ في الزاوية!");
});

/* ================= Circuit logic gates ================= */
def("circuit-logic", (stage, controls, api) => {
  let A = 0, B = 1, gate = "AND", targetLamp = 1, roundsWon = 0;
  const box = document.createElement("div"); box.style.textAlign="center"; stage.appendChild(box);
  function evalGate(){ return {AND:A&&B, OR:A||B, NOT:!A, NAND:!(A&&B), XOR:(A^B)}[gate] ? 1 : 0; }
  function newRound(){
    gate = ["AND","OR","NOT","NAND","XOR"][Math.floor(Math.random()*5)];
    A = Math.random()<.5?0:1; B = Math.random()<.5?0:1;
    targetLamp = evalGate();
    render();
  }
  function render(){
    const lamp = evalGate();
    box.innerHTML = `
      <div style="display:flex;gap:26px;align-items:center;justify-content:center;flex-wrap:wrap;direction:ltr">
        <div class="glass" style="text-align:center"><div style="font-size:2.6rem">${A?"🔑":"🔒"}</div><b>A = ${ar(A)}</b></div>
        <div style="font-size:2rem">➜</div>
        <div class="glass" style="text-align:center;border-color:#818cf8"><div style="font-size:1.6rem;font-weight:900">${gate}</div><b>بوابة</b></div>
        <div style="font-size:2rem">➜</div>
        <div class="glass" style="text-align:center"><div style="font-size:3rem">${lamp?"💡":"⚫"}</div><b>المصباح ${ar(lamp)}</b></div>
      </div>
      <div style="margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <button class="pill ghost" id="tgA">تبديل A</button>
        <button class="pill ghost" id="tgB">تبديل B</button>
      </div>
      <p class="muted" style="margin-top:12px">الهدف: المصباح = ${ar(targetLamp)} — الجولات الفائزة: ${ar(roundsWon)} / ٣</p>`;
    box.querySelector("#tgA").addEventListener("click", () => { A ^= 1; render(); check(); });
    box.querySelector("#tgB").addEventListener("click", () => { B ^= 1; render(); check(); });
  }
  function check(){
    if(evalGate() === targetLamp){ roundsWon++; api.toast(`✓ صحيح! ناتج ${gate} = ${ar(targetLamp)}`); if(roundsWon >= 3) api.done(); else setTimeout(newRound, 600); }
  }
  const sel = document.createElement("select"); sel.innerHTML = ["AND","OR","NOT","NAND","XOR"].map(g=>`<option>${g}</option>`).join("");
  const row = document.createElement("div"); row.className="ctl-row"; row.innerHTML = `<label><span>غيّر البوابة يدويًا للتجربة</span></label>`; row.appendChild(sel); controls.appendChild(row);
  sel.addEventListener("change", () => { gate = sel.value; render(); });
  newRound();
  api.setHint("بدّل المفاتيح A وB حتى يطابق المصباحُ الهدفَ وفق قاعدة البوابة المعروضة (AND: كلاهما، OR: أحدهما على الأقل، NOT: العكس، XOR: واحد فقط).");
});

/* ================= Chess vs computer ================= */
def("chess", (stage, controls, api) => {
  const GLYPH = {K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
  let boardS, sel = null, finished = false;
  const b = document.createElement("div"); b.style.display="grid"; b.style.gridTemplateColumns="repeat(8,minmax(0,1fr))"; b.style.width="min(94%,480px)"; b.style.direction="ltr"; stage.appendChild(b);
  const log = document.createElement("p"); log.className="muted"; controls.appendChild(log);
  function setup(){
    boardS = [
      ["r","n","b","q","k","b","n","r"],["p","p","p","p","p","p","p","p"],
      ...Array.from({length:4},()=>Array(8).fill("")), ["P","P","P","P","P","P","P","P"],["R","N","B","Q","K","B","N","R"]];
    sel = null; finished = false; render(); log.textContent = "دورك (الأبيض) — اضغط قطعة ثم مربعًا وجهتها.";
  }
  const inside = (r,c)=>r>=0&&r<8&&c>=0&&c<8;
  const isW = p=>p && p===p.toUpperCase();
  function movesFrom(r,c){
    const p = boardS[r][c]; if(!p) return [];
    const out = []; const up = p.toLowerCase();
    const tryAdd = (rr,cc) => { if(!inside(rr,cc)) return false; const q = boardS[rr][cc]; if(!q){ out.push([rr,cc]); return true; } if(isW(q)!==isW(p)) out.push([rr,cc]); return false; };
    if(up==="p"){ const dir = isW(p)?-1:1, start = isW(p)?6:1;
      if(inside(r+dir,c) && !boardS[r+dir][c]){ out.push([r+dir,c]); if(r===start && !boardS[r+2*dir][c]) out.push([r+2*dir,c]); }
      [[dir,-1],[dir,1]].forEach(([dr,dc])=>{ const rr=r+dr,cc=c+dc; if(inside(rr,cc)&&boardS[rr][cc]&&isW(boardS[rr][cc])!==isW(p)) out.push([rr,cc]); });
    } else if(up==="n"){ [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc])=>tryAdd(r+dr,c+dc)); }
    else if(up==="k"){ for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) if(dr||dc) tryAdd(r+dr,c+dc); }
    else { const dirs=[]; if(up!=="r") dirs.push([-1,-1],[-1,1],[1,-1],[1,1]); if(up!=="b") dirs.push([-1,0],[1,0],[0,-1],[0,1]);
      dirs.forEach(([dr,dc])=>{ let rr=r+dr,cc=c+dc; while(inside(rr,cc)){ if(!tryAdd(rr,cc)) break; rr+=dr; cc+=dc; } }); }
    return out;
  }
  function kingGone(white){ const k = white?"K":"k"; return !boardS.flat().includes(k); }
  function doMove(fr,fc,tr,tc){
    let p = boardS[fr][fc]; boardS[tr][tc] = p; boardS[fr][fc] = "";
    if(p.toLowerCase()==="p" && (tr===0||tr===7)){ p = isW(p)?"Q":"q"; boardS[tr][tc] = p; }
    return p;
  }
  function aiMove(){
    const cand = [];
    for(let r=0;r<8;r++) for(let c=0;c<8;c++){ const p = boardS[r][c]; if(p && !isW(p)){ movesFrom(r,c).forEach(([tr,tc])=>{ const cap = boardS[tr][tc]; const score = cap ? (GLYPH[cap.toLowerCase()]? "♟♞♝♜♛♚".indexOf(GLYPH[cap.toLowerCase()]) : 0) : Math.random(); cand.push({fr:r,fc:c,tr,tc,score: (cap?10:0)+Math.random()}); }); } }
    if(!cand.length) return;
    cand.sort((x,y)=>y.score-x.score);
    const m = cand[0]; doMove(m.fr,m.fc,m.tr,m.tc);
  }
  function render(highlights=[]){
    b.innerHTML = "";
    const hl = new Set(highlights.map(h=>h.join(",")));
    for(let r=0;r<8;r++) for(let c=0;c<8;c++){
      const d = document.createElement("div");
      d.className = "chess-cell " + (((r+c)%2===0)?"light":"dark") + (sel&&sel[0]===r&&sel[1]===c?" sel":"") + (hl.has(r+","+c)?" move":"");
      const p = boardS[r][c]; d.textContent = p ? GLYPH[p] : "";
      d.style.color = isW(p) ? "#fff" : "#111"; d.style.textShadow = isW(p) ? "0 0 3px #000,0 2px 2px #000" : "0 0 2px #fff";
      d.addEventListener("click", () => onSquare(r,c));
      b.appendChild(d);
    }
  }
  function onSquare(r,c){
    if(finished) return;
    const p = boardS[r][c];
    if(sel){
      const legal = movesFrom(sel[0], sel[1]).some(([tr,tc])=>tr===r&&tc===c);
      if(legal){
        doMove(sel[0],sel[1],r,c); sel = null;
        if(kingGone(false)){ finished = true; render(); api.done(); log.textContent = "🏆 ملك الأسود سقط — فزت بالمباراة!"; return; }
        render(); log.textContent = "الحاسوب يفكّر…"; setTimeout(()=>{ aiMove(); if(kingGone(true)){ finished = true; log.textContent = "انتهت المباراة: سقط ملكك. اضغط «إعادة التشغيل»."; } else log.textContent = "دورك مجددًا."; render(); }, 450);
        return;
      }
    }
    if(p && isW(p)){ sel = [r,c]; render(movesFrom(r,c)); } else { sel = null; render(); }
  }
  setup();
  api.setHint("أنت الأبيض (أسفل). اضغط قطعة لعرض حركاتها القانونية ثم اضغط الوجهة. الترقية تلقائية إلى وزير، والفوز بإسقاط ملك الحاسوب ♚.");
});

/* ================= Rocket workshop ================= */
def("rocket-workshop", (stage, controls, api) => {
  stage.innerHTML = `<canvas width="760" height="440"></canvas>`;
  const ctx = stage.querySelector("canvas").getContext("2d");
  let fuel = 100, thrust = 60, mass = 40, alt = 0, vel = 0, flying = false, launched = false, wob = 0;
  slider(controls, "الوقود", 10, 100, 100, "%", v => { fuel = v; draw(); });
  slider(controls, "قوة الدفع", 20, 120, 70, "", v => { thrust = v; draw(); });
  slider(controls, "كتلة الصاروخ", 10, 100, 40, "", v => { mass = v; draw(); });
  function draw(){
    ctx.clearRect(0,0,760,440);
    const grd = ctx.createLinearGradient(0,0,0,440); grd.addColorStop(0,"#0f172a"); grd.addColorStop(1,"#1e1b4b"); ctx.fillStyle=grd; ctx.fillRect(0,0,760,440);
    ctx.fillStyle = "#fff"; for(let i=0;i<40;i++){ ctx.globalAlpha = .3 + ((i*37)%70)/100; ctx.fillRect((i*173)%760, (i*97)%300, 2, 2); } ctx.globalAlpha = 1;
    const groundY = 400, scale = 0.55;
    const ry = groundY - Math.min(alt*scale, 320);
    // earth curvature horizon
    ctx.fillStyle = "#166534"; ctx.beginPath(); ctx.ellipse(380, groundY+120, 520, 90, 0, Math.PI, 0); ctx.fill();
    ctx.font = "44px serif"; ctx.textAlign = "center";
    ctx.save(); ctx.translate(380 + Math.sin(wob)* (flying?3:0), ry - 40); ctx.rotate(flying? Math.sin(wob*2)*0.04 : -1.25);
    ctx.fillText("🚀", 0, 0); ctx.restore();
    if(flying || alt > 0){ ctx.font = "34px serif"; ctx.fillText("🔥", 380, ry + 24); }
    // altitude gauge
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(18, 18, 210, 92);
    ctx.fillStyle = "#fff"; ctx.font = "bold 19px Arial"; ctx.textAlign = "left";
    ctx.fillText("الارتفاع: " + Math.round(alt), 32, 48);
    ctx.fillText("السرعة: " + Math.round(Math.abs(vel)), 32, 76);
    ctx.fillText("الوقود: " + Math.round(fuel) + "%", 32, 104);
    // space line
    ctx.strokeStyle = "#facc15"; ctx.setLineDash([8,7]); ctx.beginPath(); ctx.moveTo(0, groundY - 320); ctx.lineTo(760, groundY - 320); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#facc15"; ctx.font = "bold 18px Arial"; ctx.fillText("خط الفضاء (٣٢٠م)", 560, groundY - 328);
  }
  btn(controls, "🚀 إطلاق!", "primary fire-btn", () => {
    if(flying) return;
    if(fuel <= 0){ api.toast("لا وقود! ارفع الوقود وأعد المحاولة"); return; }
    flying = true; launched = true;
  });
  btn(controls, "↺ إعادة للمنصة", "ghost", () => { alt = 0; vel = 0; flying = false; launched = false; draw(); });
  loop(() => {
    wob += .1;
    if(flying){
      const accel = (thrust*1.4 - mass*0.9 - 18) / 10;
      vel += accel * 0.16; alt += vel * 0.16; fuel = Math.max(0, fuel - thrust*0.02);
      if(fuel <= 0){ vel -= 1.2; }
      if(alt >= 580){ alt = 580; flying = false; api.done(); api.setHint("🌌 وصلت إلى الفضاء! القوة المناسبة من الدفع والوقود بلا كتلة ثقيلة توصلك. جرّب تحديًا أصعب بكتلة أكبر."); }
      if(alt < 0){ alt = 0; vel = 0; flying = false; }
    }
    draw();
  });
  draw();
  api.setHint("وازِن بين الدفع والوقود والكتلة: دفعٌ ضعيف لن يقلع، وكتلة ثقيلة تستهلك الوقود. الهدف: تجاوز خط الفضاء الذهبي.");
});

/* ================= Body / Cell explorer (hotspot hunt) ================= */
function hotspotGame(stage, controls, api, items, mainIcon, title){
  stage.innerHTML = `<div class="sim-scene" style="height:430px">
    <div class="sim-main" style="font-size:8rem">${mainIcon}</div>
    <div class="hotspots"></div></div>
  <p class="muted" id="hpInfo" style="text-align:center;max-width:520px"></p>`;
  const box = stage.querySelector(".hotspots"), info = stage.querySelector("#hpInfo");
  const main = stage.querySelector(".sim-main");
  items.forEach((it, i) => {
    const b = document.createElement("button"); b.className = "hotspot"; b.textContent = i+1;
    b.style.left = it.x + "%"; b.style.top = it.y + "%";
    b.addEventListener("click", () => {
      info.innerHTML = `<b>${it.name}</b> — ${it.info}`;
      main.style.transform = `scale(1.12) rotate(${it.rot||0}deg)`;
      if(mode === "hunt" && it.name === target.name){ found++; info.innerHTML += `<br>✅ أحسنت! وجدت: ${it.name}`; api.toast("✓ " + it.name);
        if(found >= 3){ api.done(); } else nextTarget();
      }
    });
    box.appendChild(b);
  });
  let mode = "hunt", found = 0, target = null;
  const remaining = () => items.filter(i => !i._hit);
  function nextTarget(){
    const pool = items.filter(i => !i._hit);
    target = pool[Math.floor(Math.random()*pool.length)]; target._hit = true;
    api.setHint(`🎯 المهمة: اضغط على «${target.name}» في ${title}. (وجدت ${ar(found)} من ٣)`);
    info.textContent = "اضغط الدوائر المرقّمة… الرقم يختفي عند العثور؟ لا — اضغط مباشرة على العضو الصحيح!";
  }
  items.forEach(i => i._hit = false);
  btn(controls, "🗺 وضع الاستكشاف الحر", "ghost", () => { mode = "free"; api.setHint("وضع حر: اضغط أي نقطة لقراءة شرحها. عد للوضع أعلاه بإعادة التشغيل."); info.textContent = "وضع الاستكشاف الحر — اضغط أي رقم."; });
  nextTarget();
  loop(() => { main.style.transform = (main.style.transform||""); });
}
def("human-body-3d", (s,c,a) => hotspotGame(s,c,a,[
  {name:"الدماغ", x:50, y:12, info:"مركز التحكم: التفكير والذاكرة وتنظيم الجسم كله.", rot:-4},
  {name:"القلب", x:44, y:42, info:"مضخة تضخ الدم بمعدل ~١٠٠ ألف نبضة يوميًا.", rot:3},
  {name:"الرئتان", x:58, y:42, info:"تبادل الغازات: إدخال الأكسجين وإخراج ثاني أكسيد الكربون.", rot:-3},
  {name:"الكبد", x:56, y:58, info:"ينقّي الدم ويخزّن الطاقة ويعالج السموم.", rot:2},
  {name:"العظام", x:40, y:74, info:"٣٠٦ عظمة عند الولادة، ٢٠٦ عند البلوغ.", rot:4},
  {name:"العضلات", x:63, y:76, info:"أكثر من ٦٠٠ عضلة تحرّك الجسم.", rot:-2},
], "🧍", "أطلس جسم الإنسان"));
def("plant-cell-3d", (s,c,a) => hotspotGame(s,c,a,[
  {name:"النواة", x:46, y:40, info:"مركز التحكم الذي يحمل المادة الوراثية DNA.", rot:5},
  {name:"الميتوكوندريا", x:64, y:58, info:"محطة الطاقة: تنتج ATP من الغذاء والأكسجين.", rot:-5},
  {name:"البلاستيدات الخضراء", x:30, y:62, info:"مكان البناء الضوئي في الخلية النباتية.", rot:3},
  {name:"الجدار الخلوي", x:22, y:30, info:"جدار صلب من السليلوز يحمي الخلية ويعطيها شكلها.", rot:-3},
  {name:"الفجوة العصارية", x:62, y:30, info:"تخزّن الماء والمواد وتحافظ على ضغط الخلية.", rot:4},
], "🦠", "الخلية ثلاثية الأبعاد"));

/* ================= Solar system ================= */
def("solar-system", (stage, controls, api) => {
  stage.innerHTML = `<canvas width="760" height="440"></canvas><p class="muted" id="ssInfo" style="text-align:center"></p>`;
  const ctx = stage.querySelector("canvas").getContext("2d"), info = stage.querySelector("#ssInfo");
  let speed = 1, paused = false;
  const planets = [
    {n:"عطارد",m:"Mercury",r:56,s:.16,c:"#b8b0a4",sz:6},{n:"الزهرة",m:"Venus",r:84,s:.12,c:"#e8b06a",sz:10},
    {n:"الأرض",m:"Earth",r:118,s:.09,c:"#4f9cf9",sz:11},{n:"المريخ",m:"Mars",r:150,s:.07,c:"#e06a4f",sz:8},
    {n:"المشتري",m:"Jupiter",r:192,s:.045,c:"#d9b48a",sz:20},{n:"زحل",m:"Saturn",r:235,s:.03,c:"#e3cf9f",sz:17,ring:true},
  ];
  slider(controls, "سرعة المدارات", 0, 30, 10, "", v => speed = v/10);
  btn(controls, "⏸ إيقاف / ▶ تشغيل", "ghost", () => paused = !paused);
  let t = 0, discovered = new Set();
  loop(() => {
    if(!paused) t += .016*speed;
    ctx.clearRect(0,0,760,440);
    const grd = ctx.createLinearGradient(0,0,0,440); grd.addColorStop(0,"#020617"); grd.addColorStop(1,"#0f1226"); ctx.fillStyle=grd; ctx.fillRect(0,0,760,440);
    ctx.fillStyle="#fff"; for(let i=0;i<60;i++){ ctx.globalAlpha=.25+((i*53)%60)/100; ctx.fillRect((i*197)%760,(i*113)%440,2,2);} ctx.globalAlpha=1;
    const cx=380, cy=220;
    const sun = ctx.createRadialGradient(cx-10,cy-10,5,cx,cy,42); sun.addColorStop(0,"#fef3c7"); sun.addColorStop(.6,"#f59e0b"); sun.addColorStop(1,"#b45309");
    ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(cx,cy,38,0,7); ctx.fill();
    ctx.font = "20px serif"; ctx.textAlign="center"; ctx.fillText("☀️", cx, cy+7);
    planets.forEach((p,idx) => {
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(cx,cy,p.r,0,7); ctx.stroke();
      const a = t*p.s*10 + idx;
      const x = cx + Math.cos(a)*p.r, y = cy + Math.sin(a)*p.r*.72;
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x,y,p.sz,0,7); ctx.fill();
      if(p.ring){ ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x,y,p.sz*2.1,p.sz*.75,-.35,0,7); ctx.stroke(); }
      ctx.fillStyle = "#fff"; ctx.font = "bold 14px Arial"; ctx.fillText(p.n, x, y - p.sz - 8);
      p._x = x; p._y = y;
    });
    ctx.fillStyle = "#a5b4fc"; ctx.font = "bold 15px Arial"; ctx.fillText(`اكتشفت: ${ar(discovered.size)} / ٦`, 380, 426);
  });
  stage.querySelector("canvas").addEventListener("click", e => {
    const rect = e.target.getBoundingClientRect();
    const x = (e.clientX-rect.left) * 760/rect.width, y = (e.clientY-rect.top) * 440/rect.height;
    for(const p of planets){ if(p._x && Math.hypot(x-p._x, y-p._y) < 30){ discovered.add(p.n);
      info.textContent = `🪐 ${p.n} (${p.m}) — مداره حول الشمس. اكتشفت ${ar(discovered.size)} من ٦ كواكب.`;
      if(discovered.size >= 6) api.done(); break; } }
  });
  api.setHint("اضغط أي كوكب لاكتشافه، وحرّك سرعة المدارات. اكتشف الكواكب الستة كلها لإنهاء المهمة. زحل له حلقة! 🪐");
});

/* ================= Volcano ================= */
def("volcano-3d", (stage, controls, api) => {
  stage.innerHTML = `<canvas width="760" height="440"></canvas><p class="muted" id="vInfo" style="text-align:center"></p>`;
  const ctx = stage.querySelector("canvas").getContext("2d"), info = stage.querySelector("#vInfo");
  let temp = 60, press = 50, gas = 50, erupt = 0, particles = [];
  slider(controls, "حرارة الصهارة", 0, 100, 60, "°", v => { temp = v; draw(0); });
  slider(controls, "الضغط تحت القشرة", 0, 100, 50, "", v => { press = v; draw(0); });
  slider(controls, "الغازات الذائبة", 0, 100, 50, "", v => { gas = v; draw(0); });
  function power(){ return temp*.4 + press*.4 + gas*.2; }
  function draw(dt){
    ctx.clearRect(0,0,760,440);
    const grd = ctx.createLinearGradient(0,0,0,440); grd.addColorStop(0,"#1e1b2e"); grd.addColorStop(1,"#3b1d12"); ctx.fillStyle=grd; ctx.fillRect(0,0,760,440);
    // mountain
    ctx.fillStyle = "#44403c"; ctx.beginPath(); ctx.moveTo(160,400); ctx.lineTo(380,150); ctx.lineTo(600,400); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#78716c"; ctx.beginPath(); ctx.moveTo(340,205); ctx.lineTo(380,150); ctx.lineTo(425,208); ctx.lineTo(405,225); ctx.lineTo(380,215); ctx.lineTo(355,228); ctx.closePath(); ctx.fill();
    // lava crater glow
    const glow = ctx.createRadialGradient(380,180,2,380,180,26+power()/3);
    glow.addColorStop(0,"rgba(253,186,116,.95)"); glow.addColorStop(1,"rgba(234,88,12,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(380,182,30+power()/3,0,7); ctx.fill();
    // lava flows when erupting
    if(erupt > 0){ ctx.strokeStyle = "#f97316"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(368,190); ctx.lineTo(320,300); ctx.lineTo(285,395); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(395,190); ctx.lineTo(445,295); ctx.lineTo(480,398); ctx.stroke(); }
    // particles
    particles = particles.filter(pt => pt.y < 440);
    particles.forEach(pt => { pt.x += pt.vx*.016; pt.y += pt.vy*.016; pt.vy += 300*.016; pt.life -= .012;
      ctx.globalAlpha = Math.max(0, pt.life); ctx.fillStyle = pt.c; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
    // gauge
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(16,16,220,74);
    ctx.fillStyle="#fff"; ctx.font="bold 17px Arial"; ctx.textAlign="left";
    ctx.fillText("قوة الثوران: " + Math.round(power()), 30, 42);
    ctx.fillStyle = power() > 70 ? "#ef4444" : "#facc15"; ctx.fillRect(30, 54, Math.min(190, power()*1.9), 14);
    ctx.fillStyle="#fff"; ctx.font="14px Arial"; ctx.fillText(power()>70 ? "⚠ جاهز للثوران!" : "يحتاج ضغطًا وحرارة أعلى…", 30, 82);
  }
  btn(controls, "💥 فجّر البركان!", "primary fire-btn", () => {
    const pw = power();
    if(pw < 70){ erupt = 0; info.textContent = `لم يثر بعد (القوة ${ar(Math.round(pw))}) — ارفع الحرارة والضغط فوق ٧٠ ثم فجّر!`; draw(0); return; }
    erupt = 1;
    for(let i=0;i<140;i++) particles.push({x:380+(Math.random()*40-20), y:175, vx:(Math.random()*260-130)*(pw/60), vy:-(180+Math.random()*260)*(pw/70), r:2+Math.random()*5, c:["#f97316","#facc15","#ef4444","#78716c"][i%4], life:.8+Math.random()*.6});
    info.textContent = "🌋 ثوران مذهل! الغازات المتمددة تدفع الصهارة إلى الأعلى…";
    api.done();
  });
  loop(() => { if(particles.length) draw(.016); });
  draw(0);
  api.setHint("ارفع حرارة الصهارة والضغط والغازات حتى تتجاوز القوة ٧٠، ثم اضغط «فجّر البركان» وشاهد الحمم تتطاير.");
});

/* ================= Heart 3D ================= */
def("heart-3d", (stage, controls, api) => {
  stage.innerHTML = `<div class="sim-scene" style="height:400px"><div class="sim-main" id="hHeart" style="font-size:10rem">❤️</div></div><p class="muted" id="hInfo" style="text-align:center"></p>`;
  const heart = stage.querySelector("#hHeart"), info = stage.querySelector("#hInfo");
  let bpm = 72, phase = 0;
  slider(controls, "نبض القلب (BPM)", 40, 160, 72, "", v => bpm = v);
  btn(controls, "🏃 مجهود رياضي", "ghost", () => { bpm = 140; controls.querySelectorAll("input")[0].value = 140; info.textContent = "بعد الجري: قلبك يضخ بسرعة ليوصل الأكسجين للعضلات!"; });
  btn(controls, "😴 استرخاء", "ghost", () => { bpm = 50; controls.querySelectorAll("input")[0].value = 50; info.textContent = "في الراحة ينبض القلب ببطء ويعمل بكفاءة."; });
  const beats = document.createElement("p"); beats.className = "muted"; controls.appendChild(beats);
  let beatCount = 0, last = 0;
  loop(t => {
    phase += (bpm/60) * .016;
    const s = 1 + Math.max(0, Math.sin(phase*Math.PI*2)) * .16;
    heart.style.transform = `perspective(700px) rotateY(${Math.sin(phase*2)*10}deg) scale(${s})`;
    if(phase - last >= 1){ last = phase; beatCount++; beats.textContent = "نبضات: " + ar(beatCount); if(beatCount === 10) api.toast("❤️ ١٠ نبضات! قارن بين الراحة والمجهود"); }
  });
  btn(controls, "🩸 تتبّع قطرة دم", "primary", () => {
    info.textContent = "رحلة قطرة الدم: القلب ← الشرايين ← الشعيرات (تبادل الغازات) ← الأوردة ← القلب مجددًا في ~٦٠ ثانية!";
    setTimeout(()=>api.done(), 400);
  });
  api.setHint("حرّك سرعة النبض وشاهد القلب يتفاعل، ثم تتبّع قطرة دم واحدة في دورتها الكاملة عبر الجسم.");
});

/* ================= Periodic table 3D ================= */
def("periodic-table-3d", (stage, controls, api) => {
  const EL = [["H","هيدروجين",1,"#38bdf8"],["He","هيليوم",2,"#f472b6"],["Li","ليثيوم",3,"#a78bfa"],["C","كربون",6,"#64748b"],["N","نيتروجين",7,"#818cf8"],["O","أكسجين",8,"#ef4444"],["Na","صوديوم",11,"#a78bfa"],["Mg","مغنيسيوم",12,"#f59e0b"],["Al","ألومنيوم",13,"#94a3b8"],["Si","سيليكون",14,"#d97706"],["S","كبريت",16,"#facc15"],["Cl","كلور",17,"#4ade80"],["K","بوتاسيوم",19,"#a78bfa"],["Ca","كالسيوم",20,"#fb923c"],["Fe","حديد",26,"#b45309"],["Cu","نحاس",29,"#ea580c"],["Zn","خارصين",30,"#64748b"],["Ag","فضة",47,"#e2e8f0"],["Au","ذهب",79,"#f59e0b"],["Hg","زئبق",80,"#cbd5e1"]];
  const wrap = document.createElement("div"); wrap.style.width="min(96%,620px)"; stage.appendChild(wrap);
  const grid = document.createElement("div"); grid.style.display="grid"; grid.style.gridTemplateColumns="repeat(5,1fr)"; grid.style.gap="8px"; wrap.appendChild(grid);
  const info = document.createElement("p"); info.className="muted"; info.style.textAlign="center"; info.style.marginTop="14px"; wrap.appendChild(info);
  let target = EL[Math.floor(Math.random()*EL.length)], found = 0;
  function setTarget(){ target = EL[Math.floor(Math.random()*EL.length)]; api.setHint(`🎯 المهمة: ابحث عن عنصر «${target[1]}» (${target[0]}) وانقر بلاطته. وجدت ${ar(found)} من ٣.`); }
  EL.forEach(([sym,name,num,col]) => {
    const b = document.createElement("button");
    b.style.cssText = `aspect-ratio:1;border-radius:14px;border:none;cursor:pointer;background:${col};color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;box-shadow:inset 0 2px 0 rgba(255,255,255,.5),0 8px 14px rgba(0,0,0,.35);transition:.2s`;
    b.innerHTML = `<span style="font-size:.65rem">${ar(num)}</span><span style="font-size:1.15rem">${sym}</span><span style="font-size:.68rem">${name}</span>`;
    b.addEventListener("click", () => {
      info.textContent = `🧪 ${name} (${sym}) — العدد الذرّي ${ar(num)}. بروتوناته = ${ar(num)}`;
      b.style.transform = "scale(1.18)";
      if(sym === target[0]){ found++; api.toast("✓ أحسنت! " + name); if(found >= 3){ api.done(); found = 0; } setTarget(); }
      setTimeout(()=>b.style.transform="", 250);
    });
    grid.appendChild(b);
  });
  setTarget();
});

/* ================= pH mixer ================= */
def("ph-mixer", (stage, controls, api) => {
  let ph = 7;
  const wrap = document.createElement("div"); wrap.style.textAlign="center"; stage.appendChild(wrap);
  const beaker = document.createElement("div");
  beaker.innerHTML = `<div class="ph-liquid" style="height:180px;width:170px;margin:0 auto;border:3px solid #e2e8f0;border-top:none;border-radius:0 0 22px 22px;position:relative;overflow:hidden;background:#22c55e;transition:.4s"></div>`;
  wrap.appendChild(beaker);
  const label = document.createElement("h3"); wrap.appendChild(label);
  const colors = ph => ph < 3 ? "#ef4444" : ph < 5 ? "#f97316" : ph < 6.5 ? "#facc15" : ph <= 7.5 ? "#22c55e" : ph < 9 ? "#38bdf8" : ph < 11 ? "#818cf8" : "#a78bfa";
  let goalPh = [2,5,9,12][Math.floor(Math.random()*4)];
  function render(){
    beaker.querySelector(".ph-liquid").style.background = colors(ph);
    label.textContent = `pH = ${ar(ph)} — ${ph < 7 ? "حمضي 🍋" : ph > 7 ? "قاعدي 🧼" : "متعادل 💧"}`;
    if(Math.abs(ph - goalPh) <= 0){ api.toast(`🎯 وصلت إلى pH=${ar(goalPh)}!`); api.done(); goalPh = [2,5,9,12][Math.floor(Math.random()*4)]; setTimeout(()=>api.setHint(`🎯 هدف جديد: اصنع محلولًا بـ pH = ${ar(goalPh)}.`), 500); }
  }
  btn(controls, "🍋 أضف حمضًا (pH−١)", "ghost", () => { ph = Math.max(0, ph-1); render(); });
  btn(controls, "🧼 أضف قاعدة (pH+١)", "ghost", () => { ph = Math.min(14, ph+1); render(); });
  slider(controls, "ضبط دقيق", 0, 14, 7, "", v => { ph = v; render(); });
  render();
  api.setHint(`🎯 الهدف: اجعل المحلول pH = ${ar(goalPh)}. الأحماض أسفل ٧ تلوّنه بالأحمر، والقواعد فوق ٧ بالأزرق/البنفسجي.`);
});

/* ================= Build an atom ================= */
def("build-an-atom", (stage, controls, api) => {
  let p=0, n=0, e=0;
  const wrap = document.createElement("div"); wrap.style.textAlign="center"; stage.appendChild(wrap);
  const atomEl = document.createElement("div"); atomEl.style.cssText = "font-size:7rem;line-height:1.3;filter:drop-shadow(0 16px 12px rgba(0,0,0,.5))"; atomEl.textContent = "⚛️"; wrap.appendChild(atomEl);
  const stats = document.createElement("h3"); wrap.appendChild(stats);
  const chargeEl = document.createElement("p"); chargeEl.className="muted"; wrap.appendChild(chargeEl);
  let target = {p:6, n:6, e:6, name:"كربون-١٢"};
  const targets = [{p:6,n:6,e:6,name:"كربون-١٢"},{p:8,n:8,e:8,name:"أكسجين-١٦"},{p:1,n:0,e:1,name:"هيدروجين-١"},{p:11,n:12,e:11,name:"صوديوم-٢٣"}];
  target = targets[Math.floor(Math.random()*targets.length)];
  function render(){
    stats.textContent = `بروتونات ${ar(p)} • نيوترونات ${ar(n)} • إلكترونات ${ar(e)}`;
    chargeEl.textContent = `الشحنة = ${ar(p-e)} (${p-e>0?"أيون موجب +":p-e<0?"أيون سالب −":"متعادل"}) — الكتلة ≈ ${ar(p+n)}`;
    if(p===target.p && n===target.n && e===target.e){ api.done(); api.toast("🎉 بنيت " + target.name + "!"); target = targets[Math.floor(Math.random()*targets.length)]; setTimeout(()=>api.setHint(`🎯 هدف جديد: ابنِ ${target.name} (بروتونات ${ar(target.p)}، نيوترونات ${ar(target.n)}، إلكترونات ${ar(target.e)}).`), 600); }
  }
  [["＋ بروتون","#f87171",()=>p++],["＋ نيوترون","#94a3b8",()=>n++],["＋ إلكترون","#38bdf8",()=>e++]].forEach(([t,c,f]) => {
    const b = btn(controls, t, "ghost", () => { f(); render(); }); b.style.borderColor = c;
  });
  btn(controls, "↺ تصفير النواة", "ghost", () => { p=n=e=0; render(); });
  render();
  api.setHint(`🎯 ابنِ ذرة ${target.name}: بروتونات ${ar(target.p)}، نيوترونات ${ar(target.n)}، إلكترونات ${ar(target.e)}. العدد الذري = البروتونات.`);
});

/* ================= Virtual lab ================= */
def("virtual-lab", (stage, controls, api) => {
  const wrap = document.createElement("div"); wrap.style.textAlign="center"; stage.appendChild(wrap);
  const flask = document.createElement("div");
  flask.style.cssText = "width:220px;height:230px;margin:14px auto 0;border:4px solid #e2e8f0;border-top:none;border-radius:0 0 30px 30px;position:relative;overflow:hidden;background:rgba(255,255,255,.05)";
  flask.innerHTML = `<div class="vl-liquid" style="position:absolute;bottom:0;left:0;right:0;height:0%;background:#38bdf8;transition:.5s"></div><div class="vl-bubbles" style="position:absolute;inset:0"></div>`;
  wrap.appendChild(flask);
  const temp = document.createElement("p"); temp.className="muted"; wrap.appendChild(temp);
  const liquid = flask.querySelector(".vl-liquid");
  let level = 0, acid = 0, base = 0, salt = 0, heat = 20;
  function render(msg){
    liquid.style.height = Math.min(92, level) + "%";
    liquid.style.background = acid && base ? "#22c55e" : salt && !acid && !base ? "#e2e8f0" : acid ? "#f87171" : base ? "#818cf8" : "#38bdf8";
    temp.textContent = `🌡 الحرارة: ${ar(Math.round(heat))}° — ${msg || "أضف مواد من لوحة التحكم"}`;
  }
  function bub(){ const bb = flask.querySelector(".vl-bubbles"); for(let i=0;i<6;i++){ const s=document.createElement("span"); s.textContent="🫧"; s.style.cssText=`position:absolute;left:${10+Math.random()*80}%;bottom:8px;font-size:14px`; bb.appendChild(s); setTimeout(()=>s.remove(), 900); } }
  btn(controls, "💧 ماء مقطر", "ghost", () => { level += 18; render("الماء مذيب محايد — جرّب إضافة حمض أو قاعدة فوقه."); bub(); });
  btn(controls, "🍋 حمض الهيدروكلوريك", "ghost", () => { acid++; level += 12; heat += 6; render("الحمض يحوّل لون المشعر للأحمر ويتفاعل مع القواعد بحرارة!"); bub(); });
  btn(controls, "🧼 هيدروكسيد الصوديوم", "ghost", () => { base++; level += 12; heat += 5; render("القاعدة تلوّن المحلول بالأزرق البنفسجي."); bub(); });
  btn(controls, "🧂 ملح الطعام", "ghost", () => { salt++; level += 8; if(acid||base){ heat += 10; render("تفاعل! حرارة مرتفعة — الملح + الحمض/القاعدة يصنعان محلولًا جديدًا."); } else render("الملح يذوب بهدوء في الماء."); bub(); });
  btn(controls, "🔥 سخّن المحلول", "primary", () => { heat += 25; if(heat > 80){ render("💨 يغلي المحلول! فقاعات بخار تتصاعد…"); bub(); if(acid && base) api.done(); } else render("تسخين… الحرارة ترتفع."); });
  render();
  api.setHint("جرّب توليفات: حمض + قاعدة = تعادل وحرارة وفوران. الهدف: اخلط حمضًا وقاعدة ثم سخّن حتى يحدث التفاعل المعلوم.");
});

/* ================= Bridge workshop ================= */
def("bridge-workshop", (stage, controls, api) => {
  stage.innerHTML = `<canvas width="760" height="420"></canvas>`;
  const ctx = stage.querySelector("canvas").getContext("2d");
  let towers = 2, cables = 40, deck = 60, tested = false, result = "";
  slider(controls, "عدد الأبراج", 0, 4, 2, "", v => { towers = v; tested = false; draw(); });
  slider(controls, "قوة الكابلات", 0, 100, 40, "", v => { cables = v; tested = false; draw(); });
  slider(controls, "سماكة السطح", 10, 100, 60, "", v => { deck = v; tested = false; draw(); });
  function strength(){ return towers*18 + cables*.45 + deck*.35; }
  function draw(){
    ctx.clearRect(0,0,760,420);
    const grd = ctx.createLinearGradient(0,0,0,420); grd.addColorStop(0,"#0c1a2e"); grd.addColorStop(1,"#123"); ctx.fillStyle=grd; ctx.fillRect(0,0,760,420);
    ctx.fillStyle = "#fff"; ctx.font = "20px serif"; ctx.textAlign="left";
    // river
    ctx.fillStyle = "#0369a1"; ctx.fillRect(0, 330, 760, 90);
    ctx.fillStyle = "#075985"; for(let x=0;x<760;x+=46) ctx.fillRect(x, 330 + (x%90), 30, 5);
    // banks
    ctx.fillStyle = "#14532d"; ctx.fillRect(0,315,120,40); ctx.fillRect(640,315,120,40);
    const deckY = 300, th = 6 + deck/9;
    ctx.fillStyle = "#78350f"; ctx.fillRect(110, deckY, 540, th);
    // towers
    const positions = towers===0?[]:towers===1?[380]:towers===2?[260,500]:towers===3?[220,380,540]:[200,320,440,560];
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 8;
    positions.forEach(x => { ctx.beginPath(); ctx.moveTo(x, deckY+th); ctx.lineTo(x, 130); ctx.stroke(); });
    // cables
    ctx.strokeStyle = "rgba(226,232,240,.85)"; ctx.lineWidth = 2;
    positions.forEach(x => { for(let i=0;i<5;i++){ const ax = x + (i-2)*36; ctx.beginPath(); ctx.moveTo(x,140); ctx.lineTo(ax, deckY); ctx.stroke(); } });
    ctx.beginPath(); ctx.moveTo(120,deckY); ctx.lineTo(640,deckY); ctx.stroke();
    if(tested){
      ctx.font = "bold 26px Arial"; ctx.textAlign="center";
      if(strength() >= 100){ ctx.fillStyle = "#4ade80"; ctx.fillText("✓ نجح الجسر! عبرت الشاحنة 🚚", 380, 80); ctx.font="40px serif"; ctx.fillText("🚚", 380, deckY-14); }
      else { ctx.fillStyle = "#f87171"; ctx.fillText("✗ انهار الجسر! قوّ الأبراج والكابلات", 380, 80); ctx.save(); ctx.translate(380, deckY+30); ctx.rotate(.5); ctx.font="40px serif"; ctx.fillText("🚚", 0, 0); ctx.restore(); }
    } else {
      ctx.font = "bold 20px Arial"; ctx.textAlign="center"; ctx.fillStyle="#e2e8f0";
      ctx.fillText("قوة الجسر التقديرية: " + Math.round(strength()) + " / ١٠٠", 380, 70);
    }
  }
  btn(controls, "🚚 اختبر تحمّل الشاحنة", "primary", () => {
    tested = true; draw();
    if(strength() >= 100) api.done(); else api.toast("انهار الجسر — زد الأبراج أو الكابلات أو سماكة السطح");
  });
  draw();
  api.setHint("ابنِ جسرًا: الأبراج تحمل الشدّ، والكابلات توزّع الحمل، والسطح السميك يقاوم الانحناء. اجعل القوة ١٠٠+ ثم اختبر الشاحنة.");
});

/* ================= Circuit builder (free) ================= */
def("circuit-builder", (stage, controls, api) => {
  let voltage = 6, wires = 2, switchOn = true;
  const wrap = document.createElement("div"); wrap.style.textAlign="center"; stage.appendChild(wrap);
  const bulb = document.createElement("div"); bulb.style.cssText="font-size:8rem;line-height:1.3;transition:.3s"; wrap.appendChild(bulb);
  const info = document.createElement("h3"); wrap.appendChild(info);
  function brightness(){ return switchOn ? Math.min(1, (voltage*wires)/24) : 0; }
  function render(){
    const b = brightness();
    bulb.textContent = b > .05 ? "💡" : "⚫";
    bulb.style.filter = `drop-shadow(0 0 ${b*60}px #facc15) brightness(${.55 + b*.7})`;
    info.textContent = switchOn ? `المصباح مضيء بشدة ${ar(Math.round(b*100))}% — التيار = الجهد × الأسلاك` : "المفتاح مفتوح — لا تيار! أغلقه.";
    if(b > .85) api.done();
  }
  slider(controls, "جهد البطارية", 0, 12, 6, " فولت", v => { voltage = v; render(); });
  slider(controls, "عدد الأسلاك الموصلة", 0, 4, 2, "", v => { wires = v; render(); });
  btn(controls, "🔘 تبديل المفتاح", "primary", () => { switchOn = !switchOn; render(); });
  render();
  api.setHint("زد الجهد والأسلاك وأغلق المفتاح حتى يلمع المصباح بقوة ٨٥٪ فأكثر. التيار يتناسب مع الجهد وعدد الموصلات.");
});

/* ================= Morphology / shapes (geometry) ================= */
def("coord-defense", (stage, controls, api) => {
  stage.innerHTML = `<canvas width="560" height="440"></canvas>`;
  const ctx = stage.querySelector("canvas").getContext("2d");
  let x=0, y=0, hits=0, placed=false;
  function draw(){
    ctx.clearRect(0,0,560,440);
    ctx.fillStyle="#0b1e12"; ctx.fillRect(0,0,560,440);
    const ox=280, oy=220, u=34;
    ctx.strokeStyle="rgba(255,255,255,.5)"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(ox,10); ctx.lineTo(ox,430); ctx.moveTo(10,oy); ctx.lineTo(550,oy); ctx.stroke();
    ctx.strokeStyle="rgba(255,255,255,.14)"; ctx.lineWidth=1;
    for(let i=-8;i<=8;i++){ ctx.beginPath(); ctx.moveTo(ox+i*u,10); ctx.lineTo(ox+i*u,430); ctx.stroke(); ctx.beginPath(); ctx.moveTo(10,oy+i*u); ctx.lineTo(550,oy+i*u); ctx.stroke(); }
    ctx.fillStyle="#facc15"; ctx.font="bold 16px Arial"; ctx.textAlign="center";
    ctx.fillText("🏰 قلعة العدو", ox+3*u, oy-4*u);
    if(placed){ ctx.font="44px serif"; ctx.fillText("🎯", ox+x*u, oy-y*u+14); ctx.fillStyle="#4ade80"; ctx.font="bold 18px Arial"; ctx.fillText(`(${ar(x)}, ${ar(y)})`, ox+x*u, oy-y*u-34); }
    ctx.fillStyle="#fff"; ctx.font="13px Arial"; ctx.fillText("y", ox+12, 24); ctx.fillText("x", 540, oy-10);
  }
  slider(controls, "الإحداثي x", -8, 8, 0, "", v => { x=v; draw(); });
  slider(controls, "الإحداثي y", -6, 6, 0, "", v => { y=v; draw(); });
  btn(controls, "🚀 أطلق على الإحداثي", "primary", () => {
    placed = true; draw();
    const tx=3, ty=4;
    if(x===tx && y===ty){ hits++; api.toast("🎯 إصابة مباشرة للقلعة!"); if(hits>=2) api.done(); }
    else api.toast(`فات! القلعة عند (٣، ٤) — أنت عند (${x}، ${y})`);
  });
  draw();
  api.setHint("القلعة الذهبية عند الإحداثي (x=3, y=4) على شبكة المحاور. حرّك x وy ثم أطلق — أصِبها مرتين.");
});

/*__MORE__*/



})();

const $ = s => document.querySelector(s);
$("#exploreBtn")?.addEventListener("click", () => document.querySelector("#browse").scrollIntoView({behavior:"smooth"}));
const DAILY_ORDER = ["circuit-logic","sudoku","fifteen-puzzle","nonogram","numble","geography","pipes","hashi","marbleslides","minesweeper","chess","lineup","tumble-block"];
const bySlug = s => window.APPS.find(a => a.slug === s);
let typeFilter = "الكل", subjectFilter = "الكل", shown = 12, current = null;
let doneDaily = new Set(JSON.parse(localStorage.getItem("ib-done") || "[]"));
let customApps = JSON.parse(localStorage.getItem("ib-custom") || "[]");
const ALL = () => [...customApps, ...window.APPS];

const arNum = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const grad = a => `linear-gradient(145deg, ${a.g1}, ${a.g2})`;
/* Cover art: bespoke 3D-style SVG scenes per app (recreated in the original's style, not copied assets).
   If you own rights to any image, drop it at assets/covers/<slug>.webp and add its slug to CUSTOM_COVERS below. */
const CUSTOM_COVERS = new Set([/* "rocket-workshop" */]);
const SCENES = {
  "rocket-workshop":{m:"🚀",x:[["⭐",322,50,30],["🌍",54,168,44],["☁️",296,182,38],["✨",66,58,28]]},
  "human-body-3d":{m:"🧍",x:[["❤️",286,84,40],["🧠",92,66,38],["🫁",316,168,40],["🦴",70,178,36]]},
  "plant-cell-3d":{m:"🦠",x:[["🌿",312,70,38],["🔬",64,164,40],["💧",320,176,30],["☀️",70,56,32]]},
  "solar-system":{m:"🪐",x:[["☀️",322,56,40],["🌍",60,176,36],["🌕",316,172,32],["⭐",74,60,26]]},
  "volcano-3d":{m:"🌋",x:[["🔥",316,76,40],["💨",76,80,36],["🪨",322,182,34],["☁️",70,176,34]]},
  "heart-3d":{m:"❤️",x:[["🩸",84,70,34],["💓",318,78,38],["🫀",66,180,40],["✨",322,180,26]]},
  "sudoku":{m:"🔢",x:[["✏️",316,72,36],["🧩",70,176,38],["🏆",322,178,34]]},
  "chess":{m:"♟️",x:[["♞",84,72,42],["🏆",318,80,38],["♜",70,178,38]]},
  "pipes":{m:"🔩",x:[["💧",316,74,38],["🔧",72,176,40],["🚰",320,180,36]]},
  "circuit-logic":{m:"💡",x:[["🔌",82,72,40],["⚡",318,78,38],["🔋",70,178,38]]},
  "geography":{m:"🌍",x:[["🗺️",314,72,40],["🧭",76,74,38],["📍",322,178,36],["🏛️",70,178,36]]},
  "fifteen-puzzle":{m:"🧩",x:[["🔢",316,72,36],["🏆",74,176,36]]},
  "nonogram":{m:"🎨",x:[["🖍️",82,76,38],["🖼️",318,178,36]]},
  "numble":{m:"➗",x:[["✖️",316,72,38],["➕",76,76,36],["🏆",320,178,34]]},
  "hashi":{m:"🌉",x:[["🏝️",84,74,38],["🌉",318,176,36]]},
  "marbleslides":{m:"🎢",x:[["⚽",76,76,38],["⭐",320,74,36],["🎯",318,178,38]]},
  "minesweeper":{m:"💣",x:[["🚩",316,74,38],["💥",78,176,38]]},
  "lineup":{m:"🔢",x:[["📏",316,74,36],["🏅",76,176,36]]},
  "tumble-block":{m:"🧊",x:[["🕳️",316,76,38],["🎯",78,176,36]]},
  "virtual-lab":{m:"⚗️",x:[["🧪",316,74,40],["🔬",76,176,40],["🫧",320,178,34]]},
  "periodic-table-3d":{m:"🧱",x:[["⚛️",82,74,40],["🧪",318,176,38],["💎",74,176,34]]},
  "build-an-atom":{m:"⚛️",x:[["🔴",316,74,34],["🔵",76,76,34],["🟢",320,178,32]]},
  "circuit-builder":{m:"🔆",x:[["🔋",82,74,40],["🔌",318,176,38]]},
  "bridge-workshop":{m:"🌉",x:[["🚚",316,74,38],["🏗️",76,176,38]]},
  "great-pyramid":{m:"🔺",x:[["🐪",316,80,36],["☀️",80,70,36]]},
  "inside-the-eye":{m:"👁️",x:[["🔍",316,74,38],["💡",76,176,34]]},
  "inside-the-ear":{m:"👂",x:[["🔊",316,74,38],["🎵",76,176,36]]},
  "voice-lab-3d":{m:"🗣️",x:[["🎙️",316,74,38],["🌊",76,176,36]]},
  "cell-explorer":{m:"🧫",x:[["🦠",316,74,38],["🔬",76,176,38]]},
  "cat-anatomy-3d":{m:"🐱",x:[["❤️",316,74,36],["🩺",76,176,36]]},
  "dog-anatomy-3d":{m:"🐶",x:[["❤️",316,74,36],["🩺",76,176,36]]},
  "horse-anatomy-3d":{m:"🐴",x:[["❤️",316,74,36],["🩺",76,176,36]]},
  "word-of-the-day":{m:"📖",x:[["🔤",316,74,38],["⭐",76,176,34]]},
  "mental-math":{m:"🧮",x:[["➕",316,74,36],["✖️",76,76,36],["🏆",320,178,34]]},
  "programming":{m:"💻",x:[["🤖",316,74,40],["⌨️",76,176,38]]},
};
const CAT_EXTRAS = {
  "الرياضيات":[["📐",318,70,36],["➗",76,176,36]], "الفيزياء":[["⚡",318,70,38],["🔭",76,176,38]],
  "الكيمياء":[["🧪",318,70,38],["⚗️",76,176,38]], "الأحياء":[["🌿",318,70,38],["🧬",76,176,38]],
  "التاريخ":[["🏛️",318,70,38],["📜",76,176,36]], "اللغة الإنجليزية":[["🔤",318,70,38],["📚",76,176,38]],
  "عام":[["🎯",318,70,38],["⭐",76,176,34]],
};
function art(a){
  const id = a.slug.replace(/[^a-z0-9-]/g,"");
  let h = 0; for(const c of a.slug) h = (h*31 + c.charCodeAt(0)) >>> 0;
  const p = i => 20 + ((h >> (i*3)) % 340);
  const stars = [0,1,2].map(i => `<circle cx="${p(i)}" cy="${18 + ((h >> i) % 40)}" r="${3 + (i===1?2:0)}" fill="#fff" opacity=".55"/><circle cx="${p(i+3)}" cy="${150 + ((h >> (i+4)) % 60)}" r="4" fill="#fff" opacity=".25"/>`).join("");
  const bubbles = [0,1,2].map(i => `<circle cx="${p(i+6)}" cy="${40 + ((h >> i) % 150)}" r="${10 + (i*7)}" fill="#fff" opacity=".10"/>`).join("");
  const sc = SCENES[a.slug] || { m: a.icon, x: CAT_EXTRAS[a.cat] || [] };
  const extras = (sc.x || []).map(([e,x,y,s]) =>
    `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${s}" opacity=".96" style="filter:drop-shadow(0 7px 5px rgba(0,0,0,.4))">${e}</text>`).join("");
  const svg = `<svg class="art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="g-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a.g1}"/><stop offset="1" stop-color="${a.g2}"/></linearGradient>
      <radialGradient id="hl-${id}" cx=".5" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="spot-${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="400" height="240" fill="url(#g-${id})"/><rect width="400" height="240" fill="url(#hl-${id})"/>
    ${bubbles}
    <circle cx="200" cy="112" r="92" fill="url(#spot-${id})"/>
    <ellipse cx="200" cy="212" rx="118" ry="17" fill="#000" opacity=".38"/>
    <!-- isometric platform -->
    <polygon points="200,182 276,206 200,230 124,206" fill="#fff" opacity=".30"/>
    <polygon points="124,206 200,230 200,244 124,220" fill="#000" opacity=".30"/>
    <polygon points="276,206 200,230 200,244 276,220" fill="#000" opacity=".18"/>
    ${extras}
    <text x="200" y="110" text-anchor="middle" dominant-baseline="central" font-size="116" style="filter:drop-shadow(0 16px 10px rgba(0,0,0,.45)) drop-shadow(0 3px 0 rgba(255,255,255,.25))">${sc.m}</text>
    ${stars}
  </svg>`;
  const coverSrc = CUSTOM_COVERS.has(a.slug) ? `assets/covers/${a.slug}.webp` : `assets/covers/${a.slug}.svg`;
  const img = `<img class="cover-img" src="${coverSrc}" alt="${a.title}" loading="lazy" onerror="this.remove()">`;
  return `<span class="art-wrap">${svg}${img}</span>`;
}
const cover = (a, small=false) => `<div class="cover ${small?'small':''}">${art(a)}</div>`;
const thumbArt = a => `<span class="thumb">${art(a)}</span>`;
const meta = a => `<span class="cat-pill">${a.cat}</span><span>${a.type}</span>${a.rating?`<span>⭐ <b>${a.rating}</b></span>`:""}${a.views?`<span>👁 <b>${a.views}</b></span>`:""}`;

/* ---------- Streak art ---------- */
$("#streakArt").innerHTML = ["pipes","circuit-logic","lineup"].map((s,i) => { const a = bySlug(s); return `<span class="tile tile-art" style="transform:rotate(${(i-1)*7}deg)">${art(a)}</span>`; }).join("");

function renderStreak(){
  const n = Math.min(doneDaily.size, 10);
  $("#streakCount").textContent = `${arNum(n)}/١٠`;
  $("#streakBar").style.width = (n*10) + "%";
}
renderStreak();

/* ---------- Most played (human body) ---------- */
function heroCard(a, banner){
  return `${banner?`<div class="play-banner"><span class="tag">${banner}</span><h3>${a.title}</h3><p>${a.desc}</p></div>`:""}`;
}
const hb = bySlug("human-body-3d");
$("#mostPlayed").innerHTML = `${cover(hb)}${heroCard(hb,"الأكثر لعبًا الآن")}`;
$("#mostPlayed").classList.add("flush");
$("#mostPlayed").style.cursor = "pointer";
$("#mostPlayed").addEventListener("click", () => openApp(hb));

/* ---------- Daily puzzles ---------- */
function renderDaily(){
  $("#dailyList").innerHTML = DAILY_ORDER.map(s => bySlug(s)).filter(Boolean).map(a => `
    <div class="daily-item ${doneDaily.has(a.slug)?'done':''}" data-slug="${a.slug}" tabindex="0" role="button">
      ${thumbArt(a)}<h3>${a.title}</h3><button class="play">لعب</button>
    </div>`).join("");
  document.querySelectorAll(".daily-item").forEach(el => {
    el.addEventListener("click", () => openApp(bySlug(el.dataset.slug)));
    el.addEventListener("keydown", e => { if(e.key==="Enter") openApp(bySlug(el.dataset.slug)); });
  });
}
renderDaily();

/* Leaderboard (local stars) */
function renderLeader(){
  const rows = [["أنت ⭐", doneDaily.size*20], ["سارة", 180], ["يوسف", 160], ["ليان", 140]];
  rows.sort((x,y)=>y[1]-x[1]);
  $("#leaderList").innerHTML = rows.map((r,i)=>`<li>${r[0]} — ${arNum(r[1])} نجمة</li>`).join("");
}
renderLeader();

/* ---------- Featured ---------- */
const rocket = bySlug("rocket-workshop");
$("#featRocket").innerHTML = `${cover(rocket)}<div class="feat-body"><div class="meta"><span class="cat-pill">الفيزياء</span><span>محاكاة</span></div><h3>${rocket.title}</h3><p>${rocket.desc}</p><div class="stats"><span>⭐ ٤٫٨</span><span>٢٬٤٠٥ تقييمات</span><span>١٢٦٬٠٠٠ مشاهدة</span></div><br><button class="pill primary">فتح التطبيق</button></div>`;
$("#featRocket").addEventListener("click", () => openApp(rocket));

const cell = bySlug("plant-cell-3d");
$("#pickedCell").innerHTML = `${cover(cell)}<div class="picked-txt"><span class="cat-pill">الأكثر رواجًا</span><h3>${cell.title}</h3><p>${cell.desc}</p><div class="meta"><span>الأحياء</span><span>محاكاة</span></div></div>`;
$("#pickedCell").addEventListener("click", () => openApp(cell));

/* ---------- New ---------- */
const newApps = window.APPS.filter(a => a.isNew);
$("#newRow").innerHTML = newApps.map(a => `
  <div class="new-item" data-slug="${a.slug}" tabindex="0" role="button">${cover(a,true)}<h4>${a.title}</h4><span class="muted">${a.type}</span></div>`).join("");
document.querySelectorAll(".new-item").forEach(el => el.addEventListener("click", () => openApp(bySlug(el.dataset.slug))));

/* ---------- Browse / filters ---------- */
const TYPES = ["الكل","لعبة","محاكاة","أداة"];
const SUBJECTS = ["الكل","الرياضيات","الفيزياء","الكيمياء","الأحياء","التاريخ","اللغة الإنجليزية","عام"];
const countOf = (kind, v) => ALL().filter(a => kind==="type" ? a.type===v : a.cat===v).length;
const TYPE_LABEL = { "لعبة": "ألعاب صغيرة", "محاكاة": "محاكاة", "أداة": "أدوات" };
$("#typeChips").innerHTML = TYPES.map(t => `<button class="chip ${t==="الكل"?'active':''}" data-type="${t}">${t==="الكل"?"كل الأنواع":TYPE_LABEL[t]}${t!=="الكل"?` <span class="n">${arNum(countOf("type",t))}</span>`:""}</button>`).join("");
$("#subjectChips").innerHTML = SUBJECTS.map(s => `<button class="chip ${s==="الكل"?'active':''}" data-subj="${s}">${s}${s!=="الكل"?` <span class="n">${arNum(countOf("cat",s))}</span>`:""}</button>`).join("");
document.querySelectorAll("#typeChips .chip").forEach(c => c.addEventListener("click", () => { typeFilter = c.dataset.type; shown = 12; markChips(); renderGrid(); }));
document.querySelectorAll("#subjectChips .chip").forEach(c => c.addEventListener("click", () => { subjectFilter = c.dataset.subj; shown = 12; markChips(); renderGrid(); }));
function markChips(){
  document.querySelectorAll("#typeChips .chip").forEach(c => c.classList.toggle("active", c.dataset.type===typeFilter));
  document.querySelectorAll("#subjectChips .chip").forEach(c => c.classList.toggle("active", c.dataset.subj===subjectFilter));
}
$("#search").addEventListener("input", () => { shown = 12; renderGrid(); });
$("#sort").addEventListener("change", renderGrid);
$("#moreBtn").addEventListener("click", () => { shown += 12; renderGrid(); });
$("#showAllNew").addEventListener("click", () => { subjectFilter="الكل"; typeFilter="الكل"; markChips(); });

function filtered(){
  const q = $("#search").value.trim();
  let list = ALL().filter(a => (typeFilter==="الكل"||a.type===typeFilter) && (subjectFilter==="الكل"||a.cat===subjectFilter));
  if(q) list = list.filter(a => (a.title+a.desc+a.cat).includes(q));
  const s = $("#sort").value;
  if(s==="rating") list = [...list].sort((x,y)=> parseFloat((y.rating||"0").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d))) - parseFloat((x.rating||"0").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d))));
  if(s==="title") list = [...list].sort((x,y)=> x.title.localeCompare(y.title,"ar"));
  return list;
}
function renderGrid(){
  const list = filtered();
  $("#totalCount").textContent = `${arNum(list.length)} تطبيقًا`;
  $("#grid").innerHTML = list.slice(0, shown).map(a => `
    <article class="brow-item" data-slug="${a.slug}" tabindex="0" role="button">${thumbArt(a)}
      <div class="brow-txt"><h3>${a.title}</h3><span class="muted">${a.type}</span></div>
      <span class="brow-go">‹</span></article>`).join("");
  $("#empty").classList.toggle("hidden", list.length>0);
  $("#moreBtn").classList.toggle("hidden", shown >= list.length);
  document.querySelectorAll(".brow-item").forEach(el => {
    el.addEventListener("click", () => openApp(ALL().find(a=>a.slug===el.dataset.slug)));
    el.addEventListener("keydown", e => { if(e.key==="Enter") openApp(ALL().find(a=>a.slug===el.dataset.slug)); });
  });
}
renderGrid();

/* 3D tilt on covers */
document.addEventListener("mousemove", e => {
  const c = e.target.closest(".cover");
  if(!c) return;
  const r = c.getBoundingClientRect(), x = (e.clientX-r.left)/r.width - .5, y = (e.clientY-r.top)/r.height - .5;
  const i = c.querySelector(".art-wrap"); if(i) i.style.transform = `perspective(750px) rotateY(${x*16}deg) rotateX(${-y*16}deg) scale(1.07) rotateZ(${x*2}deg)`;
});
document.addEventListener("mouseout", e => { const c = e.target.closest(".cover"); if(c){ const i=c.querySelector(".art-wrap"); if(i) i.style.transform=""; }});

/* ---------- Modal / 3D viewer ---------- */
const modal = $("#modal"), mIcon = $("#modalIcon");
function openApp(a){
  if(!a) return;
  if(window.startPlayer){ window.startPlayer(a); return; }
  if(!a) return; current = a;
  $("#modalArt").style.background = grad(a);
  mIcon.textContent = a.icon; mIcon.style.transform = "";
  $("#modalTitle").textContent = a.title;
  $("#modalDesc").textContent = a.desc;
  $("#modalMeta").innerHTML = meta(a);
  $("#playground").classList.add("hidden");
  $("#doneBtn").classList.toggle("hidden", !DAILY_ORDER.includes(a.slug));
  modal.classList.remove("hidden"); document.body.style.overflow = "hidden";
}
function closeModal(){ modal.classList.add("hidden"); document.body.style.overflow = ""; }
document.querySelectorAll("[data-close]").forEach(el => el.addEventListener("click", closeModal));
document.addEventListener("keydown", e => { if(e.key==="Escape") closeModal(); });

/* drag to rotate + wheel zoom */
let dragging = false, lx = 0, ly = 0, rx = 8, ry = -10, scale = 1;
mIcon.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; ly = e.clientY; mIcon.setPointerCapture(e.pointerId); mIcon.style.cursor = "grabbing"; });
mIcon.addEventListener("pointermove", e => {
  if(!dragging) return;
  ry += (e.clientX - lx) * .6; rx -= (e.clientY - ly) * .4; lx = e.clientX; ly = e.clientY;
  mIcon.style.animation = "none";
  mIcon.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${scale})`;
});
mIcon.addEventListener("pointerup", () => { dragging = false; mIcon.style.cursor = "grab"; });
$("#modalArt").addEventListener("wheel", e => { e.preventDefault(); scale = Math.min(2.2, Math.max(.6, scale - Math.sign(e.deltaY)*.1)); mIcon.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${scale})`; }, {passive:false});

/* Playground quiz */
$("#playBtn").addEventListener("click", () => {
  const pg = $("#playground"); pg.classList.remove("hidden");
  const opts = [current.desc, "هذا التطبيق عن الطبخ وإعداد الطعام.", "هذا التطبيق عن كرة القدم والرياضة."];
  $("#quiz").innerHTML = opts.map((o,i)=>`<button data-ok="${i===0}">${o}</button>`).join("");
  document.querySelectorAll("#quiz button").forEach(b => b.addEventListener("click", () => {
    const ok = b.dataset.ok === "true";
    b.classList.add(ok ? "ok" : "bad");
    if(ok){ toast("أحسنت! إجابة صحيحة 🎉"); markDone(current); }
    else toast("حاول مرة أخرى 💪");
  }));
  pg.scrollIntoView({behavior:"smooth", block:"nearest"});
});
function markDone(a){
  if(!a || !DAILY_ORDER.includes(a.slug) || doneDaily.has(a.slug)) return;
  doneDaily.add(a.slug); localStorage.setItem("ib-done", JSON.stringify([...doneDaily]));
  renderDaily(); renderStreak(); renderLeader(); toast(`⭐ +٢٠ نجمة — أكملت: ${a.title}`);
}
$("#doneBtn").addEventListener("click", () => { markDone(current); closeModal(); });
$("#startStreak").addEventListener("click", () => {
  const next = DAILY_ORDER.find(s => !doneDaily.has(s)) || DAILY_ORDER[0];
  openApp(bySlug(next));
});

/* ---------- Create your own app ---------- */
$("#createForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#ideaTitle").value.trim(), desc = $("#ideaDesc").value.trim() || "تطبيق تفاعلي من إنشاء الطالب ضمن منصة المعلم إبراهيم المغربي.";
  const app = { slug: "custom-" + Date.now(), title, desc, cat: "عام", type: "لعبة", rating: "", views: "٠", icon: "🪄", g1: "#4f46e5", g2: "#9333ea", daily:false, isNew:true, featured:false };
  customApps.unshift(app); localStorage.setItem("ib-custom", JSON.stringify(customApps));
  subjectFilter = "الكل"; typeFilter = "الكل"; markChips(); shown = 12; renderGrid();
  toast("تم إنشاء تطبيقك بنجاح ✨ تجده في أعلى القائمة");
  document.querySelector("#browse").scrollIntoView({behavior:"smooth"});
  e.target.reset();
});
$("#createTop").addEventListener("click", () => $("#ideaTitle").focus({preventScroll:false}));

/* ---------- Toast & fake auth ---------- */
let toastTimer;
function toast(msg){ const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.add("hidden"), 2600); }
$("#loginBtn").addEventListener("click", () => toast("👋 أهلًا بك في منصة المعلم إبراهيم المغربي"));
$("#signupBtn").addEventListener("click", () => toast("🎉 التسجيل مجاني — ابدأ التعلّم الآن"));

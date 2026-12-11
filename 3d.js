/* ===== True 3D icons & hero (Three.js) — legendary gold/violet/cyan palette ===== */
(function(){
"use strict";
if(!window.THREE) { window.mount3DIcon = function(){ return null; }; window.mount3DHero = function(){ return null; }; return; }

const GOLD = 0xd4af37, VIOLET = 0x8b5cf6, CYAN = 0x22d3ee;
function std(color, o){ return new THREE.MeshStandardMaterial(Object.assign({color:color, metalness:.75, roughness:.28}, o||{})); }
function glowMat(color){ return new THREE.MeshStandardMaterial({color:color, emissive:color, emissiveIntensity:.55, metalness:.4, roughness:.35}); }
const M = (geo, mat, x,y,z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x||0,y||0,z||0); return m; };

function heartShape(){
  const s = new THREE.Shape(), x=0, y=0;
  s.moveTo(x, y+.55);
  s.bezierCurveTo(x, y+.95, x-.75, y+.95, x-.75, y+.45);
  s.bezierCurveTo(x-.75, y+.05, x, y-.35, x, y-.85);
  s.bezierCurveTo(x, y-.35, x+.75, y+.05, x+.75, y+.45);
  s.bezierCurveTo(x+.75, y+.95, x, y+.95, x, y+.55);
  return s;
}

function buildObject(app){
  const g = new THREE.Group();
  const slug = app.slug || "", icon = app.icon || "⭐";
  const c1 = new THREE.Color(app.g1 || "#7c3aed"), c2 = new THREE.Color(app.g2 || "#db2777");
  const gold = std(GOLD, {metalness:1, roughness:.22});
  const main = std(c1.getHex(), {metalness:.8, roughness:.3});
  const acc = std(c2.getHex(), {metalness:.8, roughness:.3});
  const white = std(0xf8fafc, {metalness:.35, roughness:.35});
  const spinners = [];
  const addSpin = (o, ax, sp) => { o.userData.spin = {ax:ax, sp:sp}; spinners.push(o); };

  if(slug.includes("rocket") || icon === "🚀"){
    const body = M(new THREE.CylinderGeometry(.52,.68,2.1,24), white, 0,0,0); g.add(body);
    const nose = M(new THREE.ConeGeometry(.52,1.1,24), std(0xef4444,{metalness:.6,roughness:.35}), 0,1.55,0); g.add(nose);
    const win = M(new THREE.SphereGeometry(.27,20,20), glowMat(0x38bdf8), 0,.45,.52); win.scale.z=.55; g.add(win);
    for(let i=0;i<3;i++){ const fin = M(new THREE.BoxGeometry(.08,1.0,.62), std(0xef4444), Math.cos(i*2.09)*.72, -.75, Math.sin(i*2.09)*.72); fin.rotation.y = -i*2.09; fin.rotation.z = Math.cos(i*2.09)*.35; g.add(fin); }
    const flame = M(new THREE.ConeGeometry(.34,1.0,20), glowMat(0xf97316), 0,-1.55,0); flame.rotation.x = Math.PI; g.add(flame); addSpin(flame,"y",3);
    const band = M(new THREE.TorusGeometry(.58,.07,12,32), gold, 0,-.35,0); band.rotation.x = Math.PI/2; g.add(band);
  }
  else if(slug.includes("solar") || slug.includes("planet") || icon === "🪐"){
    const p = M(new THREE.SphereGeometry(1.05,40,40), std(c2.getHex(),{metalness:.5,roughness:.45}), 0,0,0); g.add(p); addSpin(p,"y",.6);
    const ring = M(new THREE.TorusGeometry(1.65,.16,14,64), gold, 0,0,0); ring.rotation.x = Math.PI/2.4; ring.rotation.y = .35; g.add(ring); addSpin(ring,"z",.8);
    const moon = M(new THREE.SphereGeometry(.3,20,20), white, 1.9,.7,.4); g.add(moon); addSpin(moon,"y",1.4);
  }
  else if(slug.includes("atom") || icon === "⚛️"){
    g.add(M(new THREE.SphereGeometry(.42,28,28), glowMat(0xf472b6), 0,0,0));
    [[0,0,0,0x22d3ee],[Math.PI/3,0,0,0xa78bfa],[0,0,Math.PI/3,0x34d399]].forEach(([rx,ry,rz,col]) => {
      const ringG = new THREE.Group(); ringG.rotation.set(rx,ry,rz);
      const ring = M(new THREE.TorusGeometry(1.25,.045,10,72), glowMat(col), 0,0,0); ringG.add(ring);
      const el = M(new THREE.SphereGeometry(.14,16,16), glowMat(col), 1.25,0,0); ringG.add(el);
      g.add(ringG); addSpin(ringG,"z",1.1);
    });
  }
  else if(slug.includes("heart") || icon === "❤️" || icon === "🫀"){
    const geo = new THREE.ExtrudeGeometry(heartShape(), {depth:.5, bevelEnabled:true, bevelThickness:.16, bevelSize:.16, bevelSegments:4, steps:1});
    geo.center();
    const h = M(geo, std(0xdc2626,{metalness:.55,roughness:.22, emissive:0x450a0a, emissiveIntensity:.5}), 0,0,0); h.scale.setScalar(1.25); g.add(h);
    g.userData.pulse = h;
    const ring = M(new THREE.TorusGeometry(1.5,.05,10,64), gold, 0,0,0); ring.rotation.x = Math.PI/2.3; g.add(ring); addSpin(ring,"y",1);
  }
  else if(slug.includes("body") || slug.includes("skeleton") || icon === "🧍" || icon === "🦴"){
    const skin = std(0xe8b48c,{metalness:.25,roughness:.55});
    g.add(M(new THREE.SphereGeometry(.48,28,28), skin, 0,1.55,0));
    const torso = M(new THREE.CapsuleGeometry(.52,1.0,6,16), main, 0,.55,0); g.add(torso);
    const heartS = M(new THREE.SphereGeometry(.2,18,18), glowMat(0xef4444), .18,.85,.42); g.add(heartS); g.userData.pulse = heartS;
    [[-.78,.75,.5],[.78,.75,-.5]].forEach(([x,y,rz]) => { const a = M(new THREE.CapsuleGeometry(.16,.8,4,10), skin, x,y,0); a.rotation.z = rz; g.add(a); });
    [[-.3,-.85,.18],[.3,-.85,-.18]].forEach(([x,y,rz]) => { const l = M(new THREE.CapsuleGeometry(.19,.85,4,10), acc, x,y,0); l.rotation.z = rz; g.add(l); });
  }
  else if(slug.includes("cell") || icon === "🦠" || icon === "🧫"){
    const outer = M(new THREE.SphereGeometry(1.3,36,36), new THREE.MeshPhysicalMaterial({color:c1.getHex(), transparent:true, opacity:.38, roughness:.15, metalness:.1, clearcoat:1}), 0,0,0); g.add(outer);
    g.add(M(new THREE.SphereGeometry(.48,24,24), glowMat(0xa855f7), .15,.1,0));
    [[-.6,.55,.3,0x22c55e],[.65,-.4,.45,0xf59e0b],[-.4,-.6,-.3,0x38bdf8],[.5,.65,-.4,0xf472b6]].forEach(([x,y,z,col]) => g.add(M(new THREE.SphereGeometry(.24,18,18), glowMat(col), x,y,z)));
    const flag = M(new THREE.TorusGeometry(1.45,.04,8,64,Math.PI*1.4), gold, 0,0,0); flag.rotation.set(.6,.4,.8); g.add(flag); addSpin(flag,"y",1.2);
  }
  else if(slug.includes("volcano") || icon === "🌋"){
    const cone = M(new THREE.CylinderGeometry(.62,1.65,1.9,28), std(0x78716c,{metalness:.3,roughness:.8}), 0,-.2,0); g.add(cone);
    const lava = M(new THREE.CylinderGeometry(.5,.62,.5,24), glowMat(0xf97316), 0,.85,0); g.add(lava);
    const rim = M(new THREE.TorusGeometry(.58,.09,10,36), std(0x44403c), 0,1.1,0); rim.rotation.x = Math.PI/2; g.add(rim);
    for(let i=0;i<7;i++){ const a = i/7*Math.PI*2; const r = M(new THREE.DodecahedronGeometry(.16), acc, Math.cos(a)*1.5, .6+Math.sin(i*3)*.5, Math.sin(a)*1.5); g.add(r); addSpin(r,"y",1.5); }
  }
  else if(slug.includes("chess") || icon === "♟️"){
    const pawnMat = std(0xf8fafc,{metalness:.85,roughness:.2});
    g.add(M(new THREE.CylinderGeometry(.75,.9,.3,28), gold, 0,-1.25,0));
    g.add(M(new THREE.CylinderGeometry(.34,.55,.9,24), pawnMat, 0,-.65,0));
    g.add(M(new THREE.TorusGeometry(.42,.12,12,32), acc, 0,-.15,0)).children;
    const collar = g.children[g.children.length-1]; collar.rotation.x = Math.PI/2;
    g.add(M(new THREE.SphereGeometry(.52,28,28), pawnMat, 0,.55,0));
    const crown = M(new THREE.ConeGeometry(.3,.55,20), gold, 0,1.2,0); g.add(crown);
    const orb = M(new THREE.SphereGeometry(.16,16,16), glowMat(0xfacc15), 0,1.6,0); g.add(orb);
  }
  else if(slug.includes("eye") || icon === "👁️"){
    g.add(M(new THREE.SphereGeometry(1.15,36,36), white, 0,0,0));
    const iris = M(new THREE.SphereGeometry(.52,28,28), glowMat(0x2563eb), 0,0,.82); iris.scale.z = .6; g.add(iris);
    const pupil = M(new THREE.SphereGeometry(.24,20,20), std(0x0a0a0a,{metalness:.2,roughness:.4}), 0,0,1.15); pupil.scale.z=.6; g.add(pupil);
    const hl = M(new THREE.SphereGeometry(.12,12,12), glowMat(0xffffff), .3,.35,1.05); g.add(hl);
  }
  else if(slug.includes("bridge") || icon === "🌉"){
    const deck = M(new THREE.BoxGeometry(3.4,.22,.9), acc, 0,-.5,0); g.add(deck);
    [-1.1,1.1].forEach(x => { g.add(M(new THREE.BoxGeometry(.22,2.4,.5), main, x,.6,0)); });
    [-1.1,1.1].forEach(x => { const cable = M(new THREE.CylinderGeometry(.035,.035,2.0,8), gold, x*.55,.55,.28); cable.rotation.z = x>0 ? -.9 : .9; g.add(cable);
      const cable2 = cable.clone(); cable2.position.z = -.28; g.add(cable2); });
    const truck = M(new THREE.BoxGeometry(.8,.45,.5), glowMat(0xf59e0b), .9,-.15,.0); g.add(truck);
  }
  else if(slug.includes("pyramid") || icon === "🔺"){
    const pyr = M(new THREE.ConeGeometry(1.5,1.9,4), std(0xd9a441,{metalness:.35,roughness:.6}), 0,-.1,0); pyr.rotation.y = Math.PI/4; g.add(pyr);
    const tip = M(new THREE.SphereGeometry(.16,16,16), glowMat(0xfacc15), 0,1.0,0); g.add(tip);
    const base = M(new THREE.BoxGeometry(2.6,.14,2.6), std(0x92400e), 0,-1.1,0); g.add(base);
  }
  else if(slug.includes("globe") || slug.includes("geography") || slug.includes("atlas") || icon === "🌍" || icon === "🌐"){
    const earth = M(new THREE.SphereGeometry(1.2,40,40), std(0x2563eb,{metalness:.45,roughness:.4}), 0,0,0); g.add(earth); addSpin(earth,"y",.7);
    const rnd = (function(s){ return function(){ s = (s*16807)%2147483647; return s/2147483647; }; })(slug.length*7919+13);
    for(let i=0;i<12;i++){ const th = rnd()*Math.PI*2, ph = Math.acos(2*rnd()-1);
      const x = 1.18*Math.sin(ph)*Math.cos(th), y = 1.18*Math.cos(ph), z = 1.18*Math.sin(ph)*Math.sin(th);
      const c = M(new THREE.SphereGeometry(.2+rnd()*.18,12,12), std(0x22c55e,{metalness:.3,roughness:.6}), x,y,z); c.scale.set(1,.7,.45); c.lookAt(x*2,y*2,z*2); earth.add ? null : null; g.add(c); }
    const orbit = M(new THREE.TorusGeometry(1.75,.05,10,72), gold, 0,0,0); orbit.rotation.x = Math.PI/2.5; g.add(orbit); addSpin(orbit,"y",1);
  }
  else {
    // Legendary generic forms, chosen deterministically per app
    let h = 0; for(const ch of slug) h = (h*31 + ch.charCodeAt(0)) >>> 0;
    const kind = h % 4;
    if(kind === 0){
      const k = M(new THREE.TorusKnotGeometry(.85,.3,140,20), std(c1.getHex(),{metalness:.95,roughness:.18}), 0,0,0); g.add(k); addSpin(k,"y",.9); addSpin(k,"x",.4);
      const orb = M(new THREE.TorusGeometry(1.55,.06,10,72), gold, 0,0,0); orb.rotation.x = Math.PI/2.4; g.add(orb); addSpin(orb,"y",1.2);
    } else if(kind === 1){
      const ico = M(new THREE.IcosahedronGeometry(1.25,0), std(c2.getHex(),{metalness:.85,roughness:.25, flatShading:true}), 0,0,0); g.add(ico); addSpin(ico,"y",1);
      const wire = M(new THREE.IcosahedronGeometry(1.45,0), new THREE.MeshBasicMaterial({color:GOLD, wireframe:true, transparent:true, opacity:.5}), 0,0,0); g.add(wire); addSpin(wire,"y",-.7);
    } else if(kind === 2){
      const core = M(new THREE.OctahedronGeometry(1.15), std(c1.getHex(),{metalness:.7,roughness:.3, flatShading:true}), 0,0,0); g.add(core); addSpin(core,"y",1.1);
      for(let i=0;i<5;i++){ const a = i/5*Math.PI*2; const s = M(new THREE.OctahedronGeometry(.3), gold, Math.cos(a)*1.7, Math.sin(i*2.1)*.5, Math.sin(a)*1.7); g.add(s); addSpin(s,"x",2); }
    } else {
      const sph = M(new THREE.SphereGeometry(1.05,40,40), main, 0,0,0); g.add(sph); addSpin(sph,"y",.8);
      const band = M(new THREE.TorusGeometry(1.35,.09,12,64), gold, 0,0,0); band.rotation.x = Math.PI/2.6; band.rotation.y = .5; g.add(band); addSpin(band,"z",1.3);
      const moon = M(new THREE.SphereGeometry(.26,18,18), acc, 1.45,.75,.3); g.add(moon); addSpin(moon,"y",1.6);
    }
  }
  g.userData.spinners = spinners;
  return g;
}

function sparkles(n, spread){
  const pos = new Float32Array(n*3), col = new Float32Array(n*3);
  const cGold = new THREE.Color(GOLD), cWhite = new THREE.Color(0xffffff), cCyan = new THREE.Color(CYAN);
  for(let i=0;i<n;i++){
    pos[i*3] = (Math.random()-.5)*spread*2; pos[i*3+1] = (Math.random()-.5)*spread*1.4; pos[i*3+2] = (Math.random()-.5)*spread;
    const c = i%3===0 ? cGold : i%3===1 ? cWhite : cCyan;
    col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos,3));
  geo.setAttribute("color", new THREE.BufferAttribute(col,3));
  return new THREE.Points(geo, new THREE.PointsMaterial({size:.055, vertexColors:true, transparent:true, opacity:.95, depthWrite:false}));
}

function mount(canvas, builder, state){
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas:canvas, alpha:true, antialias:true}); }
  catch(e){ return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1.6, .1, 100);
  camera.position.set(0, .6, 7);
  scene.add(new THREE.AmbientLight(0xffffff, .75));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4,6,5); scene.add(key);
  const goldL = new THREE.PointLight(GOLD, 30, 30); goldL.position.set(-5,2,-2); scene.add(goldL);
  const cyanL = new THREE.PointLight(CYAN, 22, 30); cyanL.position.set(5,-2,3); scene.add(cyanL);
  const root = builder(); scene.add(root);
  const sparks = sparkles(160, 4.2); scene.add(sparks);
  let rotY = .6, rotX = .15, velY = .008, dragging = false, lx = 0, ly = 0, dead = false, raf = 0, t = 0;
  const st = state || {speed:1, scale:1, glow:1};
  function resize(){
    const w = canvas.clientWidth || 520, h = canvas.clientHeight || 260;
    renderer.setSize(w, h, false);
    camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  resize();
  const onResize = () => resize(); window.addEventListener("resize", onResize);
  function down(e){ dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture && e.pointerId!==undefined && canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; }
  function move(e){ if(!dragging) return; rotY += (e.clientX-lx)*.012; rotX += (e.clientY-ly)*.008; rotX = Math.max(-1.2, Math.min(1.2, rotX)); lx = e.clientX; ly = e.clientY; }
  function up(){ dragging = false; canvas.style.cursor = "grab"; }
  function wheel(e){ e.preventDefault(); camera.position.z = Math.max(4, Math.min(11, camera.position.z + Math.sign(e.deltaY)*.5)); }
  canvas.style.touchAction = "none"; canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up); canvas.addEventListener("wheel", wheel, {passive:false});
  function animate(){
    if(dead) return; raf = requestAnimationFrame(animate); t += .016;
    const sp = (st.speed==null?1:st.speed);
    if(!dragging) rotY += velY * sp * 1.6;
    root.rotation.y = rotY; root.rotation.x = rotX;
    root.position.y = Math.sin(t*1.4)*.14;
    const sc = (st.scale==null?1:st.scale); root.scale.setScalar(sc);
    (root.userData.spinners||[]).forEach(o => { const s = o.userData.spin; if(s){ if(s.ax==="y") o.rotation.y += .012*s.sp*sp; if(s.ax==="x") o.rotation.x += .01*s.sp*sp; if(s.ax==="z"){ o.rotation.z += .01*s.sp*sp; } } });
    if(root.userData.pulse){ const sc2 = 1 + Math.max(0, Math.sin(t*6))*.13; root.userData.pulse.scale.setScalar(sc2 * (root.userData.pulseBase||1) * (root.userData.pulseScale||1)); }
    sparks.rotation.y = t*.05;
    goldL.intensity = 24 + (st.glow||1)*10 + Math.sin(t*2)*5;
    renderer.render(scene, camera);
  }
  animate();
  return function cleanup(){
    dead = true; cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
    canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up); canvas.removeEventListener("wheel", wheel);
    scene.traverse(o => { if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose()); } });
    renderer.dispose();
  };
}

window.mount3DIcon = function(canvas, app, state){
  if(!canvas || !app) return null;
  return mount(canvas, () => {
    const wrap = new THREE.Group();
    const obj = buildObject(app); wrap.add(obj);
    const gold = std(GOLD,{metalness:1,roughness:.25});
    const podium = M(new THREE.CylinderGeometry(1.55,1.8,.3,48), std(0x1f2430,{metalness:.9,roughness:.35}), 0,-1.85,0); wrap.add(podium);
    const rim = M(new THREE.TorusGeometry(1.55,.06,10,64), gold, 0,-1.68,0); rim.rotation.x = Math.PI/2; wrap.add(rim);
    obj.position.y = .15; wrap.userData.pulse = obj.userData.pulse; wrap.userData.pulseScale = 1;
    if(obj.userData.spinners) wrap.userData.spinners = obj.userData.spinners;
    return wrap;
  }, state);
};

window.mount3DHero = function(canvas){
  if(!canvas) return null;
  return mount(canvas, () => {
    const wrap = new THREE.Group();
    const rocketApp = (window.APPS||[]).find(a=>a.slug==="rocket-workshop") || {slug:"rocket-workshop", icon:"🚀", g1:"#7c3aed", g2:"#db2777", title:"الصاروخ"};
    const rocket = buildObject(rocketApp); rocket.position.set(1.7,.55,0); rocket.rotation.z = -.5; rocket.scale.setScalar(1.05); wrap.add(rocket);
    const planetApp = {slug:"solar-system", icon:"🪐", g1:"#2563eb", g2:"#f59e0b", title:"كوكب"};
    const planet = buildObject(planetApp); planet.position.set(-2.4,-.9,-.5); planet.scale.setScalar(.85); wrap.add(planet);
    const atomApp = {slug:"build-an-atom", icon:"⚛️", g1:"#ec4899", g2:"#22d3ee", title:"ذرة"};
    const atom = buildObject(atomApp); atom.position.set(-1.9,1.5,-.8); atom.scale.setScalar(.62); wrap.add(atom);
    const heartApp = {slug:"heart-3d", icon:"❤️", g1:"#dc2626", g2:"#f59e0b", title:"قلب"};
    const heart = buildObject(heartApp); heart.position.set(3.1,-1.1,-.6); heart.scale.setScalar(.55); wrap.add(heart);
    if(rocket.userData.spinners) wrap.userData.spinners = rocket.userData.spinners;
    return wrap;
  }, {speed:.7, scale:1, glow:1.4});
};

function autoHero(){
  const c = document.getElementById("hero3dCanvas");
  if(c && window.mount3DHero){ try { window.mount3DHero(c); } catch(e){} }
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoHero); else autoHero();
})();

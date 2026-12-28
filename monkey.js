// 猴子模擬器。校園、車輛、學生的部分取自 game.js（校安模擬器），兩個檔案互不影響；地圖共用 map.json 和 terrain.json。
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 讓 GLB 內嵌貼圖改用 <img> 載入，避免被網頁安全政策擋下
window.createImageBitmap = undefined;

const $ = id => document.getElementById(id);
const autoArms = []; // 停車場自動柵欄：汽車靠近才升起，機車走旁邊的缺口
const rand = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.random() * list.length | 0];
const rad = d => d * Math.PI / 180;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const [MAP, LAND] = await Promise.all(['map.json', 'terrain.json'].map(async f => (await fetch(f)).json()));

/* ==================== 地形 ==================== */
// 每格切成兩個三角形；所有貼地的東西都用同一個函式算高度，才不會浮起或陷下去
const CELL = LAND.step;
function pip(poly, x, z) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; }
for (const t of LAND.terraces ?? []) { const xs = t.poly.map(q => q[0]), zs = t.poly.map(q => q[1]); t.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; if (t.a) { const u = t.b[0] - t.a[0], v = t.b[1] - t.a[1], l = u * u + v * v; t.f = (x, z) => t.y0 + (t.y1 - t.y0) * Math.max(0, Math.min(1, ((x - t.a[0]) * u + (z - t.a[1]) * v) / l)); } }
function terrace(x, z) { for (const t of LAND.terraces ?? []) if (x > t.box[0] && x < t.box[2] && z > t.box[1] && z < t.box[3] && pip(t.poly, x, z)) return t.f ? t.f(x, z) : t.y; return null; } // 往下挖的停車場和車道
for (const p of LAND.patches) { // 樓梯、坡道的踏面高度
  if (p.poly) { p.box = [Math.min(...p.poly.map(q => q[0])), Math.min(...p.poly.map(q => q[1])), Math.max(...p.poly.map(q => q[0])), Math.max(...p.poly.map(q => q[1]))]; continue; }
  if (p.kind === 'disc') continue;
  const [a, e] = p.a, l = Math.hypot(e[0] - a[0], e[1] - a[1]); p.d = [(e[0] - a[0]) / l, (e[1] - a[1]) / l]; let n = [-p.d[1], p.d[0]]; p.len = (p.b[0][0] - a[0]) * n[0] + (p.b[0][1] - a[1]) * n[1]; if (p.len < 0) { n = [-n[0], -n[1]]; p.len = -p.len; } p.n = n; p.w = l;
  const u = q => (q[0] - a[0]) * p.d[0] + (q[1] - a[1]) * p.d[1]; p.u0 = u(p.b[0]); p.u1 = u(p.b[1]);
  p.marks = []; if (p.kind === 'stairs') { const run = (p.len - (p.deck ?? 0) - p.landing * (p.flights - 1)) / p.steps, per = p.steps / p.flights; let t = 0; for (let i = 0; i < p.steps; i++) { const stay = (i + 1) % per === 0 && i + 1 < p.steps ? p.landing : 0; p.marks.push([t, t + run + stay, p.y0 + (p.y1 - p.y0) * (i + 1) / p.steps, i % per === 0 || stay > 0]); t += run + stay; } p.marks.at(-1)[1] = p.len; }
}
function patchAt(x, z) {
  for (const p of LAND.patches) { if (p.poly) { if (x > p.box[0] && x < p.box[2] && z > p.box[1] && z < p.box[3] && pip(p.poly, x, z)) return p.y; continue; } if (p.kind === 'disc') { const d = p.r - Math.hypot(x - p.c[0], z - p.c[1]); if (d >= 0) return p.y0 + p.rise * Math.min(p.steps, 1 + Math.floor(d / p.run)); continue; } const dx = x - p.a[0][0], dz = z - p.a[0][1], t = dx * p.n[0] + dz * p.n[1]; if (t < 0 || t > p.len) continue; const u = dx * p.d[0] + dz * p.d[1], k = t / p.len; if (u < p.u0 * k || u > p.w + (p.u1 - p.w) * k) continue;
    return p.kind === 'stairs' ? (p.marks.find(m => t <= m[1]) ?? p.marks.at(-1))[2] : p.y0 + (p.y1 - p.y0) * k; } return null;
}
for (const r of MAP.roads) if (r.kind === 'steps') { // 樓梯有自己的高度線，不跟著山坡歪
  r.sat = [0]; for (let i = 1; i < r.points.length; i++) r.sat.push(r.sat[i - 1] + Math.hypot(r.points[i][0] - r.points[i - 1][0], r.points[i][1] - r.points[i - 1][1])); const L = r.sat.at(-1), n = Math.max(4, Math.round(L / 0.5)); r.n = n; r.box = [Math.min(...r.points.map(q => q[0])) - 2, Math.min(...r.points.map(q => q[1])) - 2, Math.max(...r.points.map(q => q[0])) + 2, Math.max(...r.points.map(q => q[1])) + 2];
  const at = s => { let i = 1; while (i < r.sat.length - 1 && r.sat[i] < s) i++; const t = (s - r.sat[i - 1]) / (r.sat[i] - r.sat[i - 1] || 1); return [r.points[i - 1][0] + (r.points[i][0] - r.points[i - 1][0]) * t, r.points[i - 1][1] + (r.points[i][1] - r.points[i - 1][1]) * t]; }; r.spot = at;
  let h = Array.from({length: n + 1}, (_, i) => { const q = at(L * i / n); return patchAt(...q) ?? land(...q); }); const a = h[0], b = h[n]; for (let k = 0; k < 40; k++) h = h.map((v, i) => i === 0 ? a : i === n ? b : (h[i - 1] + v * 2 + h[i + 1]) / 4); r.prof = h;
}
function stepAt(x, z) { let best = null; for (const r of MAP.roads) { if (!r.prof || x < r.box[0] || x > r.box[2] || z < r.box[1] || z > r.box[3]) continue; for (let i = 1; i < r.points.length; i++) { const [a, b] = r.points[i - 1], [c, d] = r.points[i], u = c - a, v = d - b, L2 = u * u + v * v || 1, t = ((x - a) * u + (z - b) * v) / L2; if (t < -0.02 || t > 1.02) { if (!(i > 1 && t < 0 || i < r.points.length - 1 && t > 1)) continue; } const k = Math.max(0, Math.min(1, t)), D = Math.hypot(a + u * k - x, b + v * k - z); if (D > r.width / 2 || best && D >= best.D) continue; const s = (r.sat[i - 1] + k * Math.sqrt(L2)) / r.sat.at(-1) * r.n, j = Math.min(r.n - 1, s | 0); best = {D, y: r.prof[j] + (r.prof[j + 1] - r.prof[j]) * (s - j)}; } } return best && best.y; }
const high = (x, z) => patchAt(x, z) ?? stepAt(x, z) ?? land(x, z);
function land(x, z) {
  const low = terrace(x, z); if (low !== null) return low; return slope(x, z);
}
function slope(x, z) {
  const u = Math.min(LAND.nx - 1.001, Math.max(0, (x - LAND.x) / CELL)), v = Math.min(LAND.nz - 1.001, Math.max(0, (z - LAND.z) / CELL)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * LAND.nx + i, h = LAND.h;
  return (a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + LAND.nx] - h[k]) * b : h[k + LAND.nx + 1] + (h[k + LAND.nx] - h[k + LAND.nx + 1]) * (1 - a) + (h[k + 1] - h[k + LAND.nx + 1]) * (1 - b)) / 10;
}
function landFar(x, z) { // 校外的山用 10 公尺一格，省一點
  const S = CELL * 2, u = Math.max(0, (x - LAND.x) / S), v = Math.max(0, (z - LAND.z) / S), i = Math.min(u | 0, (LAND.nx - 3) / 2 | 0), j = Math.min(v | 0, (LAND.nz - 3) / 2 | 0), a = u - i, b = v - j, h = (m, n) => LAND.h[Math.min(LAND.nz - 1, n * 2) * LAND.nx + Math.min(LAND.nx - 1, m * 2)] / 10, p = h(i, j), q = h(i + 1, j), r = h(i, j + 1), s = h(i + 1, j + 1);
  return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
}
const UP = new THREE.Vector3(0, 1, 0);
function deckAt(x, z, inset = 0) { // 路橋橋面高度，不在橋的範圍就是 null
  for (const d of LAND.decks) for (let i = 1; i < d.points.length; i++) {
    const [a, b, y] = d.points[i - 1], [c, e, w] = d.points[i]; if (Math.abs(x - a) > 12 || Math.abs(z - b) > 12) continue;
    const u = c - a, v = e - b, q = u * u + v * v, t = ((x - a) * u + (z - b) * v) / q; if (t < -0.02 || t > 1.02) continue;
    if (Math.abs((x - a) * v - (z - b) * u) / Math.sqrt(q) < d.width / 2 - inset) return y + (w - y) * t;
  } return null;
}
const ground = (x, z, y) => { const d = deckAt(x, z); return d !== null && y > d - 1.5 ? d : high(x, z); }; // 依目前高度判斷在橋上還是橋下
function seat(o, x, z, rot, lift = 0, f = high) { // 貼著坡面放好
  o.position.set(x, f(x, z) + lift, z);
  if (f === high && patchAt(x, z) === null) f = land; // 旁邊有樓梯時不要跟著歪
  const n = new THREE.Vector3(f(x - 1, z) - f(x + 1, z), 2, f(x, z - 1) - f(x, z + 1)).normalize(); if (n.y < 0.75) n.set(0, 1, 0);
  o.quaternion.setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rot));
}

/* ==================== 場景 ==================== */
const renderer = new THREE.WebGLRenderer({canvas: $('c'), antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9d8ea');
scene.fog = new THREE.Fog('#a9d8ea', 110, 330);
const camera = new THREE.PerspectiveCamera(60, 1, 0.25, 460);
scene.add(camera);
const hemi = new THREE.HemisphereLight('#fff0dc', '#7a6a62', 2); scene.add(hemi);
const torch = new THREE.SpotLight('#fff1cf', 0, 34, 0.62, 0.6, 0.9); scene.add(torch, torch.target); // 晚上的手電筒
const sun = new THREE.DirectionalLight('#ffe2b8', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {left: -45, right: 45, top: 45, bottom: -45, far: 170});
sun.shadow.bias = -0.0015;
scene.add(sun, sun.target);

const mats = {};
const mat = color => mats[color] ??= Object.assign(new THREE.MeshLambertMaterial({color, flatShading: true}), {flat: true});
function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (w, h, d, ...r) => mesh(new THREE.BoxGeometry(w, h, d), ...r);
const ball = (r, ...a) => mesh(new THREE.IcosahedronGeometry(r, 1), ...a);
const tube = (a, b, h, n, ...r) => mesh(new THREE.CylinderGeometry(a, b, h, n), ...r);

// 把一組單色零件合成一個模型，手機才跑得動
const bakedMat = new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true});
function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), geos = [], gone = [];
  group.traverse(o => {
    if (!o.isMesh || !o.material.flat) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.deleteAttribute('uv'); g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const n = g.attributes.position.count, c = o.material.color, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); geos.push(g); gone.push(o);
  });
  if (!geos.length) return group;
  for (const o of gone) o.removeFromParent();
  const m = new THREE.Mesh(mergeGeometries(geos), bakedMat); m.castShadow = m.receiveShadow = true;
  group.add(m); return group;
}

// 貼地的平面沿著地形格線切開，再逐點抬到地面高度
function split(poly, f) { // 依 f 的整數線切開凸多邊形
  let out = [], lo = 1e9, hi = -1e9; const v = poly.map(p => { const k = f(p); lo = Math.min(lo, k); hi = Math.max(hi, k); return k; });
  if (Math.floor(lo + 1e-6) >= Math.ceil(hi - 1e-6) - 1) return [poly];
  for (let k = Math.floor(lo + 1e-6); k < hi - 1e-6; k++) {
    let q = poly; for (const [lim, s] of [[k, 1], [k + 1, -1]]) { const r = []; q.forEach((p, i) => { const n = q[(i + 1) % q.length], a = (f(p) - lim) * s, b = (f(n) - lim) * s; if (a >= 0) r.push(p); if (a > 0 && b < 0 || a < 0 && b > 0) { const t = a / (a - b); r.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } }); q = r; if (q.length < 3) break; }
    if (q.length > 2) out.push(q);
  } return out;
}
const FX = p => (p[0] - LAND.x) / CELL, FZ = p => (p[1] - LAND.z) / CELL, FD = p => FX(p) + FZ(p);
const flats = new Map(); // 每塊地面的頂點
function drape(o, dry) {
  o.updateMatrixWorld(true); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes.position, v = new THREE.Vector3(), c = o.material.color;
  for (let i = 0; i < a.count; i += 3) {
    const t = [0, 1, 2].map(k => { v.fromBufferAttribute(a, i + k).applyMatrix4(o.matrixWorld); return [v.x, v.z]; });
    const K = dry ? 2 : 1, fx = p => FX(p) / K, fz = p => FZ(p) / K, fd = p => FD(p) / K; for (const q of split(t, fx)) for (const r of split(q, fz)) for (const w of split(r, fd)) {
      const h = w.map(p => K > 1 ? landFar(p[0], p[1]) : land(p[0], p[1])); if (dry && Math.max(...h) < 0.4) continue;
      const k = Math.floor(w[0][0] / 120) + ',' + Math.floor(w[0][1] / 120); if (!flats.has(k)) flats.set(k, {p: [], c: []}); const f = flats.get(k);
      const cw = (w[1][0] - w[0][0]) * (w[2][1] - w[0][1]) - (w[1][1] - w[0][1]) * (w[2][0] - w[0][0]) > 0;
      for (let n = 1; n + 1 < w.length; n++) for (const m of cw ? [0, n + 1, n] : [0, n, n + 1]) { f.p.push(w[m][0], h[m] + o.position.y, w[m][1]); f.c.push(c.r, c.g, c.b); }
    }
  }
}
// 地面切成 120 公尺的方塊，鏡頭看不到的就不畫
const tiles = new Map();
function tile(x, z) {
  const k = Math.floor(x / 120) + ',' + Math.floor(z / 120);
  if (!tiles.has(k)) { const g = new THREE.Group(); scene.add(g); tiles.set(k, g); } return tiles.get(k);
}
// 地面長條：rot 是方向，len 沿著該方向
function strip(x, z, rot, len, wid, color, y = 0.07) { const m = new THREE.Mesh(new THREE.PlaneGeometry(wid, len).rotateX(-Math.PI / 2), mat(color)); m.position.set(x, y, z); m.rotation.y = rot; drape(m); }
function shapeOf(poly, holes = []) {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  s.holes = holes.map(h => new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); return s;
}
const plate = (poly, color, y, parent = scene, holes) => { const m = mesh(new THREE.ShapeGeometry(shapeOf(poly, holes)).rotateX(-Math.PI / 2), color, 0, y, 0, parent); m.castShadow = false; return m; };
const boxOf = poly => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; };
const cover = (poly, color, y, dry, holes) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(poly, holes)).rotateX(-Math.PI / 2), mat(color)); m.position.y = y; drape(m, dry); }; // 鋪在地形上
function toLine(line, x, z, closed) { // 點到折線的距離
  let m = 1e9; for (let i = closed ? 0 : 1; i < line.length; i++) {
    const [a, b] = line[(i || line.length) - 1], [c, d] = line[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
    m = Math.min(m, Math.hypot(a + u * t - x, b + v * t - z)); } return m;
}

box(6000, 1, 6000, '#2f8f98', 0, -1.6, 0).castShadow = false; // 海
for (const l of MAP.land) cover(l, '#5d8145', -0.05, true);
for (const [a, b, c, d] of [[-577, -899, 573, -729], [573, -899, 899, 738]]) cover([[a, b], [c, b], [c, d], [a, d]], '#5d8145', -0.05, true); // 校外的柴山
cover(MAP.campus, '#8fae62', 0, false, MAP.cuts);
const AREA = {parking: ['#6b6470', 0.03], beach: ['#e6cfa2', 0.02], water: ['#3fa7b5', 0.05], park: ['#7fb35a', 0.03], pitch: ['#5f9e6e', 0.04]}, SPORT = {basketball: '#b8694a', tennis: '#3f7f8c', volleyball: '#c98f4f', baseball: '#7da85a', soccer: '#69a552', ice_skating: '#9aa3a8'};
for (const a of MAP.areas) { a.box = boxOf(a.poly); if (a.name === '圖資大樓後方停車場') continue; if (a.name === '操場') { cover(a.poly, '#b9573f', 0.035); const [cx, cz] = [(a.box[0] + a.box[2]) / 2, (a.box[1] + a.box[3]) / 2], kx = 1 - 18 / (a.box[2] - a.box[0]), kz = 1 - 18 / (a.box[3] - a.box[1]); cover(a.poly.map(([x, z]) => [cx + (x - cx) * kx, cz + (z - cz) * kz]), SPORT.soccer, 0.055); continue; } cover(a.poly, a.kind === 'pitch' ? SPORT[a.sport] ?? AREA.pitch[0] : AREA[a.kind][0], AREA[a.kind][1]);
  if (a.kind === 'pitch') a.poly.forEach((p, i) => { const q = a.poly[(i + 1) % a.poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 4) strip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[0] - p[0], q[1] - p[1]), l, 0.15, '#fff6e6', 0.07); });
}
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(15, 40), new THREE.MeshBasicMaterial({color: '#fff0c4', fog: false}));
sunDisc.rotation.y = Math.PI / 2; scene.add(sunDisc);
const beaches = MAP.areas.filter(a => a.kind === 'beach');
for (const line of MAP.coast) for (let i = 1; i < line.length; i++) { // 海堤與消波塊，沙灘那段不放
  const [a, b] = line[i - 1], [c, d] = line[i], l = Math.hypot(c - a, d - b), n = Math.ceil(l / 12), rot = Math.atan2(c - a, d - b);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, x = a + (c - a) * t, z = b + (d - b) * t; if (beaches.some(s => toLine(s.poly, x, z, true) < 8)) continue;
    box(1.6, 1.1, l / n + 0.4, '#c9bfb2', x, high(x, z) + 0.35, z, tile(x, z)).rotation.y = rot;
    const s = pip(MAP.campus, x + Math.cos(rot) * 3, z - Math.sin(rot) * 3) ? -1 : 1;
    for (let q = 0; q < 3; q++) { const o = s * rand(2.4, 5), w = rand(-6, 6); mesh(new THREE.TetrahedronGeometry(1.7), '#a49c94', x + Math.cos(rot) * o + Math.sin(rot) * w, rand(-0.9, 0.1), z - Math.sin(rot) * o + Math.cos(rot) * w, tile(x, z)).rotation.set(rand(0, 6), rand(0, 6), 0); }
  }
}
for (const [x, z] of MAP.hills) { // 柴山
  for (let i = 0; i < 9; i++) { // 山上的樹林
    const a = x + rand(-24, 24), b = z + rand(-24, 24), r = rand(2.6, 5), y = high(a, b); if (y < 4 || toLine(MAP.campus, a, b, true) < r + 1 || pip(MAP.campus, a, b)) continue;
    mesh(new THREE.IcosahedronGeometry(r, 0), pick(['#56793f', '#486b3b', '#4f7340', '#658a48']), a, y + r * 0.45, b, tile(a, b)).rotation.set(rand(0, 6), rand(0, 6), 0);
  }
}
// 沿一條線拉出長條面：每點給左右兩側的偏移與高度
function loft(line, o1, y1, o2, y2, color, parent) {
  const p = [], at = (i, o, y) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = line[i]; return [q[0] - (b[1] - a[1]) / l * o, q[2] + (typeof y === 'number' ? y : q[3]), q[1] + (b[0] - a[0]) / l * o]; };
  for (let i = 1; i < line.length; i++) { const a = at(i - 1, o1, y1), b = at(i, o1, y1), c = at(i, o2, y2), d = at(i - 1, o2, y2); p.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return mesh(g, color, 0, 0, 0, parent);
}
const PIERS = [];
for (const d of LAND.decks) { // 高架路橋：橋面、人行道、護欄、橋墩
  const g = new THREE.Group(), L = d.points, h = d.width / 2; scene.add(g);
  loft(L, -h, 0, h, 0, '#5d5560', g); loft(L, -h, -0.9, h, -0.9, '#a39a8d', g); for (const s of [-1, 1]) { loft(L, s * h, -0.9, s * h, 0.95, '#c9bfb2', g); loft(L, s * (h - 0.25), 0, s * (h - 0.25), 0.95, '#c9bfb2', g); loft(L, s * h, 0.95, s * (h - 0.25), 0.95, '#e4dccd', g); }
  loft(L, h - 2.6, 0.06, h - 0.25, 0.06, '#d9c9ae', g); loft(L, h - 2.6, 0, h - 2.6, 0.06, '#d9c9ae', g);
  for (let i = 1; i < L.length; i += 2) loft(L.slice(i, i + 2), -1.4, 0.03, -1.24, 0.03, '#f4d977', g);
  for (let i = 3; i < L.length - 2; i += 4) { const [x, z, y] = L[i], b = high(x, z); if (y - b < 2.6 || MAP.roads.some(r => r.drive && !r.bridge && toLine(r.points, x, z) < r.width / 2 + 0.7)) continue; PIERS.push([x, z]); tube(0.65, 0.65, y - b, 10, '#b5ab9d', x, (y + b) / 2 - 0.5, z, g); }
  bake(g); g.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
for (const w of MAP.walls) { // 擋土牆、矮牆、圍牆
  w.box = boxOf(w.points); const t = 0.17, c = w.kind === 'retaining' ? '#a39a8d' : w.kind === 'fence' ? '#8d9a94' : '#c9bfb2';
  if (w.kind === 'guard' || w.kind === 'yellow' || w.kind === 'mesh') { // 路邊護欄、黃欄杆、建築後方的綠色圍籬
    const P = []; w.points.forEach((p, i) => { const q = w.points[i + 1]; if (!q) return P.push(p); const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.8)); for (let k = 0; k < n; k++) P.push(p.map((v, j) => v + (q[j] - v) * k / n)); });
    const L = P.map(([x, z]) => [x, z, high(x, z), 0]), g = tile(L[L.length >> 1][0], L[L.length >> 1][1]), c = {guard: '#dfe2df', yellow: '#e0ad35', mesh: '#4f7d5c'}[w.kind], h = w.points[0][2];
    for (const [y, t] of w.kind === 'mesh' ? [[0.15, 0.04], [0.55, 0.03], [0.95, 0.03], [1.35, 0.03], [h - 0.05, 0.06]] : [[0.42, 0.13], [h - 0.2, 0.13]]) loft(L, 0, y, 0, y + t, c, g); if (w.kind !== 'mesh') loft(L, -0.05, h - 0.06, 0.05, h - 0.06, c, g);
    for (const [x, z, y] of L) box(0.1, h + 0.4, 0.1, w.kind === 'guard' ? '#b9bfbc' : c, x, y + h / 2 - 0.2, z, g); continue;
  }
  const dense = []; w.points.forEach((p, i) => { const q = w.points[i + 1]; if (!q) { dense.push(p); return; } const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4)); for (let k = 0; k < n; k++) dense.push(p.map((v, j) => v + (q[j] - v) * k / n)); });
  for (let i = 0; i < dense.length - 1; i += 12) { const L = dense.slice(i, i + 13).map(([x, z, h]) => [x, z, high(x, z), h]), g = tile(L[0][0], L[0][1]); loft(L, -t, -1.2, -t, 'top', c, g); loft(L, t, -1.2, t, 'top', c, g); loft(L, -t - 0.05, 'top', t + 0.05, 'top', '#e4dccd', g); }
}
/* ---------- 照實景重做的門面 ---------- */
for (const b of MAP.buildings) if

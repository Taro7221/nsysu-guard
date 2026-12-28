import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 讓 GLB 內嵌貼圖改用 <img> 載入，避免被網頁安全政策擋下
window.createImageBitmap = undefined;

const $ = id => document.geimport * as THREE from 'three';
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
for (const b of MAP.buildings) if (b.arcade) { // 長廊的地磚
  const {line: [[ax, az], [bx, bz]], depth: D} = b.arcade, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, nx = uz * Math.sign(D), nz = -ux * Math.sign(D), w = Math.abs(D), rot = Math.atan2(ux, uz), at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
  b.arcade.poly = [at(0, -1.2), at(l, -1.2), at(l, w), at(0, w)]; cover(b.arcade.poly, '#8f8e8b', 0.06); for (let t = 1.3; t < l; t += 1.3) strip(...at(t, w / 2 - 0.6), rot + Math.PI / 2, w + 1.2, 0.03, '#77767a', 0.07); for (let o = 0; o < w; o += 1.2) for (let t = 15; t < l; t += 30) strip(...at(t, o), rot, 30, 0.03, '#77767a', 0.07);
}
const BRICK = '#b5674d', CAP = '#c98a72', glass = '#3d4a57';
function ringPaint(g, S) { // 圓環標線：用空拍的像素座標畫
  g.scale(S, S); const W = '#f3f1ea', Y = '#f0a93a', road = '#3c3c42', go = (p, close) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); }, disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(1140, 806, r, 0, 7); g.fill(); };
  const line = (p, c, w, close) => { g.strokeStyle = c; g.lineWidth = w; go(p, close); g.stroke(); }, hatch = (p, c, a, gap, w) => { g.save(); go(p, true); g.clip(); g.strokeStyle = c; g.lineWidth = w; const [x, y] = p[0], d = [Math.cos(a), Math.sin(a)]; for (let k = -1200; k < 1200; k += gap) { g.beginPath(); g.moveTo(x - d[1] * k - d[0] * 1500, y + d[0] * k - d[1] * 1500); g.lineTo(x - d[1] * k + d[0] * 1500, y + d[0] * k + d[1] * 1500); g.stroke(); } g.restore(); };
  g.fillStyle = road; g.fillRect(0, -50, 2600, 1600);
  disc(342, W); disc(334, road); g.strokeStyle = W; g.lineWidth = 9; for (let i = 0; i < 52; i++) { const a = i * Math.PI / 26; g.beginPath(); g.moveTo(1140 + Math.cos(a) * 250, 806 + Math.sin(a) * 250); g.lineTo(1140 + Math.cos(a) * 338, 806 + Math.sin(a) * 338); g.stroke(); } disc(254, W); disc(246, '#f2c04a');
  for (const [p, a] of [[[[1300, -20], [1265, 180], [1282, 355], [1150, 330], [1030, 345], [1130, 200]], -0.12], [[[672, 925], [700, 1010], [845, 1196], [680, 1250], [522, 1380], [600, 1130]], -0.75], [[[1610, 888], [1700, 960], [1880, 1010], [1720, 995], [1572, 1016]], 0.95]]) { hatch(p, Y, a, 24, 10); line(p, Y, 7, true); }
  for (const [p, a] of [[[[1455, 450], [1590, 590], [1740, 740], [1920, 858], [1760, 790], [1620, 650]], 0.15], [[[1160, 1308], [1500, 1268], [1700, 1212], [1860, 1166], [1720, 1160], [1450, 1210]], -0.75]]) { hatch(p, W, a, 24, 10); line(p, W, 6, true); }
  const arrow = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, f); g.strokeStyle = g.fillStyle = W; g.lineWidth = 13; g.beginPath(); g.moveTo(75, 0); g.quadraticCurveTo(-10, -8, -45, 18); g.stroke(); go([[-88, 32], [-28, -8], [-36, 46]], true); g.fill(); g.restore(); };
  arrow(1160, 408, 0, 1); arrow(835, 1040, -2.2, 1); arrow(1520, 925, 1.75, 1);
  const word = (t, pts, a) => [...t].forEach((c, i) => { g.save(); g.translate(...pts[i]); g.rotate(a); g.fillStyle = W; g.font = '900 86px "Noto Sans TC","PingFang TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 0, 0); g.restore(); });
  word('往校區', [[1350, 115], [1350, 222], [1348, 335]], 0); word('往柴山', [[515, 1145], [553, 1035], [595, 920]], 3.4); word('往市區', [[1800, 1090], [1685, 1092], [1572, 1096]], Math.PI / 2);
  for (const p of [[[1105, 152], [1040, 205], [1068, 230]], [[742, 1308], [664, 1374], [757, 1334]], [[1770, 882], [1860, 922], [1768, 910]]]) line(p, W, 8, true);
  for (const [x, y, a] of [[990, 298, 0.55], [845, 1275, 1.45], [1680, 842, -0.72]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = W; for (let k = -2; k < 2.5; k++) for (const o of [-14, 14]) g.fillRect(k * 32 - 11, o - 7, 22, 13); g.restore(); }
  line([[1130, -10], [985, 180], [860, 335], [730, 515], [605, 700], [525, 850], [478, 970], [445, 1130], [428, 1460]], '#d4546a', 7); line([[1405, -10], [1410, 180], [1438, 330], [1497, 475], [1605, 595], [1755, 738], [1900, 852]], '#c83a4a', 7); line([[720, 1440], [850, 1364], [950, 1329], [1200, 1299], [1500, 1264], [1700, 1209], [1866, 1160]], '#c83a4a', 7);
}
for (const p of LAND.patches) {
  if (p.kind === 'disc') { const g = new THREE.Group(); scene.add(g); for (let i = 0; i < p.steps; i++) tube(p.r - i * p.run, p.r - i * p.run, 1.2, 40, i % 2 ? '#c4beb3' : '#b3ada2', p.c[0], p.y0 + p.rise * (i + 1) - 0.6, p.c[1], g); bake(g); continue; }
  if (p.kind === 'plate') { // 架高的路面，外圍補擋土牆
    const S = 0.75, geo = new THREE.ShapeGeometry(shapeOf(p.poly)).rotateX(-Math.PI / 2), a = geo.attributes.position, uv = []; for (let i = 0; i < a.count; i++) uv.push(((a.getZ(i) - p.origin[1]) / p.scale + 1140) / 2600, 1 - ((806 - (a.getX(i) - p.origin[0]) / p.scale) + 50) / 1550);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const t = canvasTex(2600 * S, 1550 * S, c => { c.translate(0, 50 * S); ringPaint(c, S); }); t.anisotropy = 8; const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map: t})); m.position.y = p.y; m.receiveShadow = true; scene.add(m);
    const g = new THREE.Group(); scene.add(g); loft([...p.poly, p.poly[0]].map(q => [q[0], q[1], p.y]), 0, -7, 0, -0.01, '#a39a8d', g);
    for (let i = 0; i < 32; i++) { const k = i * Math.PI / 16; tube(0.05, 0.06, 0.5, 5, '#f0a93a', p.origin[0] + Math.cos(k) * 7.6, p.y + 0.25, p.origin[1] + Math.sin(k) * 7.6, g); } bake(g); continue;
  }
  const g = new THREE.Group(); scene.add(g); const at = (t, u) => [p.a[0][0] + p.n[0] * t + p.d[0] * u, p.a[0][1] + p.n[1] * t + p.d[1] * u], L = t => p.u0 * t / p.len, R = t => p.w + (p.u1 - p.w) * t / p.len, rot = Math.atan2(p.n[0], p.n[1]);
  if (p.paint) { // 彩繪樓梯：白踏面，立面連起來是一幅海（自己畫的圖案）
    const t = canvasTex(1024, 512, c => { const G = c.createLinearGradient(0, 512, 0, 0); G.addColorStop(0, '#0e2f6e'); G.addColorStop(0.35, '#1c62ad'); G.addColorStop(0.7, '#4fb0d6'); G.addColorStop(1, '#c9eef2'); c.fillStyle = G; c.fillRect(0, 0, 1024, 512); c.lineCap = 'round';
      for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? '#ffffffaa' : '#9fdcf0aa'; c.lineWidth = 9 + i % 3 * 5; c.beginPath(); const y = 40 + i * 54; c.moveTo(-20, y); for (let x = 0; x < 1100; x += 180) c.bezierCurveTo(x + 50, y - 46, x + 110, y + 46, x + 180, y + (i % 2 ? 8 : -8)); c.stroke(); }
      const fish = (x, y, s, col, d = 1) => { c.save(); c.translate(x, y); c.scale(s * d, s); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 34, 17, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-26, 0); c.lineTo(-56, -20); c.lineTo(-50, 0); c.lineTo(-56, 20); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(18, -4, 5, 0, 7); c.fill(); c.restore(); };
      c.save(); c.translate(330, 300); c.fillStyle = '#f4fbff'; c.beginPath(); c.moveTo(-190, 0); c.bezierCurveTo(-120, -120, 90, -120, 170, -10); c.bezierCurveTo(200, 10, 250, -10, 262, -62); c.bezierCurveTo(300, -40, 330, -50, 340, -74); c.bezierCurveTo(345, 0, 270, 50, 190, 60); c.bezierCurveTo(60, 110, -150, 90, -190, 0); c.fill(); c.fillStyle = '#12408a'; c.beginPath(); c.arc(-120, -8, 9, 0, 7); c.fill(); c.strokeStyle = '#7fbfe0'; c.lineWidth = 7; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-150 + i * 18, 34 + i * 9); c.quadraticCurveTo(-40, 74 + i * 5, 60, 48 + i * 7); c.stroke(); } c.restore();
      for (const [x, y, s, k, d] of [[760, 170, 1.1, '#f2b84b', 1], [850, 220, 0.9, '#f2b84b', 1], [720, 240, 0.8, '#ef7f6a', 1], [900, 400, 1.3, '#ffffff', -1], [650, 430, 0.9, '#9fe0e6', -1], [120, 130, 0.9, '#ef7f6a', 1], [210, 90, 0.7, '#f2b84b', 1]]) fish(x, y, s, k, d);
      c.save(); c.translate(830, 320); c.fillStyle = '#3d9a86'; c.beginPath(); c.ellipse(0, 0, 60, 44, 0, 0, 7); c.fill(); for (const [x, y, r] of [[66, -4, 18], [38, -46, 16], [38, 46, 16], [-46, -36, 13], [-46, 36, 13]]) { c.beginPath(); c.ellipse(x, y, r * 1.3, r * 0.8, y / 50, 0, 7); c.fill(); } c.strokeStyle = '#d8f3e6'; c.lineWidth = 5; c.beginPath(); c.moveTo(-40, 0); c.lineTo(40, 0); c.moveTo(-16, -36); c.lineTo(-16, 36); c.moveTo(18, -36); c.lineTo(18, 36); c.stroke(); c.restore();
      c.fillStyle = '#ffffffcc'; for (let i = 0; i < 46; i++) { c.beginPath(); c.arc(i * 97 % 1024, i * 61 % 512, 3 + i % 4 * 2, 0, 7); c.fill(); } }); t.anisotropy = 8;
    const P = [], U = [], n = p.steps; p.marks.forEach(([t0, , y], i) => { const a = at(t0 - 0.012, L(t0)), b = at(t0 - 0.012, R(t0)), l = y - (p.y1 - p.y0) / n, v0 = i / n, v1 = (i + 1) / n; for (const [q, h, u, v] of [[a, l, 0, v0], [b, l, 1, v0], [b, y, 1, v1], [a, l, 0, v0], [b, y, 1, v1], [a, y, 0, v1]]) { P.push(q[0], h, q[1]); U.push(u, v); } });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.computeVertexNormals(); scene.add(new THREE.Mesh(o, new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide, color: '#e6e6e6'})));
    p.marks.forEach(([t0, t1, y]) => { const c = at((t0 + t1) / 2, p.w / 2); box(p.w, y - p.y0 + 2.4, t1 - t0 + 0.02, '#eef2f2', c[0], (y + p.y0) / 2 - 1.2, c[1], g).rotation.y = rot; });
    for (const u of [0.35, p.w / 2, p.w - 0.35]) { const M = p.marks.filter((_, i) => i % 3 === 0 || i === n - 1).map(([t0, t1, y]) => { const q = at((t0 + t1) / 2, u); return [q[0], q[1], y, 0]; }); for (const h of [0.5, 0.9]) loft(M, -0.025, h, 0.025, h + 0.05, '#cdd3d4', g); M.forEach(q => tube(0.025, 0.025, 0.9, 5, '#cdd3d4', q[0], q[2] + 0.45, q[1], g)); }
    for (const u of [-3.4, 0, 3.4]) { const q = at(p.len + 0.12, p.w / 2 + u); box(2.8, 2.9, 0.14, '#2f4652', q[0], p.y1 + 1.45, q[1], g).rotation.y = rot; const k = at(p.len + 0.03, p.w / 2 + u); box(0.08, 2.9, 0.1, '#dfe3e4', k[0], p.y1 + 1.45, k[1], g).rotation.y = rot; box(3, 0.14, 0.2, '#dfe3e4', k[0], p.y1 + 2.95, k[1], g).rotation.y = rot; }
    { const q = at(p.len - 0.5, p.w / 2); box(p.w, 0.22, 1.5, '#d9d5ca', q[0], p.y1 + 3.35, q[1], g).rotation.y = rot; const s = at(p.len - 1.3, p.w / 2); goldWord(scene, '綜合大樓', 5.6, 1.4, 190, s[0], p.y1 + 4.25, s[1], '#fdf6e4').rotation.y = rot + Math.PI; }
  } else if (p.kind === 'stairs') p.marks.forEach(([t0, t1, y, edge], i) => { // 每一階；每段起點和平台有黃色止滑條
    const a = L(t0), b = R(t0), c = at((t0 + t1) / 2, (a + b) / 2); box(b - a, y - p.y0 + 2.4, t1 - t0 + 0.02, i % 2 ? '#a9a59c' : '#9b978e', c[0], (y + p.y0) / 2 - 1.2, c[1], g).rotation.y = rot;
    const e = at(t0 + 0.09, (a + b) / 2); box(b - a - 0.1, 0.03, edge ? 0.14 : 0.05, edge ? '#e8d23c' : '#d6d2c6', e[0], y + 0.012, e[1], g).rotation.y = rot;
  });
  else { // 坡道與白色扶手
    const n = 6, line = u => Array.from({length: n + 1}, (_, i) => { const q = at(p.len * i / n, u); return [q[0], q[1], p.y0 + (p.y1 - p.y0) * i / n, 0]; });
    const mid = line(p.w / 2), h = p.w / 2; loft(mid, -h, 0.02, h, 0.02, '#b9b4a8', g); for (const s of [-1, 1]) { loft(mid, s * h, -1.6, s * h, 0.12, BRICK, g); for (const y of [0.5, 0.92]) loft(mid, s * h, y, s * h, y + 0.06, '#f4f2ea', g); for (const q of line(s < 0 ? 0 : p.w)) tube(0.03, 0.03, 0.95, 5, '#f4f2ea', q[0], q[2] + 0.47, q[1], g); }
    loft(mid, -h, 0.02, h, 0.02, '#b9b4a8', g);
  }
  bake(g);
}
cover([[-63, 374], [-46, 374], [-46.5, 424], [-60, 424]], '#e6cfa2', 0.03); // 會館前的沙灘
for (const t of LAND.terraces ?? []) { // 地板：往內縮一點點，才不會被旁邊的路面拉高
  cover(t.floor, t.f || t.road ? '#5d5560' : '#b5ada0', 0.01); }
for (const t of LAND.terraces ?? []) {
  const g = new THREE.Group(), E = [...t.poly, t.poly[0]], inT = (x, z) => LAND.terraces.some(q => q !== t && pip(q.poly, x, z)), P = [], own = (x, z) => t.f ? t.f(x, z) : t.y; scene.add(g);
  for (let i = 1; i < E.length; i++) { const [a, b] = E[i - 1], [c, d] = E[i], l = Math.hypot(c - a, d - b); if (l < 0.1) continue; let nx = (d - b) / l, nz = -(c - a) / l; if (pip(t.poly, (a + c) / 2 + nx * 0.05, (b + d) / 2 + nz * 0.05)) { nx = -nx; nz = -nz; } const n = Math.max(1, Math.round(l / 1.5));
    for (let k = 0; k < n; k++) { const p = [a + (c - a) * k / n, b + (d - b) * k / n], q = [a + (c - a) * (k + 1) / n, b + (d - b) * (k + 1) / n]; if (inT((p[0] + q[0]) / 2 + nx * 0.3, (p[1] + q[1]) / 2 + nz * 0.3)) continue; const Y = [p, q].map(v => [own(...v), slope(...v)]), lo = Y.map(v => Math.min(...v) - 0.25), hi = Y.map(v => Math.max(...v) - 0.005); P.push(p[0], lo[0], p[1], q[0], lo[1], q[1], q[0], hi[1], q[1], p[0], lo[0], p[1], q[0], hi[1], q[1], p[0], hi[0], p[1], p[0], lo[0], p[1], q[0], hi[1], q[1], q[0], lo[1], q[1], p[0], lo[0], p[1], p[0], hi[0], p[1], q[0], hi[1], q[1]); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.computeVertexNormals(); mesh(o, '#a39d91', 0, 0, 0, g); bake(g); }
(MAP.terraceWalls ?? []).forEach((w, k_) => { const side = k_ === 1; // 0：山側卵石牆；1：右側人行道的黑欄杆
  const P = []; w.forEach((p, i) => { const q = w[i + 1]; if (!q) return P.push(p); const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5)); for (let k = 0; k < n; k++) P.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  const lowest = (x, z) => { let y = 1e9; for (let a = 0; a < 6.2; a += 0.52) y = Math.min(y, terrace(x + Math.cos(a) * 0.25, z + Math.sin(a) * 0.25) ?? 1e9); return y; }, g = new THREE.Group(); scene.add(g);
  const L = P.map(([x, z]) => { const y = lowest(x, z), top = slope(x, z); return [x, z, y, Math.max(0.15, top - y + 0.12)]; });
  for (const e of [-0.14, 0.14]) loft(L, e, -3, e, 'top', side ? '#a9a297' : '#857f73', g); loft(L, -0.2, 'top', 0.2, 'top', '#d6d0c4', g);
  const R = L.map(q => [q[0], q[1], q[2] + q[3], 0]); for (const h of [0.45, 0.95]) loft(R, 0, h, 0, h + 0.07, side ? '#26282b' : '#4b4f4c', g); R.forEach((q, i) => i % 2 || tube(0.04, 0.04, 1, 5, side ? '#26282b' : '#4b4f4c', q[0], q[2] + 0.5, q[1], g));
  for (let i = 1; i < L.length; i += 3) { const q = L[i]; if (q[3] > 1.6) tube(0.05, 0.05, 0.42, 6, '#5f5a52', q[0], q[2] + 0.7, q[1], g).rotation.x = Math.PI / 2; } bake(g); // 洩水孔
  MAP.walls.push({kind: 'lot', top: 1.1, points: P, box: boxOf(P)});
});
const leafy = ['#3f6b34', '#4a7a3b', '#35602f', '#557f3e'];
const cobbles = {};
const cobble = tint => cobbles[tint] ??= (() => { // 嵌卵石的擋土牆
  const t = canvasTex(256, 256, c => { c.fillStyle = tint; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = (i + (j % 2) / 2 + 0.25) * 28.4 + rand(-3, 3), y = (j + 0.5) * 28.4 + rand(-3, 3), a = rand(6, 10), b = rand(5, 8); for (const ox of [0, -256]) { c.fillStyle = '#00000055'; c.beginPath(); c.ellipse(x + ox + 1.5, y + 3, a + 1, b + 1, 0, 0, 7); c.fill(); c.fillStyle = pick(['#8a8478', '#9b9588', '#7a756b', '#a8a294']); c.beginPath(); c.ellipse(x + ox, y, a, b, 0, 0, 7); c.fill(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide}); })();
const vine = ['#3f6b34', '#4a7a3b', '#5d8a3f', '#6f9a48'];
function blob(r, c, x, y, z, sy = 1) { const m = mesh(new THREE.IcosahedronGeometry(r, 0), c, x, y, z, tile(x, z)); m.rotation.set(rand(0, 6), rand(0, 6), 0); m.scale.y = sy; return m; }
if (MAP.lane) { // 全家前往圖資後門的下坡車道：照使用者拍的影片
  const {o, u, s0, s1, y: Y} = MAP.lane, at = (s, k) => [o[0] + u[0] * s - u[1] * k, o[1] + u[1] * s + u[0] * k], rot = Math.atan2(u[0], u[1]), g = new THREE.Group(), n = 12, W = '#a7a49b', S = (s, k, len, wid, c, y) => { const q = at(s, k); strip(q[0], q[1], rot, len, wid, c, y); }; scene.add(g);
  for (let i = 0; i < n; i++) S(s0 + (s1 - s0) * (i + 0.5) / n, 3.4, (s1 - s0) / n + 0.02, 1.7, W, 0.06);
  for (let s = s0 + 1; s < s1 - 0.4; s += 0.85) S(s, 3.45, 0.07, 1.4, '#dfe2e2', 0.085); // 防滑條
  const curb = Array.from({length: 13}, (_, i) => { const q = at(s0 + (s1 - s0) * i / 12, 2.45); return [q[0], q[1], high(q[0], q[1]), 0]; }); for (const e of [-0.1, 0.1]) loft(curb, e, 0, e, 0.17, '#dc9a2e', g); loft(curb, -0.1, 0.17, 0.1, 0.17, '#efb23f', g);
  for (const k of [-0.4, 0, 0.4]) S(s0 + 5 + k, -0.1, 0.18, 4.6, '#e9e7dc', 0.085); S(s1 - 0.3, 0.75, 0.5, 6.3, '#3a393b', 0.09); // 減速線、截水溝
  for (const s of [s0 + 1, (s0 + s1) / 2, s1 - 1]) { const q = at(s, 2.75), h = high(q[0], q[1]); tube(0.07, 0.09, 6, 7, '#7d8489', q[0], h + 3, q[1], g); box(0.2, 0.14, 0.9, '#c9cdcf', q[0], h + 6, q[1], g).rotation.y = rot + 1.57; for (const v of [1.5, 1.8]) tube(0.1, 0.1, 0.14, 7, '#e79a35', q[0], h + v, q[1], g); MAP.walls.push({kind: 'pier', points: [[q[0] - 0.05, q[1]], [q[0] + 0.05, q[1]]], box: [q[0] - 0.05, q[1], q[0] + 0.05, q[1]]}); }
  { const q = at(s0 + 0.2, 3.9), h = high(q[0], q[1]), m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(128, 128, c => { c.fillStyle = '#c8202c'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f7f4ea'; c.beginPath(); c.arc(64, 64, 46, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#1d1d20'; c.lineWidth = 7; for (const x of [42, 88]) { c.beginPath(); c.arc(x, 82, 10, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(42, 80); c.lineTo(62, 74); c.lineTo(80, 74); c.lineTo(84, 50); c.lineTo(76, 46); c.stroke(); c.fillRect(38, 60, 26, 9); c.strokeStyle = '#c8202c'; c.lineWidth = 10; c.beginPath(); c.moveTo(32, 32); c.lineTo(96, 96); c.stroke(); })})); m.position.set(q[0], h + 2.9, q[1]); m.rotation.y = rot + Math.PI; scene.add(m); tube(0.035, 0.035, 3.2, 6, '#b9bfbc', q[0] + u[0] * 0.05, h + 1.6, q[1] + u[1] * 0.05, g);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 1.3), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(80, 260, c => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, 80, 260); c.fillStyle = '#c8202c'; c.font = '900 50px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...'機車禁行'].forEach((k, i) => c.fillText(k, 40, 36 + i * 62)); })})); t.position.set(q[0] - u[0] * 0.03, h + 1.75, q[1] - u[1] * 0.03); t.rotation.y = rot + Math.PI; scene.add(t); }
  { const q = [58.6, 55.3], h = high(...q); tube(0.05, 0.05, 3.1, 7, '#9aa1a3', q[0], h + 1.55, q[1], g); tube(0.3, 0.34, 0.3, 10, '#8d8a84', q[0], h + 0.15, q[1], g); const m = tube(0.62, 0.62, 0.1, 20, '#8fa3ad', q[0], h + 3.3, q[1], g); m.rotation.set(Math.PI / 2, 0, 1.2); for (const [x, z] of [[55.3, 54.2], [56.6, 54.4], [60.1, 54.9]]) { const v = high(x, z); tube(0.06, 0.07, 0.9, 7, '#e8c93c', x, v + 0.45, z, g); tube(0.075, 0.075, 0.12, 7, '#f4f2ea', x, v + 0.65, z, g); } } // 反光鏡、黃色警示柱
  for (let s = s0 + 5; s < s1 + 1; s += 1.5) { const k = -3.4 - Math.max(0, s - 12) * 0.06, q = at(s, k), h = slope(q[0], q[1]); blob(rand(0.7, 1.1), pick(leafy), q[0], h + 0.5, q[1], 0.8); if (s > 11) { const w = at(s, k - 1.3); blob(rand(0.9, 1.5), pick(leafy), w[0], slope(w[0], w[1]) + rand(0.8, 1.5), w[1], 0.9); } } // 山側的樹叢
  cover([[54, 49.5], [66.2, 49.5], [66.7, 52.9], [64.8, 57.5], [60.5, 55.4], [57, 53.7], [54, 53.2]], '#5d5560', 0.052); // 岔路口補柏油
  { const seg = P => { const o = []; P.forEach((p, i) => { const q = P[i + 1]; if (!q) return o.push(p); const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6)); for (let k = 0; k < n; k++) o.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); return o.map(([x, z]) => [x, z, slope(x, z), 0]); }; // 左轉前的人行道：黃緣石、矮花台、黑欄杆
    const C = seg([[30, 53.65], [54, 53.4], [57.5, 54], [61.5, 55.8], at(s0, 2.45)]); for (const e of [-0.1, 0.1]) loft(C, e, 0, e, 0.17, '#dc9a2e', g); loft(C, -0.1, 0.17, 0.1, 0.17, '#efb23f', g);
    const B = seg([[30, 56.7], [54, 56.7], [60, 58.3], at(s0, 4.4)]); for (const e of [-0.16, 0.16]) loft(B, e, -0.8, e, 0.7, '#a5a198', g); loft(B, -0.16, 0.7, 0.16, 0.7, '#bfbbb0', g); MAP.walls.push({kind: 'planter', top: 0.7, points: B.map(q => [q[0], q[1]]), box: boxOf(B)}); const R = B.slice(-8); for (const h of [1.05, 1.5]) loft(R, 0.1, h, 0.1, h + 0.07, '#26282b', g); R.forEach(q => tube(0.04, 0.04, 0.85, 5, '#26282b', q[0], q[2] + 1.1, q[1] + 0.1, g));
    B.slice(0, -6).forEach((q, i) => { if (i % 2 === 0) blob(rand(0.55, 0.8), pick(leafy), q[0], q[2] + 0.55, q[1] + 1, 0.8); }); }
  cover([[52, 45.4], [88, 45.2], [88, 46.4], [52, 46.7]], '#a7a49b', 0.05);
  { const t = canvasTex(128, 128, c => { c.fillStyle = '#7d7b75'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { c.fillStyle = pick(['#a3a19a', '#9b9992', '#aba9a1']); c.fillRect(i % 2 * 64 + 2, (i >> 1) * 64 + 2, 60, 60); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; for (const [a, b, c, d, H = Y] of [[132.5, 67.5, 137.4, 84.1], [74.4, 66.4, 79.2, 80], [137.4, 77, 172, 84], [172, 75.2, 179.6, 87, 21.45]]) { const q = new THREE.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), u = q.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * (c - a) / 1.6, u.getY(i) * (d - b) / 1.6); const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({map: t})); m.position.set((a + c) / 2, H + 0.075, (b + d) / 2); m.receiveShadow = true; scene.add(m); } }
  { // 往管停的路口：綠底白線的行人穿越道、藍色指標、黃欄杆、小巴
    const J = [13.2, 70.5], h = high(...J); for (let i = 0; i < 9; i++) { strip(17.4 + i * 0.62, 80.4, 0, 3.4, 0.64, i % 2 ? '#eef3ec' : '#63bf97', 0.09); } tube(0.06, 0.07, 4, 7, '#8aa6b5', J[0], h + 2, J[1], g); mesh(new THREE.SphereGeometry(0.34, 12, 8), '#f4f6f4', J[0], h + 4.4, J[1], g).scale.set(0.8, 1.3, 0.3);
    [['管停', '海堤'], ['圖資大樓', '行政大樓'], ['體育館', '文學院'], ['路易莎', '海工館']].forEach((r, i) => r.forEach((w, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.4), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(216, 64, c => { c.fillStyle = '#5fb4d8'; c.fillRect(0, 0, 216, 64); c.fillStyle = '#fff'; c.font = '900 40px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 108, 34, 200); })})); m.position.set(J[0] + (k ? 0.78 : -0.78), h + 3.6 - i * 0.48, J[1]); scene.add(m); }));
    const E = [[15.9, 60], [15.9, 71.5], [14.4, 73.8], [10, 73.4]], R = []; E.forEach((p, i) => { const q = E[i + 1]; if (!q) return R.push(p); const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5); for (let k = 0; k < n; k++) R.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); const Q = R.map(([x, z]) => [x, z, high(x, z), 0]); for (const v of [0.5, 1]) loft(Q, 0, v, 0, v + 0.08, '#e0962e', g); Q.forEach(q => tube(0.04, 0.04, 1.05, 5, '#e0962e', q[0], q[2] + 0.52, q[1], g)); MAP.walls.push({kind: 'rail', top: 1, points: R, box: boxOf(R)});
    for (let i = 0; i < 9; i++) blob(rand(0.5, 0.8), pick(['#6f9a3a', '#7faa3f', '#4a7a3b']), 12.4 + rand(-1, 1.6), high(12.5, 60 + i * 1.3) + 0.4, 59.5 + i * 1.3, 0.8);
  }
  const pave = canvasTex(128, 128, c => { c.fillStyle = '#6f6d69'; c.fillRect(0, 0, 128, 128); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 64 + (j % 2) * 32, y = j * 32; c.fillStyle = pick(['#a9a69e', '#b2afa7', '#a19e97']); c.beginPath(); c.moveTo(x + 3, y + 3); c.lineTo(x + 20, y + 6); c.lineTo(x + 42, y); c.lineTo(x + 61, y + 3); c.lineTo(x + 59, y + 16); c.lineTo(x + 63, y + 29); c.lineTo(x + 42, y + 26); c.lineTo(x + 20, y + 32); c.lineTo(x + 3, y + 29); c.lineTo(x + 5, y + 16); c.closePath(); c.fill(); } }); pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.anisotropy = 8;
  const T = LAND.terraces.find(t => !t.f), geo = new THREE.ShapeGeometry(shapeOf(T.poly)).rotateX(-Math.PI / 2), P = geo.attributes.position, uv = []; for (let i = 0; i < P.count; i++) uv.push(P.getX(i) / 1.1, P.getZ(i) / 1.1); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map: pave})); m.position.y = Y + 0.052; m.receiveShadow = true; scene.add(m); // 連鎖磚
  for (const x of [118, 121.4]) { for (const [dx, dz, w, l] of [[0, 0, 3.2, 0.12], [0, 2.4, 3.2, 0.12], [-1.6, 1.2, 0.12, 2.5], [1.6, 1.2, 0.12, 2.5]]) strip(x + dx, 67.0 + dz, 0, l, w, '#3f8fc0', 0.07); for (let i = 0; i < 4; i++) strip(x - 1.1 + i * 0.75, 68.2, 0.6, 2.2, 0.18, '#f4f2ea', 0.068); } // 無障礙車位
  { const q = [87.2, 61], v = Y; box(1.1, 0.8, 0.05, '#e6df2c', q[0], v + 1.5, q[1], g).rotation.y = rot + 1.57; tube(0.03, 0.03, 1.4, 5, '#9aa1a3', q[0], v + 0.7, q[1], g); mesh(new THREE.ConeGeometry(0.2, 0.6, 8), '#e8632c', 88, v + 0.33, 62.4, g); }
  bake(g);
}
if (MAP.lane) { // 電資大樓樓下（照街景）
  const g = new THREE.Group(), line = (x, a, b, n = 12) => Array.from({length: n + 1}, (_, i) => { const z = a + (b - a) * i / n; return [x, z, high(x, z), 0]; }), wd = '#7d4a3e', wd2 = '#94584a'; scene.add(g);
  cover([[184.5, 88.5], [188.4, 88.5], [188.2, 114], [184.3, 114]], wd2, 0.09); for (let z = 88.8; z < 114; z += 0.62) strip(186.3, z, 0, 0.05, 3.8, '#6b3e34', 0.1); // 木棧道
  { const R = line(184.7, 88.6, 113.8, 13); for (const h of [0.12, 1]) loft(R, 0, h, 0, h + 0.12, wd, g); R.forEach((q, i) => { box(0.2, 1.25, 0.2, wd, q[0], q[2] + 0.62, q[1], g); const p = R[i + 1]; if (p) for (const s of [-1, 1]) { const m = box(0.07, 0.09, 2.05, wd, q[0], (q[2] + p[2]) / 2 + 0.58, (q[1] + p[1]) / 2, g); m.rotation.x = s * 0.44; } }); MAP.walls.push({kind: 'rail', top: 1.1, points: R.map(q => [q[0], q[1]]), box: boxOf(R)}); }
  { const B = line(188.2, 90, 113, 8); for (const e of [-0.28, 0.28]) loft(B, e, 0, e, 0.5, wd, g); loft(B, -0.32, 0.5, 0.32, 0.5, wd2, g); MAP.walls.push({kind: 'bed', top: 0.5, points: B.map(q => [q[0], q[1]]), box: boxOf(B)}); }
  for (const [a, b] of [[88, 120.6], [129.5, 176]]) for (let z = a; z < b; z += 1.2) { const y = high(193.75, z); box(0.26, 0.24, 1.2, Math.round(z / 1.2) % 2 ? '#e3b53a' : '#26262a', 193.75, y + 0.1, z, tile(194, z)); } // 黃黑相間的緣石
  for (const [a, b] of [[90, 119.4], [130.6, 176]]) { const W = line(196.12, a, b, 14).map(q => [q[0], q[1], 21.4 + Math.max(0, q[1] - 150) * 0.0083, 0]); for (const e of [-0.2, 0.2]) loft(W, e, -1.2, e, 0.42, '#a5a198', g); loft(W, -0.2, 0.42, 0.2, 0.42, '#c0bcb1', g); MAP.walls.push({kind: 'planter', top: 0.5, points: W.map(q => [q[0], q[1]]), box: boxOf(W)}); }
  for (const z of [121, 129]) { const y0 = high(193, z), L = [[193.6, z, y0, 0], [196.3, z, high(197, z), 0]]; for (const e of [-0.18, 0.18]) loft(L, e, -0.5, e, 0.55, '#a5a198', g); loft(L, -0.18, 0.55, 0.18, 0.55, '#c0bcb1', g); MAP.walls.push({kind: 'cheek', top: 0.6, points: L.map(q => [q[0], q[1]]), box: boxOf(L)}); }
  tube(0.05, 0.05, 2.6, 7, '#9aa1a3', 194.4, high(194.4, 120.4) + 1.3, 120.4, g); { const m = tube(0.5, 0.5, 0.09, 20, '#8fa3ad', 194.4, high(194.4, 120.4) + 2.7, 120.4, g); m.rotation.set(Math.PI / 2, 0, 1.2); }
  for (const x of [186.5, 187.6, 188.7]) strip(x, 117.5, 0, 4.6, 0.5, '#f1efe6', 0.09); for (let k = 0; k < 5; k++) strip(201, 122.6 + k * 1.1, 1.57 + (k % 2 ? 0.5 : -0.5), 4.4, 0.12, '#f1d25a', 0.09); // 斑馬線、禁停網線
  for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) strip(213 + i * 3, 114 + k * 6.6, 0, 1.9, 1.9, '#a9826c', 0.062); // 廣場上的磚塊方格
  for (const [a, b] of [[113.6, 118.2], [129.6, 134], [136, 141]]) { for (const [x, z, w, d] of [[210.2, (a + b) / 2, 0.35, b - a], [208.6, (a + b) / 2, 0.35, b - a], [209.4, a, 1.9, 0.35], [209.4, b, 1.9, 0.35]]) box(w, 1.05, d, '#aaa69c', x, high(209.4, (a + b) / 2) + 0.42, z, g); MAP.walls.push({kind: 'planter', top: 1, points: [[209.4, a], [209.4, b]], box: [209.4, a, 209.4, b]}); MAP.walls.push({kind: 'planter', top: 1, points: [[210.1, a], [210.1, b]], box: [210.1, a, 210.1, b]}); }
  { const y = high(241.5, 122.2); box(4.6, 1.4, 4.4, '#a5a198', 242.3, y + 0.1, 122.2, g); for (const [x, z] of [[240.4, 120.4], [244.2, 120.4], [240.4, 124], [244.2, 124]]) box(0.22, 2.4, 0.22, '#8b867b', x, y + 2, z, g); for (let i = 0; i < 6; i++) box(0.16, 0.18, 4.6, '#8b867b', 240.3 + i * 0.8, y + 3.2, 122.2, g); MAP.walls.push({kind: 'planter', top: 2, points: [[240.2, 120.6], [240.2, 123.8], [244.2, 123.8], [244.2, 120.6]], box: [240.2, 120.6, 244.2, 123.8]}); } // 兩座樓梯中間的棚架平台
  cover([[203.2, 109.6], [206.6, 109.6], [206.6, 145.6], [203.2, 145.6]], '#5d5560', 0.05); cover([[179.8, 73.2], [189.4, 73.2], [189.4, 88.3], [179.8, 88.3]], '#5d5560', 0.05); cover([[189.3, 73.2], [195.3, 75.4], [193.5, 80], [189.3, 80]], '#5d5560', 0.049);
  const paint = (t, x, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(128, 512, c => { c.fillStyle = '#eceae2'; c.font = '900 118px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...t].forEach((k, i) => c.fillText(k, 64, 64 + i * 128)); })})); const o = new THREE.Group(); seat(o, x, z, 0, 0.1); m.rotation.x = -Math.PI / 2; o.add(m); scene.add(o); }; paint('理工一道', 191.1, 106, 1.5, 6); paint('理工二道', 201.4, 111, 1.5, 6);
  bake(g);
}
const TABLES = [[98.4, 252.6, 0.3], [98.8, 256, 0.9], [104.6, 256.8, 0.7], [117.4, 252.8, 0.5], [118.3, 256.1, 0.1], [90.2, 253.6, 0.6], [116.6, 247.8, 0.9], [99.4, 247.6, 0.4], [125.2, 254.6, 0.2]];
function bodhi({x, z, size: k}, g) { // 菩提樹：好幾股併在一起的粗樹幹、往外斜伸的大枝、圍著樹幹的木椅
  const y = high(x, z), up = new THREE.Vector3(0, 1, 0), V = (a, b, c) => new THREE.Vector3(x + a * k, y + b * k, z + c * k), arm = (a, b, r0, r1, c) => { const d = new THREE.Vector3().subVectors(b, a), m = tube(r1 * k, r0 * k, d.length(), 7, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, g); m.quaternion.setFromUnitVectors(up, d.normalize()); }, bark = ['#8d7a66', '#7f6c59', '#97846f'], green = ['#6fa03e', '#5d8f38', '#7fb04a', '#4f8233', '#8abb55'];
  tube(0.62 * k, 0.95 * k, 1.3 * k, 9, bark[1], x, y + 0.6 * k, z, g);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + rand(-0.15, 0.15), s = Math.sin(a), c = Math.cos(a), f = rand(2.6, 3.4), m = V(s * 1.15, f, c * 1.15), e = V(s * rand(3, 3.8), rand(5.2, 6.4), c * rand(3, 3.8)), t = V(s * rand(5, 6.2), rand(6.6, 8), c * rand(5, 6.2)); arm(V(s * 0.45, -0.2, c * 0.45), m, 0.42, 0.3, bark[i % 3]); arm(m, e, 0.29, 0.17, bark[i % 3]); arm(e, t, 0.16, 0.06, bark[i % 3]); arm(m, V(s * 1.6, 7.4, c * 1.6), 0.2, 0.08, bark[(i + 1) % 3]);
    for (let q = 0; q < 5; q++) { const w = rand(1.3, 2.2) * k, o = mesh(new THREE.IcosahedronGeometry(w, 0), pick(green), t.x + rand(-2, 2), t.y + rand(-0.9, 1.4), t.z + rand(-2, 2), g); o.scale.y = 0.72; o.rotation.set(0, rand(0, 6), 0); } }
  for (let i = 0; i < 16; i++) { const a = rand(0, 6.3), d = Math.sqrt(Math.random()) * 4.6 * k, w = rand(1.8, 2.7) * k, o = mesh(new THREE.IcosahedronGeometry(w, 0), pick(green), x + Math.sin(a) * d, y + (10 - d * 0.35) * k + rand(-1, 0.8), z + Math.cos(a) * d, g); o.scale.y = 0.75; o.rotation.set(0, rand(0, 6), 0); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const b = box(1.35, 0.1, 0.55, '#6d4a35', x + Math.sin(a) * 1.75, y + 0.5, z + Math.cos(a) * 1.75, g); b.rotation.y = a; box(1.2, 0.45, 0.12, '#4d3426', x + Math.sin(a) * 1.7, y + 0.23, z + Math.cos(a) * 1.7, g).rotation.y = a; box(1.05, 0.5, 0.08, '#6d4a35', x + Math.sin(a) * 1.42, y + 0.8, z + Math.cos(a) * 1.42, g).rotation.y = a; }
  MAP.walls.push({kind: 'trunk', points: [[x - 1.3, z], [x + 1.3, z]], box: [x - 1.3, z, x + 1.3, z]}, {kind: 'trunk', points: [[x, z - 1.3], [x, z + 1.3]], box: [x, z - 1.3, x, z + 1.3]});
}
const nearStairs = (x, z, r) => LAND.patches.some(p => { if (p.kind !== 'stairs') return false; const q = [p.a[0], p.a[1], p.b[1], p.b[0]]; return pip(q, x, z) || toLine([...q, q[0]], x, z) < r; });
function ribbon(L, w, color, up, parent) { // 每 1 公尺、橫向每 0.8 公尺都量一次高度
  const P = []; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b))); for (let k = 0; k < n; k++) P.push([a + (c - a) * k / n, b + (d - b) * k / n]); } P.push(L[L.length - 1]);
  const m = Math.max(1, Math.ceil(w / 0.8)), at = (i, j) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = (j / m - 0.5) * w, x = P[i][0] - (b[1] - a[1]) / l * o, z = P[i][1] + (b[0] - a[0]) / l * o; return [x, high(x, z) + up, z]; }, p = [];
  for (let i = 1; i < P.length; i++) for (let j = 1; j <= m; j++) { const a = at(i - 1, j - 1), b = at(i, j - 1), c = at(i, j), d = at(i - 1, j); p.push(...a, ...c, ...b, ...a, ...d, ...c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); const q = mesh(o, color, 0, 0, 0, parent); q.receiveShadow = true; q.castShadow = false;
}
function roadside(r) { // 沿路邊一整條的東西：擋土牆、樹林、護欄、緣石……
  const P = r.line, n = P.length, nor = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, L = P.map(([x, z]) => [x, z, high(x, z), 0]);
  const solid = kind => MAP.walls.push({kind, top: r.h, points: P.map(q => [...q, 1]), box: boxOf(P)}), g = tile(...P[n >> 1]), seg = f => { for (let i = 1; i < n; i++) { const [a, b] = P[i - 1], [c, d] = P[i]; f((a + c) / 2, (b + d) / 2, Math.atan2(c - a, d - b), Math.hypot(c - a, d - b), i); } };
  if (r.k === 'walk' && r.w > 1) ribbon(L, r.w, r.color, r.w < 2 ? 0.1 : 0.085, g);
  else if (r.k === 'paint' || r.k === 'walk') seg((x, z, rot, l) => strip(x, z, rot, l + (r.w > 1 ? 0.5 : 0.04), r.w, r.color, r.k === 'paint' ? 0.085 : 0.075));
  else if (r.k === 'curb') { loft(L, -0.13, 0, -0.13, 0.2, '#d9a02e', g); loft(L, 0.13, 0, 0.13, 0.2, '#d9a02e', g); loft(L, -0.13, 0.2, 0.13, 0.2, '#edb53c', g); seg((x, z, rot) => { box(0.28, 0.21, 0.05, '#8f7a4a', x, high(x, z) + 0.1, z, tile(x, z)).rotation.y = rot; }); }
  else if (r.k === 'cobble') { // 牆面往山側傾斜
    const p = [], uv = []; let u = 0; const at = i => { const [a, b] = nor(i), s = r.side * r.lean; return [[L[i][0], L[i][2] - 1, L[i][1]], [L[i][0] + a * s, L[i][2] + r.h, L[i][1] + b * s]]; };
    for (let i = 1; i < n; i++) { const [a, d] = at(i - 1), [b, c] = at(i), v = u + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 2.6, h = (r.h + 1) / 2.6; p.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(u, 0, v, 0, v, h, u, 0, v, h, u, h); u = v; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.computeVertexNormals(); mesh(o, cobble(r.tint)); loft(L, r.side * r.lean, r.h, r.side * (r.lean + 0.45), r.h, '#a8a294', g); solid('cobble');
  } else if (r.k === 'forest') for (let i = 0; i < n; i++) for (let k = 0; k < r.rows; k++) { // 山坡樹林，越後面越高
    const [a, b] = nor(i), o = r.side * (k * 2.6 + rand(-0.6, 0.8)), x = L[i][0] + a * o + rand(-0.7, 0.7), z = L[i][1] + b * o + rand(-0.7, 0.7); if (MAP.buildings.some(q => toLine(q.poly, x, z, true) < 3 || pip(q.poly, x, z)) || MAP.roads.some(d => d.drive && toLine(d.points, x, z) < d.width / 2 + 2.8) || nearStairs(x, z, 2.2)) continue;
    const s = rand(1.2, 1.9) * (0.85 + k * 0.2) * r.big, y = high(x, z) + r.lift + k * 0.9; blob(s, pick([...leafy, '#6a8a42', '#5b6b3a']), x, y + s * 0.35, z, 1.15); if (k && (i + k) % 4 === 0) { const h = rand(3.5, 6) * r.big; tube(0.1, 0.18, h, 5, '#6b5744', x, y + h / 2, z, tile(x, z)); for (let q = 0; q < 3; q++) blob(rand(1, 1.7) * r.big, pick(leafy), x + rand(-1.2, 1.2), y + h + rand(-0.6, 0.8), z + rand(-1.2, 1.2)); }
  } else if (r.k === 'hedge') { for (const [x, z, y] of L) for (let k = 0; k < 2; k++) blob(rand(0.8, 1.15), pick(leafy), x + rand(-0.4, 0.4), y + r.h * (k ? 0.75 : 0.3), z + rand(-0.4, 0.4)); solid('hedge'); }
  else if (r.k === 'rail') { for (const y of [0.45, 0.9]) { loft(L, -0.04, y, -0.04, y + 0.1, r.color, g); loft(L, 0.04, y, 0.04, y + 0.1, r.color, g); loft(L, -0.04, y + 0.1, 0.04, y + 0.1, r.color, g); } for (const [x, z, y] of L) box(0.12, 1.1, 0.12, r.color, x, y + 0.5, z, tile(x, z)); solid('rail'); }
  else if (r.k === 'log') { for (const y of [0.35, 0.7, 1.05]) { loft(L, -0.06, r.up + y, -0.06, r.up + y + 0.13, '#b7a68a', g); loft(L, 0.06, r.up + y, 0.06, r.up + y + 0.13, '#b7a68a', g); loft(L, -0.06, r.up + y + 0.13, 0.06, r.up + y + 0.13, '#cbbb9e', g); } for (const [x, z, y] of L) tube(0.09, 0.1, 1.6, 6, '#a8977b', x, y + r.up + 0.55, z, tile(x, z)); }
  else if (r.k === 'teal') { for (const o of [-0.14, 0.14]) loft(L, o, -0.8, o, r.h, '#5fc0ad', g); loft(L, -0.17, r.h, 0.17, r.h, '#7fd3c1', g); solid('teal'); }
  else if (r.k === 'posts') for (const [x, z, y] of L) { const t = tile(x, z); tube(0.05, 0.07, 0.8, 7, '#efa52c', x, y + 0.45, z, t); tube(0.12, 0.13, 0.06, 8, '#d98f22', x, y + 0.08, z, t); for (const h of [0.58, 0.74]) tube(0.064, 0.066, 0.07, 7, '#f7f4ea', x, y + h, z, t); }
  else if (r.k === 'canopy') { // 彎向馬路的鐵架，上面爬滿藤蔓
    const s = -r.side; L.forEach(([x, z, y], i) => { const [a, b] = nor(i), t = tile(x, z), q = o => [x + a * o * s, z + b * o * s]; if (i % 2 === 0) { tube(0.06, 0.07, 2.6, 6, '#c3c7c4', x, y + 1.3, z, t); for (const [o, h, w] of [[0.18, 2.85, 0.35], [0.62, 3.3, 0.95]]) { const c = q(o), m = tube(0.055, 0.055, 0.75, 6, '#c3c7c4', c[0], y + h, c[1], t); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a * s * Math.sin(w), Math.cos(w), b * s * Math.sin(w))); } }
      for (let k = 0; k < (r.bare ? 2 : 9); k++) { const o = r.bare ? rand(-0.9, -0.1) : rand(-0.5, 1.9), c = q(o), e = 1 - k % 3 / 4; blob(rand(0.42, 0.7), pick(['#5d8a3f', '#6f9a48', '#7dab4e', '#4a7a3b']), c[0] - b * rand(-1, 1), y + 3.05 + Math.min(1, Math.max(0, o)) * 0.55 + rand(-0.1, 0.15), c[1] + a * rand(-1, 1), 0.5); } for (let k = 0; k < 2; k++) { const c = q(rand(-1.6, -1.1)); blob(rand(0.5, 0.9), pick(leafy), c[0] + rand(-0.8, 0.8), y + rand(1.6, 3), c[1] + rand(-0.8, 0.8), 1.3); } });
    for (const h of [2, 2.7]) loft(L, 0, h, 0, h + 0.06, '#c3c7c4', g); if (r.bare) for (const [o, h] of [[0.35, 3.2], [0.95, 3.52]]) loft(L, -r.side * o, h, -r.side * o, h + 0.06, '#c3c7c4', g);
  } else if (r.k === 'chevron') L.forEach(([x, z, y], i) => { if (i % 2) return; const w = nor(i), k = Math.sign(w[0] * (MAP_MID[0] - x) + w[1] * (MAP_MID[1] - z)) || 1, rot = Math.atan2(w[0] * k, w[1] * k) + 0.5, m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.75), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(64, 80, c => { c.fillStyle = '#1d1d1f'; c.fillRect(0, 0, 64, 80); c.strokeStyle = '#f5a623'; c.lineWidth = 15; c.beginPath(); c.moveTo(48, 8); c.lineTo(18, 40); c.lineTo(48, 72); c.stroke(); })})); m.position.set(x, y + 1.7, z); m.rotation.y = rot; scene.add(m); tube(0.035, 0.035, 1.4, 5, '#9aa0a0', x, y + 0.9, z, tile(x, z)); });
  else if (r.k === 'wires') { // 電線桿與電線
    let last = null; for (let i = 6; i < n; i += 15) { const [x, z, y] = L[i], [a, b] = nor(i), t = tile(x, z), ends = [-0.8, 0, 0.8].map(o => [x + a * o, y + 9.3, z + b * o]); tube(0.13, 0.2, 10, 7, '#a9a59c', x, y + 4.9, z, t); const m = box(0.1, 0.12, 1.9, '#8b8780', x, y + 9.2, z, t); m.rotation.y = Math.atan2(a, b);
      if (last) ends.forEach((e, k) => { const s = last[k], W = Array.from({length: 7}, (_, j) => { const q = j / 6; return [s[0] + (e[0] - s[0]) * q, s[2] + (e[2] - s[2]) * q, s[1] + (e[1] - s[1]) * q - 1.1 * 4 * q * (1 - q), 0]; }); loft(W, 0, 0, 0, 0.035, '#3a3a3e', t); loft(W, -0.018, 0, 0.018, 0, '#3a3a3e', t); }); last = ends; }
  }
}
function archWall(spans, w, h, foot, spring) { // 開了拱洞的牆：spans 是每個拱的 [左, 右]
  const s = new THREE.Shape(); s.moveTo(0, -foot); for (const [a, b] of spans) { s.lineTo(a, -foot); s.lineTo(a, spring); s.absarc((a + b) / 2, spring, (b - a) / 2, Math.PI, 0, true); s.lineTo(b, -foot); } s.lineTo(w, -foot); s.lineTo(w, h); s.lineTo(0, h); s.closePath();
  return new THREE.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: false, curveSegments: 9});
}
{ const b = MAP.buildings.find(b => b.style === 'tunnel'), a = rad(b.angle), at = (f, s) => [b.x - Math.cos(a) * (b.w / 2 + f) - Math.sin(a) * s, b.z + Math.sin(a) * (b.w / 2 + f) - Math.cos(a) * s]; cover([at(-13, -4.3), at(16, -8), at(16, 8), at(-13, 4.3)], '#9b9489', 0.075); for (let i = 0; i < 13; i++) strip(...at(-8 + i * 1.8, 0), -a + Math.PI * 0 , i < 5 ? 8.6 : 12, 0.85, '#6b6866', 0.08);
  for (const [r, c] of [[13, 6], [19, 9]]) for (let i = 0; i < 16; i++) { const f = t => at(15 - Math.sin(t) * r * 0.75, c - Math.cos(t) * r * 0.9), p = f(i * 0.075 + 0.15), q = f(i * 0.075 + 0.225); strip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[0] - p[0], q[1] - p[1]), Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.05, 0.2, '#79c3d6', 0.085); } }
const RED = '#b3513f';
function blockLetter(t, c, x, G) { // 站在草地上的立體字母
  const bar = (w, h, a, b, r = 0) => { const m = box(w, h, 0.45, c, x + a, 0.2 + b, 0, G); m.rotation.z = r; };
  if (t === 'N') { bar(0.4, 2, -0.55, 1); bar(0.4, 2, 0.55, 1); bar(0.4, 2.1, 0, 1, 0.5); } else if (t === 'U') { bar(0.4, 1.7, -0.55, 1.15); bar(0.4, 1.7, 0.55, 1.15); bar(1.3, 0.42, 0, 0.21); } else if (t === 'Y') { bar(0.4, 1, 0, 0.5); bar(0.4, 1.25, -0.35, 1.45, 0.55); bar(0.4, 1.25, 0.35, 1.45, -0.55); } else { for (const y of [0.2, 1, 1.8]) bar(1.35, 0.4, 0, y); bar(0.4, 0.8, -0.48, 1.4); bar(0.4, 0.8, 0.48, 0.6); }
}
function pavilion(o, g) { // 白色圓亭與銅像
  const y = high(o.x, o.z), G = new THREE.Group(), w = '#efece4', bz = '#5b5a4c'; G.position.set(o.x, y, o.z); g.add(G);
  tube(8.3, 8.3, 1.5, 44, w, 0, 7.6, 0, G); tube(8.5, 8.5, 0.18, 44, '#dcd8ce', 0, 8.4, 0, G); tube(8.4, 8.4, 0.16, 44, '#cfcabf', 0, 6.85, 0, G); tube(5.6, 4.7, 1, 24, '#d9d3c6', 0, 6.3, 0, G);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.26; for (const [r, h, d] of [[5.2, 6.35, 1.5], [6.4, 6.6, 0.9]]) { const m = box(0.5, 0.55, d, '#cfc7b8', Math.sin(a) * r, h, Math.cos(a) * r, G); m.rotation.y = a; } }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.52, x = Math.sin(a) * 5, z = Math.cos(a) * 5; for (const k of [-0.42, 0.42]) box(0.62, 6, 0.8, w, x + Math.cos(a) * k, 3, z - Math.sin(a) * k, G).rotation.y = a; const X = o.x + x, Z = o.z + z; MAP.walls.push({kind: 'pier', points: [[X - 0.3, Z], [X + 0.3, Z]], box: [X - 0.3, Z, X + 0.3, Z]}); }
  box(2.2, 1.5, 2.2, '#8d877c', 0, 0.75, 0, G); box(2.5, 0.2, 2.5, '#a39d91', 0, 1.5, 0, G); // 台座與銅像
  box(1.1, 0.9, 0.9, bz, 0, 2.05, -0.2, G); box(0.95, 1.2, 0.6, bz, 0, 3, -0.3, G); for (const s of [-1, 1]) { box(0.34, 0.36, 1, bz, s * 0.27, 2.55, 0.3, G); box(0.32, 0.95, 0.34, bz, s * 0.27, 2.1, 0.72, G); box(0.26, 0.9, 0.3, bz, s * 0.6, 3.05, -0.15, G); } ball(0.36, bz, 0, 3.95, -0.25, G); MAP.walls.push({kind: 'pier', points: [[o.x - 1, o.z], [o.x + 1, o.z]], box: [o.x - 1, o.z, o.x + 1, o.z]});
}
function goldWord(G, t, w, h, px, x, y, z, c = '#e0b565') { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(1024, Math.round(1024 * h / w), g => { g.fillStyle = c; g.font = `900 ${px}px "Noto Sans TC","PingFang TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 512 * h / w, 1000); })})); m.position.set(x, y, z); G.add(m); return m; }
function frontOf(b, g) { const [[ax, az], [bx, bz]] = b.front, G = new THREE.Group(); G.position.set((ax + bx) / 2 - b.x, 0, (az + bz) / 2 - b.z); G.rotation.y = Math.atan2(-(bz - az), bx - ax); g.add(G); return [G, Math.hypot(bx - ax, bz - az), (w, h, d, c, x, y, z) => box(w, h, d, c, x, y, z, G), (x, z, r = 0.3) => { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position), a = v.x + b.x, c = v.z + b.z; MAP.walls.push({kind: 'pier', points: [[a - r, c], [a + r, c]], box: [a - r, c, a + r, c]}); }]; }
function libraryFront(b, g) { // 圖資大樓：三排窗、磚柱、上面有三個拱的屋頂
  const [G, W, X, pier] = frontOf(b, g), D = 74, br = '#ab4f3b', dk = '#8f3f2f', gl = '#33454f'; X(W + 0.2, 30.4, 5.2, br, 0, 22.6, -2.5); X(W, 0.12, 5, '#cfcac0', 0, 7.35, -2.5); for (let i = 0; i < 9; i++) X(W, 0.03, 0.05, '#a9a59c', 0, 7.27, -0.5 - i * 0.5);
  for (const x of [-W / 2 + 1.1, -6.3, 6.3, W / 2 - 1.1]) { tube(0.85, 0.95, 33, 16, '#bf5f4b', x, 16.5, 0.5, G); pier(x, 0.5); }
  for (let f = 0; f < 8; f++) for (const x of [-12, 0, 12]) { const y = 10.6 + f * 3.02; X(9.4, 3, 0.7, f % 2 ? '#b25542' : '#ad513e', x, y - 0.4, 0.2); for (let k = 0; k < 6; k++) { const a = x + (k - 2.5) * 1.5; X(1.15, 1.35, 0.1, '#6e3226', a, y, 0.53); X(1, 1.1, 0.1, gl, a, y - 0.08, 0.57); X(0.05, 1.1, 0.05, '#1c2024', a, y - 0.08, 0.64); X(1.15, 0.22, 0.08, dk, a, y - 1.05, 0.55); } for (const h of [-1.4, -1.7]) X(9.4, 0.03, 0.05, '#e6b9a5', x, y + h, 0.55); }
  goldWord(G, 'Library and Information Building', 8.6, 0.7, 66, 0, 8.25, 0.62, '#efd48a');
  X(W - 0.4, 7.4, 0.16, '#a64c39', 0, 3.7, -4.6); X(8.6, 6, 0.2, '#1f2428', 0, 3.6, -4.55); for (let i = -5; i <= 5; i++) X(0.08, 6, 0.1, '#7d858a', i * 0.86, 3.6, -4.4); for (const y of [2.9, 4.9]) X(8.6, 0.1, 0.1, '#7d858a', 0, y, -4.4); X(8.6, 0.22, 0.06, '#c9b48a', 0, 1.5, -4.36); for (const s of [-1, 1]) { X(1.3, 7.2, 0.4, '#b85a44', s * 5, 3.7, -4.5); for (const y of [2.2, 5.5]) for (let k = 0; k < 7; k++) { X(1.1, 1.4, 0.14, '#6e3226', s * (7 + k * 1.6), y, -4.5); X(0.95, 1.15, 0.14, y < 3 ? '#8fa9ad' : gl, s * (7 + k * 1.6), y, -4.45); } } // 內縮的一、二樓
  for (const x of [-7.6, -5.2, 5.2, 7.6]) X(0.55, 0.9, 3.4, '#9d978b', x, 0.35, 4.2);
  for (const [w, y, h] of [[W + 1.6, 32.9, 0.8], [W + 3, 36, 5.6]]) X(w, h, D + (w - W), br, 0, y, -D / 2); X(W + 3.4, 0.4, D + 3.4, '#c98a72', 0, 38.9, -D / 2); X(W + 3.1, 0.25, D + 3.1, '#c98a72', 0, 33.4, -D / 2);
  const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(5, 0); s.lineTo(5, 1); s.quadraticCurveTo(0, 2.7, -5, 1); s.closePath(); for (const x of [-11.6, 0, 11.6]) { mesh(new THREE.ShapeGeometry(s, 8), '#5e2a20', x, 34, 1.56, G).scale.set(1.05, 1.08, 1); mesh(new THREE.ShapeGeometry(s, 8), '#2f2523', x, 34.1, 1.6, G); }
  goldWord(G, '圖　書　資　訊　大　樓', 18, 1.4, 64, 0, 37.6, 1.58);
}
function gymFront(b, g) { // 體育館西面：高門廊、兩側矮門廊、水泥柱
  const [G, W, X, pier] = frontOf(b, g), con = '#d3cbb9', br = '#b0583f', dk = '#26282c', base = '#7a2a2a'; X(31, 17, 46, br, 0, 8.5, -24); X(31.4, 0.3, 46.4, con, 0, 17.05, -24); X(36, 12.6, 40, br, 0, 6.3, -24.6); X(36.3, 0.25, 40.3, con, 0, 12.7, -24.6);
  X(26, 6.2, 0.3, '#3a2a28', 0, 3.1, 0.12); for (const s of [-1, 1]) { // 兩側
    for (const x of [9.2, 11.6]) { X(2.2, 1.9, 0.2, dk, s * x, 4.6, 0.35); for (const k of [-0.6, 0, 0.6]) X(0.06, 1.9, 0.06, '#8d9094', s * x + k, 4.6, 0.5); } X(6.6, 0.4, 1.8, con, s * 10.2, 3.3, 0.95); X(7.4, 0.8, 3.6, con, s * 10.2, 6.1, 1.7); X(7, 0.25, 3.3, '#efe9da', s * 10.2, 5.6, 1.6);
    for (const x of [9, 13]) { tube(0.42, 0.42, 5.8, 12, con, s * x, 2.9, 2.9, G); tube(0.45, 0.45, 0.4, 12, base, s * x, 0.2, 2.9, G); pier(s * x, 2.9, 0.1); }
    for (let i = 0; i < 3; i++) { X(0.9, 0.75, 0.6, '#e9e6de', s * 14.4, 1.4 + i * 1, 0.6); mesh(new THREE.CircleGeometry(0.26, 12), '#6d747a', s * 14.4, 1.4 + i, 0.92, G); } X(3.6, 0.35, 0.4, '#eee9dc', s * 11, 0.45, 3.6); }
  X(16.4, 1, 7.4, con, 0, 8.4, 3.6); X(16, 1.5, 7, br, 0, 9.55, 3.4); X(16.4, 0.25, 7.4, con, 0, 10.35, 3.4); X(15.4, 0.2, 6.8, '#efe9da', 0, 7.85, 3.5); for (let i = -3; i <= 3; i++) X(0.16, 0.35, 6.8, con, i * 2.1, 7.7, 3.5); for (let i = 0; i < 4; i++) X(15.4, 0.35, 0.16, con, 0, 7.7, 1 + i * 1.7); // 井字天花板
  for (const x of [-7.2, -2.7, 2.7, 7.2]) { tube(0.55, 0.55, 7.7, 14, con, x, 3.85, 6.3, G); tube(0.58, 0.58, 0.5, 14, base, x, 0.25, 6.3, G); X(0.9, 0.7, 1.4, con, x, 7.7, 6.3); pier(x, 6.3); } for (const x of [-4.4, 4.4]) { tube(0.42, 0.42, 7.7, 12, con, x, 3.85, 1.2, G); tube(0.45, 0.45, 0.4, 12, base, x, 0.2, 1.2, G); pier(x, 1.2, 0.1); }
  X(8, 2.6, 0.2, '#111417', 0, 1.35, 0.35); for (let i = -3; i <= 3; i++) X(0.1, 2.6, 0.1, '#7d858a', i * 1.2, 1.35, 0.5); X(8, 1.4, 0.2, '#17191c', 0, 4.3, 0.35); for (const [x, c] of [[-5.7, '#4b9fae'], [5.5, '#e9c53c'], [7.4, '#3f7fbe']]) { X(1.6, 2.4, 0.1, c, x, 1.5, 0.4); X(1.2, 0.3, 0.05, '#fff6e6', x, 2.2, 0.47); }
  goldWord(G, 'Gymnasium', 4.6, 0.8, 150, 0, 9.55, 6.93, '#ead9a6'); goldWord(G, '體　　　育　　　館', 13, 1.7, 88, 0, 14.9, -0.9, '#ead08a');
  for (const [x, z] of [[-6.6, 12.4], [0, 12.8], [8.6, 12.6]]) { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position), y = high(v.x + b.x, v.z + b.z) - b.base; mesh(new THREE.ConeGeometry(0.2, 0.75, 9), '#ec5a2a', x, y + 0.42, z, G); tube(0.12, 0.15, 0.14, 9, '#f7f4ea', x, y + 0.42, z, G); X(0.42, 0.06, 0.42, '#ec5a2a', x, y + 0.04, z); }
}
function cafeFront(b, g) { // 路易莎咖啡：米色灰泥牆、木窗、灰瓦斜屋頂，前面有玻璃小屋
  const [G, , X] = frontOf(b, g), wall = '#e2dcc3', wood = '#a56c38', gl = '#3f4a4c', tile = '#6e6a66', eave = '#ede7d4';
  const win = (x, y, z, r, w, h) => { const W = new THREE.Group(); W.position.set(x, y, z); W.rotation.y = r; g.add(W); box(w + 0.24, h + 0.24, 0.1, wood, 0, 0, 0.03, W); box(w, h, 0.1, gl, 0, 0, 0.07, W); for (let i = 1; i < Math.round(w / 0.75); i++) box(0.09, h, 0.06, wood, -w / 2 + i * w / Math.round(w / 0.75), 0, 0.12, W); for (const k of [-0.17, 0.17]) box(w, 0.06, 0.06, wood, 0, k * h, 0.12, W); };
  const P = b.poly, porch = q => q[0] > 1; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 5 || porch(p) || porch(q)) continue; let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; if (pip(P, (p[0] + q[0]) / 2 + nx * 0.4, (p[1] + q[1]) / 2 + nz * 0.4)) { nx = -nx; nz = -nz; } const n = Math.floor(l / 3.4); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * t + nx * 0.02 - b.x, z = p[1] + (q[1] - p[1]) * t + nz * 0.02 - b.z, r = Math.atan2(nx, nz); win(x, 1.9, z, r, 2.1, 1.7); win(x, 5.4, z, r, 2.7, 1.3); } }
  for (let k = 0; k < 4; k++) win(0.05 - b.x, 5.6, 116.6 + k * 3.2 - b.z, Math.PI / 2, 2.8, 1.2);
  const hip = (x0, x1, z0, z1, y, h) => { const o = 1, a = x0 - o - b.x, c = x1 + o - b.x, d = z0 - o - b.z, e = z1 + o - b.z, along_ = c - a > e - d, s = Math.min(c - a, e - d) / 2, r0 = along_ ? [a + s, y + h, (d + e) / 2] : [(a + c) / 2, y + h, d + s], r1 = along_ ? [c - s, y + h, (d + e) / 2] : [(a + c) / 2, y + h, e - s], A = [a, y, d], B = [c, y, d], C = [c, y, e], D = [a, y, e], q = along_ ? [A, r0, r1, A, r1, B, B, r1, C, C, r1, r0, C, r0, D, D, r0, A] : [A, r0, B, B, r0, r1, B, r1, C, C, r1, D, D, r1, r0, D, r0, A], m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); m.computeVertexNormals(); mesh(m, tile, 0, 0, 0, g); box(c - a, 0.18, e - d, '#8a5a34', (a + c) / 2, y - 0.08, (d + e) / 2, g); };
  hip(-20.7, 0, 98.9, 108, 7.1, 2.4); hip(-21.6, -0.3, 130.2, 138, 7.1, 2.4); hip(-9.5, 0, 98.9, 138, 7.15, 2.7);
  X(13.4, 4.5, 8.2, wall, -3, 2.25, 4); X(13.8, 0.3, 8.6, eave, -3, 4.6, 4); X(2.6, 2.6, 0.1, gl, 0.6, 1.4, 8.12); for (const k of [-1.3, -0.45, 0.45, 1.3]) X(0.12, 2.6, 0.14, wood, 0.6 + k, 1.4, 8.16); X(2.8, 0.14, 0.14, wood, 0.6, 2.75, 8.16); X(3.6, 0.18, 1.4, '#c2bcb0', 0.6, 0.05, 8.8);
  goldWord(G, '路易莎咖啡', 5.2, 1, 180, -5.6, 1.5, 8.14, '#fbf8ee'); // 只寫店名，不用商標
  X(7.6, 3.6, 5.6, wall, -16, 1.8, 6.4); X(9.2, 0.32, 7.6, eave, -16, 3.75, 6.6); X(6.4, 3, 0.12, gl, -16, 1.6, 9.22); for (let i = 0; i <= 6; i++) X(0.13, 3, 0.16, wood, -19.2 + i * 6.4 / 6, 1.6, 9.28); for (const y of [0.15, 1.2, 2.1, 2.55, 3.1]) X(6.5, 0.12, 0.16, wood, -16, y, 9.28); for (let i = 0; i < 12; i++) X(0.12, 0.9, 0.1, '#efe6d0', -18.9 + i * 0.53, 0.65, 9.3); // 玻璃小屋
  for (const x of [8.5, 11.5]) { X(0.9, 1.7, 0.9, '#cfc7b2', x, 0.8, 10); X(1.1, 0.16, 1.1, '#a39a8d', x, 1.7, 10); } for (let i = 0; i < 7; i++) X(0.05, 1.2, 0.05, '#2b2b2e', 9.1 + i * 0.3, 0.7, 10);
  const R = [[-19.6, 3.8], [-19.6, 9], [-12.4, 9], [-12.4, 3.8]].map(([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position); return [v.x + b.x, v.z + b.z, 3.6]; }); MAP.walls.push({kind: 'kiosk', points: [...R, R[0], R[2], R[1], R[3]], box: boxOf(R)});
}
function tunnelFront(b, g) { // 隧道口：米白色拱門、拱心石、往裡面延伸的隧道
  const G = new THREE.Group(), w = '#e6dfce', w2 = '#d3c9b4', R = 4.5; G.rotation.y = -Math.PI / 2; G.position.set(-b.w / 2, 0, 0); g.add(G); const X = (a, h, d, c, x, y, z) => box(a, h, d, c, x, y, z, G);
  const s = new THREE.Shape(); s.moveTo(-11, -1.5); s.lineTo(-R, -1.5); s.lineTo(-R, 1.2); s.absarc(0, 1.2, R, Math.PI, 0, true); s.lineTo(R, -1.5); s.lineTo(11, -1.5); s.lineTo(11, 9.2); s.lineTo(-11, 9.2); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, {depth: 0.8, bevelEnabled: false, curveSegments: 20}), w, 0, 0, -0.8, G);
  for (const [y, h, d] of [[7.1, 0.45, 0.5], [9.3, 0.5, 0.7]]) X(22.4, h, d, w2, 0, y, 0.15); for (const x of [-7.4, 7.4]) X(1.4, 7, 0.35, w2, x, 3.4, 0.12); X(4.6, 1.1, 0.12, '#2d3b36', 0, 8.2, 0.08); goldWord(G, '道　隧　灣　子　西', 4.4, 0.95, 150, 0, 8.2, 0.16, '#d79a4a');
  for (let i = 0; i < 17; i++) { if (i === 8) continue; const a = (i + 0.5) / 17 * Math.PI, m = X(0.75, 1, 0.22, '#efe9da', Math.cos(a) * (R + 0.62), 1.2 + Math.sin(a) * (R + 0.62), 0.08); m.rotation.z = a - Math.PI / 2; } const key = X(1, 1.5, 0.6, '#efe9da', 0, R + 2, 0.2); key.rotation.z = 0; ball(0.3, w2, 0, R + 1.9, 0.6, G);
  const ring = new THREE.TorusGeometry(R + 1.35, 0.13, 5, 30, Math.PI); mesh(ring, w2, 0, 1.2, 0.05, G);
  const n = 20, L = 13, p = []; for (let i = -1; i <= n; i++) { const q = k => k < 0 ? [-R, -1.5] : k > n ? [R, -1.5] : [-Math.cos(k / n * Math.PI) * R, 1.2 + Math.sin(k / n * Math.PI) * R], [a, c] = q(i), [d, e] = q(i + 1); for (let j = 0; j < 4; j++) { const z0 = -0.6 - j * L / 4, z1 = z0 - L / 4; p.push([a, c, z0, a, c, z1, d, e, z1, a, c, z0, d, e, z1, d, e, z0].concat([j])); } }
  ['#cfc6b2', '#8d8678', '#524d46', '#2a2724'].forEach((c, j) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p.filter(q => q[18] === j).flatMap(q => q.slice(0, 18)), 3)); o.computeVertexNormals(); mesh(o, new THREE.MeshLambertMaterial({color: c, side: THREE.DoubleSide, flatShading: true}), 0, 0, 0, G); });
  mesh(new THREE.PlaneGeometry(2 * R, 8), new THREE.MeshBasicMaterial({color: '#0d0b0c'}), 0, 2.6, -L - 0.5, G); for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.17 / (1 + i * 0.35), 6, 5), new THREE.MeshBasicMaterial({color: '#ffe3a0'}), 0.1 * i, i < 4 ? 5.4 : 5.2 - (i - 3) * 0.55, i < 4 ? -2 - i * 3 : -L - 0.35, G); mesh(new THREE.PlaneGeometry(0.5, 0.8), new THREE.MeshBasicMaterial({color: '#cfe3e6'}), 1.1, 1.3, -L - 0.4, G);
  for (const x of [-R + 0.5, R - 0.5]) X(0.9, 0.7, L, '#a29c92', x, 0.2, -L / 2 - 0.4); X(1.7, 2, 0.9, '#d9cfb5', -3.5, 1, 0.9); for (let i = 0; i < 9; i++) X(3, 0.13, 0.1, '#b89b78', -6, 0.2 + i * 0.2, 1.7); X(1.5, 0.9, 0.06, '#f4f2ea', -7, 1.4, 1.8);
  const poster = (x, z, r, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.8), new THREE.MeshLambertMaterial({side: THREE.DoubleSide, map: canvasTex(128, 190, f)})); m.position.set(x, 1.45, z); m.rotation.set(-0.1, r, 0, 'YXZ'); G.add(m); };
  poster(-8.6, 3, 0.15, c => { c.fillStyle = '#f6f3ea'; c.fillRect(0, 0, 128, 190); for (const [a, x, y, w2, h] of [['#f2a93b', 26, 70, 78, 60], ['#2f7fae', 14, 116, 100, 38], ['#d8452f', 46, 86, 40, 34], ['#7fb35a', 14, 22, 24, 30]]) { c.fillStyle = a; c.fillRect(x, y, w2, h); } }); poster(6.2, 2, -0.12, c => { c.fillStyle = '#f8f7f2'; c.fillRect(0, 0, 128, 190); c.fillStyle = '#9a9a9a'; for (let i = 0; i < 16; i++) c.fillRect(i % 2 ? 70 : 12, 24 + (i >> 1) * 17, 44, 4); c.fillStyle = '#d8452f'; c.fillRect(50, 10, 28, 6); });
  X(14.5, 0.6, 1.4, '#6d5f56', 12.5, 0.2, 2.4).rotation.y = -0.6; for (const s of [-1, 1]) X(0.5, 5.4, 0.4, '#eadfca', s * 9.4, 8.3, 3.2).rotation.z = s * 0.7; X(0.8, 0.5, 0.3, '#6d747a', 0, 9.8, 0.4);
  for (let i = 0; i < 70; i++) { const x = rand(-12, 12), z = rand(-13, -0.8), y = 9.6 - z * 0.35; if (i % 3) ball(rand(1, 1.9), pick([...leafy, '#5b6b3a']), x, y + rand(-0.4, 1), z, G); else { const h = rand(5, 9); tube(0.06, 0.13, h, 5, '#a8765a', x, y + h / 2 - 1, z, G).rotation.z = rand(-0.12, 0.12); ball(rand(1.1, 1.8), pick(leafy), x, y + h - 1, z, G); } }
  X(22, 0.6, 14, '#5f7a3e', 0, 9.2, -7.6);  for (const x of [-10.9, 10.9]) X(0.3, 10.4, 14, w2, x, 4.2, -7.6);
}
function litGate(o, g) { // 文學院：拱廊、階梯兩側和左翼的拱
  const at = (a, k) => [o.o[0] + o.u[0] * a + o.n[0] * k, o.o[1] + o.u[1] * a + o.n[1] * k], rot = Math.atan2(o.n[0], o.n[1]), Y = land(...at(48, -14)), W = o.a1 - o.a0, G = new THREE.Group(), c0 = at(o.a0, 0); G.position.set(c0[0], Y, c0[1]); G.rotation.y = rot; g.add(G);
  const block = (a, k) => { const q = at(a, k); MAP.walls.push({kind: 'pier', points: [[q[0] - 0.05, q[1]], [q[0] + 0.05, q[1]]], box: [q[0] - 0.05, q[1], q[0] + 0.05, q[1]]}); };
  const sp = [[0.9, 5.2], [6.1, 11.9], [12.8, 17.1]]; for (const z of [-0.7, -5.4]) mesh(archWall(sp, W, z > -1 ? 10.2 : 9.2, 5, 3.4), z > -1 ? RED : '#e3d3b4', 0, 0, z, G); box(W, 0.3, 5.4, '#ded6c8', W / 2, 9, -2.8, G); box(W, 0.35, 0.8, '#c9b9a4', W / 2, 10.3, -0.4, G);
  for (let i = 0; i < 5; i++) { box(W / 5 - 1, 0.12, 0.72, '#efe6d6', W / 10 + i * W / 5, 9.75, -0.41, G); const d = box(0.55, 0.55, 0.08, '#8f8a80', 0.2 + i * (W - 0.4) / 4, 7.4, -0.08, G); d.rotation.z = Math.PI / 4; }
  for (const x of [0.45, 5.65, 12.35, W - 0.45]) for (const k of [-0.4, -5.1]) block(o.a0 + x, k);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshBasicMaterial({map: canvasTex(384, 132, c => { c.fillStyle = '#4c5553'; c.fillRect(0, 0, 384, 132); c.fillStyle = '#f1e9d8'; c.font = '900 92px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('文學院', 192, 72); })})); sg.position.set(9, 8, 0.02); G.add(sg);
  // 左翼的一排拱
  const n = 6, w = 36, gw = new THREE.Group(), c1 = at(2.6, 2.4); gw.position.set(c1[0], Y, c1[1]); gw.rotation.y = rot; g.add(gw); mesh(archWall(Array.from({length: n}, (_, i) => [i * w / n + 0.6, (i + 1) * w / n - 0.6]), w, 4.6, 7, 0.9), RED, 0, 0, -0.6, gw); box(w, 0.3, 2.5, '#c9b9a4', w / 2, 4.7, -1.2, gw); for (let i = 0; i <= n; i++) block(2.6 + i * w / n, 2.1);
  // 階梯兩側的清水模牆與不鏽鋼扶手
  const line = (a, off) => Array.from({length: 13}, (_, i) => { const k = 10.4 - i * (a > 50 ? 0.82 : 0.82), q = at(a, k), r = at(a + off, Math.min(9.9, k)); return [q[0], q[1], high(...r), 0]; });
  for (const [a, off] of [[40.1, 0.6], [56.8, -0.6]]) { const L = line(a, off); for (const e of [-0.2, 0.2]) loft(L, e, -5, e, 0.55, '#a29c92', g); loft(L, -0.2, 0.55, 0.2, 0.55, '#c4beb3', g); for (const h of [0.85, 1.15, 1.45]) loft(L, 0, h, 0, h + 0.05, '#dfe3e4', g); L.forEach((q, i) => i % 2 || tube(0.03, 0.03, 1, 5, '#dfe3e4', q[0], q[2] + 1, q[1], g)); MAP.walls.push({kind: 'cheek', points: L.map(q => [q[0], q[1]]), box: boxOf(L)}); }
  for (const a of [45.7, 51.1]) { const L = line(a, 0); for (const h of [0.55, 0.95]) { loft(L, -0.025, h, 0.025, h, '#eef1f1', g); loft(L, 0, h - 0.05, 0, h, '#dfe3e4', g); } L.forEach((q, i) => i % 3 || tube(0.03, 0.03, 0.95, 5, '#dfe3e4', q[0], q[2] + 0.47, q[1], g)); }
}
const MAP_MID = [206, 40]; // 大彎道的內側
for (const sc of MAP.scenes) {
  const g = new THREE.Group(); scene.add(g);
  for (const p of sc.planters) { // 紅磚花台：牆頂水平，裡面填土
    const top = Math.max(...p.line.map(q => high(...q))) * 0.4 + Math.min(...p.line.map(q => high(...q))) * 0.6 + p.height, dense = []; p.line.forEach((q, i) => { const n = p.line[i + 1]; if (!n) return dense.push(q); for (let k = 0; k < 4; k++) dense.push([q[0] + (n[0] - q[0]) * k / 4, q[1] + (n[1] - q[1]) * k / 4]); });
    const flat = !p.follow && (!p.hedge || p.line.length > 2), L = dense.map(([x, z]) => { const y = high(x, z); return [x, z, y, flat ? Math.max(0.5, top - y) : p.height]; }); loft(L, -0.18, -1.5, -0.18, 'top', BRICK, g); loft(L, 0.18, -1.5, 0.18, 'top', BRICK, g); loft(L, -0.24, 'top', 0.24, 'top', CAP, g);
    MAP.walls.push({kind: 'brick', points: p.line.map(q => [...q, 1]), box: boxOf(p.line)});
    if (p.soil) plate(p.soil, '#6d7f43', top - 0.25, g);
    if (p.hedge) for (const [x, z, y, h] of L) for (let k = 0; k < 2; k++) ball(rand(0.35, 0.6), pick([...leafy, '#7f9a4a']), x + rand(-0.2, 0.9) * (x > 30 ? 1 : 0.5), y + h + 0.12, z + rand(-0.5, 0.5), g);
    if (p.soil) { sc.soil = top - 0.25; for (const [x, z] of dense) for (let k = 0; k < 2; k++) ball(rand(0.4, 0.7), pick(leafy), x + rand(0.4, 1.3), top + 0.1, z - rand(0.3, 1.2), g); }
  }
  for (const p of sc.paves ?? []) cover(p, '#a8a39a', 0.05);
  for (const r of sc.runs ?? []) roadside(r);
  for (const r of sc.rails ?? []) { // 護欄
    const L = r.map(([x, z]) => [x, z, LAND.patches.find(p => p.kind === 'plate').y, 0]); for (const y of [0.45, 0.85]) loft(L, 0, y, 0, y + 0.14, '#e9ecea', g); loft(L, 0, 0, 0, 0.2, '#8d9a94', g); L.forEach(q => tube(0.05, 0.05, 1, 5, '#c9ccc8', q[0], q[2] + 0.5, q[1], g)); MAP.walls.push({kind: 'rail', points: r.map(q => [...q, 1]), box: boxOf(r)});
  }
  for (const o of sc.props) {
    if (o.type === 'gate') { litGate(o, g); continue; }
    if (o.type === 'bikes') { // 公共自行車站
      const gap = o.plain ? 0.62 : 1.15, n = Math.floor((o.z1 - o.z0) / gap), pave = '#dfe3e4'; for (let i = 0; i < n; i++) { const z = o.z0 + i * gap, y = high(o.x, z), G = new THREE.Group(); G.position.set(o.x, y, z); g.add(G); const fr = o.plain ? pick(['#2f5fa8', '#b8323a', '#2c2f33', '#3f8f5a', '#d8d6cf', '#7a4a9a', '#e0a02e']) : '#eceff0'; if (o.plain) { if (i % 9 === 7) continue; G.rotation.z = 0; G.rotation.y = rand(-0.12, 0.12); } else { box(0.7, 0.06, 0.45, pave, 0.55, 0.04, 0, G); box(0.12, 0.95, 0.22, '#eceff0', 0.62, 0.5, 0, G); box(0.13, 0.4, 0.23, '#f0a03a', 0.62, 0.4, 0, G); if (i % 7 > 4) continue; }
        for (const k of [0.3, -0.75]) { const m = mesh(new THREE.TorusGeometry(0.32, 0.035, 5, 14), '#26262a', k, 0.36, 0.12, G); } const bar = (w, h, c, x, yy, r = 0) => { const m = box(w, h, 0.07, c, x, yy, 0.12, G); m.rotation.z = r; }; bar(0.85, 0.07, fr, -0.2, 0.5, -0.12); bar(0.07, 0.75, fr, -0.5, 0.65, 0.12); bar(0.07, 0.8, fr, 0.2, 0.72, 0.18); bar(0.3, 0.08, '#26262a', -0.55, 1.02); box(0.06, 0.05, 0.6, '#26262a', 0.14, 1.12, 0.12, G); box(0.34, 0.28, 0.4, '#54585c', 0.36, 0.95, 0.12, G); if (!o.plain) bar(0.5, 0.3, '#f4bb35', -0.78, 0.66); }
      const L = [[o.x + 1.6, o.z0 - 1], [o.x + 1.6, o.z1]].map(([x, z]) => [x, z, high(x, z), 0]), M = Array.from({length: 9}, (_, i) => { const x = o.x + 1.6, z = o.z0 - 1 + (o.z1 - o.z0 + 1) * i / 8; return [x, z, high(x, z), 0]; }); for (const e of [-0.15, 0.15]) loft(M, e, -0.6, e, 0.3, '#a29c92', g); loft(M, -0.15, 0.3, 0.15, 0.3, '#c4beb3', g); MAP.walls.push({kind: 'bikes', points: [[o.x + 0.2, o.z0], [o.x + 0.2, o.z1]], box: [o.x + 0.2, o.z0, o.x + 0.2, o.z1]}); continue; }
    if (o.type === 'bed') { const y = high(o.x, o.z); box(3, 0.4, 2, '#b3ada2', o.x, y + 0.05, o.z, g); for (const k of [-0.8, 0, 0.8]) { const m = ball(0.75, pick(leafy), o.x + k, y + 0.6, o.z, g); m.scale.y = 0.75; } MAP.walls.push({kind: 'bed', points: [[o.x - 1, o.z], [o.x + 1, o.z]], box: [o.x - 1, o.z, o.x + 1, o.z]}); continue; }
    if (o.type === 'ubars') { const y = high(o.x, o.z); for (const k of [-1.1, 1.1]) tube(0.05, 0.05, 1, 7, '#f0b51f', o.x + k, y + 0.5, o.z, g); const m = tube(0.05, 0.05, 2.3, 7, '#f0b51f', o.x, y + 1, o.z, g); m.rotation.z = Math.PI / 2; MAP.walls.push({kind: 'bar', top: 1, points: [[o.x - 1.1, o.z], [o.x + 1.1, o.z]], box: [o.x - 1.1, o.z, o.x + 1.1, o.z]}); continue; }
    if (o.type === 'hlane') { // H棟前的車道：地上的字、停止線、車位旁的柏油
      const word = (t, x, z, w, h, r) => { const n = t.length; [...t].forEach((k, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(128, 128, c => { c.fillStyle = '#eceae2'; c.font = '900 118px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 64, 68); })})), O = new THREE.Group(), s = (i - (n - 1) / 2) * h; seat(O, x + Math.sin(r) * s, z + Math.cos(r) * s, r, 0.1); m.rotation.x = -Math.PI / 2; O.add(m); scene.add(O); }); };
      { const r = MAP.roads.find(r => r.double && r.points.some(p => Math.hypot(p[0] - 289.7, p[1] - 67.9) < 0.5)), k = r.points.findIndex(p => Math.hypot(p[0] - 289.7, p[1] - 67.9) < 0.5), at_ = r.points.reduce((o, p, i) => (o.push(i ? o[i - 1] + Math.hypot(p[0] - r.points[i - 1][0], p[1] - r.points[i - 1][1]) : 0), o), []), s0 = (r.at ??= at_)[k]; [...'翠亨道'].forEach((t, i) => { const q = along(r, s0 - 0.4 - i * 2), n = [-Math.cos(q.rot), Math.sin(q.rot)], e = n[1] > 0 ? 1 : -1; word(t, q.x + n[0] * 1.6 * e, q.z + n[1] * 1.6 * e, 1.9, 1.7, q.rot); }); { const q = along(r, s0 + 2.3), n = [-Math.cos(q.rot), Math.sin(q.rot)], e = n[1] > 0 ? 1 : -1; strip(q.x + n[0] * 1.55 * e, q.z + n[1] * 1.55 * e, q.rot, 0.35, 2.7, '#f1efe6', 0.09); } } word('慢', 304.3, 86, 1.7, 2.2, Math.PI); strip(304.4, 79.4, 0, 0.35, 3, '#f1efe6', 0.09); strip(299.7, 92, 0, 26, 0.12, '#f1efe6', 0.088);
      for (const [x, z] of [[299, 74.6], [309, 75.6]]) { const y = high(x, z); tube(0.17, 0.2, 1.1, 8, '#efa52c', x, y + 0.5, z, g); tube(0.06, 0.07, 4.6, 7, '#5a6570', x, y + 2.8, z, g); box(0.9, 0.12, 0.28, '#dfe3e4', x - 0.35, y + 5.1, z, g); }
      { const y = high(307.6, 82); tube(0.14, 0.16, 0.8, 8, '#c22a2a', 307.6, y + 0.4, 82, g); ball(0.17, '#c22a2a', 307.6, y + 0.86, 82, g); }
      for (let i = 0; i < 5; i++) { const z = 86 + i * 5, y = high(307.2, z); box(0.35, 0.75, 0.95, '#dcdad2', 307.25, y + 0.5, z, g); tube(0.27, 0.27, 0.03, 12, '#8b8d8f', 307.06, y + 0.5, z, g).rotation.z = Math.PI / 2; } continue; }
    if (o.type === 'eehall') { // 電資一樓：鏤空磚牆、公布欄、大廳開口、無障礙坡道
      const y = high(o.x - 0.8, o.z - 2), X = (w, h, d, c, z, v, dx = 0) => box(d, h, w, c, o.x - 0.12 - dx, y + v, z, g), br = '#a9523a'; X(9.4, 6.2, 0.14, br, 137, 2.9); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { X(2.7, 1.5, 0.1, '#6d2f20', 133.9 + k * 3, 1.6 + r * 1.9 + 0.6, 0.06); for (let i = 0; i < 6; i++) X(0.08, 1.5, 0.06, '#c98a68', 132.8 + k * 3 + i * 0.44, 1.6 + r * 1.9 + 0.6, 0.12); for (let i = 0; i < 4; i++) X(2.7, 0.08, 0.06, '#c98a68', 133.9 + k * 3, 1.7 + r * 1.9 + i * 0.36, 0.12); } X(9.4, 0.5, 0.2, '#b9b5aa', 137, 1.5, 0.05); X(4, 1.2, 0.1, '#8a6a48', 134.5, 0.9, 0.16); X(3.6, 0.95, 0.06, '#c9b58f', 134.5, 0.9, 0.22); X(0.8, 0.6, 0.05, '#4b9fae', 134, 0.95, 0.27);
      X(14, 3, 0.16, '#14181b', 124.6, 1.5); X(14, 0.9, 0.5, br, 124.6, 3.5, 0.1); X(14, 2.6, 0.14, '#1f262b', 124.6, 5.4); X(14, 0.08, 0.1, '#c9ccc8', 124.6, 4.9, 0.1); X(1.6, 1, 0.1, '#6fa6d8', 122, 2, 0.12); X(2.6, 0.75, 0.7, '#e8e2d0', 125.5, 0.4, 0.8); for (let i = 0; i < 5; i++) X(0.12, 3, 0.1, '#6d747a', 118.4 + i * 3.1, 1.5, 0.12);
      const a = high(260, 137), R = Array.from({length: 6}, (_, i) => { const x = 261.4 + i * 1.3; return [x, 134.2, Math.max(high(x, 134.2), a + (y - a) * i / 5), 0]; }); for (const e of [-0.12, 0.12]) loft(R, e, -1, e, 0.35, '#b9b5aa', g); loft(R, -0.12, 0.35, 0.12, 0.35, '#d0cbbf', g); for (const h of [0.75, 1.05]) loft(R, 0, h, 0, h + 0.05, '#dfe3e4', g); MAP.walls.push({kind: 'bar', top: 1, points: R.map(q => [q[0], q[1]]), box: boxOf(R)}); continue; }
    if (o.type === 'cheeks') { // 樓梯兩側的弧形矮牆
      for (const s of [0, 1]) { const [ax, az] = o.a[s], [bx, bz] = o.b[s], [cx, cz] = o.a[1 - s], w = Math.hypot(cx - ax, cz - az), ix = (cx - ax) / w * 0.4, iz = (cz - az) / w * 0.4, L = Array.from({length: 15}, (_, i) => { const t = -0.05 + i * 1.05 / 14, x = ax + (bx - ax) * t, z = az + (bz - az) * t, k = Math.min(1, Math.max(0.01, t)), y = high(ax + (bx - ax) * k + ix, az + (bz - az) * k + iz); return [x - ix * 0.6, z - iz * 0.6, y, 0]; }); for (const e of [-0.2, 0.2]) loft(L, e, -3, e, 0.5, '#8f8a80', g); loft(L, -0.2, 0.5, 0.2, 0.5, '#b5afa3', g); MAP.walls.push({kind: 'cheek', top: 0.6, points: L.map(q => [q[0], q[1]]), box: boxOf(L)}); } continue; }
    if (o.type === 'vsign') { const y = high(o.x, o.z), m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.3), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(128, 474, c => { c.fillStyle = '#f0d43a'; c.fillRect(0, 0, 128, 474); c.fillStyle = '#26262a'; c.fillRect(0, 430, 128, 44); c.fillRect(8, 14, 34, 400); c.fillStyle = '#f7f4ea'; for (let i = 0; i < 7; i++) c.fillRect(13, 22 + i * 56, 24, 42); c.fillStyle = '#1d1d1f'; c.font = '900 66px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...o.text].forEach((t, i) => c.fillText(t, 85, 52 + i * 80)); })})); m.position.set(o.x, y + 1.7, o.z); m.rotation.y = o.rot; scene.add(m); tube(0.04, 0.04, 2.8, 6, '#b9bfbc', o.x - 0.05, y + 1.4, o.z - 0.06, g); continue; }
    if (o.type === 'hall') { const y = high(o.x, o.z + 1), Z = o.z + 0.06, dk = '#3a211b', br = '#b0634a'; for (const k of [-4.4, 0, 4.4]) { box(3.6, 3, 0.12, dk, o.x + k, y + 1.5, Z, g); box(3.6, 2.4, 0.12, dk, o.x + k, y + 5.6, Z, g); box(3.8, 0.2, 0.5, '#d9b9a4', o.x + k, y + 6.9, Z + 0.15, g); } for (const k of [-6.6, -2.2, 2.2, 6.6]) box(0.7, 7.4, 0.7, br, o.x + k, y + 3.7, Z + 0.2, g); box(14, 1.4, 0.5, br, o.x, y + 3.7, Z + 0.25, g); const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.2), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(1024, 102, c => { c.fillStyle = '#e8c069'; c.font = '900 84px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['莊', '山', '亨', '翠'].forEach((t, i) => c.fillText(t, 130 + i * 255, 54)); })})); w.position.set(o.x, y + 3.75, Z + 0.52); scene.add(w);
      for (let i = 0; i < 7; i++) { const x = o.x + (i < 4 ? 9.4 + i * 2.8 : -9.6 - (i - 4) * 3); box(0.95, 0.75, 0.4, '#e6e4dc', x, y + 1.1, Z + 0.2, g); tube(0.27, 0.27, 0.06, 12, '#77797c', x - 0.12, y + 1.1, Z + 0.42, g).rotation.x = Math.PI / 2; } for (const x of [-14, -8, 8.2, 14.5, 19]) box(0.12, 16, 0.12, '#dcdad2', o.x + x, y + 8, Z + 0.08, g); for (const [x, z] of [[351, 21.8], [357, 21.8], [362.4, 21.2]]) { box(0.8, 1.5, 0.8, '#b7a47c', x, high(x, z - 1) + 0.7, z, g); box(1, 0.18, 1, '#cdbb94', x, high(x, z - 1) + 1.5, z, g); } continue; }
    if (o.type === 'pavilion') { pavilion(o, g); continue; }
    if (o.type === 'letters') { const G = new THREE.Group(), y = high(o.x, o.z); G.position.set(o.x, y, o.z); G.rotation.y = o.rot; g.add(G); const C = ['#1f8a4c', '#e87a22', '#f2c01e', '#2456b8', '#d3262f']; box(9.4, 0.15, 0.8, '#6d6a66', 0, 0.1, 0, G); [...o.text].forEach((t, i) => blockLetter(t, C[i], -3.8 + i * 1.9, G)); MAP.walls.push({kind: 'letters', points: [[o.x - 4.6, o.z], [o.x + 4.6, o.z]], box: [o.x - 4.6, o.z, o.x + 4.6, o.z]}); continue; }
    if (o.type === 'autogate') { // 進出兩道自動柵欄、票亭機、右邊給機車走的缺口
      cover([[106.6, 449.4], [162, 449.4], [162, 470.4], [106.6, 470.4]], '#5d5560', 0.042); for (const X of [124, 134, 144]) { strip(X, 457.9, Math.PI / 2, 1.8, 0.14, '#f1efe6', 0.09); for (const e of [-1, 1]) strip(X - 0.7 + 1.4, 457.9 + e * 0.25, Math.PI / 2 + e * 0.7, 0.8, 0.14, '#f1efe6', 0.091); }
      const {x, z} = o, y = high(x, z); box(6.6, 0.22, 1, '#d9a02e', x, y + 0.08, z, g); box(5.8, 0.24, 0.8, '#cfcabd', x, y + 0.1, z, g);
      for (const [dx, side, hz] of [[-1.6, -1, 0.28], [1.6, 1, -0.28]]) { box(0.5, 1.2, 0.5, '#f0902a', x + dx, y + 0.75, z, g); box(0.54, 0.12, 0.54, '#3b3b3f', x + dx, y + 1.4, z, g); box(0.34, 1.35, 0.4, '#e9ecee', x + dx + 1.1 * side, y + 0.85, z, g); box(0.24, 0.3, 0.42, '#2b3940', x + dx + 1.1 * side, y + 1.2, z, g);
        const P = new THREE.Group(), arm = new THREE.Group(); P.position.set(x + dx, y + 1.02, z); P.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(P); P.add(arm); for (let i = 0; i < 8; i++) box(0.48, 0.1, 0.07, i % 2 ? '#e0302a' : '#fff6e6', 0.34 + i * 0.48, 0, 0, arm); bake(arm); const lamp = mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({color: '#ff3b2a'}), x + dx, y + 1.52, z, scene); autoArms.push({x: x + dx, z: z + side * 2.3, arm, lamp, lift: 0, side: 1}); }
      for (let k = 0; k < 7; k++) { const X = x - 4 + k * 1.5; tube(0.055, 0.07, 0.85, 7, '#ef8a2a', X, high(X, z + 4.75) + 0.42, z + 4.75, g); tube(0.075, 0.075, 0.09, 7, '#fff6e6', X, high(X, z + 4.75) + 0.6, z + 4.75, g); }
      for (const [X, Z] of [[x + 5.4, z - 2.3], [x + 5.4, z + 2.3]]) { for (const e of [-2, 2]) { strip(X, Z + e * 0.95, Math.PI / 2, 3.8, 0.1, '#f2c53d', 0.09); strip(X + e * 0.95, Z, 0, 3.8, 0.1, '#f2c53d', 0.09); } for (const r of [Math.PI / 4, -Math.PI / 4]) for (const e of [-0.9, 0.9]) strip(X + e * 0.7, Z + (r > 0 ? -e : e) * 0.7, r, 2.9, 0.1, '#f2c53d', 0.09); }
      { const X = x - 3.2, Z = z - 6.2, h = high(X, Z); for (const e of [-1, 1]) tube(0.04, 0.04, 2.6, 6, '#c9ccc8', X, h + 1.3, Z + e * 1, g); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1), new THREE.MeshBasicMaterial({map: canvasTex(384, 160, c => { c.fillStyle = '#2456b8'; c.fillRect(0, 0, 384, 160); c.fillStyle = '#fff'; c.font = '900 58px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('來賓停車場', 192, 56); c.font = '900 36px "Noto Sans TC","PingFang TC",sans-serif'; c.fillText('汽車請停車取票', 192, 118); }), side: THREE.DoubleSide})); m.position.set(X, h + 2.2, Z); m.rotation.y = -Math.PI / 2; scene.add(m); }
      MAP.walls.push({kind: 'machine', points: [[x - 3, z], [x + 3, z]], box: [x - 3, z, x + 3, z]}); continue; }
    if (o.type === 'bodhi') { bodhi(o, g); continue; }
    if (o.type === 'cafe') { const y = high(o.x - 2, o.z), X = (w, h, d, c, x, v, z) => box(w, h, d, c, o.x + x, y + v, o.z + z, g); X(3.4, 3.1, 8.4, '#6f7276', 0.4, 1.5, 0); X(4, 0.7, 9, '#8a8e92', 0.2, 3.1, 0); X(0.1, 1.5, 6, '#f1d9a4', -1.36, 1.75, 0); X(0.12, 0.08, 6.2, '#3a3d40', -1.4, 2.5, 0); X(0.6, 1.05, 6.4, '#4a4d51', -1.55, 0.5, 0); for (let i = 0; i < 6; i++) X(0.25, 0.3, 0.3, pick(['#e9e2d0', '#c8553d', '#5b8a4a']), -1.5, 1.2, -2.5 + i); { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.62), new THREE.MeshBasicMaterial({map: canvasTex(512, 80, c => { c.fillStyle = '#8a8e92'; c.fillRect(0, 0, 512, 80); c.fillStyle = '#fff'; c.font = '900 56px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('校園咖啡 CAFE', 256, 43); })})); m.position.set(o.x - 1.83, y + 3.1, o.z); m.rotation.y = -Math.PI / 2; scene.add(m); } MAP.walls.push({kind: 'cafe', points: [[o.x - 1.4, o.z - 4], [o.x - 1.4, o.z + 4], [o.x + 1.8, o.z + 4], [o.x + 1.8, o.z - 4], [o.x - 1.4, o.z - 4]], box: [o.x - 1.4, o.z - 4, o.x + 1.8, o.z + 4]}); continue; }
    if (o.type === 'bodhiplaza') { cover([[85, 244.4], [96, 243.6], [108, 243], [120, 243.6], [130, 244.4], [130, 258], [85, 258]], '#8d5648', 0.055); for (let x = 86; x < 130; x += 1.6) strip(x, 251, 0, 13, 0.05, '#7b493d', 0.06); for (let z = 245; z < 258; z += 1.6) strip(107.5, z, 0, 0.05, 44, '#7b493d', 0.06);
      for (const x of [105, 111]) { const y = high(x, 244.4); tube(0.42, 0.3, 0.75, 10, '#e8eef0', x, y + 0.4, 244.4, g); tube(0.43, 0.43, 0.12, 10, '#3f7fb0', x, y + 0.6, 244.4, g); ball(0.45, '#5d8a3f', x, y + 1.05, 244.4, g); }
      for (const [x, z, r] of TABLES) { const y = high(x, z); tube(0.55, 0.55, 0.05, 14, '#7a6a58', x, y + 0.74, z, g); tube(0.04, 0.04, 0.72, 6, '#3c4a44', x, y + 0.37, z, g); tube(0.3, 0.3, 0.04, 8, '#3c4a44', x, y + 0.03, z, g); for (let k = 0; k < 4; k++) { const a = r + k * Math.PI / 2, G = new THREE.Group(); G.position.set(x + Math.sin(a) * 0.95, high(x + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95), z + Math.cos(a) * 0.95); G.rotation.y = a; g.add(G); box(0.46, 0.05, 0.44, '#c08a52', 0, 0.45, 0, G); box(0.46, 0.5, 0.05, '#c08a52', 0, 0.75, 0.22, G); for (const [p, q] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.2], [0.2, 0.2]]) box(0.04, 0.45, 0.04, '#3f5a50', p, 0.22, q, G); } MAP.walls.push({kind: 'table', top: 0.8, points: [[x - 0.2, z], [x + 0.2, z]], box: [x - 0.2, z, x + 0.2, z]}); } continue; }
    if (o.type === 'slabbench') { const y = high(o.x, o.z); box(4.6, 0.14, 0.7, '#4a3a34', o.x, y + 0.62, o.z, g); for (const k of [-1.8, 1.8]) box(0.5, 0.55, 0.55, '#26262a', o.x + k, y + 0.27, o.z, g); continue; }
    if (o.type === 'umbrella') { const y = high(o.x, o.z); tube(0.03, 0.03, 2.5, 5, '#d8d8d2', o.x, y + 1.25, o.z, g); mesh(new THREE.ConeGeometry(1.6, 0.6, 8), '#f4f2ea', o.x, y + 2.6, o.z, g); tube(0.5, 0.5, 0.05, 10, '#e9e6de', o.x, y + 0.72, o.z, g); for (const k of [0, 2, 4]) box(0.42, 0.42, 0.42, '#c8553d', o.x + Math.sin(k) * 1, y + 0.22, o.z + Math.cos(k) * 1, g); continue; }
    if (o.type === 'fanpalm') { const y = high(o.x, o.z); tube(0.24, 0.3, 2.6, 7, '#7d6650', o.x, y + 1.2, o.z, g); for (let i = 0; i < 14; i++) { const m = box(0.05, 1.7, 0.75, pick(leafy), o.x, y + 2.7, o.z, g); m.rotation.set(0.5 + (i % 3) * 0.5, i * 0.9, 0, 'YXZ'); m.translateY(0.75); } continue; }
    if (o.type === 'rain') { // 枝條張開的大樹
      const {x, z, size: k} = o, y = land(x, z), t = tile(x, z), up = new THREE.Vector3(0, 1, 0), limb = (a, b, r0, r1) => { const d = new THREE.Vector3().subVectors(b, a), m = tube(r1, r0, d.length(), 6, '#7a6753', (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, t); m.quaternion.setFromUnitVectors(up, d.normalize()); }, V = (a, b, c) => new THREE.Vector3(x + a * k, y + b * k, z + c * k);
      { const f = o.slim ? 0.45 : 1; limb(V(0, -0.4, 0), V(0.15, 2.8, 0.1), 0.42 * k * f, 0.32 * k * f); } for (let i = 0; i < 6; i++) { const a = i * 1.05 + rand(-0.3, 0.3), m = V(Math.sin(a) * 1.5, rand(4, 4.8), Math.cos(a) * 1.5), e = V(Math.sin(a) * 3.4, rand(5.8, 7), Math.cos(a) * 3.4); limb(V(0.15, 2.7, 0.1), m, 0.2 * k, 0.14 * k); limb(m, e, 0.13 * k, 0.06 * k); for (let q = 0; q < 3; q++) blob(rand(0.9, 1.5) * k, pick(leafy), e.x + rand(-1.2, 1.2), e.y + rand(-0.2, 0.9), e.z + rand(-1.2, 1.2), 0.65); }
      for (let i = 0; i < 5; i++) blob(rand(1.2, 1.7) * k, pick(leafy), x + rand(-1.8, 1.8) * k, y + rand(6.6, 7.6) * k, z + rand(-1.8, 1.8) * k, 0.65); MAP.walls.push({kind: 'trunk', points: [[x - 0.1, z], [x + 0.1, z]], box: [x - 0.1, z, x + 0.1, z]}); continue; }
    if (o.type === 'block') { for (let i = 0; i < 5; i++) { const k = (i - 2) * 0.36, x = o.x + Math.sin(o.rot) * k, z = o.z + Math.cos(o.rot) * k; box(0.5, 0.62, 0.36, i % 2 ? '#f1efe6' : '#26262a', x, high(x, z) + 0.3, z, tile(x, z)).rotation.y = o.rot; } continue; }
    if (o.type === 'bag') { const y = high(o.x, o.z); blob(0.42, '#1f1f24', o.x, y + 0.28, o.z, 0.8); blob(0.14, '#1f1f24', o.x, y + 0.66, o.z); continue; }
    const {x, z} = o, r = o.type === 'crosswalk' ? rad(o.rot) : o.rot ?? 0, y = high(x, z), fx = (a, b) => [x + Math.cos(r) * a + Math.sin(r) * b, z - Math.sin(r) * a + Math.cos(r) * b];
    const text = (t, w, h, bg, ink, dx, dy, dz) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: canvasTex(512, Math.round(512 * h / w), c => { c.fillStyle = bg; c.fillRect(0, 0, 512, 512); c.fillStyle = ink; c.font = `900 ${Math.min(512 / t.length * 0.9, 460 * h / w)}px "Noto Sans TC","PingFang TC",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 256, 256 * h / w + 6, 490); })})); const q = fx(dx, dz); c.position.set(q[0], y + dy, q[1]); c.rotation.y = r; scene.add(c); };
    if (o.type === 'banyan') { // 大榕樹與垂下的氣根
      const b = Math.max(y, sc.soil ?? y); for (let i = 0; i < 7; i++) { const a = i * 0.9, m = tube(rand(0.18, 0.3), rand(0.4, 0.6), 6.5, 6, pick(['#6b5744', '#5d4b3b']), x + Math.sin(a) * 0.55, b + 3, z + Math.cos(a) * 0.55, g); m.rotation.set(Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16); }
      for (let i = 0; i < 26; i++) { const a = rand(0, 6.3), d = Math.sqrt(Math.random()) * 6.8; mesh(new THREE.IcosahedronGeometry(rand(2, 3.2), 0), pick(leafy), x + Math.sin(a) * d, b + 8.4 - d * 0.28 + rand(-0.9, 2.6), z + Math.cos(a) * d, g).rotation.set(rand(0, 6), rand(0, 6), 0); }
      for (let i = 0; i < 90; i++) { const a = rand(0, 6.3), d = rand(1.5, 7), l = rand(1.6, 4.6), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; tube(0.02, 0.045, l, 3, pick(['#9a5b3c', '#7d4a33', '#a86a48']), px, b + 6.3 - d * 0.2 - l / 2, pz, g); }
    } else if (o.type === 'tree') { const k = o.size, b = land(x, z); tube(0.25 * k, 0.4 * k, 4.4 * k, 6, '#6b5744', x, b + 2.1 * k, z, g); for (let i = 0; i < 9; i++) { const a = rand(0, 6.3), d = rand(0.5, 2.9) * k; mesh(new THREE.IcosahedronGeometry(rand(1.5, 2.3) * k, 0), pick(leafy), x + Math.sin(a) * d, b + rand(4.2, 6.6) * k, z + Math.cos(a) * d, g).rotation.set(rand(0, 6), rand(0, 6), 0); }
    } else if (o.type === 'tower') { const b = land(x, z) - 3; tube(o.r, o.r, o.h + 3, 18, BRICK, x, b + (o.h + 3) / 2, z, g); for (const k of [0.35, 0.55, 0.75]) tube(o.r + 0.03, o.r + 0.03, 0.9, 18, '#7d7a55', x, b + 3 + o.h * k, z, g); tube(o.r + 0.15, o.r + 0.15, 0.4, 18, CAP, x, b + o.h + 3, z, g);
    } else if (o.type === 'mast') { tube(0.12, 0.2, 9, 8, '#c9ccc8', x, y + 4.5, z, g); for (let i = 0; i < 5; i++) { const a = i * 1.26; box(0.3, 0.16, 0.5, '#e9ecea', x + Math.sin(a) * 0.7, y + 8.2, z + Math.cos(a) * 0.7, g).rotation.y = a; }
    } else if (o.type === 'sign') text(o.text, 6, 1.2, '#f3efe4', '#2b2b2b', o.h, 0, 0.5);
    else if (o.type === 'conifer') { tube(0.15, 0.25, 2, 6, '#5d4b3b', x, y + 1, z, g); for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(1.75 - i * 0.24, 2.4, 7), leafy[i % 4], x + rand(-0.15, 0.15), y + 2 + i * 1.25, z, g).rotation.y = i; }
    else if (o.type === 'shop') { const c = fx(0, 0.1); box(9, 3, 0.3, '#ece8dc', c[0], y + 1.5, c[1], g); for (const k of [-3.2, -1.1, 1.1, 3.2]) { const q = fx(k, 0.27); box(1.9, 2.3, 0.06, '#8fb7c4', q[0], y + 1.2, q[1], g); } const e = fx(0, 0.8); box(9.6, 0.25, 1.8, CAP, e[0], y + 3.75, e[1], g); text(o.text, 6, 0.8, '#fdfcf6', '#2b6f8f', 0, 3.2, 0.32); }
    else if (o.type === 'board') { const h = o.h ?? 1.7; tube(0.035, 0.035, h, 5, '#d8d8d2', x, y + h / 2, z, g); text(o.text, 1.25, 0.62, o.color, o.ink, 0, h, 0.05); const q = fx(0, 0.01); box(1.29, 0.66, 0.05, '#c9c9c2', q[0], y + h, q[1], g).rotation.y = r; }
    else if (o.type === 'mirror') { tube(0.04, 0.04, 2.3, 6, '#c9c9c2', x, y + 1.15, z, g); const m = tube(0.42, 0.42, 0.08, 18, '#a7bcc6', x, y + 2.2, z, g); m.rotation.set(Math.PI / 2, 0, -r); }
    else if (o.type === 'bench') { for (const [a, w, h, u] of [[0, 1.8, 0.09, 0.5], [-0.8, 0.1, 0.5, 0.25], [0.8, 0.1, 0.5, 0.25]]) { const q = fx(a, 0); box(w, h, 0.45, '#d9b45a', q[0], y + u, q[1], g).rotation.y = r; } }
    else if (o.type === 'crosswalk') for (let k = -o.width / 2 + 0.4; k < o.width / 2; k += 0.9) { const c = x + Math.cos(r) * k, d = z - Math.sin(r) * k; strip(c, d, r, 3, 0.45, '#f1efe6', 0.085); }
  }
  for (const b of sc.bays ?? []) { // 凸窗
    const [[ax, az], [bx, bz]] = b.wall, l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 6.8), nx = (bz - az) / l, nz = -(bx - ax) / l, rot = Math.atan2(nx, nz), B = buildingBase(b.wall);
    for (let i = 0; i < n; i++) for (let f = 1; f <= b.floors; f++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = B + f * 3.6 + 1.5; if (y > B + 27) continue;
      const put = (w, h, d, c, o, v) => box(w, h, d, c, x + nx * o, y + v, z + nz * o, g).rotation.y = rot; put(2.9, 0.9, 1.1, BRICK, 0.55, -1.15); put(2.7, 1.5, 1, glass, 0.5, 0.05); put(2.95, 0.25, 1.15, BRICK, 0.57, 0.92); for (const k of [-0.45, 0.45]) box(0.06, 1.5, 0.05, '#20272e', x + nx * 1.02 + (bx - ax) / l * k, y + 0.05, z + nz * 1.02 + (bz - az) / l * k, g).rotation.y = rot; }
  }
  bake(g);
}
function buildingBase(w) { const b = MAP.buildings.find(b => toLine(b.poly, (w[0][0] + w[1][0]) / 2, (w[0][1] + w[1][1]) / 2, true) < 2); return baseOf(b); }
function baseOf(b) { const hs = b.poly.flatMap(([x, z], i) => { const q = b.poly[(i + 1) % b.poly.length]; return [high(x, z), high((x + q[0]) / 2, (z + q[1]) / 2)]; }).sort((a, c) => a - c); return b.floor ?? (b.name === '學生活動中心' ? high(27, 16) - 3.5 : hs[hs.length * (b.style ? 0.4 : 0.85) | 0]); }
for (const r of MAP.roads) if (r.kind === 'steps') { // 一階一階的樓梯，兩側有矮牆和扶手
  let odd = 0; for (let i = 1; i < r.points.length; i++) {
    const [a, b] = r.points[i - 1], [c, d] = r.points[i], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 0.42)), rot = Math.atan2(c - a, d - b);
    for (let k = 0; k < n; k++) { const x = a + (c - a) * (k + 0.5) / n, z = b + (d - b) * (k + 0.5) / n, y = Math.max(high(a + (c - a) * k / n, b + (d - b) * k / n), high(a + (c - a) * (k + 1) / n, b + (d - b) * (k + 1) / n)); box(r.width, 2.6, l / n + 0.02, odd++ % 2 ? '#cdc4b4' : '#b7ad9d', x, y - 1.26, z, tile(x, z)).rotation.y = rot; }
    const m = Math.max(1, Math.ceil(l / 1.5)), g = tile(a, b), h = r.width / 2, ux = (c - a) / l, uz = (d - b) / l;
    for (const s of [-1, 1]) { const L = Array.from({length: m + 1}, (_, k) => { const x = a + (c - a) * k / m, z = b + (d - b) * k / m, y = high(x, z), o = s * (h + 0.3), side = patchAt(x - uz * o, z + ux * o) ?? land(x - uz * o, z + ux * o); return [x, z, y, Math.max(0.42, Math.min(3.2, side - y + 0.25))]; }), low = L.map(([x, z, y]) => { const o = s * (h + 0.3); return Math.min(0, land(x - uz * o, z + ux * o) - y) - 0.8; }), D = L.map((q, k) => [q[0], q[1], q[2] + low[k], q[3] - low[k]]); loft(D, s * h, 0, s * h, 'top', '#c9bfb2', g); loft(D, s * (h + 0.22), 0, s * (h + 0.22), 'top', '#c9bfb2', g); loft(L, s * h, 'top', s * (h + 0.22), 'top', '#e4dccd', g);
      if (l > 5) { const o = s * (h - 0.12); loft(L, o, 0.88, o, 0.95, '#4b5d70', g); for (let k = 0; k <= m; k += 2) { const [x, z, y] = L[k]; tube(0.025, 0.025, 0.9, 4, '#4b5d70', x - uz * o, y + 0.45, z + ux * o, g); } } }
  }
}
for (const r of MAP.roads) {
  const foot = r.kind === 'footway' || r.kind === 'path', c = r.drive ? '#5d5560' : foot ? '#d9c9ae' : '#bfae96', y = r.drive ? 0.055 : 0.045;
  r.at = [0]; for (let i = 1; i < r.points.length; i++) {
    const [a, b] = r.points[i - 1], [e, d] = r.points[i], l = Math.hypot(e - a, d - b), rot = Math.atan2(e - a, d - b); r.at.push(r.at[i - 1] + l);
    if (r.lane && i > 2) continue; // 進停車場後是連鎖磚
    if (!r.bridge) for (let k = 0, n = Math.ceil(l / 60); k < n; k++) { const t = (k + 0.5) / n; strip(a + (e - a) * t, b + (d - b) * t, rot, l / n, r.width, c, y); }
    if (r.width > 6 && !r.bridge && !r.double) for (let k = 3; k < l - 1; k += 7) strip(a + (e - a) * k / l, b + (d - b) * k / l, rot, 2.6, 0.16, '#f4d977', 0.08);
    if (i < r.points.length - 1 && !r.bridge && !(r.lane && i > 1)) { const m = new THREE.Mesh(new THREE.CircleGeometry(r.width / 2, 10).rotateX(-Math.PI / 2), mat(c)); m.position.set(e, y, d); drape(m); }
  }
  r.length = r.at.at(-1);
  if (r.double) { // 雙黃線：順著彎道畫，斑馬線和 H 棟路口留空
    const cw = MAP.scenes.flatMap(s => s.props).filter(p => p.type === 'crosswalk'), cut = (x, z) => cw.some(c => { const a = rad(c.rot), dx = x - c.x, dz = z - c.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < c.width / 2 + 0.6 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 2.4; }) || Math.hypot(x - 302.6, z - 70.4) < 6.2;
    const at = s => { let x = 0, z = 0; for (const o of [-2, -1, 0, 1, 2]) { const q = along(r, Math.min(r.length - 0.2, Math.max(0.2, s + o))); x += q.x / 5; z += q.z / 5; } return [x, z]; }; let run = []; const flush = () => { if (run.length > 1) for (const o of [-0.13, 0.13]) loft(run.map(([x, z]) => [x, z, high(x, z), 0]), o - 0.05, 0.085, o + 0.05, 0.085, '#e9b93f', tile(...run[run.length >> 1])); run = []; };
    for (let s = 1.5; s < r.length - 2; s += 1) { const p = at(s); if (cut(...p)) { flush(); continue; } run.push(p); if (run.length > 24) { const q = run[run.length - 1]; flush(); run = [q]; } } flush(); }
}
const drives = MAP.roads.filter(r => r.drive && !r.bridge);
function along(r, s) { // 道路上 s 公尺處的位置與方向，超出兩端就直線延伸
  let i = 1; while (i < r.at.length - 1 && r.at[i] < s) i++;
  const [a, b] = r.points[i - 1], [c, d] = r.points[i], l = r.at[i] - r.at[i - 1], t = (s - r.at[i - 1]) / l;
  return {x: a + (c - a) * t, z: b + (d - b) * t, rot: Math.atan2(c - a, d - b)};
}
function nearestRoad(p) {
  let best = {d: 1e9}; for (const r of drives) for (let i = 1; i < r.points.length; i++) {
    const [a, b] = r.points[i - 1], [c, e] = r.points[i], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((p.x - a) * u + (p.z - b) * v) / (u * u + v * v || 1))), d = Math.hypot(a + u * t - p.x, b + v * t - p.z) + (r.length < 25 ? 8 : 0);
    if (d < best.d) best = {d, r, s: r.at[i - 1] + t * (r.at[i] - r.at[i - 1])}; } return best;
}
const TREE_TOP = 6.15;
for (const [x, z] of MAP.trees) { // 椰子樹
  const g = tile(x, z), y = high(x, z); tube(0.16, 0.28, 6.6, 5, '#8a6a4f', x, y + 2.7, z, g);
  for (let i = 0; i < 6; i++) { const leaf = mesh(new THREE.ConeGeometry(0.45, 3, 3), '#4f8a45', x, y + 6, z, g); leaf.geometry.translate(0, 1.5, 0); leaf.rotation.set(1.85, i * 1.05, 0, 'YXZ'); }
}

/* ---------- 停車格與紅線（全部由 map.json 決定） ---------- */
const slots = [];
for (const l of MAP.lots) {
  const th = rad(l.heading), ph = th + rad(l.slant), W = l.width, L = l.length, c = l.color;
  const u = l.parallel ? [Math.sin(th), Math.cos(th)] : [Math.cos(th), -Math.sin(th)]; // 整排延伸的方向
  const f = [Math.sin(ph), Math.cos(ph)], span = l.parallel ? L : W / Math.cos(rad(l.slant)), pitch = span + l.gap;
  const uRot = Math.atan2(u[0], u[1]), side = [Math.cos(th), -Math.sin(th)];
  if (l.type === 'moto') strip(l.x, l.z, uRot, pitch * l.count + 0.5, L + 0.3, '#7a737d', 0.05);
  for (let i = 0; i < l.count; i++) {
    const k = (i - (l.count - 1) / 2) * pitch, x = l.x + u[0] * k, z = l.z + u[1] * k;
    if (!PIERS.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.7) && !MAP.roads.some(r => r.kind === 'steps' && toLine(r.points, x, z) < (l.type === 'car' ? 3.2 : 2.3))) slots.push({x, z, rot: ph, type: l.type, legal: true, anyone: l.anyone, area: l.area});
    for (const e of [-1, 1]) {
      if (l.parallel) { // 路邊平行停車
        strip(x + u[0] * e * L / 2, z + u[1] * e * L / 2, uRot + Math.PI / 2, W + l.line, l.line, c);
        strip(x + side[0] * e * W / 2, z + side[1] * e * W / 2, uRot, L, l.line, c);
      } else {
        strip(x + u[0] * e * span / 2, z + u[1] * e * span / 2, ph, L, l.line, c);
        if (e > 0 || !l.open) strip(x + f[0] * e * L / 2, z + f[1] * e * L / 2, uRot, span + l.line, l.line, c);
      }
    }
  }
}
for (const r of MAP.redLines) {
  const rot = rad(r.rot); if (!r.drawn) strip(r.x, r.z, rot, r.length, 0.15, '#e0302a', 0.09);
  r.spots.forEach((type, i) => {
    const k = (i - (r.spots.length - 1) / 2) * 5.5, o = type === 'car' ? 1.15 : 0.7;
    slots.push({x: r.x + r.inward[0] * o + Math.sin(rot) * k, z: r.z + r.inward[1] * o + Math.cos(rot) * k, rot, type, legal: false});
  });
}
// 沒畫停車格的地方：路邊、大樓門口、晚上的 L 棟對面人行道
for (const s of MAP.strays) slots.push({x: s.x, z: s.z, rot: rad(s.rot), type: s.type, legal: false, stray: s.where, night: s.night, rush: s.rush});
const lamps = [];
for (const r of drives) if (!r.lane && r.name !== '國研停車場車道') for (let s = 14; s < r.length - 4; s += 34) { // 路燈
  const q = along(r, s), o = (Math.round(s / 34) % 2 ? 1 : -1) * (r.width / 2 + 0.7), x = q.x + Math.cos(q.rot) * o, z = q.z - Math.sin(q.rot) * o;
  if (MAP.buildings.some(b => b.style === 'tunnel' && Math.hypot(b.x - x, b.z - z) < 24) || LAND.patches.some(p => p.poly && toLine(p.poly, x, z, true) < 3 || p.poly && pip(p.poly, x, z)) || !pip(MAP.campus, x, z) || MAP.buildings.some(b => pip(b.poly, x, z) || toLine(b.poly, x, z, true) < 1) || slots.some(t => Math.hypot(t.x - x, t.z - z) < 2) || drives.some(d => d !== r && toLine(d.points, x, z) < d.width / 2 + 0.4)) continue;
  tube(0.07, 0.1, 5.4, 5, '#5b6166', x, high(x, z) + 2.3, z, tile(x, z)); lamps.push([x, z]);
}
const bulbMat = new THREE.MeshBasicMaterial({color: '#e8e4d8'}), glowMat = new THREE.MeshBasicMaterial({color: '#ffcf7a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false});
const bulbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.24, 1), bulbMat, lamps.length), glows = new THREE.InstancedMesh(new THREE.CircleGeometry(5.5, 20).rotateX(-Math.PI / 2), glowMat, lamps.length);
lamps.forEach(([x, z], i) => { bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, high(x, z) + 5.1, z)); const o = new THREE.Object3D(); seat(o, x, z, 0, 0.16); o.updateMatrix(); glows.setMatrixAt(i, o.matrix); });
bulbs.frustumCulled = glows.frustumCulled = false; scene.add(bulbs, glows);
function stepArms(dt) { for (const a of autoArms) { const near_ = riders.some(r => r.v.type === 'car' && dist(r.v.root.position, a) < 8.5) || jobs.some(j => dist(j.truck.position, a) < 13); a.hold = near_ ? 1.4 : Math.max(0, (a.hold ?? 0) - dt); a.lift += ((a.hold > 0 ? 1 : 0) - a.lift) * Math.min(1, dt * 2.6); a.arm.rotation.z = a.side * a.lift * 1.35; a.lamp.material.color.set(a.lift > 0.7 ? '#39d06a' : '#ff3b2a'); } }
let checkpoint = null; // 活動中心管制哨：9 到 18 點有警衛，只放汽車過
for (const g of MAP.gates) { // 車輛管制哨：崗亭和升起的柵欄
  const main = g.name === '活動中心管制哨', r = rad(g.rot) + (main && -Math.sin(rad(g.rot)) < 0 ? Math.PI : 0), o = g.width / 2 + (main ? 2.6 : 1.4), x = g.x + Math.cos(r) * o, z = g.z - Math.sin(r) * o, y = high(x, z), t = tile(x, z), at = (k, h) => [x - Math.cos(r) * k, y + h, z + Math.sin(r) * k];
  const put = (w, h, d, c, k, u) => { const m = box(w, h, d, c, ...at(k, u), t); m.rotation.y = r; return m; };
  put(1.7, 1.1, 1.9, '#f3efe4', 0, 0.45); put(1.6, 1.1, 1.8, '#4b5d70', 0, 1.5); put(2.1, 0.2, 2.3, '#c73e3a', 0, 2.15); put(0.3, 1.1, 0.3, '#f4c53a', 1.3, 0.5);
  if (main) { const G = new THREE.Group(); G.position.set(...at(1.5, 1.1)); G.rotation.y = r; scene.add(G); const arm = new THREE.Group(); G.add(arm); for (let i = 0; i < 9; i++) box(0.8, 0.12, 0.1, i % 2 ? '#fff6e6' : '#e0302a', -0.5 - i * 0.8, 0, 0, arm); bake(arm); box(0.25, 0.4, 0.3, '#f4c53a', 0.2, 0, 0, G); checkpoint = {x: g.x, z: g.z, arm, lift: 1, spot: at(2, 0), face: r - Math.PI / 2}; continue; }
  for (let i = 0; i < 5; i++) { const m = put(0.8, 0.1, 0.1, i % 2 ? '#fff6e6' : '#e0302a', 1.45 + i * 0.27, 1.2 + i * 0.75); m.rotation.set(0, r, -1.22, 'YXZ'); }
}
for (const g of tiles.values()) bake(g);
for (const f of flats.values()) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(f.c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, bakedMat); m.receiveShadow = true; scene.add(m);
}
flats.clear();
for (const d of MAP.decals ?? []) new THREE.TextureLoader().load(d.image, t => { // 自己拍的地面照片
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({map: t}));
  seat(m, d.x, d.z, rad(d.rotate || 0), 0.095); m.receiveShadow = true; scene.add(m);
}, undefined, () => say(`讀不到 ${d.image}`));

/* ---------- 建築 ---------- */
function canvasTex(w, h, draw, c = document.createElement('canvas')) {
  c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const facades = {};
const facade = (color, kind = 'teach') => facades[color + kind] ??= (() => { // 一格是一個開間、一層樓：磚縫、內縮的窗、窗台；宿舍多了氣窗、冷氣和水管
  const N = 128, dorm = kind === 'dorm', win = dorm ? [[12, 30, 72, 44]] : [[20, 28, 88, 58]];
  const t = canvasTex(N, N, g => {
    g.fillStyle = color; g.fillRect(0, 0, N, N); for (let y = 0, r = 0; y < N; y += 8, r++) { g.fillStyle = 'rgba(255,232,210,.17)'; g.fillRect(0, y, N, 1); for (let x = r % 2 * 8; x < N; x += 16) g.fillRect(x, y, 1, 8); g.fillStyle = `rgba(0,0,0,${0.02 + (r * 7 % 5) * 0.012})`; g.fillRect((r * 37) % 112, y + 1, 16, 7); }
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 10, N, 5); g.fillStyle = 'rgba(255,225,200,.16)'; g.fillRect(0, 0, N, 10);
    for (const [x, y, w, h] of win) { g.fillStyle = 'rgba(40,14,8,.62)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,220,195,.18)'; g.fillRect(x + w - 5, y + 8, 5, h - 8); const X = x + 5, Y = y + 9, W = w - 10, H = h - 12, q = g.createLinearGradient(0, Y, W * 0.6, Y + H); q.addColorStop(0, '#6f8894'); q.addColorStop(0.5, '#43555f'); q.addColorStop(1, '#2f3d46'); g.fillStyle = q; g.fillRect(X, Y, W, H); g.fillStyle = dorm ? '#d9d6cc' : '#20262b'; const n = dorm ? 3 : 4; for (let i = 0; i <= n; i++) g.fillRect(X + (W - 3) * i / n, Y, 3, H); for (const k of dorm ? [0, 0.3, 1] : [0, 0.72, 1]) g.fillRect(X, Y + (H - 3) * k, W, 3); g.fillStyle = '#d3bfa6'; g.fillRect(x - 3, y + h, w + 6, 5); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 3, y + h + 5, w + 6, 3); }
    if (dorm) { g.fillStyle = '#e4e1d7'; g.fillRect(90, 78, 30, 21); g.fillStyle = '#8b8d8f'; g.beginPath(); g.arc(101, 88, 7.5, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(90, 99, 30, 4); g.fillStyle = '#d8d3c6'; g.fillRect(122, 0, 3, N); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  const lit = canvasTex(N, N, g => { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); for (const [x, y, w, h] of win) { g.fillStyle = '#ffc868'; g.fillRect(x + 7, y + 11, w / 2 - 10, h - 16); g.fillStyle = '#7a5a2c'; g.fillRect(x + w / 2, y + 11, w / 2 - 8, h - 16); } });
  lit.wrapS = lit.wrapT = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({map: t, emissiveMap: lit, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide});
})();
const kindOf = b => /宿舍|武嶺/.test(b.name) ? 'dorm' : 'teach';
function containers(b, g) { // 兩層彩色貨櫃（照街景）：下層藍、上層黃，西南角紅色
  const xs = b.poly.map(p => p[0]), zs = b.poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = 6, d = (z1 - z0) / n, w = x1 - x0, X = (a, h, c, col, x, y, z) => box(a, h, c, col, x - b.x, y, z - b.z, g);
  for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const z = z0 + d * (i + 0.5), col = i === 2 || i === 5 && f ? '#c5303a' : f ? '#eeb02f' : '#2f4f97', y = f * 2.9 + 1.45, s = '#' + new THREE.Color(col).multiplyScalar(0.8).getHexString(); X(w, 2.8, d - 0.12, col, (x0 + x1) / 2, y, z); X(w + 0.06, 0.14, d - 0.04, '#33363b', (x0 + x1) / 2, y + 1.38, z); X(w + 0.06, 0.14, d - 0.04, '#33363b', (x0 + x1) / 2, y - 1.38, z);
    for (const e of [x0 - 0.03, x1 + 0.03]) { for (const k of [-0.5, 0.5]) X(0.14, 2.8, 0.14, '#33363b', e, y, z + k * (d - 0.2)); for (let k = -4; k <= 4; k++) X(0.05, 2.4, 0.1, s, e, y, z + k * d / 10); if (i !== 2) { X(0.1, 1.3, 1.3, '#f1efe6', e, y + 0.1, z); X(0.14, 1.1, 1.1, '#5d7f8e', e, y + 0.1, z); } } }
  for (const e of [z0 + 0.02, z1 - 0.02]) for (let f = 0; f < 2; f++) for (let k = 1; k < 30; k++) X(0.12, 2.4, 0.07, f ? '#c5303a' : '#263f7a', x0 + k * w / 30, f * 2.9 + 1.45, e);
  for (let k = 0; k < 4; k++) { X(1.6, 1.4, 0.12, '#f1efe6', x0 + 2 + k * 3.7, 4.4, z1 + 0.03); X(1.4, 1.2, 0.16, '#5d7f8e', x0 + 2 + k * 3.7, 4.4, z1 + 0.03); } X(2, 2.2, 0.16, '#33363b', x0 + 5, 1.2, z1 + 0.03);
}
const wayParts = (b, x0, z0, x1, z1) => { // 一面牆切成幾段，通道的地方標記出來
  const c = [0, 1]; if (b.ways && Math.abs(x1 - x0) < 1.2) for (const w of b.ways) if ((x0 > w[0] - 1 && x0 < w[2] + 1)) for (const z of [w[1], w[3]]) { const t = (z - z0) / (z1 - z0); if (t > 0 && t < 1) c.push(t); } c.sort((a, d) => a - d);
  return c.slice(1).map((t, i) => { const s = c[i], m = (s + t) / 2, z = z0 + (z1 - z0) * m, x = x0 + (x1 - x0) * m; return {s, t, way: !!b.ways?.some(w => x > w[0] - 1 && x < w[2] + 1 && z > w[1] && z < w[3])}; }); };
function relief(b, g) { // 樓層線和壁柱，讓牆面有深淺
  const floors = Math.max(1, Math.round(b.h / 3.5)), fh = b.h / floors, c = new THREE.Color(b.color), beam = '#' + c.clone().lerp(new THREE.Color('#e8c4a8'), 0.22).getHexString(), pier_ = '#' + c.clone().multiplyScalar(0.86).getHexString();
  b.poly.forEach(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], l = Math.hypot(x1 - x0, z1 - z0); if (l < 5) return; let nx = (z1 - z0) / l, nz = -(x1 - x0) / l; if (pip(b.poly, (x0 + x1) / 2 + nx * 0.3, (z0 + z1) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; }
    if (b.arcade && [0.25, 0.5, 0.75].some(k => pip(b.arcade.poly, x0 + (x1 - x0) * k + nx * 0.5, z0 + (z1 - z0) * k + nz * 0.5))) return; const rot = Math.atan2(-(z1 - z0), x1 - x0), at = (k, o) => [x0 + (x1 - x0) * k + nx * o - b.x, z0 + (z1 - z0) * k + nz * o - b.z];
    const m = at(0.5, 0.1); for (let f = 1; f < floors; f++) box(l + 0.3, 0.34, 0.34, beam, m[0], f * fh - 0.1, m[1], g).rotation.y = rot; const u = Math.max(1, Math.round(l / 3.4)), n = Math.max(1, Math.round(u / 3)); for (let k = 0; k <= n; k++) { const q = at(Math.round(u * k / n) / u, 0.14); if (inWay(b, q[0] + b.x, q[1] + b.z, 0.8) || b.ways?.some(w => Math.abs(q[0] + b.x - w[0]) < 2 && q[1] + b.z > w[1] - 0.5 && q[1] + b.z < w[3] + 0.5)) continue; box(0.55, b.h, 0.42, pier_, q[0], b.h / 2, q[1], g).rotation.y = rot; } });
}
const FEATURE = {
  學生活動中心(b, g) { [...'活動中心'].forEach((t, i) => goldWord(g, t, 1.7, 1.7, 900, 39.2 - b.x, 22.6 - i * 2.1, 42.4 - b.z)); },
  工學院(b, g) { // 理工長廊北端：第一扇門（關著）、花格磚牆、凹進去的第二扇門 → 中庭 → 樓梯 → 一樓大廳 → 理工一道
    const X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, v, z - b.z, g), y0 = 14.4 - b.base, c = b.color, top = b.h, yh = 21.45 - b.base, tan = '#a94a33', win = (n, x, y, z, side) => { for (let i = 0; i < n; i++) side ? X(0.14, 1.6, 2, '#33434c', x, y, z + i * 2.9) : X(2, 1.6, 0.14, '#33434c', x + i * 2.9, y, z); };
    const roof = (x0, x1, z0, z1, from) => { X(x1 - x0, top - from, z1 - z0, c, (x0 + x1) / 2, (top + from) / 2, (z0 + z1) / 2); X(x1 - x0 + 0.1, 0.3, z1 - z0 + 0.1, '#d9c7ae', (x0 + x1) / 2, top + 0.12, (z0 + z1) / 2); X(x1 - x0 - 0.1, 0.2, z1 - z0 - 0.1, '#cfcabd', (x0 + x1) / 2, from - 0.05, (z0 + z1) / 2); };
    roof(137.3, 152, 76.9, 84.1, y0 + 4.4); win(2, 152.1, y0 + 7, 79, 1); win(2, 152.1, y0 + 10.5, 79, 1); roof(172, 179.6, 75.1, 87.1, yh + 4.3); win(4, 179.72, yh + 5.6, 76.9, 1); win(4, 171.9, yh + 5.6, 76.9, 1);
    { const x = 137.18; X(0.1, 3, 3.4, '#15191b', x, y0 + 1.5, 69.6); for (let i = 0; i <= 12; i++) X(0.05, 2.9, 0.05, '#2b3136', x - 0.08, y0 + 1.5, 68 + i * 0.27); X(0.08, 0.08, 3.4, '#2b3136', x - 0.08, y0 + 2.4, 69.6); X(0.5, 5, 0.6, tan, x - 0.1, y0 + 2.5, 71.7); X(0.5, 5, 0.6, tan, x - 0.1, y0 + 2.5, 76.7); } // 第一扇門
    { const x = 137.2; X(0.12, 4.6, 4.5, '#4a241c', x, y0 + 2.4, 74.2); for (const z of [72.1, 74.2, 76.3]) X(0.16, 4.7, 0.16, '#dcd9d0', x - 0.04, y0 + 2.4, z); for (const v of [0.1, 1.7, 3.3, 4.7]) X(0.16, 0.16, 4.3, '#dcd9d0', x - 0.04, y0 + v, 74.2); for (let i = 0; i < 14; i++) for (let k = 0; k < 14; k++) (i + k) % 2 && X(0.06, 0.13, 0.13, '#8f4a35', x - 0.07, y0 + 0.4 + k * 0.32, 72.35 + i * 0.28); } // 花格磚牆
    X(1.2, 0.1, 0.3, '#fdf6d8', 141, y0 + 4.3, 80.4); X(1.2, 0.1, 0.3, '#fdf6d8', 176, yh + 4.2, 81); X(0.06, 0.55, 0.35, '#f4f2ea', 141, y0 + 1.7, 83.92);
    for (const z of [77.4, 83.6]) X(0.8, 4.5, 0.8, tan, 151.7, y0 + 2.2, z); X(3, 0.45, 0.5, '#d9d6cd', 154.2, y0 + 0.22, 77.5); X(3, 0.45, 0.5, '#d9d6cd', 154.2, y0 + 0.22, 83.5);
    for (const [z, w] of [[75.5, 0.7], [80, 0.8], [84.6, 0.8], [87, 0.6]]) X(0.9, 4.4, w, tan, 179.35, yh + 2.1, z); X(0.12, 4.2, 1.9, '#4a241c', 173, yh + 2.1, 85.8); for (const v of [0.2, 2.1, 4]) X(0.18, 0.12, 1.9, '#dcd9d0', 172.95, yh + v, 85.8); for (const z of [79.9, 84.6]) X(2.4, 0.95, 0.35, '#a5a198', 180.8, yh - 0.35, z);
    for (let i = 0; i < 22; i++) { const x = 157.5 + i * 0.68, y = Math.max(0, (i + 0.5) / 22) * (yh - y0) + y0; X(0.7, 1.1, 0.75, '#b9b5aa', x, y + 0.15, 80.3); if (i % 2) ball(rand(0.34, 0.48), pick(leafy), x - b.x, y + 0.85, 80.3 - b.z, g); } }, // 樓梯中間的花台
  國研大樓(b, g) { // 灰色翼牆、白色圓塔、屋簷
    const X = (w, h, d, c, x, y, z) => box(w, h, d, c, x - b.x, y, z - b.z, g), gray = '#9fa3a3', white = '#e6e8e6'; tube(5.6, 5.6, b.h + 3.5, 26, white, 113.5 - b.x, (b.h + 3.5) / 2, 474.5 - b.z, g); for (let f = 0; f < 5; f++) for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.36, m = X(0.75, 1, 0.12, '#3d4d57', 113.5 + Math.sin(a) * 5.62, 2.6 + f * 3.3, 474.5 + Math.cos(a) * -5.62); m.rotation.y = -a; }
    for (let i = 0; i < 9; i++) { const z = 486 + i * 3.6; X(1, 9 + (i % 9) * 0.25, 0.7, gray, 109.35, 4.6, z); X(1.2, 0.8, 3.2, gray, 109.4, 9 + i * 0.25, z); } X(24, 0.6, 67, '#c9cbc8', 121, b.h + 1.1, 503.5); X(26, 0.5, 4.5, gray, 125, 4.6, 469.6); for (let i = 0; i < 5; i++) X(0.7, 4.6, 0.7, gray, 114 + i * 5.6, 2.2, 468); const s = goldWord(g, '國際研究大樓', 9, 1.1, 118, 126 - b.x, 5.7, 469.2 - b.z, '#f7f4ea'); s.rotation.y = Math.PI; X(9.6, 1.4, 0.2, '#4b5257', 126, 5.7, 469.35); X(8, 3.4, 0.2, '#26343c', 126, 1.8, 471.3); },
  電資大樓(b, g) { // 東北角：沒有窗的牆、白色橫帶、每層一個小陽台；東側的門廳
    const X = (w, h, d, c, x, y, z) => box(w, h, d, c, x - b.x, y, z - b.z, g), fh = b.h / 10, red = '#93402f', wt = '#cfc8ba', y0 = high(294, 95) - b.base - 1.5;
    X(8.9, b.h - y0, 0.5, red, 294.9, (b.h + y0) / 2, 101.05); X(0.5, b.h - y0, 13, red, 290.85, (b.h + y0) / 2, 94.8);
    for (let f = 3; f < 10; f++) { const y = f * fh + 0.3; if (y < y0 + 2) continue; X(8.95, 0.5, 0.6, wt, 294.9, y, 101.05); X(0.6, 0.5, 13.05, wt, 290.85, y, 94.8); X(2.7, 1.15, 2.5, '#b9b3a8', 292.4, y + 0.35, 99.7); X(2.5, 1.9, 0.1, '#241c1c', 292.4, y + 1.85, 100.75); }
    X(2.7, 1.4, 2.5, '#b9b3a8', 292.4, b.h + 0.2, 99.7);
    const e = 299.05, v = high(301, 127) - b.base; X(0.3, 5.4, 17, '#2a1c1a', e + 0.12, v + 2.9, 127); for (let i = 0; i < 6; i++) X(0.9, 5.6, 0.9, '#a14a36', e + 0.6, v + 2.9, 119 + i * 3.2); X(1.1, 0.8, 17.6, '#a14a36', e + 0.6, v + 6, 127); X(1.2, 0.2, 17.8, '#d3bfa6', e + 0.6, v + 6.45, 127);
    for (const z of [123.8, 130.2]) X(0.12, 2.5, 2.4, '#d9d6cc', e + 0.32, v + 1.8, z); for (let k = 0; k < 3; k++) X(1.9 - k * 0.45, 0.17, 16.6, k % 2 ? '#c9c4b8' : '#b5afa3', e + 0.95 - k * 0.22, v + 0.1 + k * 0.17, 127); },
  H棟宿舍(b, g) { const y = high(317, 78) - b.base, X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, y + v, z - b.z, g), br = '#b0523a'; X(10.5, 2.2, 1.6, br, 317, 5, 79.3); X(10.8, 0.2, 1.8, '#d3bfa6', 317, 6.2, 79.3); X(9.6, 3.7, 0.2, '#2a2f33', 317, 1.9, 79.95); for (const k of [-4.6, -1.6, 1.6, 4.6]) X(0.5, 3.8, 0.6, br, 317 + k, 1.9, 79.7); for (const k of [-0.75, 0.75]) X(1.3, 2.6, 0.12, '#6d8791', 317 + k, 1.35, 79.75); for (const x of [-3.1, 3.1]) for (let i = 0; i < 8; i++) X(2.3, 0.12, 0.12, '#c7cac8', 317 + x, 0.6 + i * 0.4, 79.75); goldWord(g, 'H棟女生宿舍', 7.6, 1.2, 150, 317 - b.x, y + 5.05, 78.48 - b.z).rotation.y = Math.PI; },
  圖資大樓(b, g) { // 通往理工學院的空橋
    const X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, v, z - b.z, g), br = '#a34c38'; { const y0 = 14.4 - b.base, xs = [92, 100.5, 109, 117.5, 126]; X(37.4, 7.2, 3.6, br, 109.3, y0 + 9.2, 71.3); X(37.6, 0.35, 3.8, '#c9b3a2', 109.3, y0 + 5.5, 71.25); for (const f of [7.6, 11]) { X(37.5, 0.3, 3.75, '#8f3d2a', 109.3, y0 + f + 1.5, 71.25); for (let i = 0; i < 12; i++) X(2.1, 1.3, 0.12, '#33434c', 92.6 + i * 3.05, y0 + f + 0.2, 69.46); } for (const x of xs) { tube(0.55, 0.55, 5.6, 14, br, x - b.x, y0 + 2.7, 70.2 - b.z, g); MAP.walls.push({kind: 'pier', points: [[x - 0.35, 70.2], [x + 0.35, 70.2]], box: [x - 0.35, 70.2, x + 0.35, 70.2]}); } for (const [x, w] of [[96.2, 6.6], [121.7, 6.6]]) { X(w, 0.65, 0.45, '#d9d6cd', x, y0 + 0.32, 70.2); MAP.walls.push({kind: 'bed', top: 0.6, points: [[x - w / 2, 70.2], [x + w / 2, 70.2]], box: [x - w / 2, 70.2, x + w / 2, 70.2]}); } X(36, 5.2, 0.2, '#6b2f25', 109.3, y0 + 2.6, 72.75); X(6.4, 2.9, 0.16, '#e9c98a', 109.3, y0 + 1.45, 72.6); for (let i = 0; i <= 4; i++) X(0.12, 2.9, 0.2, '#2b2f33', 106.1 + i * 1.6, y0 + 1.45, 72.55); X(6.6, 0.16, 0.2, '#2b2f33', 109.3, y0 + 2.95, 72.55); for (const x of [97, 121.5]) { X(7, 1.3, 0.14, '#cfd3c9', x, y0 + 1.9, 72.6); for (let i = 0; i <= 5; i++) X(0.1, 1.3, 0.2, '#2b2f33', x - 3.5 + i * 1.4, y0 + 1.9, 72.55); } goldWord(g, '圖書與資訊大樓', 7.6, 0.8, 100, 109.3 - b.x, y0 + 4.2, 72.5 - b.z).rotation.y = Math.PI; } X(10.4, 1.5, 3.4, br, 84.4, 8.6, 80.5); X(10.4, 0.9, 3.4, br, 84.4, 11.3, 80.5); for (const z of [78.85, 82.15]) { X(10.4, 1.6, 0.1, '#4c616c', 84.4, 10.1, z); for (let i = 0; i < 9; i++) X(0.1, 1.6, 0.16, '#dfe2df', 80.2 + i * 1.05, 10.1, z); } for (let i = 0; i < 9; i++) { X(0.5, 0.85, 1, '#dddbd2', 89.2, 0.5, 84 + i * 1.35); if (i < 6) X(0.45, 0.85, 1, '#dddbd2', 128.5, 0.5, 86 + i * 1.35); } const bar = (x, z, w) => { for (const k of [-1, 1]) X(0.1, 0.95, 0.1, '#e0a02e', x + k * w / 2, 0.48, z); for (const v of [0.4, 0.95]) X(w + 0.1, 0.1, 0.1, '#e0a02e', x, v, z); }; bar(129.6, 77.2, 1.9); bar(84.6, 77.6, 2.6); for (let i = 0; i < 12; i++) for (const k of [-0.3, 0.3]) X(0.09, 0.9, 0.09, i % 2 ? '#e8c93c' : '#26282b', 80 + 0.3 + k, 0.4, 84 + i * 1.1).rotation.z = k * 1.6; X(6, 1.5, 3.4, br, 130.2, 8.6, 80.5); X(6, 0.9, 3.4, br, 130.2, 11.3, 80.5); for (const z of [78.85, 82.15]) { X(6, 1.6, 0.1, '#4c616c', 130.2, 10.1, z); for (let i = 0; i < 6; i++) X(0.1, 1.6, 0.16, '#dfe2df', 127.8 + i, 10.1, z); } },
};
const sign = text => new THREE.MeshBasicMaterial({map: canvasTex(512, 112, g => {
  g.fillStyle = '#3b1f2b'; g.fillRect(0, 0, 512, 112);
  g.fillStyle = '#fff6e6'; g.font = '900 68px "Noto Sans TC","PingFang TC",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 60, 480);
})});
function arcade(b, g) { // 長廊：磚柱、水泥梁、天花板，上面樓層蓋在走廊上
  const {line: [[ax, az], [bx, bz]], depth: D, clear: H} = b.arcade, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, s = Math.sign(D), nx = uz * s, nz = -ux * s, w = Math.abs(D), rot = Math.atan2(ux, uz), n = Math.round(l / 5.2), P = (t, o) => [ax + ux * t + nx * o - b.x, az + uz * t + nz * o - b.z];
  const face = (p, q, u) => { const k = [p[0], H, p[1], q[0], H, q[1], q[0], b.h, q[1], p[0], H, p[1], q[0], b.h, q[1], p[0], b.h, p[1]], o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(k, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute((F => [0, 0, u, 0, u, F, 0, 0, u, F, 0, F])(Math.round((b.h - H) / 3.5)), 2)); o.computeVertexNormals(); mesh(o, facade(b.color), 0, 0, 0, g); };
  face(P(0, 0), P(l, 0), Math.round(l / 3.4)); face(P(0, 0), P(0, w), 1); face(P(l, 0), P(l, w), 1);
  const slab = (o, ww, y, h, c) => { const q = P(l / 2, o); box(ww, h, l, c, q[0], y, q[1], g).rotation.y = rot; }; slab(w / 2, w, H + 0.1, 0.2, '#e8e2d6'); slab(w / 2, w + 0.1, b.h + 0.1, 0.25, '#d9c7ae'); slab(0, 0.5, b.h + 0.3, 0.8, '#efdfc6'); slab(0.55, 1.1, H - 0.2, 0.5, '#aaa498');
  for (let i = 0; i <= n; i++) { const t = Math.min(l - 0.7, Math.max(0.7, i * l / n)), q = P(t, 0.85), X = q[0] + b.x, Z = q[1] + b.z, y = high(X, Z) - b.base, m = P(t, w / 2); box(1.7, H - y + 0.6, 1.15, '#a94a33', q[0], (H + y) / 2 - 0.3, q[1], g).rotation.y = rot; box(1.76, 0.35, 1.21, '#8f3d2a', q[0], y + 0.17, q[1], g).rotation.y = rot; box(w, 0.6, 0.75, '#b7b1a5', m[0], H - 0.3, m[1], g).rotation.y = rot;
    const k = P(t, 1.82); box(0.22, 0.42, 0.24, '#1d1d20', k[0], y + 3.4, k[1], g).rotation.y = rot; MAP.walls.push({kind: 'pier', points: [[X - 0.3, Z], [X + 0.3, Z]], box: [X - 0.3, Z, X + 0.3, Z]});
    if (i < n && i % 6 !== 2 && !b.ways?.some(v => Math.abs(P(t + l / n / 2, 0)[1] + b.z - (v[1] + v[3]) / 2) < 4) && pip(b.poly, P(t + l / n / 2, w + 0.6)[0] + b.x, P(t + l / n / 2, w + 0.6)[1] + b.z)) { const c = P(t + l / n / 2, w - 0.06), v = high(c[0] + b.x, c[1] + b.z) - b.base; if (i % 3 === 0) box(0.14, 1.5, 3, '#3c4650', c[0], v + 1.6, c[1], g).rotation.y = rot; else if (i % 3 === 1) box(0.16, 1.6, 3.4, '#cfc6b6', c[0], v + 4.9, c[1], g).rotation.y = rot; } }
}
function adminFront(b, g) { // 行政大樓正面：四根圓柱、出挑的上層、弧形陽台
  const [[ax, az], [bx, bz]] = b.front, W = Math.hypot(bx - ax, bz - az), G = new THREE.Group(), con = '#bdb3a2', dk = '#22262b', br = '#a9503c'; G.position.set((ax + bx) / 2 - b.x, 0, (az + bz) / 2 - b.z); G.rotation.y = Math.atan2(-(bz - az), bx - ax); g.add(G);
  const X = (w, h, d, c, x, y, z) => box(w, h, d, c, x, y, z, G), D = 38.7;
  X(W - 5, 16, 0.5, br, 0, 8, -3.7); X(W - 2, 0.25, 6.4, '#c2bcb0', 0, 0.05, -0.6); X(24, 0.14, 1.2, '#c2bcb0', 0, -0.03, 3.1);
  for (const x of [-11, 11]) { for (const [y, h] of [[2, 3.2], [5.9, 2]]) for (const k of [-3.1, 0, 3.1]) X(2.6, h, 0.2, dk, x + k, y, -3.4); } // 一、二樓
  X(10.4, 4.3, 0.25, dk, 0, 2.2, -3.3); for (let i = -2; i <= 2; i++) X(0.1, 4.3, 0.1, '#6d747a', i * 2.1, 2.2, -3.12); X(10.4, 0.1, 0.1, '#6d747a', 0, 3.1, -3.12); X(14, 0.85, 3, con, 0, 4.9, -2.2); for (const x of [-3.4, 0, 3.4]) X(2.9, 1.7, 0.2, dk, x, 6.3, -3.3);
  for (const [y, w, d] of [[8.7, W - 4, 3.6], [12.2, W - 3, 3.8], [15.5, W - 2, 4]]) X(w, 0.75, d, con, 0, y, -d / 2 - 0.2); // 樓板
  for (const y of [10.45, 13.85]) for (let i = 0; i < 9; i++) { X(3.5, 2.3, 0.2, dk, (i - 4) * 4.25, y, -3.3); for (const k of [-0.9, 0, 0.9]) X(0.05, 2.3, 0.05, '#59606a', (i - 4) * 4.25 + k, y, -3.17); X(3.5, 0.05, 0.05, '#59606a', (i - 4) * 4.25, y, -3.17); }
  const taper = (y0, y1, w0, w1, f0, f1, c) => { const p = [[-w0 / 2, y0, f0], [w0 / 2, y0, f0], [w1 / 2, y1, f1], [-w1 / 2, y1, f1], [-w0 / 2, y0, -D], [w0 / 2, y0, -D], [w1 / 2, y1, -D], [-w1 / 2, y1, -D]], q = [[0, 1, 2, 3], [1, 5, 6, 2], [5, 4, 7, 6], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]].flatMap(([a, b, c, d]) => [a, b, c, a, c, d]).flatMap(i => p[i]), o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); o.computeVertexNormals(); mesh(o, c, 0, 0, 0, G); };
  taper(15.9, 17.6, W - 5, W + 1, -1.2, 0.8, con); taper(17.6, 20.6, W + 1, W, 0.8, 0.5, br); taper(20.6, 25.2, W, W - 3, 0.5, -0.7, br); X(W + 0.4, 0.3, 0.6, con, 0, 20.6, 0.45); X(W + 1.2, 0.3, 0.5, con, 0, 17.6, 0.75);
  for (let i = 0; i < 11; i++) { X(3.3, 1.6, 0.2, '#38505a', (i - 5) * 4.05, 19.2, 0.68); for (const k of [-0.8, 0, 0.8]) X(0.06, 1.6, 0.06, '#8d979b', (i - 5) * 4.05 + k, 19.2, 0.8); X(0.4, 2.9, 0.4, con, (i - 5.5) * 4.05, 19.1, 0.72); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) X(0.2, 1.6, 3.4, '#38505a', s * (W / 2 + 0.28), 19.2, -2.6 - i * 4.5); // 側面的窗
  const arch = new THREE.Shape(); arch.moveTo(-5, 0); arch.lineTo(5, 0); arch.lineTo(5, 0.9); arch.quadraticCurveTo(0, 2.6, -5, 0.9); arch.closePath(); for (const [k, c, z] of [[1.08, '#8a3a2a', 0.42], [1, '#ecd9ae', 0.5]]) { const m = mesh(new THREE.ShapeGeometry(arch, 8), c, 0, 20.95, z, G); m.scale.set(k, k, 1); m.rotation.x = -0.25; } for (let i = -4; i <= 4; i++) X(0.07, 1.5, 0.06, '#b79a68', i * 1.1, 21.7, 0.42).rotation.x = -0.25;
  const hue = [['#d8487a', '#f0a24a', '#bfe0d6'], ['#3f97a8', '#8fcbbf', '#f3e7bd'], ['#d99a3a', '#f3d98a', '#c8e2d8'], ['#3f8fb0', '#9ad0cb', '#e9efd8']]; // 四根圓柱，下半段彩繪
  [-16.8, -6.4, 6.4, 16.8].forEach((x, i) => { tube(0.75, 0.75, 16, 14, con, x, 8, -0.6, G); hue[i].forEach((c, k) => tube(0.79, 0.79, 1.75, 14, c, x, 1 + k * 1.75, -0.6, G)); X(1, 0.9, 2.2, con, x, 15.6, 0.1); });
  tube(6.2, 5.9, 2.3, 26, br, 0, 9.3, -2.6, G); tube(6.35, 6.35, 0.3, 26, con, 0, 10.5, -2.6, G); tube(6, 6, 0.35, 26, con, 0, 8.05, -2.6, G); for (let i = 0; i <= 18; i++) { const a = -1.35 + i * 0.15; X(0.06, 0.8, 0.06, '#2b2b2e', Math.sin(a) * 6.1, 11, -2.6 + Math.cos(a) * 6.1); } const ring = mesh(new THREE.TorusGeometry(6.1, 0.05, 5, 24, Math.PI), '#2b2b2e', 0, 11.4, -2.6, G); ring.rotation.x = Math.PI / 2;
  const word = (t, w, h, px, x, y, z, c = '#e8c069', bend) => { const m = new THREE.Mesh(bend ? new THREE.CylinderGeometry(bend, bend, h, 18, 1, true, -w / bend / 2, w / bend) : new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(1024, Math.round(1024 * h / w), g => { g.fillStyle = c; g.font = `900 ${px}px "Noto Sans TC","PingFang TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 512 * h / w, 1000); })})); m.position.set(x, y, z); G.add(m); return m; };
  word('行　政　大　樓', 9.4, 1.5, 120, 0, 9.55, -2.6, '#ecc774', 6.27); word('Administration Building', 6, 0.5, 70, 0, 8.65, -2.6, '#d8b878', 6.2); word('National Sun Yat-sen University', 10.5, 0.7, 60, 0, 4.92, -0.66, '#8a5a2a'); word('國　立　中　山　大　學', 24, 1.4, 56, 0, 24.2, -0.36, '#e0b565').rotation.x = -0.25;
  for (const x of [-13.6, 13.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7), new THREE.MeshLambertMaterial({map: canvasTex(128, 344, g => { const r = g.createLinearGradient(0, 0, 0, 344); r.addColorStop(0, '#a9dbe6'); r.addColorStop(0.45, '#f5f3e6'); r.addColorStop(0.8, '#f2a9b8'); r.addColorStop(1, '#d8487a'); g.fillStyle = r; g.fillRect(0, 0, 128, 344); g.strokeStyle = '#3f97a8'; g.lineWidth = 7; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 60 + i * 22); g.bezierCurveTo(40, 20 + i * 22, 80, 110 + i * 22, 128, 60 + i * 22); g.stroke(); } })})); m.position.set(x, 4, -3); G.add(m); }
  for (const x of [-6.6, 6.6]) { X(2, 1.5, 2.4, '#a8a196', x, 0.75, 3.2); X(2.2, 0.2, 2.6, '#b9b2a6', x, 1.55, 3.2); const s = '#79756d'; X(0.85, 0.7, 1.4, s, x, 2, 3); X(0.9, 1.2, 0.7, s, x, 2.5, 3.5).rotation.x = -0.15; ball(0.62, s, x, 3.3, 3.75, G); X(0.5, 0.4, 0.35, s, x, 3.15, 4.3); for (const k of [-0.28, 0.28]) X(0.24, 1, 0.24, s, x + k, 2.1, 4.05); } // 石獅
  tube(0.05, 0.06, 5, 6, '#d8d8d2', 0, 27.6, -1.6, G); X(1.9, 1.2, 0.04, '#d0202c', 1, 29.3, -1.6); X(0.95, 0.6, 0.06, '#1f3f94', 0.5, 29.6, -1.6);
  for (const s of [-1, 1]) { // 兩側花圃：修剪成一層層的松、圓球灌木、白花盆
    for (const [x, z] of [[17.5, 6.5], [20.5, 9]]) { tube(0.1, 0.16, 3.4, 6, '#6b5744', s * x, 1.7, z, G); for (let i = 0; i < 7; i++) { const a = i * 2.2, m = ball(0.75 - i * 0.06, pick(leafy), s * x + Math.sin(a) * (0.85 - i * 0.1), 0.9 + i * 0.42, z + Math.cos(a) * (0.85 - i * 0.1), G); m.scale.y = 0.5; } }
    for (const [x, z, r] of [[14.6, 9, 0.8], [16, 11, 0.9], [20, 12.5, 1]]) ball(r, '#7f9a3a', s * x, r * 0.6, z, G); X(8, 0.7, 0.8, '#4a7a3b', s * 17, 0.3, 13.6); X(7, 0.5, 1, '#d9b93f', s * 17.4, 0.25, 14.7); X(8.5, 0.12, 11, '#8a9a52', s * 17.4, 0.02, 9);
    for (const x of [10.5, 13]) { tube(0.9, 0.5, 0.7, 12, '#e9e6de', s * x, 0.45, 4.2, G); for (let i = 0; i < 6; i++) { const m = X(0.12, 1.4, 0.3, '#4f8a45', s * x, 1.2, 4.2); m.rotation.set(0.75, i * 1.05, 0, 'YXZ'); m.translateY(0.3); } } }
  const pier = (x, z) => { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position), a = v.x + b.x, c = v.z + b.z; MAP.walls.push({kind: 'pier', points: [[a - 0.4, c], [a + 0.4, c]], box: [a - 0.4, c, a + 0.4, c]}); }; for (const x of [-16.8, -6.4, 6.4, 16.8]) pier(x, -0.6); for (const x of [-6.6, 6.6]) pier(x, 3.2);
}
const board = (g, t, sub_, bg, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: canvasTex(512, Math.round(512 * h / w), c => { const H = 512 * h / w; c.fillStyle = bg; c.fillRect(0, 0, 512, H); c.fillStyle = '#ffffff22'; c.beginPath(); c.ellipse(420, H, 170, H * 0.45, 0, 0, 7); c.fill(); c.fillStyle = '#fdfbf2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${H * 0.5 | 0}px "Noto Sans TC","PingFang TC",sans-serif`; c.fillText(t, 256, H * (sub_ ? 0.4 : 0.54), 480); if (sub_) { c.font = `700 ${H * 0.2 | 0}px sans-serif`; c.fillText(sub_, 256, H * 0.8, 480); } })})); m.position.set(x, y, z); g.add(m); return m; };
function wingFront(b, g) { // 活動中心東翼：一層層外挑的磚牆板、內縮的暗窗帶（照使用者的照片）
  const X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, v, z - b.z, g), br = '#b5604b', br2 = '#a8553f', dk = '#23292d', gl = '#52656e', con = '#a9a69c', x0 = 43.4, x1 = 87.4, W = x1 - x0, m = (x0 + x1) / 2, Z = 42.0;
  X(W, b.h - 0.3, 0.12, dk, m, b.h / 2 - 0.1, Z);
  for (const [y, h, d, c, a = x0, e = x1] of [[3.4, 1.6, 1.3, br, x0, 74], [7.8, 2, 1.1, br], [11.7, 2.4, 1.5, br2], [16.8, 3.8, 1.1, br]]) X(e - a, h, d, c, (a + e) / 2, y, Z + d / 2);
  X(13, 2.9, 2.1, br, 80.9, 11.6, Z + 1.05); X(10.6, 3.2, 1.7, br2, 82.1, 8.3, Z + 0.85); X(1.6, 11.6, 1.7, br, x0 + 0.8, 5.8, Z + 0.85); // 右端外挑的量體、左邊的柱
  for (const x of [54.6, 63.4, 72.2, 81]) { X(0.8, 2.7, 0.8, con, x, 5.5, Z + 0.5); X(0.8, 1.8, 0.5, con, x, 9.7, Z + 0.25); X(0.8, 2.1, 0.5, con, x, 13.9, Z + 0.25); }
  for (const [y, h] of [[9.65, 1.6], [13.9, 1.9]]) { X(W - 3, h, 0.08, gl, m, y, Z + 0.1); for (let x = x0 + 2; x < x1; x += 1.45) X(0.09, h, 0.1, '#1c2124', x, y, Z + 0.16); X(W - 3, 0.09, 0.1, '#1c2124', m, y + 0.35, Z + 0.16); }
  X(20, 0.07, 0.07, '#e6e8e6', 54, 4.55, Z + 1.2); for (let x = 45; x < 64; x += 2.2) X(0.06, 0.4, 0.06, '#e6e8e6', x, 4.35, Z + 1.2); // 走廊扶手
  const ac = (x, y, z, s = 1) => { X(1.1 * s, 0.85 * s, 0.45, '#e4e2da', x, y, z); const f = tube(0.3 * s, 0.3 * s, 0.06, 12, '#6d7073', x - 0.12 - b.x, y, z + 0.24 - b.z, g); f.rotation.x = Math.PI / 2; }; for (let i = 0; i < 4; i++) ac(64.8 + i * 1.7, 13.4, Z + 1.2); for (const [x, y] of [[63.6, 3], [63.6, 3.9], [65.2, 3], [65.2, 3.9], [67.4, 3.3], [68.9, 3.3]]) ac(x, y, Z + 1.6, 1); X(1.2, 2.4, 0.7, '#dcdad2', 61.6, 3.1, Z + 1.7); ac(46.4, 9.4, Z + 0.7);
  for (let i = 0; i < 12; i++) { const x = 65 + i * 1.5, q = X(0.35, 0.9, 0.35, i % 3 ? '#9c2f52' : '#4a7a3b', x, 4.7, Z + 0.5); q.rotation.y = i; } // 走廊邊的盆栽
  board(g, '校園書局', 'Campus Bookstore', '#1f4a36', 8.4, 1.9, 50.2 - b.x, 8.1, Z + 1.75 - b.z); board(g, '郵局　POST', '', '#1c8f55', 6.4, 1.4, 66.4 - b.x, 7.9, Z + 1.2 - b.z); board(g, '附設醫務室', 'Clinic', '#2f9f78', 4.6, 1.2, 84.4 - b.x, 7.6, Z + 1.8 - b.z);
  const L = (x, z) => high(x, z) - b.base; for (let x = 66; x < 86; x += 1.3) { const y = L(x, 44.6); X(1.35, 0.7, 0.9, pick(['#3f6b34', '#4a7a3b']), x, y + 0.3, 43.9); X(1.35, 0.45, 0.8, pick(['#e3c33a', '#d9b93f', '#e8e4d2']), x, y + 0.2, 44.7); X(1.32, 0.4, 0.25, '#a5a198', x, y + 0.15, 45.4).rotation.z = 0.04; }
  for (const [x, c] of [[62.2, '#1f7a46'], [63.3, '#c62f38']]) { const y = L(x, 45); X(0.75, 1, 0.55, c, x, y + 0.95, 45); X(0.8, 0.12, 0.6, c, x, y + 1.5, 45); X(0.2, 0.5, 0.2, '#4b4f4c', x, y + 0.25, 45); } // 郵筒
}
const TEAL = (() => { const t = canvasTex(128, 64, c => { const G = c.createLinearGradient(0, 0, 40, 64); G.addColorStop(0, '#8fe0cf'); G.addColorStop(0.5, '#4fae9f'); G.addColorStop(1, '#2f7f78'); c.fillStyle = G; c.fillRect(0, 0, 128, 64); c.fillStyle = '#23383c55'; c.fillRect(64, 0, 32, 64); c.fillStyle = '#eef1ef'; for (let i = 0; i < 4; i++) c.fillRect(i * 32, 0, 4, 64); c.fillRect(0, 0, 128, 3); c.fillRect(0, 61, 128, 3); }); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({map: t}); })();
function hotel(b, g) { // 西子灣沙灘會館：白色外斜樓板、藍綠帶狀窗、屋頂圓形瞭望塔
  const V = b.poly.map(([x, z]) => [x - b.x, z - b.z]), n = V.length, area = V.reduce((s, p, i) => { const q = V[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1, N = V.map((p, i) => { const q = V[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l * sg, -(q[0] - p[0]) / l * sg]; });
  const out = d => V.map((p, i) => { const a = N[(i + n - 1) % n], c = N[i], k = Math.max(0.45, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) / k * d, p[1] + (a[1] + c[1]) / k * d]; });
  const WHITE = new THREE.MeshLambertMaterial({color: '#fbfbf8'});
  const band = (d0, y0, d1, y1, m) => { const A = out(d0), B = out(d1), P = [], U = [], Q = [], glassy = m === TEAL; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.max(1, Math.round(Math.hypot(V[j][0] - V[i][0], V[j][1] - V[i][1]) / 5.6)), q = [[A[i], y0, 0, 0], [A[j], y0, l, 0], [B[j], y1, l, 1], [B[i], y1, 0, 1]], up = glassy ? 0.2 : 1.1, s = Math.hypot(1, up); for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) { P.push(q[k][0][0], q[k][1], q[k][0][1]); U.push(q[k][2], q[k][3]); Q.push(N[i][0] / s, up / s, N[i][1] / s); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); const M = mesh(o, glassy ? TEAL : WHITE, 0, 0, 0, g); M.receiveShadow = false; };
  const W = '#f5f6f3', F = b.h / 4; for (let f = 0; f < 4; f++) { const y = f * F; band(0, y, 0, y + F - 1.45, TEAL); band(0, y + F - 1.45, 0.95, y + F, W); band(0.95, y + F, 0, y + F, '#e4e6e2'); band(0, y - 0.02, 0.1, y + 0.45, W); }
  V.forEach((p, i) => { const q = V[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k <= Math.floor(l / 11); k++) { const t = l < 11 ? 0 : k / Math.floor(l / 11), c = N[i]; box(0.5, b.h, 0.5, W, p[0] + (q[0] - p[0]) * t - c[0] * 0.24, b.h / 2, p[1] + (q[1] - p[1]) * t - c[1] * 0.24, g).rotation.y = Math.atan2(c[0], c[1]); } });
  const roof = plate(b.poly, '#dfe1dc', b.h, g); roof.position.set(-b.x, b.h, -b.z); roof.castShadow = true;
  const x = -27.5 - b.x, z = 409 - b.z, y = b.h, T = (r1, r0, h, v, c) => tube(r1, r0, h, 30, c, x, y + v + h / 2, z, g); T(4.6, 4.6, 1.4, 0, W); T(7.6, 6, 1.7, 1.3, W); T(7.9, 7.5, 2.1, 3, '#2b3438'); T(8.6, 8.2, 1.3, 5.1, W); T(8.3, 8.6, 0.3, 6.4, '#e4e6e2'); T(3.9, 4.1, 2.2, 6.6, W);
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, m = box(0.22, 2.3, 0.6, W, x + Math.sin(a) * 7.85, y + 4.05, z + Math.cos(a) * 7.85, g); m.rotation.set(0.17, a, 0, 'YXZ'); }
  const e = goldWord(g, '西子灣沙灘會館', 11, 1.25, 118, 2.15 - b.x, b.h - 0.65, 383 - b.z, '#4a5a60'); e.rotation.set(0, Math.PI / 2, 0); box(0.12, 1.5, 12, W, 2.05 - b.x, b.h - 0.65, 383 - b.z, g); // 面蓮海路的入口
  { const lx = 1.1 - b.x; box(3.4, 0.35, 9, W, lx + 1.6, 3.5, 374 - b.z, g); for (const k of [-3.8, 3.8]) box(0.4, 3.6, 0.4, W, lx + 2.9, 1.7, 374 + k - b.z, g); box(0.2, 2.8, 6, '#2f4a50', lx + 0.15, 1.4, 374 - b.z, g); }
  for (let i = 0; i < 6; i++) { const X = -52 - b.x, Z = 382 + i * 6.2 - b.z, h = high(-52, 382 + i * 6.2) - b.base, th = i % 3 === 1; tube(0.05, 0.05, 2.6, 5, '#8a6a48', X, h + 1.3, Z, g); mesh(new THREE.ConeGeometry(1.9, th ? 1.2 : 0.6, 10), th ? '#c9a463' : '#f5f2e8', X, h + 2.7, Z, g); for (const k of [-0.95, 0.95]) { box(2, 0.14, 0.7, '#a9713f', X, h + 0.35, Z + k, g); box(0.8, 0.12, 0.7, '#a9713f', X + 1.25, h + 0.55, Z + k, g).rotation.z = 0.6; } } // 沙灘傘與躺椅
}
function blockBuilding(b) {
  const g = new THREE.Group();
  if (b.style === 'admin' && !b.part) { g.add(blockBuilding({...b, part: true, h: 16})); adminFront(b, g); return bake(g); }
  if (b.style === 'library' && !b.part) { g.add(blockBuilding({...b, part: true, h: 33})); libraryFront(b, g); FEATURE[b.name](b, g); return bake(g); }
  if (b.style === 'cafe' && !b.part) { g.add(blockBuilding({...b, part: true, poly: b.poly.filter(p => p[0] < 1)})); cafeFront(b, g); return bake(g); }
  if (b.style === 'gym' && !b.part) { g.add(blockBuilding({...b, part: true, h: 10})); gymFront(b, g); return bake(g); }
  if (b.style === 'wing' && !b.part) { g.add(blockBuilding({...b, part: true})); wingFront(b, g); return bake(g); }
  if (b.name === '中山貨櫃創業基地') { containers(b, g); return bake(g); }
  if (b.style === 'hotel') { hotel(b, g); return bake(g); }
  if (b.style === 'tunnel') { tunnelFront(b, g); return bake(g); }
  if (b.style === 'tunnel-old') {
    box(b.w, b.h, b.d, b.color, 0, b.h / 2, 0, g);
    mesh(new THREE.CircleGeometry(4.6, 24, 0, Math.PI), new THREE.MeshBasicMaterial({color: '#1d1318'}), -b.w / 2 - 0.05, 0.05, 0, g).rotation.y = -Math.PI / 2;
    mesh(new THREE.TorusGeometry(4.8, 0.4, 6, 24, Math.PI), '#e7dcc8', -b.w / 2, 0, 0, g).rotation.y = -Math.PI / 2;
    return g;
  }
  // 依真實外框拉出牆面
  const p = [], uv = [], floors = Math.max(1, Math.round(b.h / 3.5));
  for (const ring of [b.poly, ...b.holes]) ring.forEach(([x0, z0], i) => {
    const [x1, z1] = ring[(i + 1) % ring.length], u = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3.4)); if (Math.hypot(x1 - x0, z1 - z0) < 0.05) return;
    const [a, c, d, e] = [x0 - b.x, z0 - b.z, x1 - b.x, z1 - b.z];
    for (const {s, t, way} of wayParts(b, x0, z0, x1, z1)) { const A = a + (d - a) * s, C = c + (e - c) * s, D = a + (d - a) * t, E = c + (e - c) * t, y = way ? 3.45 : 0, v = y / b.h * floors; p.push(A, y, C, D, y, E, D, b.h, E, A, y, C, D, b.h, E, A, b.h, C); uv.push(u * s, v, u * t, v, u * t, floors, u * s, v, u * t, floors, u * s, floors); }
  });
  for (const w of b.ways ?? []) { const lo = -2.6, len = w[2] - w[0] - 1.3, X = (w[0] + w[2]) / 2 + 0.3, zc = (w[1] + w[3]) / 2; for (const z of [w[1] - 0.12, w[3] + 0.12]) { box(len, 3.45 - lo, 0.26, '#a94a33', X - b.x, (3.45 + lo) / 2, z - b.z, g); box(len, 0.12, 0.3, '#d9c7ae', X - b.x, 3.2, z - b.z, g); } box(len, 0.2, w[3] - w[1] + 0.4, '#e8e2d6', X - b.x, 3.5, zc - b.z, g); for (const k of [-3, 1.5]) box(1.1, 0.08, 0.3, '#fdf6d8', X + k - b.x, 3.36, zc - b.z, g); box(0.5, 0.55, w[3] - w[1] + 0.9, '#d9c7ae', w[0] + 0.9 - b.x, 3.65, zc - b.z, g); for (const z of [w[1] - 0.3, w[3] + 0.3]) box(0.5, 6, 0.5, '#8f3d2a', w[0] + 0.9 - b.x, 0.4, z - b.z, g); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  if (pip(b.poly, (b.poly[0][0] + b.poly[1][0]) / 2 - (b.poly[1][1] - b.poly[0][1]) * 0.01, (b.poly[0][1] + b.poly[1][1]) / 2 + (b.poly[1][0] - b.poly[0][0]) * 0.01) === (geo.attributes.normal.getX(0) * -(b.poly[1][1] - b.poly[0][1]) + geo.attributes.normal.getZ(0) * (b.poly[1][0] - b.poly[0][0]) > 0)) {
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + k], p[i + 3 + k]] = [p[i + 3 + k], p[i + k]]; // 牆面朝外，光影才正確
    for (let i = 0; i < uv.length; i += 6) for (let k = 0; k < 2; k++) [uv[i + k], uv[i + 2 + k]] = [uv[i + 2 + k], uv[i + k]];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  }
  mesh(geo, b.style === 'gym' ? b.color : b.style === 'cafe' ? '#e2dcc3' : facade(b.color, kindOf(b)), 0, 0, 0, g);
  if (b.arcade) arcade(b, g); if (!b.style) relief(b, g); if (!b.style) FEATURE[b.name]?.(b, g);
  const roof = plate(b.poly, '#d9c7ae', b.h, g, b.holes); roof.position.set(-b.x, b.h, -b.z); roof.castShadow = true;
  b.poly.forEach(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], l = Math.hypot(x1 - x0, z1 - z0); if (l > 1) box(0.5, 0.8, l + 0.4, '#efdfc6', (x0 + x1) / 2 - b.x, b.h + 0.3, (z0 + z1) / 2 - b.z, g).rotation.y = Math.atan2(x1 - x0, z1 - z0); });
  return bake(g);
}
const wholeFloor = (b, y) => { const fh = b.h / Math.max(1, Math.round(b.h / 3.5)), f = Math.floor(y / fh), r = y / fh - f; return r < 0.02 ? y : r < 0.27 ? (f + 0.3) * fh - 0.4 : (f + 0.94) * fh - 0.4; }; // 土埋到窗戶一半的那層，整層做成水泥牆，不留半截窗
const footing = new THREE.MeshLambertMaterial({color: '#a39a8d', side: THREE.DoubleSide, flatShading: true});
await document.fonts.load('900 68px "Noto Sans TC"', '文學院').catch(() => {});
for (const b of MAP.buildings) {
  b.box = boxOf(b.poly); b.root = new THREE.Group(); scene.add(b.root);
  const hs = b.poly.flatMap(([x, z], i) => { const q = b.poly[(i + 1) % b.poly.length]; return [high(x, z), high((x + q[0]) / 2, (z + q[1]) / 2)]; }).sort((a, c) => a - c);
  b.base = b.style === 'tunnel' ? high(b.x - Math.cos(rad(b.angle)) * b.w / 2, b.z + Math.sin(rad(b.angle)) * b.w / 2) : b.arcade ? high((b.arcade.line[0][0] + b.arcade.line[1][0]) / 2, (b.arcade.line[0][1] + b.arcade.line[1][1]) / 2) : baseOf(b); b.top = b.base + b.h + 0.6; b.root.position.set(b.x, b.base, b.z);
  { const p = [], low = hs[0] - b.base - 1.5; // 地基：往下補到地面以下，坡上才不會懸空
    b.poly.forEach(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], a = x0 - b.x, c = z0 - b.z, d = x1 - b.x, e = z1 - b.z; for (const {s, t, way} of wayParts(b, x0, z0, x1, z1)) { if (way) continue; const A = a + (d - a) * s, C = c + (e - c) * s, D = a + (d - a) * t, E = c + (e - c) * t; p.push(A, low, C, D, low, E, D, 0, E, A, low, C, D, 0, E, A, 0, C); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); mesh(g, footing, 0, 0, 0, b.root);
    if (!b.style) { const fh = b.h / Math.max(1, Math.round(b.h / 3.5)), P = [], U = []; for (const {a, c, d, e, l, n} of b.poly.map(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], l = Math.hypot(x1 - x0, z1 - z0); let nx = (z1 - z0) / (l || 1), nz = -(x1 - x0) / (l || 1); if (pip(b.poly, (x0 + x1) / 2 + nx * 0.3, (z0 + z1) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; } const n = Math.max(1, Math.round(l / 3.4)), at = t => high(x0 + (x1 - x0) * t + nx * 0.7, z0 + (z1 - z0) * t + nz * 0.7) - b.base; return {a: [x0 - b.x + nx * 0.03, z0 - b.z + nz * 0.03], c: [x1 - b.x + nx * 0.03, z1 - b.z + nz * 0.03], d: at, l, n}; })) { if (l < 3) continue; // 一樓以下露出來的樓層也做成磚牆和窗
        for (let k = 0; k < n; k++) { const y = Math.max(d(k / n), d((k + 1) / n)), m = Math.floor((-y - 0.35 * fh) / fh + 0.35); if (m < 1) continue; { const X = a[0] + (c[0] - a[0]) * (k + 0.5) / n + b.x, Z = a[1] + (c[1] - a[1]) * (k + 0.5) / n + b.z; if (b.ways?.some(w => X > w[0] - 1 && X < w[2] + 1 && Z > w[1] - 1.8 && Z < w[3] + 1.8)) continue; } const p = [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n], q = [a[0] + (c[0] - a[0]) * (k + 1) / n, a[1] + (c[1] - a[1]) * (k + 1) / n]; P.push(p[0], -m * fh, p[1], q[0], -m * fh, q[1], q[0], 0, q[1], p[0], -m * fh, p[1], q[0], 0, q[1], p[0], 0, p[1]); U.push(0, 0, 1, 0, 1, m, 0, 0, 1, m, 0, m); } }
      if (P.length) { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.computeVertexNormals(); mesh(o, facade(b.color, kindOf(b)), 0, 0, 0, b.root); } } }
  { const E = [...b.poly, b.poly[0]], g = new THREE.Group(); let cx = 0, any = false; // 土比一樓地板高的地方
    for (let i = 1; i < E.length; i++) { const [x0, z0] = E[i - 1], [x1, z1] = E[i], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.6) continue; let nx = (z1 - z0) / l, nz = -(x1 - x0) / l; if (pip(b.poly, (x0 + x1) / 2 + nx * 0.3, (z0 + z1) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; } const n = Math.max(1, Math.round(l / 3)), at = k => { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; return [x, z, high(x + nx * 0.7, z + nz * 0.7) - b.base]; };
      if (b.style && b.style !== 'gym' || b.arcade && Math.abs(x0 - x1) < 2 && l > 100) continue; for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1), h = b.style ? Math.max(p[2], q[2]) : wholeFloor(b, Math.max(p[2], q[2])); if (h < 0.3) continue; any = true; const m = box(l / n + 0.02, h + 0.5, 0.24, '#a39a8d', (p[0] + q[0]) / 2 - b.x + nx * 0.06, (h + 0.5) / 2 - 0.1, (p[1] + q[1]) / 2 - b.z + nz * 0.06, g); m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); } } if (any) b.root.add(bake(g)); }
  b.block = blockBuilding(b); b.root.add(b.block); if (b.style === 'tunnel') b.block.rotation.y = rad(b.angle);
  if (!b.name || b.style) continue; const boards = (b.parts ?? [b]).map(p => ({p, m: sign(p.name)})), boardAt = (x, z) => boards.reduce((a, c) => Math.hypot(c.p.x - x, c.p.z - z) < Math.hypot(a.p.x - x, a.p.z - z) ? c : a).m;
  const put = (x, y, z, r, w = 9) => { if (MAP.scenes.some(s => s.props.some(p => p.type === 'hall' && Math.hypot(p.x - b.x - x, p.z - b.z - z) < 10))) return; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4.57), boardAt(b.x + x, b.z + z)); q.position.set(x, y, z); q.rotation.y = r; b.root.add(q); };
  if (b.style === 'tunnel') { const a = rad(b.angle), o = b.w / 2 + 0.7; put(-Math.cos(a) * o, 7.6, Math.sin(a) * o, a - Math.PI / 2); continue; }
  const edges = b.poly.map((p, i) => { const q = b.poly[(i + 1) % b.poly.length]; return {p, q, l: Math.hypot(q[0] - p[0], q[1] - p[1])}; }).sort((a, c) => c.l - a.l).slice(0, 5); // 最長的幾面牆掛招牌
  for (const {p, q, l} of edges) { if (l < 6) continue;
    let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; const cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2; if (pip(b.poly, cx + nx * 0.5, cz + nz * 0.5)) { nx = -nx; nz = -nz; }
    for (let k = 0, n = Math.max(1, Math.round(l / 60)); k < n; k++) { const t = (k + 0.5) / n; const wx = p[0] + (q[0] - p[0]) * t, wz = p[1] + (q[1] - p[1]) * t; put(wx + nx * 0.35 - b.x, Math.min(Math.max(4.6, high(wx + nx * 2, wz + nz * 2) - b.base + 4.2), b.h - 1.4), p[1] + (q[1] - p[1]) * t + nz * 0.35 - b.z, Math.atan2(nx, nz), Math.min(9, l * 0.8)); }
  }
}

/* ==================== 模型匯入 ==================== */
const loader = new GLTFLoader(), mixers = new Set();
function fit(gltf, size, scale, rotate) { // 自動置中、貼地、縮放
  const inner = cloneRig(gltf.scene), wrap = new THREE.Group();
  inner.rotation.y = rad(rotate); inner.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(inner), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  const k = Math.min(size[0] / (s.x || 1), size[1] / (s.y || 1), size[2] / (s.z || 1)) * scale;
  inner.position.set(-c.x, -bb.min.y, -c.z); wrap.add(inner); wrap.scale.setScalar(k);
  wrap.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  if (gltf.animations.length) { wrap.mixer = new THREE.AnimationMixer(inner); wrap.mixer.clipAction(gltf.animations[0]).play(); }
  return wrap;
}
function swap(holder, block, gltf, size, scale, rotate) {
  if (holder.custom) { holder.remove(holder.custom); mixers.delete(holder.custom.mixer); holder.custom = null; }
  block.visible = !gltf;
  if (!gltf) return;
  holder.custom = fit(gltf, size, scale, rotate); holder.add(holder.custom);
  if (holder.custom.mixer) mixers.add(holder.custom.mixer);
}
const SIZE = {car: [2, 1.8, 4.4], moto: [0.8, 1.25, 1.9], monkey: [1.3, 1.3, 1.5]};
const kinds = {car: {name: '所有汽車'}, moto: {name: '所有機車'}, monkey: {name: '所有猴子'}};
for (const k in kinds) Object.assign(kinds[k], {model: null, scale: 1, rotate: 0}, MAP.models[k]);
const dress = (kind, o) => swap(o.root, o.block, kinds[kind].gltf, SIZE[kind], kinds[kind].scale, kinds[kind].rotate);
const target = id => kinds[id] ?? MAP.buildings.find(b => b.id === id);
function refresh(id) {
  if (kinds[id]) { for (const o of id === 'monkey' ? monkeys : vehicles.filter(v => v.type === id)) dress(id, o); return; }
  const b = target(id); swap(b.root, b.block, b.gltf, [b.w, b.h, b.d], b.scale, b.rotate); if (b.root.custom) b.root.custom.rotation.y = rad(b.angle);
}
function discard(o) { scene.remove(o.root); mixers.delete(o.root.custom?.mixer); }

/* ==================== 人、車、猴子的外形 ==================== */
// 車證：猴子騎機車
function drawPermit(g) {
  const o = (x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
  const line = (w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  o(128, 128, 126, '#fff6e6'); o(128, 128, 114, '#ff8a2a'); 
  for (const x of [78, 182]) { o(x, 186, 25, '#2b1b22'); o(x, 186, 10, '#fff6e6'); }
  line(20, '#1f7f8c', [70, 160], [120, 164], [150, 164], [172, 112]); line(9, '#2b1b22', [160, 108], [184, 104]);
  line(17, '#6f4a30', [98, 150], [128, 138], [136, 162]); o(100, 128, 24, '#6f4a30', 32); line(11, '#6f4a30', [106, 112], [140, 122], [166, 106]);
  line(8, '#6f4a30', [80, 150], [54, 140], [52, 112], [66, 104]);
  o(112, 78, 30, '#6f4a30'); o(84, 78, 10, '#f0b79a'); o(120, 84, 21, '#f0b79a', 19); o(114, 78, 4, '#2b1b22'); o(129, 78, 4, '#2b1b22'); line(4, '#2b1b22', [113, 92], [122, 96], [131, 91]);
}
const permitMat = new THREE.MeshBasicMaterial({map: canvasTex(256, 256, drawPermit, $('permit')), transparent: true, alphaTest: 0.5});
const permitGeo = new THREE.CircleGeometry(0.19, 24);
// 教職員停車證：掛在車窗的藍色吊牌，猴子開汽車
function drawStaff(g) {
  g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(4, 4, 184, 248, 20); g.fill(); g.fillStyle = '#1f5fa8'; g.beginPath(); g.roundRect(14, 14, 164, 228, 14); g.fill();
  g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(66, 24, 60, 14, 7); g.fill();
  const o = (x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
  o(96, 84, 27, '#6f4a30'); o(70, 84, 9, '#f0b79a'); o(122, 84, 9, '#f0b79a'); o(96, 90, 19, '#f0b79a', 17); o(89, 84, 4, '#2b1b22'); o(103, 84, 4, '#2b1b22');
  g.fillStyle = '#ff8a2a'; g.beginPath(); g.roundRect(34, 108, 124, 40, 14); g.fill(); o(60, 150, 15, '#2b1b22'); o(132, 150, 15, '#2b1b22'); o(46, 124, 7, '#fff3c0'); o(146, 124, 7, '#fff3c0');
  g.fillStyle = '#fff6e6'; g.font = '900 44px "Noto Sans TC","PingFang TC",sans-serif'; g.textAlign = 'center'; g.fillText('教職員', 96, 216);
}
const staffMat = new THREE.MeshBasicMaterial({map: canvasTex(192, 256, drawStaff, $('staff')), transparent: true, alphaTest: 0.5}), staffGeo = new THREE.PlaneGeometry(0.42, 0.56);

function limb(g, x, y, c, w, h) { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); box(w, h, w, c, 0, -h / 2, 0, p); return p; }
function makePerson({shirt, trousers, hair, cap, vest}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  box(0.6, 0.72, 0.34, vest ?? shirt, 0, 1.12, 0, body); if (vest) box(0.62, 0.1, 0.36, '#fff6e6', 0, 1.1, 0, body);
  ball(0.25, '#e9b48c', 0, 1.72, 0, body);
  if (cap) { tube(0.27, 0.27, 0.16, 10, cap, 0, 1.92, 0, body); box(0.34, 0.05, 0.24, cap, 0, 1.86, 0.28, body); }
  else { const h = ball(0.27, hair, 0, 1.8, -0.05, body); h.scale.y = 0.8; }
  bake(body);
  const parts = [limb(root, -0.16, 0.78, trousers, 0.22, 0.78), limb(root, 0.16, 0.78, trousers, 0.22, 0.78), limb(root, -0.4, 1.44, shirt, 0.17, 0.66), limb(root, 0.4, 1.44, shirt, 0.17, 0.66)];
  scene.add(root); return {root, parts, walk: 0};
}
function swing(p, moving, dt, rate = 9) { p.walk = moving ? p.walk + dt * rate : 0; const s = Math.sin(p.walk) * 0.6; p.parts.forEach((l, i) => l.rotation.x = [s, -s, -s, s][i]); }

const cache = {};
const once = (key, make) => (cache[key] ??= bake(make())).clone(); // 同款共用同一份模型
const wheel = (g, x, y, z, r, w) => tube(r, r, w, 12, '#241c22', x, y, z, g).rotation.z = Math.PI / 2;
const CAR_COLORS = ['#e8e2d6', '#c73e3a', '#3f6fa3', '#4a4a52', '#e2a33b'], MOTO_COLORS = ['#f4efe4', '#26262c', '#2f7fa0', '#c94c3f', '#8fb8a4', '#e6b93c'];
const carShape = c => once('car' + c, () => {
  const g = new THREE.Group();
  box(1.8, 0.62, 4.2, c, 0, 0.62, 0, g); box(1.55, 0.6, 2.1, '#34414f', 0, 1.2, -0.2, g); box(1.5, 0.08, 1.9, c, 0, 1.53, -0.2, g);
  for (const x of [-0.85, 0.85]) for (const z of [-1.3, 1.3]) wheel(g, x, 0.36, z, 0.36, 0.25);
  for (const x of [-0.6, 0.6]) box(0.35, 0.18, 0.05, '#fff3c0', x, 0.68, 2.11, g);
  return g;
});
const motoShape = (c, bare = false) => once('moto' + c + bare, () => { // bare：拆掉後照鏡
  const g = new THREE.Group();
  wheel(g, 0, 0.27, 0.66, 0.27, 0.13); wheel(g, 0, 0.27, -0.62, 0.27, 0.15);
  box(0.36, 0.1, 0.62, '#3a3540', 0, 0.36, 0.16, g); box(0.42, 0.4, 0.86, c, 0, 0.55, -0.48, g); box(0.36, 0.12, 0.8, '#2b2428', 0, 0.81, -0.42, g);
  const shield = box(0.44, 0.66, 0.1, c, 0, 0.72, 0.52, g); shield.rotation.x = -0.2;
  tube(0.035, 0.035, 0.5, 6, '#3a3540', 0, 0.92, 0.45, g); box(0.24, 0.17, 0.2, c, 0, 1.08, 0.46, g); box(0.14, 0.1, 0.05, '#fff3c0', 0, 1.08, 0.58, g);
  box(0.68, 0.05, 0.06, '#241c22', 0, 1.12, 0.4, g);
  if (!bare) for (const x of [-0.3, 0.3]) { tube(0.012, 0.012, 0.22, 4, '#241c22', x, 1.22, 0.42, g); box(0.14, 0.09, 0.03, '#4b5d70', x, 1.34, 0.42, g); }
  box(0.22, 0.13, 0.03, '#f7f7f2', 0, 0.42, -0.95, g); box(0.26, 0.07, 0.05, '#d43a2e', 0, 0.72, -0.92, g);
  return g;
});
const helmetShape = c => once('helmet' + c, () => { const g = new THREE.Group(); ball(0.34, c, 0, 1.8, -0.02, g); box(0.44, 0.17, 0.1, '#26323f', 0, 1.75, 0.29, g); return g; });
const HELMETS = ['#f4efe4', '#26262c', '#c94c3f', '#2f7fa0', '#e6b93c'];
const batonShape = () => once('baton', () => { const g = new THREE.Group(); box(0.09, 0.09, 0.24, '#26262c', 0, 0, -0.08, g); box(0.12, 0.12, 0.03, '#26262c', 0, 0, 0.05, g); box(0.1, 0.1, 0.62, '#ff3a26', 0, 0, 0.37, g); box(0.11, 0.11, 0.05, '#ffd9c9', 0, 0, 0.67, g); return g; });
const gunShape = () => once('gun', () => { // 漆彈槍，槍口朝 +z：機匣、槍管、彈斗、氣瓶
  const g = new THREE.Group(), t = (r1, r2, h, c, y, z) => { tube(r1, r2, h, 12, c, 0, y, z, g).rotation.x = Math.PI / 2; };
  box(0.11, 0.15, 0.4, '#2b2f3a', 0, 0, 0.02, g); box(0.115, 0.05, 0.3, '#ff5a36', 0, 0.03, 0.03, g); t(0.034, 0.034, 0.5, '#1c1e25', 0.025, 0.46); t(0.046, 0.046, 0.1, '#ff5a36', 0.025, 0.7);
  box(0.07, 0.2, 0.09, '#1c1e25', 0, -0.15, -0.08, g).rotation.x = 0.25; box(0.06, 0.15, 0.07, '#1c1e25', 0, -0.13, 0.16, g); box(0.02, 0.07, 0.02, '#d9dde2', 0, -0.1, 0.0, g);
  tube(0.03, 0.03, 0.09, 8, '#1c1e25', 0, 0.11, 0.08, g); const h = ball(0.12, '#d8f03c', 0, 0.22, 0.04, g); h.scale.set(0.85, 0.8, 1.3); box(0.1, 0.02, 0.12, '#93a516', 0, 0.315, 0.04, g);
  t(0.06, 0.06, 0.26, '#3f8cff', -0.05, -0.33); t(0.03, 0.03, 0.08, '#d9dde2', -0.05, -0.18); return g;
});
const monkeyShape = () => once('monkey', () => {
  const g = new THREE.Group();
  ball(0.36, '#8b6b4d', 0, 0.55, -0.1, g).scale.set(0.9, 0.95, 1.25);
  ball(0.25, '#8b6b4d', 0, 0.96, 0.34, g); ball(0.17, '#e79d86', 0, 0.94, 0.48, g).scale.z = 0.7;
  for (const x of [-0.24, 0.24]) ball(0.08, '#e79d86', x, 1.03, 0.32, g);
  for (const x of [-0.08, 0.08]) ball(0.035, '#1d1318', x, 0.99, 0.61, g);
  for (const x of [-0.2, 0.2]) for (const z of [-0.35, 0.22]) box(0.13, 0.42, 0.13, '#6f543c', x, 0.21, z, g);
  mesh(new THREE.TorusGeometry(0.3, 0.05, 5, 10, 3.6), '#6f543c', 0, 0.8, -0.62, g).rotation.y = Math.PI / 2;
  return g;
});
const teethShape = () => once('teeth', () => { // 齜牙時才露出來
  const g = new THREE.Group(); box(0.27, 0.19, 0.05, '#5c1220', 0, 0.86, 0.63, g); box(0.25, 0.045, 0.04, '#fffdf2', 0, 0.925, 0.665, g); box(0.25, 0.04, 0.04, '#fffdf2', 0, 0.795, 0.665, g);
  for (const x of [-0.09, 0.09]) { const t = mesh(new THREE.ConeGeometry(0.03, 0.1, 4), '#fffdf2', x, 0.875, 0.68, g); t.rotation.x = Math.PI; mesh(new THREE.ConeGeometry(0.025, 0.07, 4), '#fffdf2', x * 0.75, 0.84, 0.68, g); }
  for (const x of [-0.1, 0.1]) box(0.1, 0.03, 0.03, '#2b1b22', x, 1.06, 0.6, g).rotation.z = x > 0 ? 0.5 : -0.5; return g;
});
const ITEMS = {
  塑膠袋: () => { const g = new THREE.Group(); ball(0.2, '#fbfbf7', 0, -0.2, 0, g).scale.y = 1.15; for (const x of [-0.09, 0.09]) box(0.03, 0.18, 0.03, '#e0504a', x, -0.02, 0, g); return g; },
  便當: () => { const g = new THREE.Group(); box(0.34, 0.12, 0.26, '#f2c14e', 0, -0.12, 0, g); box(0.36, 0.03, 0.28, '#d8553b', 0, -0.05, 0, g); return g; },
  手提袋: () => { const g = new THREE.Group(); box(0.32, 0.34, 0.12, '#4d7c8a', 0, -0.26, 0, g); for (const x of [-0.09, 0.09]) box(0.03, 0.16, 0.03, '#2f4f59', x, -0.02, 0, g); return g; }
};
const itemMesh = type => once(type, ITEMS[type]);
const litterShapes = [
  () => { const g = new THREE.Group(); ball(0.17, '#fbfbf7', 0, 0.08, 0, g).scale.y = 0.45; return g; },
  () => { const g = new THREE.Group(); box(0.32, 0.05, 0.26, '#f2c14e', 0, 0.03, 0, g); box(0.3, 0.04, 0.24, '#d8553b', 0.26, 0.05, 0.1, g).rotation.z = 0.5; return g; },
  () => { const g = new THREE.Group(); tube(0.09, 0.07, 0.24, 8, '#e9e4d8', 0, 0.09, 0, g).rotation.z = Math.PI / 2; return g; }
];
const poopShape = () => once('poop', () => { const g = new THREE.Group(); tube(0.1, 0.17, 0.1, 8, '#5a3b22', 0, 0.06, 0, g); tube(0.05, 0.1, 0.09, 8, '#6b472a', 0, 0.15, 0, g); mesh(new THREE.ConeGeometry(0.05, 0.09, 8), '#5a3b22', 0, 0.23, 0, g); return g; });
function makeTruck() {
  const g = once('truck', () => {
    const g = new THREE.Group();
    box(2, 0.4, 5.6, '#33303a', 0, 0.7, 0, g); box(2, 1.7, 1.7, '#ffc53a', 0, 1.6, 1.9, g); box(1.8, 0.7, 0.1, '#34414f', 0, 1.9, 2.78, g);
    box(0.25, 1.6, 0.25, '#ff5a36', 0, 1.7, 0.75, g); box(0.2, 0.2, 3, '#ff5a36', 0, 2.5, -0.6, g); box(1, 0.2, 0.3, '#ff3b2a', 0, 2.55, 1.9, g);
    for (const x of [-0.95, 0.95]) for (const z of [-1.7, 1.7]) wheel(g, x, 0.48, z, 0.48, 0.3);
    return g;
  });
  scene.add(g); return g;
}

/* ==================== 碰撞與找路 ==================== */
function inWay(b, x, z, r) { return b.ways?.some(w => x > w[0] - r && x < w[2] + r && z > w[1] + Math.min(r, 0.4) && z < w[3] - Math.min(r, 0.4)); } // 一樓穿過去的通道
const touches = (b, x, z, r) => !inWay(b, x, z, r) && x > b.box[0] - r && z > b.box[1] - r && x < b.box[2] + r && z < b.box[3] + r && (pip(b.poly, x, z) && !b.holes.some(h => pip(h, x, z)) || r > 0 && [b.poly, ...b.holes].some(k => toLine(k, x, z, true) < r));
const buildingAt = (x, z, r) => MAP.buildings.find(b => touches(b, x, z, r));
const inside = (x, z, r) => !!buildingAt(x, z, r);
const campusBox = boxOf(MAP.campus);
function onVehicle(x, z, carsOnly = false) {
  return vehicles.some(v => {
    if (carsOnly && v.type !== 'car') return false;
    const dx = x - v.slot.x, dz = z - v.slot.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || v.state === 'towing' || v.state === 'moving') return false;
    const s = Math.sin(v.slot.rot), c = Math.cos(v.slot.rot), car = v.type === 'car';
    return Math.abs(dx * c - dz * s) < (car ? 1.25 : 0.55) && Math.abs(dx * s + dz * c) < (car ? 2.45 : 1.2);
  });
}
const offCampus = (x, z) => !pip(MAP.campus, x, z) || MAP.areas.some(a => a.kind === 'water' && x > a.box[0] && x < a.box[2] && z > a.box[1] && z < a.box[3] && pip(a.poly, x, z));
const onWall = (x, z, r = 0.42) => MAP.walls.some(w => x > w.box[0] - r && x < w.box[2] + r && z > w.box[1] - r && z < w.box[3] + r && toLine(w.points, x, z) < r) || PIERS.some(p => Math.hypot(p[0] - x, p[1] - z) < r + 0.6);
for (const w of MAP.wild) w.box = boxOf(w.poly);
const onHill = (x, z) => MAP.wild.some(w => x > w.box[0] && x < w.box[2] && z > w.box[1] && z < w.box[3] && pip(w.poly, x, z) && !w.holes.some(h => pip(h, x, z))); // 圍起來的山坡，人不能進去
const blocked = (x, z) => offCampus(x, z) || onHill(x, z) || inside(x, z, 0.5) || onVehicle(x, z) || onWall(x, z);
const cliff = (x, z) => { const y = ground(x, z, pos.y), d = deckAt(x, z); return Math.abs(y - pos.y) > 1.2 || d !== null && y < d - 1.5 && d - y < 2.6; }; // 橋邊、橋下太低的地方過不去
const onDeck = (x, z) => { const d = deckAt(x, z); return d !== null && pos.y > d - 1.5; };
const onStairs = (x, z) => LAND.patches.some(p => (p.kind === 'stairs' && x > Math.min(p.a[0][0], p.a[1][0], p.b[0][0], p.b[1][0]) - 0.1 && x < Math.max(p.a[0][0], p.a[1][0], p.b[0][0], p.b[1][0]) + 0.1 && z > Math.min(p.a[0][1], p.a[1][1], p.b[0][1], p.b[1][1]) - 0.1 && z < Math.max(p.a[0][1], p.a[1][1], p.b[0][1], p.b[1][1]) + 0.1 && inStairs(p, x, z)) || p.kind === 'disc' && Math.hypot(x - p.c[0], z - p.c[1]) < p.r) || stepAt(x, z) !== null; // 機車騎不上樓梯
const inStairs = (p, x, z) => { const dx = x - p.a[0][0], dz = z - p.a[0][1], t = dx * p.n[0] + dz * p.n[1], u = dx * p.d[0] + dz * p.d[1]; return t > 0.05 && t < p.len - 0.05 && u > Math.min(0, p.u0) && u < Math.max(p.w, p.u1); };
const stop = (x, z) => riding && onStairs(x, z) && !onStairs(pos.x, pos.z) || cliff(x, z) || (onDeck(x, z) ? deckAt(x, z, 0.7) === null && deckAt(x, z) - high(x, z) > 0.8 : air > 0.45 ? offCampus(x, z) || onHill(x, z) || inside(x, z, 0.5) || onVehicle(x, z, true) || onWall(x, z) : blocked(x, z)); // 跳起來可以越過機車；玩家走不過去的地方；在橋上不受橋下的車和橋墩影響
const X0 = campusBox[0], Z0 = campusBox[1], NX = Math.ceil((campusBox[2] - X0) / 2) + 1, NZ = Math.ceil((campusBox[3] - Z0) / 2) + 1;
const cell = (x, z) => [Math.min(NX - 1, Math.max(0, Math.round((x - X0) / 2))), Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / 2)))];
const wall = new Uint8Array(NX * NZ).fill(1); // 先塗滿，再挖出校園可走的地方
function paint(poly, v) {
  for (let j = 0; j < NZ; j++) {
    const z = Z0 + j * 2 + 0.01, xs = []; poly.forEach(([a, b], i) => { const [c, d] = poly[(i + 1) % poly.length]; if (b > z !== d > z) xs.push(a + (z - b) / (d - b) * (c - a)); }); xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let k = Math.max(0, Math.ceil((xs[i] - X0) / 2)); k < NX && X0 + k * 2 <= xs[i + 1]; k++) wall[j * NX + k] = v;
  }
}
paint(MAP.campus, 0); for (const w of MAP.wild) { paint(w.poly, 1); for (const h of w.holes) paint(h, 0); } for (const a of MAP.areas) if (a.kind === 'water') paint(a.poly, 1);
for (const b of MAP.buildings) { const [i0, j0] = cell(b.box[0] - 2, b.box[1] - 2), [i1, j1] = cell(b.box[2] + 2, b.box[3] + 2); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (touches(b, X0 + i * 2, Z0 + j * 2, 0.8)) wall[j * NX + i] = 1; }
for (const w of MAP.walls) if (!w.auto) { const [i0, j0] = cell(w.box[0] - 2, w.box[1] - 2), [i1, j1] = cell(w.box[2] + 2, w.box[3] + 2); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (toLine(w.points, X0 + i * 2, Z0 + j * 2) < 1.12) wall[j * NX + i] = 1; }
const reach = new Uint8Array(NX * NZ); // 從起點走得到的地方，避免人和猴子困在中庭
{ const [i, j] = cell(MAP.start.x, MAP.start.z), q = [j * NX + i]; reach[q[0]] = 1;
  while (q.length) { const n = q.pop(), x = n % NX; for (const o of [x > 0 && n - 1, x < NX - 1 && n + 1, n - NX, n + NX]) if (o !== false && o >= 0 && o < reach.length && !reach[o] && !wall[o]) { reach[o] = 1; q.push(o); } } }
const gate = {x: 144, open: null, leaves: [], cells: [], w: {kind: 'gate', auto: 1, top: 2.4, points: [[144, 77], [144, 84]], box: [144, 77, 144, 84]}}; // 理工長廊北端的門，7 點到 18 點開
if (MAP.lane) {
  for (const s of [0, 1]) { const G = new THREE.Group(), L = 3.45; G.position.set(gate.x, MAP.lane.y + 0.08, s ? 83.95 : 77.05); for (const v of [0.12, 1.25, 2.35]) box(0.07, 0.08, L, '#1b1d1f', 0, v, (s ? -1 : 1) * L / 2, G); for (let i = 0; i <= 22; i++) box(i % 11 ? 0.03 : 0.08, 2.3, i % 11 ? 0.03 : 0.08, '#1b1d1f', 0, 1.22, (s ? -1 : 1) * L * i / 22, G); box(0.05, 0.5, 0.7, '#1b1d1f', 0, 1.2, (s ? -1 : 1) * 3.05, G); bake(G); scene.add(G); gate.leaves.push([G, s ? -1 : 1]); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({map: canvasTex(300, 100, c => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, 300, 100); c.fillStyle = '#2b2f33'; c.font = '900 44px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7～18 時開放', 150, 52, 280); })})); m.position.set(140.6, MAP.lane.y + 2.6, 83.9); m.rotation.y = Math.PI; scene.add(m);
  MAP.walls.push(gate.w); for (let j = 0; j < NZ; j++) { const z = Z0 + j * 2; if (z > 76 && z < 85) for (let i = 0; i < NX; i++) if (Math.abs(X0 + i * 2 - gate.x) < 1.12 && !wall[j * NX + i]) gate.cells.push(j * NX + i); }
}
function stepGate() { const on = hour >= 7 && hour < 18; if (on === gate.open || !MAP.lane) return; gate.open = on; gate.w.box = on ? [1e6, 1e6, 1e6, 1e6] : [144, 77, 144, 84]; for (const k of gate.cells) wall[k] = on ? 0 : 1; for (const [G, s] of gate.leaves) G.rotation.y = on ? s * 1.5 : 0; }
const reachable = (x, z) => { const [i, j] = cell(x, z); return reach[j * NX + i] === 1; };
function route(from, to) { // 在 2 公尺方格上找最短路，學生和清潔人員會繞過建築
  const [ax, az] = cell(from.x, from.z), [bx, bz] = cell(to.x, to.z), prev = new Int32Array(NX * NZ).fill(-1), start = bz * NX + bx, q = [start];
  prev[start] = start; const goal = az * NX + ax;
  for (let h = 0; h < q.length && h < 25000 && prev[goal] < 0; h++) {
    const i = q[h], x = i % NX, z = i / NX | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, nz = z + dz, n = nz * NX + nx;
      if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ || prev[n] >= 0 || (wall[n] && n !== goal) || (dx && dz && (wall[z * NX + nx] || wall[nz * NX + x]))) continue;
      prev[n] = i; q.push(n);
    }
  }
  const path = []; if (prev[goal] < 0) return path;
  for (let i = goal; i !== start;) { i = prev[i]; path.push({x: X0 + i % NX * 2, z: Z0 + (i / NX | 0) * 2}); }
  return path;
}
const loose = (x, z, r) => !offCampus(x, z) && !inside(x, z, r); // 猴子能去的地方，山坡也可以
const free = (x, z, r) => reachable(x, z) && !offCampus(x, z) && !inside(x, z, r);
function randomSpot(near = pos, a = 12, b = 95) { // 在某點附近找一塊空地
  for (let i = 0; i < 200; i++) { const t = rand(0, 6.3), d = rand(a, b), p = {x: near.x + Math.sin(t) * d, z: near.z + Math.cos(t) * d}; if (free(p.x, p.z, 1.2)) return p; } return {x: near.x, z: near.z};
}
function follow(p, speed, dt) { // 沿路徑走一步，走完回傳 true
  const to = p.path[0]; if (!to) return true;
  const r = p.root.position, dx = to.x - r.x, dz = to.z - r.z, l = Math.hypot(dx, dz), k = speed * dt;
  if (l <= k) { p.path.shift(); return !p.path.length; }
  r.x += dx / l * k; r.z += dz / l * k; r.y = high(r.x, r.z); p.root.rotation.y = Math.atan2(dx, dz); return false;
}

/* ==================== 遊戲狀態 ==================== */
const vehicles = [], monkeys = [], students = [], cleaners = [], mess = [], shots = [], jobs = [];
const guard = makePerson({shirt: '#26304f', trousers: '#26304f', cap: '#26304f', vest: '#d8f03c'}), pos = guard.root.position;
const sidearm = new THREE.Group(), batonHand = batonShape(), gunHand = gunShape(); sidearm.position.set(0, -0.62, 0.04); guard.parts[3].add(sidearm); sidearm.add(batonHand, gunHand); gunHand.visible = false; gunHand.rotation.x = 1.4; gunHand.position.set(0, -0.08, 0.05); // 手臂往前伸時槍身是水平的
const guardHelmet = helmetShape('#f4f7fa'); guardHelmet.visible = false; guard.root.add(guardHelmet);
const gun = new THREE.Group(); camera.add(gun); gun.position.set(0.27, -0.33, -0.85); gun.visible = false; { const m = gunShape(); m.rotation.y = Math.PI + 0.12; m.scale.setScalar(0.62); gun.add(m); }
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 4), new THREE.MeshBasicMaterial({color: '#d8f03c'})); marker.rotation.x = Math.PI; scene.add(marker);

pos.set(MAP.start.x, high(MAP.start.x, MAP.start.z), MAP.start.z);
let yaw = 3.13, pitch = 0.24, aiming = false, stick = {x: 0, y: 0}, running = false, cool = 0, slow = 0, near = null;
let tool = 'baton', ban = 0, air = 0, rise = 0; // 手上拿的東西、漆彈槍停用秒數、跳起來的高度和速度
let hour = MAP.time.start, day = 1, log = []; // log 是過去每天的紀錄
const blank = () => ({monkeys: 0, racers: 0, hurt: 0, tickets: 0, tows: 0, money: 0, wrong: 0, stepped: 0, returned: 0, fish: 0, junk: 0, big: 0, bigName: ''});
let today = blank();
const yuan = n => '$' + n.toLocaleString('en-US');
const keys = {};

/* ---------- 校安巡邏機車 ---------- */
const bike = new THREE.Group(), beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({color: '#3f8cff'}));
{
  const g = new THREE.Group(); g.add(motoShape('#f4f7fa'));
  box(0.43, 0.12, 0.88, '#1f5fa8', 0, 0.55, -0.48, g); box(0.4, 0.34, 0.36, '#f4f7fa', 0, 1.04, -0.92, g); box(0.42, 0.08, 0.38, '#d8f03c', 0, 1.04, -0.92, g); tube(0.02, 0.02, 0.5, 5, '#3a3540', 0, 1.42, -1.02, g);
  const m = new THREE.MeshBasicMaterial({map: canvasTex(256, 96, c => { c.fillStyle = '#1f5fa8'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#fff'; c.font = '900 72px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('校安', 128, 52); })});
  for (const [w, y, z, r, t] of [[0.36, 0.78, 0.6, 0, -0.2], [0.34, 1.04, -1.112, Math.PI, 0]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.375), m); p.position.set(0, y, z); p.rotation.set(t, r, 0, 'YXZ'); g.add(p); }
  bake(g); beacon.position.set(0, 1.7, -1.02); g.add(beacon); bike.add(g); scene.add(bike);
}
let riding = false, speed = 0, face = 0, lean = 0, dragged = 0, engine = null;
const level = () => { const y = pos.y; return (x, z) => ground(x, z, y); };
const parkBike = () => { for (let a = 0; a < 6.3; a += 0.5) { const x = pos.x + Math.cos(yaw + a) * 1.7, z = pos.z - Math.sin(yaw + a) * 1.7; if (!stop(x, z)) { seat(bike, x, z, yaw, 0, level()); face = yaw; return; } } seat(bike, pos.x, pos.z, yaw, 0, level()); face = yaw; };
const landNow = () => { pos.y -= air; air = rise = 0; };
function jump() { if (running && !riding && !fishing && !air) { rise = 6.2; air = 0.001; pos.y += air; } }
function ride(on) { // 上車、下車；機車太遠就直接牽到身邊
  if (!running || on === riding) return; landNow();
  if (on) { if (aiming) aim(false); if (dist(bike.position, pos) > 4 || Math.abs(bike.position.y - pos.y) > 2) { parkBike(); return; } pos.set(bike.position.x, bike.position.y, bike.position.z); }
  riding = on; speed = lean = 0; drive(0, 0, 0);
  if (!on) {
    const y = guard.root.rotation; y.set(0, face, 0);
    for (const a of [1.57, -1.57, 3.14, 0]) { const x = pos.x + Math.sin(face + a) * 1.1, z = pos.z + Math.cos(face + a) * 1.1; if (!stop(x, z)) { pos.x = x; pos.z = z; break; } } pos.y = ground(pos.x, pos.z, pos.y);
  }
}
function drive(ix, iy, dt) {
  const len = Math.min(1, Math.hypot(ix, iy)), go = len > 0.12;
  let turn = 0; if (go) { // 往搖桿方向轉彎，速度越快轉得越慢
    const want = yaw - Math.atan2(ix, iy), d = Math.atan2(Math.sin(want - face), Math.cos(want - face)); turn = Math.max(-1, Math.min(1, d * 2)); face += Math.sign(d) * Math.min(Math.abs(d), (3.4 - speed * 0.1) * dt);
    speed += ((Math.abs(d) > 1.6 ? 3 : 15 * len) - speed) * Math.min(1, dt * (Math.abs(d) > 1.6 ? 3 : 0.9));
  } else speed = Math.max(0, speed - dt * 11);
  const dx = Math.sin(face) * speed * dt, dz = Math.cos(face) * speed * dt, stuck = stop(pos.x, pos.z), ox = pos.x, oz = pos.z;
  if (stuck || !stop(pos.x + dx, pos.z)) pos.x += dx; if (stuck || !stop(pos.x, pos.z + dz)) pos.z += dz; pos.y = ground(pos.x, pos.z, pos.y);
  if (dt && Math.hypot(pos.x - ox, pos.z - oz) < speed * dt * 0.8) speed *= Math.max(0, 1 - dt * 9); // 擦撞減速
  lean += (-turn * Math.min(1, speed / 9) * 0.32 - lean) * Math.min(1, dt * 7);
  if ((dragged -= dt) < 0 && speed > 2) { const d = Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)); if (Math.abs(d) < 2.4) yaw += d * Math.min(1, dt * 1.6); } // 鏡頭自動跟到車後
  if (riding) {
    seat(bike, pos.x + Math.sin(face) * 0.32, pos.z + Math.cos(face) * 0.32, face, 0, level()); const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lean); bike.quaternion.multiply(q);
    { const y = ground(pos.x, pos.z, pos.y); seat(guard.root, pos.x, pos.z, face, 0, level()); pos.y = y; } guard.root.quaternion.multiply(q); [-1.4, -1.4, -1.05, -1.05].forEach((a, i) => guard.parts[i].rotation.x = a);
  }
}
function motor(on) { // 引擎聲
  if (!audio) return; if (!engine) { const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f).connect(g).connect(audio.destination); o.start(); engine = {o, g}; }
  engine.g.gain.setTargetAtTime(on && sound ? 0.05 + speed * 0.003 : 0, audio.currentTime, 0.08); engine.o.frequency.setTargetAtTime(48 + speed * 7, audio.currentTime, 0.08);
}

/* ---------- 車輛 ---------- */
const PERMIT = {inside: 0.5, open: 0.25, stray: 0.35}; // 機車有貼車證的比例：要車證的停車格、不用證的停車場、違停的
function park(slot, permit = true) {
  const type = slot.type, block = type === 'car' ? carShape(pick(CAR_COLORS)) : motoShape(pick(MOTO_COLORS)), root = new THREE.Group();
  root.add(block);
  seat(root, slot.x, slot.z, slot.rot + rand(-0.05, 0.05));
  if (type === 'moto' && permit) for (const [y, z, r] of [[0.76, 0.62, 0], [0.62, -0.955, Math.PI]]) { // 車頭、車尾各貼一張
    const s = new THREE.Mesh(permitGeo, permitMat); s.position.set(0, y, z); s.rotation.set(r ? 0 : -0.2, r, 0); root.add(s); (root.stickers ??= []).push(s);
  }
  if (type === 'car' && permit) for (const [z, r] of [[0.87, 0], [-1.27, Math.PI]]) { // 前後車窗都看得到
    const s = new THREE.Mesh(staffGeo, staffMat); s.position.set(0.35, 1.2, z); s.rotation.y = r; root.add(s); (root.stickers ??= []).push(s);
  }
  const v = {root, block, type, slot, permit, state: 'parked', why: slot.night ? '違停在人行道上' : slot.stray ? '停在沒畫停車格的地方' : !slot.legal ? '停在紅線上' : permit || slot.anyone ? null : type === 'moto' ? '沒有貼車證' : '沒有教職員停車證'};
  slot.v = v; vehicles.push(v); dress(type, v); return v;
}
function removeVehicle(v) { discard(v); vehicles.splice(vehicles.indexOf(v), 1); v.slot.v = null; v.gone = true; }
const rareCar = () => Math.random() < 0.03 && !vehicles.some(v => v.type === 'car' && v.why); // 校內幾乎沒有違停的汽車，全校最多一台
function keepViolations() { // 玩家周圍隨時維持 7 台違規車
  for (let n = vehicles.filter(v => v.why && v.state === 'parked' && dist(v.slot, pos) < 130).length; n < 7; n++) {
    const cars = rareCar(), list = slots.filter(s => (s.type === 'moto' || cars) && !s.v && !s.night && !s.rush && dist(s, pos) > (running ? 45 : 12) && dist(s, pos) < 130 && (!s.legal || !s.anyone)), red = list.filter(s => !s.legal);
    if (!list.length) return; const s = pick(red.length && Math.random() < 0.65 ? red : list); park(s, !s.legal && Math.random() < PERMIT.stray); // 停紅線的，有證也算違規
  }
}
// 各停車場什麼時候擠爆：at(幾點) 是 0 到 1，1 就是格子全滿、旁邊也停滿
const classTime = h => h < 8 ? 0.15 : h < 9 ? 0.6 : h < 12 ? 1 : h < 13 ? 0.5 : h < 16 ? 1 : h < 17.5 ? 0.5 : 0.1;
const RUSH = {
  國研: {at: h => h < 7 ? 0.65 : h < 7.3 ? 0.85 : h < 11.5 ? 1 : h < 13 ? 0.6 : h < 16 ? 0.35 : 0.1, own: s => s.anyone && s.x > 108 && s.x < 162 && s.z > 430 && s.z < 472},
  管停: {at: classTime, own: s => s.area === '管停'},
  活動中心前停車場: {at: classTime, own: s => s.type === 'moto' && s.area === '活動中心前路橋下機車停車場'},
  圖資後門: {at: h => h < 18 ? 0.1 : h < 19 ? 0.6 : h < 22 ? 1 : 0.5, own: s => s.type === 'moto' && s.area === '圖資大樓後方停車場'},
};
for (const k in RUSH) { const r = RUSH[k]; r.slots = slots.filter(s => s.legal && r.own(s)); r.extra = slots.filter(s => s.rush === k); r.t = 0; }
const unseen = s => { const d = dist(s, pos); return d > 26 || d > 4 && ((s.x - pos.x) * Math.sin(yaw) + (s.z - pos.z) * Math.cos(yaw)) / d < 0.1; };
function stepRush(dt, all = false) {
  for (const key in RUSH) { const r = RUSH[key]; if (!all && (r.t -= dt) > 0) continue; r.t = 0.35; const k = r.at(hour);
    const balance = (list, want, permit) => { for (let i = 0; i < (all ? list.length : 5); i++) { const n = list.reduce((a, s) => a + (s.v ? 1 : 0), 0); if (n < want) { const s = pick(list.filter(s => !s.v && (all || unseen(s)))); if (!s) return; park(s, permit(s)); } else if (!all && n > want + 3) { const s = pick(list.filter(s => s.v && s.v.state === 'parked' && !s.v.owner && s.v !== near && unseen(s))); if (!s) return; removeVehicle(s.v); } else return; } };
    balance(r.extra, r.extra.length * k, () => Math.random() < PERMIT.stray); balance(r.slots, r.slots.length * (0.42 + k * 0.56), s => s.type === 'car' ? !s.anyone || Math.random() < 0.3 : Math.random() < (s.anyone ? PERMIT.open : PERMIT.inside)); }
}
function nightfall() { // 天黑後 L 棟對面人行道開始有人違停，隔天早上騎走
  for (const s of slots) if (s.night && !s.v && Math.random() < 0.7) park(s, Math.random() < PERMIT.stray);
}
function morning() { for (const v of [...vehicles]) if (v.slot.night && (v.state === 'parked' || v.state === 'ticketed')) removeVehicle(v); }
function stream() { // 只把附近的車放進場景；離太遠的人挪到附近
  const close = vehicles.filter(v => v.type === 'moto').map(v => dist(v.root.position, pos)).sort((a, b) => a - b)[130] ?? 65; // 機車太多時只畫最近的 130 台
  for (const v of vehicles) {
    const d = dist(v.root.position, pos), on = d < (v.type === 'car' ? 110 : Math.min(65, close)); if (on !== !!v.root.parent) on ? scene.add(v.root) : scene.remove(v.root);
    if (on && v.root.stickers) for (const s of v.root.stickers) s.visible = d < 18;
  }
  for (const s of students) if (dist(s.root.position, pos) > 130) { if (s.bike) { s.bike.owner = null; s.bike = null; } const p = randomSpot(pos, 45, 95); s.root.position.set(p.x, high(p.x, p.z), p.z); s.path = route(p, randomSpot(p, 15, 60)); s.hunted = false; }
  for (const m of [...mess]) if (mess.length > 50 && dist(m, pos) > 170) { scene.remove(m.root); mess.splice(mess.indexOf(m), 1); }
  keepViolations();
}
function enforce(kind) { // 開單或拖吊，二選一
  const v = near; if (!running || !v) return;
  if (!v.why) { today.wrong++; say(v.slot.anyone ? '這裡不用證就能停，抓錯了' : v.type === 'moto' ? '有停格子也有車證，抓錯了' : '有教職員停車證，抓錯了'); return; }
  if (kind === 'ticket') {
    v.state = 'ticketed'; v.left = 25; today.tickets++; today.money += MAP.fees.ticket; say(`${v.why}，開單 +${yuan(MAP.fees.ticket)}`);
    box(0.3, 0.02, 0.2, '#fff27a', 0, v.type === 'car' ? 1.0 : 0.89, v.type === 'car' ? 1.2 : -0.3, v.root).rotation.x = v.type === 'car' ? 0.4 : 0; score();
  } else { say(`${v.why}，拖車出發了`); callTruck(v); }
}
function callTruck(v) {
  v.state = 'waiting';
  let {r, s, d} = nearestRoad(v.slot), out = null;
  if (d > 14) { // 離馬路太遠（例如橋下）：拖車開進停車場再原路開出去
    const start = along(r, s), pts = []; for (let k = Math.max(0, s - 40); k < s; k += 8) { const q = along(r, k); pts.push([q.x, q.z]); } pts.push([start.x, start.z]);
    const path = route(start, v.slot); let n = path.length; while (n > 1 && slots.some(o => dist(o, path[n - 1]) < 3)) n--; for (let k = 2; k < n; k += 3) pts.push([path[k].x, path[k].z]);
    if (pts.length > 1) { const make = p => { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.max(0.01, Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))); return {points: p, at, length: at.at(-1)}; }; r = make(pts); out = make([...pts].reverse()); s = r.length - 2.2; }
  }
  const car = v.type === 'car', back = car ? 4.8 : 1.2, stop = s + back + 1, from = Math.max(-6, stop - 60), truck = makeTruck();
  jobs.push({out, v, truck, r, back, lift: car ? 0.35 : 0.9, s: from, stop, end: Math.max(stop + 40, Math.min(r.length + 6, stop + 110)), phase: 0, t: 0});
}
function stepJob(j, dt) {
  const r = j.v.root;
  if (j.phase === 0) { j.s = Math.min(j.stop, j.s + 16 * dt); if (j.s === j.stop) { j.phase = 1; j.v.state = 'towing'; } }
  else if (j.phase === 1) {
    j.t = Math.min(1, j.t + dt / 1.6); const q = along(j.r, j.stop - j.back), a = j.v.slot, k = j.t;
    seat(r, a.x + (q.x - a.x) * k, a.z + (q.z - a.z) * k, a.rot + Math.atan2(Math.sin(q.rot - a.rot), Math.cos(q.rot - a.rot)) * k, j.lift * k + Math.sin(k * Math.PI) * 0.9); if (k === 1) { j.phase = 2; if (j.out) { j.r = j.out; j.s = j.back; j.end = j.r.length + 12; } }
  } else { j.s += 13 * dt; const q = along(j.r, j.s - j.back); seat(r, q.x, q.z, q.rot, j.lift); }
  const q = along(j.r, j.s); seat(j.truck, q.x, q.z, q.rot);
  if (j.s > j.end) { scene.remove(j.truck); removeVehicle(j.v); jobs.splice(jobs.indexOf(j), 1); const fee = v => v.type === 'car' ? MAP.fees.towCar : MAP.fees.towMoto; today.tows++; today.money += fee(j.v); say(`${j.v.type === 'car' ? '汽車' : '機車'}拖走了 +${yuan(fee(j.v))}`); keepViolations(); score(); }
}

/* ---------- 聲音 ---------- */
let audio = null, sound = true;
function output(p, base) { // 依方向與距離調整左右聲道和音量
  const d = p ? dist(p, pos) : 0, rel = p ? Math.atan2(p.x - pos.x, p.z - pos.z) - yaw : 0;
  const g = audio.createGain(), s = audio.createStereoPanner(), f = audio.createBiquadFilter();
  g.gain.value = base / (1 + d / 9); s.pan.value = p ? -Math.sin(rel) * 0.9 : 0; f.type = 'lowpass'; f.frequency.value = p && Math.cos(rel) < 0 ? 1800 : 9000;
  f.connect(g).connect(s).connect(audio.destination); return f;
}
function hiss(m) { // 齜牙的嘶吼
  if (!audio || !sound) return;
  const n = audio.sampleRate * 0.7 | 0, b = audio.createBuffer(1, n, audio.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = rand(-1, 1) * Math.sin(Math.PI * i / n) * (0.7 + 0.3 * Math.sin(i / 160));
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.8; s.buffer = b; s.connect(f).connect(output(m.root.position, 0.9)); s.start();
}
function cry(m) {
  const p = m.root.position; if (dist(p, pos) > 55) return;   if (!audio || !sound) return;
  const out = output(p, 0.5);
  for (let i = 0, t = audio.currentTime; i < 3; i++, t += 0.17) {
    const o = audio.createOscillator(), g = audio.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(rand(800, 1000), t); o.frequency.exponentialRampToValueAtTime(rand(1700, 2200), t + 0.06); o.frequency.exponentialRampToValueAtTime(700, t + 0.14);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.16);
  }
}
function bang() {
  if (!audio || !sound) return;
  const n = audio.sampleRate * 0.14 | 0, b = audio.createBuffer(1, n, audio.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = rand(-1, 1) * (1 - i / n) ** 4;
  const s = audio.createBufferSource(); s.buffer = b; s.connect(output(null, 0.6)); s.start();
}

/* ---------- 猴子在哪裡、什麼時候出現 ---------- */
// 用餐時間下山；教學區、操場和海堤幾乎沒有；晚上聚在武嶺、翠亨宿舍外牆
const noMonkey = (x, z) => x > 15 && x < 192 && z > 60 && z < 470 || z > 430 || MAP.coast.some(l => toLine(l, x, z) < 28) || MAP.areas.some(a => ['pitch', 'beach'].includes(a.kind) && toLine(a.poly, x, z, true) < 6);
const mealOf = h => h >= 8 && h < 9 ? '早餐' : h >= 11 && h < 13 ? '午餐' : h >= 17 && h < 18.5 ? '晚餐' : '';
const lateAt = h => h >= 18.5 || h < 5.5;
const roadPoints = (name, ok) => MAP.roads.filter(r => r.name === name && r.points.length > 8).flatMap(r => { const out = []; for (let s = 6; s < r.length - 6; s += 9) { const q = along(r, s); for (const o of [-9, -6, 6, 9]) { const x = q.x + Math.cos(q.rot) * o, z = q.z - Math.sin(q.rot) * o; if (ok(x, z) && !noMonkey(x, z) && loose(x, z, 1)) out.push({x, z}); } } return out; });
const around = (cx, cz, r) => { const out = []; for (let i = 0; i < 900 && out.length < 60; i++) { const x = cx + rand(-r, r), z = cz + rand(-r, r); if (free(x, z, 0.8)) out.push({x, z}); } return out; };
const aroundB = name => { const b = MAP.buildings.find(b => b.name === name), out = []; for (let i = 0; i < 2500 && out.length < 70; i++) { const x = rand(b.box[0] - 24, b.box[2] + 24), z = rand(b.box[1] - 24, b.box[3] + 24); if (free(x, z, 0.8) && !noMonkey(x, z) && toLine(b.poly, x, z, true) < 24) out.push({x, z}); } return out; }; // 某棟樓周圍
const dorms = MAP.buildings.filter(b => b.name === '翠亨宿舍' || /^武嶺/.test(b.name));
const walls = dorms.map(b => ({b, e: b.poly.map((p, i) => { const q = b.poly[(i + 1) % b.poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; const cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2; if (pip(b.poly, cx + nx * 0.4, cz + nz * 0.4)) { nx = -nx; nz = -nz; } return {p, q, l, nx, nz, foot: [cx + nx * 1.6, cz + nz * 1.6]}; }).filter(e => e.l > 3.5 && free(e.foot[0], e.foot[1], 0.7) && !MAP.buildings.some(o => o !== b && toLine(o.poly, ...e.foot, true) < 2)) })).filter(w => w.e.length);
const zones = {
  翠亨道: {at: roadPoints('翠亨道', x => x > 185), rest: 1, meal: 5, late: 0},
  翠嶺道: {at: roadPoints('翠嶺道', () => true), rest: 2, meal: 6, late: 1},
  電資四樓停車場: {at: around(304, 118, 13), rest: 0, meal: 3, late: 0},
  電資一樓樓梯: {at: [...around(243, 117.4, 8).filter(p => Math.abs(p.z - 117.4) < 1.4 && p.x > 237 && p.x < 250), ...around(243, 127, 8).filter(p => Math.abs(p.z - 127) < 1.4 && p.x > 237 && p.x < 250), ...around(261, 128, 9).filter(p => p.x > 258.5 && p.x < 263)], rest: 0, meal: 0, late: 0, troop: 11, tight: 5.5},
  文學院: {at: aroundB('文學院'), rest: 5, meal: 9, late: 3}, // 靠近柴山，平常就比較多
  藝術大樓: {at: aroundB('藝術大樓'), rest: 5, meal: 8, late: 3},
  武嶺宿舍: {wall: walls.filter(w => w.b.name !== '翠亨宿舍'), rest: 0, meal: 0, late: 8},
  翠亨宿舍: {wall: walls.filter(w => w.b.name === '翠亨宿舍'), rest: 0, meal: 0, late: 8},
};
const highSpots = [...MAP.scenes.flatMap(s => s.runs ?? []).filter(r => r.k === 'cobble').flatMap(r => r.line.filter((_, i) => i % 3 === 1).map(([x, z]) => ({x, z, y: high(x, z) + r.h}))), ...MAP.scenes.flatMap(s => s.props).filter(p => p.type === 'rain').map(p => ({x: p.x, z: p.z, y: land(p.x, p.z) + 7.9 * p.size}))].filter(p => !noMonkey(p.x, p.z)); // 擋土牆頂、大樹上
let troop = false, spell = '', wary = {}, herd = 0;
function herding(dt) { // 依時段補猴子或讓牠們慢慢離開
  if (!running || (herd -= dt) > 0) return; herd = 0.7;
  const meal = mealOf(hour), late = lateAt(hour), now = meal || (late ? '晚上' : '平常');
  if (now !== spell) { spell = now; wary = {}; troop = !!meal && Math.random() < 0.45; }
  for (const name in zones) {
    const Z = zones[name], mine = monkeys.filter(m => m.zone === name && !m.leaving), want = Math.max(0, (meal ? Z.meal : late ? Z.late : Z.rest) + (troop && Z.troop || 0) - (wary[name] ?? 0));
    if (mine.length < want) for (let i = 0; i < (Z.troop ? 3 : 1); i++) addMonkey(name); else if (mine.length > want) { const m = mine.find(m => !m.hurt && !m.chase) ?? mine[0]; if (dist(m.root.position, pos) > 120) { discard(m); monkeys.splice(monkeys.indexOf(m), 1); } else if (!m.hurt) retreat(m); }
  }
}
function retreat(m) { if (m.wall) letGo(m); if (m.chase) m.chase.hunted = false; m.chase = null; if (m.item) { m.root.remove(m.item.mesh); m.item = null; } m.bare = 0; m.teeth.visible = false; m.leaving = 1; m.dest = hideout(m.root.position); }
function letGo(m) { const {e} = m.wall, p = m.root.position; m.wall = null; m.root.rotation.x = 0; p.x += e.nx * 0.8; p.z += e.nz * 0.8; m.y = p.y; m.at = null; }
function cling(m, w, e, u, y) { m.wall = {w, e, u, y, tu: u, ty: y, wait: rand(1, 6)}; m.dest = null; m.at = {x: 0, z: 0}; placeWall(m, 0); }
function placeWall(m, turn) { const {e, u, y} = m.wall, t = u / e.l; m.root.position.set(e.p[0] + (e.q[0] - e.p[0]) * t + e.nx * 0.12, y, e.p[1] + (e.q[1] - e.p[1]) * t + e.nz * 0.12); m.root.rotation.set(-Math.PI / 2, Math.atan2(-e.nx, -e.nz), turn, 'YXZ'); }
function stepWall(m, dt) { // 貼著外牆爬上爬下，偶爾停下來
  const w = m.wall, du = w.tu - w.u, dy = w.ty - w.y, l = Math.hypot(du, dy);
  if (l < 0.05) { if ((w.wait -= dt) < 0) { w.wait = rand(4, 14); w.tu = Math.max(0.8, Math.min(w.e.l - 0.8, w.u + rand(-7, 7))); w.ty = wallY(w.w.b, w.e); } placeWall(m, Math.sin(m.t * 1.3) * 0.12); return; }
  const k = Math.min(1, (1.6 + m.fear * 5) * dt / l); w.u += du * k; w.y += dy * k; const side = -(w.e.q[0] - w.e.p[0]) / w.e.l * w.e.nz + (w.e.q[1] - w.e.p[1]) / w.e.l * w.e.nx; placeWall(m, Math.atan2(du * Math.sign(side), dy) + Math.sin(m.t * 11) * 0.1);
}
const wallY = (b, e) => { const lo = Math.max(b.base, high(...e.foot)) + 1.6; return rand(lo, Math.max(lo + 0.5, b.top - 1.6)); };

/* ---------- 猴子 ---------- */
const wallTop = (x, z) => { let h = 0; for (const w of MAP.walls) if (x > w.box[0] - 0.4 && x < w.box[2] + 0.4 && z > w.box[1] - 0.4 && z < w.box[3] + 0.4 && w.kind !== 'pier' && toLine(w.points, x, z) < 0.4) h = Math.max(h, (w.top ?? w.points[0][2] ?? 1) + 0.05); return h; }; // 圍牆、欄杆的頂端
function perch(m, away) { // 選一個落腳點：樹上、屋頂、車頂或地面
  const Z = zones[m.zone];
  if (Z?.wall) { if (m.wall) { m.wall.wait = 0; return null; } const e = m.edge.e; return {x: e.foot[0], z: e.foot[1], y: high(...e.foot), climb: true}; } // 回到牆腳再爬上去
  if (Z?.tight) { const g = pick(Z.at), q = away ? (d => ({x: g.x + (g.x - pos.x) / d * 7, z: g.z + (g.z - pos.z) / d * 7}))(dist(g, pos) || 1) : g, o = free(q.x, q.z, 0.8) ? q : g; return {x: o.x, z: o.z, y: high(o.x, o.z)}; }
  const c = away ? (d => ({x: m.root.position.x + (m.root.position.x - pos.x) / d * 16, z: m.root.position.z + (m.root.position.z - pos.z) / d * 16}))(dist(m.root.position, pos) || 1) : m.home, k = Math.random();
  const close = (list, r) => list.filter(p => Math.hypot(p.x - c.x, p.z - c.z) < r && !noMonkey(p.x, p.z));
  const trees = close([...MAP.trees.map(([x, z]) => ({x, z, y: high(x, z) + TREE_TOP})), ...highSpots], 28), cars = close(vehicles.filter(v => v.state === 'parked' && Math.abs(v.slot.x - c.x) < 24).map(v => ({x: v.slot.x, z: v.slot.z, y: high(v.slot.x, v.slot.z) + (v.type === 'car' ? 1.57 : 0.87), v})), 24);
  const roofs = close(MAP.buildings.filter(b => b.h < 19 && b.style !== 'tunnel').flatMap(b => b.poly.map(([x, z], i) => { const q = b.poly[(i + 1) % b.poly.length], t = Math.random(); return {x: x + (q[0] - x) * t, z: z + (q[1] - z) * t, y: b.top}; })), 32);
  if (k < 0.35 && trees.length) return pick(trees);
  if (k < 0.5 && roofs.length) return pick(roofs);
  if (k < 0.72 && cars.length) return pick(cars);
  for (let i = 0; i < 20; i++) { const g = {x: c.x + rand(-9, 9), z: c.z + rand(-9, 9)}; if (loose(g.x, g.z, 1) && !noMonkey(g.x, g.z)) return {...g, y: high(g.x, g.z)}; }
  const g = randomSpot(c, 0, 30); return {...g, y: high(g.x, g.z)};
}
function addMonkey(zone) {
  const root = new THREE.Group(), block = monkeyShape(), Z = zones[zone]; root.add(block); scene.add(root); let home, edge;
  if (Z.wall) { edge = [0, 1, 2].map(() => { const w = pick(Z.wall); return {w, e: pick(w.e)}; }).sort((a, b) => Math.hypot(a.e.foot[0] - pos.x, a.e.foot[1] - pos.z) - Math.hypot(b.e.foot[0] - pos.x, b.e.foot[1] - pos.z))[0]; home = {x: edge.e.foot[0], z: edge.e.foot[1]}; } // 稍微偏向玩家那一側
  else home = [pick(Z.at), pick(Z.at)].sort((a, b) => dist(a, pos) - dist(b, pos))[0];
  const m = {root, block, zone, edge, home, fear: 0, wait: rand(2, 9), cry: rand(3, 25), hungry: rand(4, 18), poop: rand(50, 160), t: rand(0, 9), dest: null, at: null, chase: null, item: null, leaving: 0, hurt: null, bare: 0, grr: rand(0, 4), wall: null};
  root.rotation.order = 'YXZ'; m.teeth = teethShape(); m.teeth.visible = false; root.add(m.teeth);
  if (Z.wall) { if (dist(home, pos) > 45) cling(m, edge.w, edge.e, rand(0.8, edge.e.l - 0.8), wallY(edge.w.b, edge.e)); else { root.position.set(home.x, high(home.x, home.z), home.z); m.dest = perch(m); } }
  else if (dist(home, pos) > 45) { m.at = perch(m); root.position.set(m.at.x, m.at.y, m.at.z); root.rotation.y = rand(0, 6); }
  else { let p = null; for (let i = 0; i < 60 && !p; i++) { const a = rand(0, 6.3), d = rand(30, 55), q = {x: home.x + Math.sin(a) * d, z: home.z + Math.cos(a) * d}; if (dist(q, pos) > 38 && loose(q.x, q.z, 1) && !noMonkey(q.x, q.z)) p = q; } p ??= home; root.position.set(p.x, high(p.x, p.z), p.z); m.dest = perch(m); } // 在附近的話就從遠一點的地方跑過來
  monkeys.push(m); dress('monkey', m); return m;
}
function hideout(p) { // 往最近的山邊逃
  const h = MAP.hills.reduce((a, b) => Math.hypot(b[0] - p.x, b[1] - p.z) < Math.hypot(a[0] - p.x, a[1] - p.z) ? b : a); return {x: h[0], z: h[1], y: high(h[0], h[1])};
}
function scare(m, amount) {
  if (m.leaving) return;
  m.fear += amount; if (m.chase) m.chase.hunted = false; m.chase = null;
  if (m.item && m.fear > 0.45) { // 嚇到就鬆手，東西還給學生
    const s = m.victim; m.root.remove(m.item.mesh); if (s && !s.item) { give(s, m.item.type); today.returned++; say(`${m.item.type}搶回來了`); } m.item = null;
  }
  if (m.fear >= 1) { if (m.wall) letGo(m); wary[m.zone] = (wary[m.zone] ?? 0) + 1; m.leaving = 1; m.dest = hideout(m.root.position); }
  else if (amount > 0.12) setTimeout(() => { if (!m.leaving && !m.hurt) { m.bare = 0; m.dest = perch(m, true); } }, rand(200, 1300)); // 有的先跑，有的慢半拍
}
function drop(shape, x, z, kind) {
  if (mess.length > 60) return; seat(shape, x, z, rand(0, 6), 0.09); scene.add(shape); mess.push({root: shape, x, z, kind});
}
function outsideOf(x, z) { // 從屋頂或車上丟下來時，落在旁邊的地上
  for (let i = 0; i < 30; i++) { const a = rand(0, 7), r = 0.9 + i * 0.3, p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (!blocked(...p)) return p; } return null;
}
const sparks = []; // 飛濺的顏料
function burst(p, color) {
  for (let i = 0; i < 12; i++) { const a = rand(0, 6.3); sparks.push({m: ball(rand(0.05, 0.11), color, p.x, p.y + 0.7, p.z), v: new THREE.Vector3(Math.sin(a) * rand(1, 4), rand(2, 5.5), Math.cos(a) * rand(1, 4)), life: 0.8}); }
}
function stepSpark(s, dt) { s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt); s.m.scale.setScalar(Math.max(0.01, s.life / 0.8)); if ((s.life -= dt) < 0) { scene.remove(s.m); sparks.splice(sparks.indexOf(s), 1); } }
function knock(m, v) { // 被打中：往後翻滾，在高處就摔下來
  if (m.wall) letGo(m); const p = m.root.position, b = buildingAt(p.x, p.z, 0), l = Math.hypot(v.x, v.z) || 1;
  if (m.wall) letGo(m); m.bare = 0; m.teeth.visible = false; m.at = null;
  if (!m.stars) { m.stars = new THREE.Group(); m.stars.position.y = 1.45; for (let i = 0; i < 3; i++) mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({color: '#ffe03a'}), Math.sin(i * 2.1) * 0.38, 0, Math.cos(i * 2.1) * 0.38, m.stars); m.root.add(m.stars); }
  m.hurt = {vy: 4.6, x: v.x / l * 2.6, z: v.z / l * 2.6, floor: b ? b.top : 0, on: !!b, land: 0}; m.root.rotation.y = Math.atan2(-v.x, -v.z);
}
function stepHurt(m, dt) {
  const h = m.hurt, p = m.root.position, r = m.root.rotation; m.stars.rotation.y += dt * 7;
  if (!h.land) {
    const x = p.x + h.x * dt, z = p.z + h.z * dt; if (!!buildingAt(x, z, h.on ? 0 : 0.5) === h.on) { p.x = x; p.z = z; }
    if (!h.on) h.floor = high(p.x, p.z); h.vy -= 14 * dt; p.y += h.vy * dt; r.x -= 10.5 * dt;
    if (p.y <= h.floor && h.vy < 0) { p.y = h.floor; r.x = 0; h.land = 0.001; }
  } else { // 落地壓扁再彈回來，暈一下
    h.land += dt; const k = Math.min(1, h.land / 0.35), q = 1 - 0.5 * Math.sin(k * Math.PI); m.root.scale.set(1 + (1 - q) * 0.6, q, 1 + (1 - q) * 0.6); r.z = Math.sin(h.land * 16) * 0.16 * (1 - Math.min(1, h.land / 0.9));
    if (h.land > 0.9) { m.root.scale.setScalar(1); r.z = 0; m.root.remove(m.stars); m.stars = null; m.hurt = null; m.y = p.y; m.dest = m.leaving ? hideout(p) : perch(m, true); }
  }
}
function stepMonkey(m, dt) {
  const p = m.root.position; m.t += dt; m.fear = Math.max(0, m.fear - dt * 0.012);
  if (m.hurt) { stepHurt(m, dt); return; }
  if (m.wall) { if ((m.cry -= dt) < 0) { m.cry = rand(16, 45); if (running) cry(m); } if ((m.poop -= dt) < 0) { m.poop = rand(80, 180); const [x, z] = m.wall.e.foot; drop(poopShape(), x, z, 'poop'); } stepWall(m, dt); return; }
  if (m.bare > 0) { // 面向人、壓低身體、發抖齜牙
    m.bare -= dt; const r = m.root.rotation, on = m.bare > 0; r.y = Math.atan2(pos.x - p.x, pos.z - p.z); r.x = on ? 0.2 : 0; r.z = on ? Math.sin(m.t * 45) * 0.035 : 0;
    m.teeth.visible = on; m.teeth.scale.y = 1; if (on) return;
  }
  if (running && !m.leaving && !m.chase && !m.item && (m.grr -= dt) < 0 && dist(p, pos) < 8 && Math.abs(p.y - pos.y) < 8) { // 看到人，有時候會齜牙
    m.grr = rand(3, 8); if (Math.random() < 0.6) { m.bare = 1.9; m.grr += 6; hiss(m); return; }
  }
  if ((m.cry -= dt) < 0) { m.cry = rand(14, 40); if (running) cry(m); }
  if (!m.leaving) {
    if ((m.poop -= dt) < 0) { m.poop = rand(60, 140); const o = outsideOf(p.x, p.z); if (o) drop(poopShape(), ...o, 'poop'); }
    if (m.at?.v?.state && (m.at.v.gone || m.at.v.state === 'towing' || m.at.v.state === 'moving')) { m.at = null; m.dest = perch(m); }
    if (!m.item && !m.chase && (m.hungry -= dt) < 0) { // 找附近拿著東西的學生，最愛塑膠袋
      const s = students.filter(s => s.item && !s.hunted && !noMonkey(s.root.position.x, s.root.position.z) && dist(s.root.position, p) < (s.item.type === '塑膠袋' ? 26 : 13)).sort((a, b) => dist(a.root.position, p) - dist(b.root.position, p))[0];
      if (s) { m.chase = s; s.hunted = true; } else m.hungry = 3;
    }
    if (m.chase && (m.tired = (m.tired ?? 14) - dt) < 0) { m.chase.hunted = false; m.chase = null; m.hungry = rand(10, 25); m.dest = perch(m); }
    if (!m.chase) m.tired = 14; if (m.chase) {
      const s = m.chase, q = s.root.position; m.dest = {x: q.x, z: q.z, y: q.y};
      if (!s.item || noMonkey(q.x, q.z)) { m.chase = null; s.hunted = false; m.dest = perch(m); }
      else if (dist(q, p) < 1 && Math.abs(p.y - q.y) < 1) {
        const type = s.item.type; s.hold.remove(s.item.mesh); s.item = null; s.hunted = false; s.shock = 4; s.again = 30;
        m.item = {type, mesh: itemMesh(type)}; m.item.mesh.position.set(0, 0.86, 0.72); m.root.add(m.item.mesh);
        m.victim = s; m.chase = null; m.hungry = rand(25, 60); m.eat = 9; m.dest = perch(m);
      }
    } else if (m.item && !m.dest && (m.eat -= dt) < 0) { // 吃完亂丟
      m.root.remove(m.item.mesh); m.item = null; const o = outsideOf(p.x, p.z); if (o) drop(once('litter' + (Math.random() * 3 | 0), pick(litterShapes)), ...o, 'litter');
    }
    if (!m.dest && !m.item && (m.wait -= dt) < 0) { m.wait = rand(6, 16); m.dest = perch(m); }
  } else m.leaving = Math.min(10, m.leaving + dt * 1.8);
  if (m.dest) {
    m.at = null; const g = m.dest, dx = g.x - p.x, dz = g.z - p.z, l = Math.hypot(dx, dz), speed = m.leaving ? 2.5 + m.leaving : m.chase || m.item ? 6 : 2.6 + m.fear * 6;
    const k = l > 0.05 ? Math.min(1, speed * dt / l) : 0, x = p.x + dx * k, z = p.z + dz * k, B = buildingAt(x, z, 0.35), climb = dt * (4.5 + speed * 0.7); m.y ??= p.y; let pose = 0, hop = 0;
    const y = B ? B.top : l < 0.6 ? g.y : high(x, z) + (hop = wallTop(x, z));
    if ((B || hop) && m.y < y - 0.35) { m.y = Math.min(y, m.y + climb); pose = -1; } // 遇到牆：先爬上去再往前
    else if (!B && m.y > y + 0.9 && !buildingAt(p.x, p.z, 0.35) && buildingAt(p.x, p.z, 1)) { m.y = Math.max(y, m.y - climb * 1.3); pose = 1; } // 從屋頂沿著牆爬下來
    else { p.x = x; p.z = z; if (Math.abs(y - m.y) < 0.6) m.y = y; else { if (l < 0.6 && y > m.y + 1) pose = -1; m.y += Math.sign(y - m.y) * Math.min(Math.abs(y - m.y), dt * 9); } } // 平常貼著坡面跑、爬樹
    if (l > 0.05) m.root.rotation.y = Math.atan2(dx, dz); m.root.rotation.x = pose * Math.PI / 2;
    p.y = m.y + (l > 0.6 && !pose ? Math.abs(Math.sin(m.t * (3 + speed))) * 0.25 : 0);
    if (l < 0.06 && Math.abs(m.y - g.y) < 0.05) { m.at = g; m.dest = null; p.y = g.y; m.root.rotation.x = 0; if (g.climb && !m.leaving && !m.item) { const {w, e} = m.edge; cling(m, w, e, e.l / 2, g.y + 0.3); m.wall.ty = wallY(w.b, e); } }
  }
  if (m.leaving && (dist(p, pos) > 120 || !pip(MAP.campus, p.x, p.z))) { discard(m); monkeys.splice(monkeys.indexOf(m), 1); }
}

/* ---------- 學生 ---------- */
function give(s, type) { s.item = {type, mesh: itemMesh(type)}; s.hold.add(s.item.mesh); }
function person() { return makePerson({shirt: pick(['#f4f0e6', '#7fb0c9', '#e58a6b', '#5b6a8c', '#d9b44a', '#a85c74']), trousers: pick(['#34405c', '#5c5148', '#2b2a30']), hair: pick(['#2a1d1a', '#4a3226', '#19171c'])}); }
function walker(s, p) { // 開始走路的學生
  if (!s.hold) { s.hold = new THREE.Group(); s.hold.position.y = -0.62; s.parts[3].add(s.hold); }
  s.root.position.set(p.x, high(p.x, p.z), p.z); s.root.rotation.set(0, rand(0, 6), 0); s.path = route(p, randomSpot(p, 15, 60)); Object.assign(s, {rest: 0, shock: 0, again: 0, hunted: false, bike: null, speed: rand(1.3, 2)}); if (!s.item) give(s, pick(['塑膠袋', '塑膠袋', '便當', '手提袋'])); students.push(s);
}
function addStudent() { walker(person(), randomSpot()); }

/* ---------- 學生騎車來停、騎車離開 ---------- */
const roadNet = []; { // 把馬路接成一張路網
  for (const r of drives) { let last = null; const n = Math.max(1, Math.round(r.length / 7)); for (let i = 0; i <= n; i++) { const q = along(r, r.length * i / n), N = {x: q.x, z: q.z, r, to: []}; if (last) { last.to.push(N); N.to.push(last); } roadNet.push(N); last = N; } }
  for (const a of roadNet) { const ends = a.to.length < 2; let best = null; for (const b of roadNet) if (a.r !== b.r) { const d = dist(a, b); if (d < 3) { if (!a.to.includes(b)) { a.to.push(b); b.to.push(a); } } else if (ends && d < 9 && (!best || d < best.d)) best = {b, d}; } if (best && !a.to.includes(best.b)) { a.to.push(best.b); best.b.to.push(a); } }
}
const nodeNear = p => roadNet.reduce((a, b) => dist(b, p) < dist(a, p) ? b : a);
const onDuty = () => hour >= 9 && hour < 18;
const passable = (a, b, type) => type !== 'car' && (a.r.lane || b.r.lane) ? false : type === 'car' ? a.r.name !== '機車道' && b.r.name !== '機車道' : !(checkpoint && onDuty() && Math.min(dist(a, checkpoint), dist(b, checkpoint)) < 5 && dist({x: (a.x + b.x) / 2, z: (a.z + b.z) / 2}, checkpoint) < 6 && a.r.name !== '機車道' && b.r.name !== '機車道');
function roadPath(from, type = 'moto') { // 從某個路口出發，到每個路口的最短路
  const D = new Map([[from, 0]]), prev = new Map(), q = [from]; while (q.length) { let k = 0; for (let i = 1; i < q.length; i++) if (D.get(q[i]) < D.get(q[k])) k = i; const a = q.splice(k, 1)[0]; for (const b of a.to) { if (!passable(a, b, type)) continue; const d = D.get(a) + dist(a, b); if (d < (D.get(b) ?? 1e9)) { if (!D.has(b)) q.push(b); D.set(b, d); prev.set(b, a); } } }
  return {D, trace: n => { const out = [n]; while (prev.has(n)) out.push(n = prev.get(n)); return out; }}; // 從 n 走回 from
}
const keepRight = L => L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = dist(a, b) || 1; return {x: p.x - (b.z - a.z) / l * 1.2, z: p.z + (b.x - a.x) / l * 1.2}; }); // 靠右騎
const riders = []; let nextRide = 4;
function gearUp(s, helmet = true) { // 騎車時的安全帽和車燈
  if (!s.gear) { s.gear = new THREE.Group(); s.root.add(s.gear); s.lamp = new THREE.Group(); s.gear.add(s.lamp); if (helmet) s.gear.add(helmetShape(pick(HELMETS)));
    const m = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, c); o.position.set(x, y, z); s.lamp.add(o); return o; }; m(LAMP.dot, LAMP.front, 0, 1.08, 0.96); m(LAMP.bar, LAMP.tail, 0, 0.72, -0.63); m(LAMP.pool, glowMat, 0, 0.12, 3.4); }
  s.gear.visible = true;
}
const LAMP = {dot: new THREE.SphereGeometry(0.1, 8, 6), bar: new THREE.BoxGeometry(0.28, 0.09, 0.06), pool: new THREE.CircleGeometry(1.9, 20).rotateX(-Math.PI / 2), front: new THREE.MeshBasicMaterial({color: '#fff3c0'}), tail: new THREE.MeshBasicMaterial({color: '#ff3b2a'})};
function sit(s, v) { if (v.type !== 'car') gearUp(s); s.hold && (s.hold.visible = false); v.root.add(s.root); s.root.position.set(0, 0, -0.32); s.root.rotation.set(0, 0, 0); [-1.4, -1.4, -1.05, -1.05].forEach((a, i) => s.parts[i].rotation.x = a); }
function rideIn(type = Math.random() < 0.25 ? 'car' : 'moto') { // 從看不到的地方騎進來找位子
  const wrong = vehicles.filter(v => v.why && v.state === 'parked' && dist(v.slot, pos) < 130).length, bad = type === 'car' ? rareCar() : Math.random() < 0.3 && wrong < 12, list = slots.filter(s => s.type === type && !s.v && s.legal === !bad && (!s.night || lateAt(hour)) && (!s.rush || RUSH[s.rush].at(hour) === 1) && dist(s, pos) > 7 && dist(s, pos) < 60 && reachable(s.x, s.z) !== null); if (!list.length) return;
  const slot = pick(list), end = nodeNear(slot); if (dist(end, slot) > 45) return; const {D, trace} = roadPath(end, type), start = pick([...D].filter(([n, d]) => d > 60 && d < 260 && dist(n, pos) > 75).map(([n]) => n)); if (!start) return;
  const v = park(slot, slot.legal ? Math.random() < (type === 'car' ? slot.anyone ? 0.3 : 1 : slot.anyone ? PERMIT.open : PERMIT.inside) : Math.random() < PERMIT.stray), last = dist(end, slot) > 5 ? route(end, slot) : []; v.state = 'moving'; v.home = slot; v.slot = {...slot}; const s = person(); sit(s, v); s.root.visible = type !== 'car';
  const path = [...keepRight(trace(start)), ...last.slice(1, -1)]; v.root.position.set(path[0].x, 0, path[0].z); riders.push({v, s, path, into: slot, speed: 6, face: Math.atan2(path[1 % path.length].x - path[0].x, path[1 % path.length].z - path[0].z)});
}
function rideOut() { // 附近的學生走去牽車
  const v = pick(vehicles.filter(v => v.type === 'moto' && v.state === 'parked' && !v.owner && v !== near && dist(v.slot, pos) > 5 && dist(v.slot, pos) < 55)); if (!v) return;
  const s = students.filter(s => !s.hunted && !s.bike && s.shock <= 0 && dist(s.root.position, v.slot) < 45).sort((a, b) => dist(a.root.position, v.slot) - dist(b.root.position, v.slot))[0]; if (!s) return;
  const path = route(s.root.position, v.slot); if (!path.length) return; s.bike = v; v.owner = s; s.path = path; s.rest = 0;
}
function mount(s) { const v = s.bike, slot = v.slot, from = nodeNear(slot), {D, trace} = roadPath(from), end = pick([...D].filter(([n, d]) => d > 60 && dist(n, pos) > 90).map(([n]) => n)); s.bike = null; v.owner = null; if (!end || dist(from, slot) > 45) return; students.splice(students.indexOf(s), 1); sit(s, v); slot.v = null; v.state = 'moving'; v.slot = {...slot, v: null};
  const out = dist(from, slot) > 5 ? route(slot, from).slice(1) : []; riders.push({v, s, path: [...out, ...keepRight(trace(end).reverse())], into: null, speed: 0, face: slot.rot + Math.PI, back: 0.9}); }
function stepRider(r, dt) {
  const p = r.v.root.position, gone = () => { discard(r.v); vehicles.splice(vehicles.indexOf(r.v), 1); r.v.gone = true; riders.splice(riders.indexOf(r), 1); };
  if (r.s.lamp) r.s.lamp.visible = hour > 17.8;
  if (r.stun > 0) { r.stun -= dt; r.speed = 0; r.s.parts[2].rotation.x = r.s.parts[3].rotation.x = r.stun > 0 ? -2.7 + Math.sin(r.stun * 14) * 0.25 : -1.05; return; } // 被漆彈打到，停下來舉手
  if (r.back > 0) { r.back -= dt; const a = r.v.slot.rot; p.x -= Math.sin(a) * dt * 1.6; p.z -= Math.cos(a) * dt * 1.6; seat(r.v.root, p.x, p.z, a); r.face = a; return; } // 先倒車出來
  const to = r.path[0] ?? r.into; if (!to || !r.into && dist(p, pos) > 125) return gone();
  const dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz), fx = Math.sin(r.face), fz = Math.cos(r.face), ahead = (q, w) => { const a = q.x - p.x, b = q.z - p.z, f = a * fx + b * fz; return f > 0.3 && f < 4.5 && Math.abs(a * fz - b * fx) < w; };
  const yieldTo = running && (mustStop(p, fx, fz, r.v.type === 'car' ? 3.4 : 2) || r.v.type === 'car' && checkpoint && onDuty() && checkpoint.lift < 0.7 && ahead(checkpoint, 3) || r.v.type === 'car' && autoArms.some(a => a.lift < 0.75 && ahead(a, 1.6)) || ahead(pos, r.v.type === 'car' ? 1.8 : 1.3) || riders.some(o => o !== r && ahead(o.v.root.position, 0.9) && Math.cos(o.face - r.face) > 0.3)), last = !r.path.length, want = yieldTo ? 0 : last ? 2.2 : r.path.length < 5 && r.into ? 4 : 7.5; r.speed += (want - r.speed) * Math.min(1, dt * (yieldTo ? 8 : 1.6));
  const k = Math.min(1, r.speed * dt / (l || 1)); p.x += dx * k; p.z += dz * k; const aim_ = last && l < 1.2 ? r.into.rot : Math.atan2(dx, dz), d = Math.atan2(Math.sin(aim_ - r.face), Math.cos(aim_ - r.face)); if (l > 0.05) r.face += d * Math.min(1, dt * 5); seat(r.v.root, p.x, p.z, r.face); r.v.slot.x = p.x; r.v.slot.z = p.z; r.v.slot.rot = r.face;
  if (!last && l < 1.3) r.path.shift();
  if (last && l < 0.12) { // 停好、下車走路
    const v = r.v, s = r.s, slot = r.into; s.root.visible = true; if (s.gear) s.gear.visible = false; v.slot = slot; slot.v = v; v.state = 'parked'; seat(v.root, slot.x, slot.z, slot.rot); riders.splice(riders.indexOf(r), 1); scene.add(s.root); s.parts.forEach(q => q.rotation.x = 0); let q = null; for (const a of [1.57, -1.57, 3.14, 0]) for (const e of [1, 1.5, 2.2]) { const o = {x: slot.x + Math.sin(slot.rot + a) * e, z: slot.z + Math.cos(slot.rot + a) * e}; if (!q && !blocked(o.x, o.z)) q = o; } walker(s, q ?? slot);
    if (students.length > 15) { const o = students.filter(o => o !== s && !o.hunted && !o.bike && !monkeys.some(m => m.victim === o && m.item)).sort((a, b) => dist(b.root.position, pos) - dist(a.root.position, pos))[0]; if (o && dist(o.root.position, pos) > 35) { scene.remove(o.root); students.splice(students.indexOf(o), 1); } }
  }
}
const watch = makePerson({shirt: '#e9edf0', trousers: '#26304f', cap: '#26304f'}); if (checkpoint) { watch.root.position.set(checkpoint.spot[0], high(checkpoint.spot[0], checkpoint.spot[2]), checkpoint.spot[2]); watch.root.rotation.y = checkpoint.face; }
function guardPost(dt) { // 汽車或校安接近就升起柵欄
  if (!checkpoint) return; const on = onDuty(), c = checkpoint, near_ = !on || dist(pos, c) < 9 || riders.some(r => r.v.type === 'car' && dist(r.v.root.position, c) < 14); watch.root.visible = on;
  c.lift += ((near_ ? 1 : 0) - c.lift) * Math.min(1, dt * 3); c.arm.rotation.z = -c.lift * 1.25; watch.parts[2].rotation.x = near_ && on ? -2.4 + Math.sin(performance.now() / 180) * 0.3 : 0;
}
function traffic(dt) { guardPost(dt); stepArms(dt); stepRush(dt); for (const r of [...riders]) stepRider(r, dt); if (!running || (nextRide -= dt) > 0) return; nextRide = rand(5, 11); if (riders.length < 4) (Math.random() < 0.55 || students.length < 9 ? () => rideIn() : rideOut)(); }
/* ---------- 行人穿越道紅綠燈（位置是示意） ---------- */
const SIGNAL = {x: -49.2, z: 101, face: 0.046, t: 0, red: false, heads: []};
{ const {x, z, face} = SIGNAL, S = Math.sin(face), C = Math.cos(face), at = (a, b) => [x + a * C + b * S, z - a * S + b * C], G = new THREE.Group(); scene.add(G);
  const flat = (a, b, w, d) => { const [X, Z] = at(a, b), m = box(w, 0.02, d, '#f4f1e8', X, high(X, Z) + 0.07, Z, G); m.rotation.y = face; }; for (let a = -2.8; a <= 2.8; a += 0.8) flat(a, 0, 0.42, 2.6); flat(-1.7, 3.4, 3.2, 0.35); flat(1.7, -3.4, 3.2, 0.35);
  for (const [a, b, r] of [[4.3, 2.6, 0], [-4.3, -2.6, Math.PI]]) { const [X, Z] = at(a, b), y = high(X, Z), h = new THREE.Group(); h.position.set(X, y, Z); h.rotation.y = face + r; G.add(h); tube(0.07, 0.09, 4.6, 8, '#5b6570', 0, 2.3, 0, h); box(2.1, 0.09, 0.09, '#5b6570', -1, 4.5, 0, h); box(1.35, 0.48, 0.24, '#23262e', -1.75, 4.5, 0, h);
    h.lights = ['#ff3b2a', '#ffc23a', '#37e07a'].map((c, i) => [1, -1].map(s => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshBasicMaterial({color: c})); m.position.set(-1.75 + (i - 1) * 0.42, 4.5, 0.13 * s); if (s < 0) m.rotation.y = Math.PI; m.lit = new THREE.Color(c); h.add(m); return m; })); SIGNAL.heads.push(h); }
  bake(G); }
function stepSignal(dt) { const s = SIGNAL; s.t = (s.t + dt) % 27; const on = s.t < 14 ? 2 : s.t < 16 ? 1 : 0; if (on === s.on) return; s.on = on; s.red = on === 0; for (const h of s.heads) h.lights.forEach((l, i) => l.forEach(m => m.material.color.copy(m.lit).multiplyScalar(i === on ? 1 : 0.16))); }
const mustStop = (p, fx, fz, gap) => { if (SIGNAL.on === 2) return false; const a = SIGNAL.x - p.x, b = SIGNAL.z - p.z, f = a * fx + b * fz; return f > 3 + gap * 0.5 && f < 5.5 + gap && Math.abs(a * fz - b * fx) < 4.5; };

/* ---------- 晚上跑山的山道猴子 ---------- */
const racers = [], FLAME = new THREE.MeshBasicMaterial({color: '#ff9a2e'}), flameGeo = new THREE.ConeGeometry(0.09, 0.4, 7).rotateX(-Math.PI / 2); let nextRace = 5, roar = null;
const raceTime = () => hour >= 19 && hour < 22.8;
function addRacers() { // 從遠方騎來，經過玩家附近，再往另一頭離開
  const mid = nodeNear(pos), {D, trace} = roadPath(mid), far = [...D].filter(([n, d]) => d > 110 && d < 420 && dist(n, pos) > 95).map(([n]) => n); if (!far.length) return;
  const start = pick(far), come = trace(start), set = new Set(come.slice(0, -2)); let end = null, low = 1e9; for (let i = 0; i < 14; i++) { const n = pick(far), same = trace(n).filter(q => set.has(q)).length; if (same < low) { low = same; end = n; } }
  const path = keepRight([...come, ...trace(end).reverse().slice(1)]); if (path.length < 6) return;
  for (let i = 0, n = pick([1, 2, 2, 3]); i < n; i++) {
    const wrong = ['嚴重超速', '沒戴安全帽', '改裝排氣管', '沒有後照鏡'].filter((_, k) => Math.random() < [0.8, 0.5, 0.5, 0.45][k]); if (!wrong.length) wrong.push('嚴重超速', '改裝排氣管');
    const root = new THREE.Group(), s = person(); scene.remove(s.root); root.add(motoShape(pick(MOTO_COLORS), wrong.includes('沒有後照鏡'))); gearUp(s, !wrong.includes('沒戴安全帽')); s.root.position.set(0, 0, -0.32); [-1.4, -1.4, -1.15, -1.15].forEach((a, i) => s.parts[i].rotation.x = a); root.add(s.root);
    const r = {root, s, wrong, path: path.map(p => ({...p})), x: path[0].x, z: path[0].z, face: Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z), speed: 6, top: wrong.includes('嚴重超速') ? rand(16, 19) : rand(7, 8.5), wait: i * rand(0.7, 1.3), off: 0, lean: 0, gone: 0};
    if (wrong.includes('改裝排氣管')) { const g = new THREE.Group(), a = tube(0.085, 0.06, 0.8, 10, '#e3e7ec', 0, 0, 0, g); a.rotation.x = Math.PI / 2; const b = tube(0.1, 0.1, 0.12, 10, '#c0452c', 0, 0, -0.42, g); b.rotation.x = Math.PI / 2; bake(g); g.position.set(0.29, 0.56, -0.86); g.rotation.x = 0.5; r.flame = new THREE.Mesh(flameGeo, FLAME); r.flame.position.z = -0.66; g.add(r.flame); root.add(g); }
    root.visible = false; scene.add(root); racers.push(r);
  }
}
function stepRacers(dt) {
  stepSignal(dt); if (running && raceTime() && (nextRace -= dt) < 0) { nextRace = rand(9, 16); if (racers.filter(r => !r.down).length < 4) addRacers(); }
  for (const r of [...racers]) r.down ? stepCrash(r, dt) : stepRacer(r, dt);
  if (!audio) return; let best = 0, who = null; for (const r of racers) if (!r.down && r.root.visible) { const v = (r.flame ? 1 : 0.35) * Math.max(0, 1 - dist(r, pos) / 75) ** 2; if (v > best) { best = v; who = r; } } // 最近那台的引擎聲
  if (!roar) { if (!who) return; const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; o.connect(f).connect(g).connect(audio.destination); o.start(); roar = {o, g}; }
  roar.g.gain.setTargetAtTime(sound && running ? best * 0.13 : 0, audio.currentTime, 0.08); if (who) roar.o.frequency.setTargetAtTime(62 + who.speed * 9 + Math.sin(performance.now() / 45) * 6, audio.currentTime, 0.06);
}
const dropRacer = r => { scene.remove(r.root, r.s.root); racers.splice(racers.indexOf(r), 1); };
function stepRacer(r, dt) {
  if ((r.wait -= dt) > 0) return; r.root.visible = true; let left = r.speed * dt; const ox = r.x, oz = r.z;
  while (left > 0 && r.path.length) { const q = r.path[0], l = dist(q, r); if (l > left) { r.x += (q.x - r.x) / l * left; r.z += (q.z - r.z) / l * left; left = 0; } else { r.x = q.x; r.z = q.z; left -= l; r.path.shift(); } }
  if (!r.path.length || dist(r, pos) > 330) return dropRacer(r);
  const a = r.path[Math.min(1, r.path.length - 1)], b = r.path[Math.min(3, r.path.length - 1)], want = Math.atan2(a.x - r.x, a.z - r.z), next = Math.atan2(b.x - a.x, b.z - a.z), bend = b === a ? 0 : Math.abs(Math.atan2(Math.sin(next - want), Math.cos(next - want))), d = Math.atan2(Math.sin(want - r.face), Math.cos(want - r.face));
  r.face += d * Math.min(1, dt * 7); const max = Math.max(6, r.top * (1 - Math.min(0.62, bend * 0.55))); r.speed += (max - r.speed) * Math.min(1, dt * (max < r.speed ? 3 : 1.1));
  const fx = Math.sin(r.face), fz = Math.cos(r.face), ahead = q => { const u = q.x - r.x, v = q.z - r.z, f = u * fx + v * fz; return f > -1 && f < 13 && Math.abs(u * fz - v * fx) < 1.7; };
  r.off += ((ahead(pos) || riders.some(o => ahead(o.v.root.position)) ? 2.3 : 0) - r.off) * Math.min(1, dt * 4); r.lean += (Math.max(-0.5, Math.min(0.5, -d * r.speed * 0.09)) - r.lean) * Math.min(1, dt * 6); // 前面有人就從左邊鑽過去
  const X = r.x + fz * r.off, Z = r.z - fx * r.off; seat(r.root, X, Z, r.face); r.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r.lean)); r.s.lamp.visible = true; if (r.flame) r.flame.scale.setScalar(rand(0.3, 1.25));
  const side = (x, z) => (SIGNAL.x - x) * Math.sin(SIGNAL.face) + (SIGNAL.z - z) * Math.cos(SIGNAL.face); if (SIGNAL.red && Math.hypot(SIGNAL.x - r.x, SIGNAL.z - r.z) < 6 && side(ox, oz) * side(r.x, r.z) <= 0 && !r.wrong.includes('闖紅燈')) r.wrong.push('闖紅燈');
}
function crash(r, v) { // 被漆彈打下車：車倒地滑行，人飛出去
  const p = r.root.position, s = r.s; r.down = 0.001; r.slide = {x: Math.sin(r.face), z: Math.cos(r.face), v: r.speed * 0.8}; r.vy = 4.2; r.go = r.slide.v * 0.75; if (r.flame) r.flame.visible = false; s.lamp.visible = false; scene.add(s.root); s.root.position.copy(p); s.root.rotation.set(0, r.face, 0);
  s.stars = new THREE.Group(); s.stars.position.y = 2.25; for (let i = 0; i < 3; i++) mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({color: '#ffe03a'}), Math.sin(i * 2.1) * 0.42, 0, Math.cos(i * 2.1) * 0.42, s.stars); s.stars.visible = false; s.root.add(s.stars); tone(260, 60, 0.45, 0.2, 'sawtooth'); setTimeout(() => tone(900, 240, 0.25, 0.08, 'square'), 90);
}
function stepCrash(r, dt) {
  const t = r.down += dt, p = r.root.position, w = r.slide, s = r.s, q = s.root.position, shift = (o, k) => { const x = o.x + w.x * k, z = o.z + w.z * k; if (inside(x, z, 0.6) || onHill(x, z) || offCampus(x, z)) return false; o.x = x; o.z = z; return true; };
  if (w.v > 0) { if (!shift(p, w.v * dt)) w.v = 0; w.v = Math.max(0, w.v - dt * 11); seat(r.root, p.x, p.z, r.face + Math.min(1.1, t * 1.3), 0.2); r.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.min(1.42, t * 5))); if (w.v > 2 && Math.random() < dt * 40) sparks.push({m: ball(0.05, '#ffd26a', p.x, p.y + 0.2, p.z), v: new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), life: 0.5}); }
  if (!r.up) { // 飛出去、躺著、轉星星，再爬起來
    if (r.vy !== null) { r.vy -= 12 * dt; q.y += r.vy * dt; shift(q, r.go * dt); s.root.rotation.x = Math.min(1.5, t * 3.4); const y = high(q.x, q.z) + 0.2; if (q.y <= y && r.vy < 0) { q.y = y; r.vy = null; s.root.rotation.x = 1.5; } s.parts.forEach((l, i) => l.rotation.x = Math.sin(t * 16 + i * 2) * 0.9); }
    else if (t > 3.2) { r.up = true; s.root.rotation.set(0, r.face, 0); q.y = high(q.x, q.z); s.stars.visible = true; s.path = reachable(q.x, q.z) ? route(q, randomSpot(q, 35, 75)) : []; }
  } else { s.stars.rotation.y += dt * 5; if (t > 5) s.stars.visible = false; const on = t > 5 && s.path.length; if (on) follow(s, 4.2, dt); swing(s, !!on, dt, 11); if (t < 5) s.parts[2].rotation.x = -2.6; } // 站起來摸頭，再跑掉
  if (t > 14 && unseen(p) && unseen(q) || t > 60) dropRacer(r);
}
function misfire(name) { // 打到好學生：當天第 1 次停用 1 分鐘，之後每次加倍
  if (ban > 0) return; today.hurt++; const m = 2 ** (today.hurt - 1); ban = 60 * m; hold('baton'); say(`打到好學生了，漆彈槍停用 ${m} 分鐘`); tone(420, 160, 0.5, 0.16, 'square');
}
function struck(p, s) { // 漆彈打到的人
  const near_ = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r && p.y > q.y - 0.1 && p.y < q.y + 2.15, c = racers.find(r => !r.down && r.root.visible && near_(r.root.position, 0.95));
  if (c) { splat(s.color, rand(-0.2, 0.2), rand(1, 1.4), rand(-0.2, 0.2), c.s.root); burst(c.root.position, s.color); today.racers++; score(); say(`擊落山道猴子：${c.wrong.join('、')}`); crash(c, s.v); return true; }
  const r = riders.find(r => r.v.type !== 'car' && near_(r.v.root.position, 0.7)); if (r) { splat(s.color, 0, 1.2, 0.2, r.s.root); burst(r.v.root.position, s.color); r.stun = 3; misfire(); return true; }
  const w = students.find(o => near_(o.root.position, 0.42) && !o.hunted && !monkeys.some(m => m.victim === o)); if (w) { splat(s.color, 0, 1.2, 0.2, w.root); burst(w.root.position, s.color); w.shock = 2.5; misfire(); return true; } // 猴子正在搶的學生不算
  return riders.some(r => r.v.type === 'car' && near_(r.v.root.position, 1.3));
}
function lead(start, o, p, speed) { // 算提前量：子彈飛到時他會在哪裡
  let t = 0, q = p; for (let i = 0; i < 4; i++) { let l = speed * t; q = {x: p.x, z: p.z}; for (const n of o.path) { const d = dist(n, q); if (d > l) { q = {x: q.x + (n.x - q.x) / d * l, z: q.z + (n.z - q.z) / d * l}; break; } l -= d; q = n; } t = Math.hypot(q.x - start.x, high(q.x, q.z) + 1.1 - start.y, q.z - start.z) / 50; }
  return new THREE.Vector3(q.x - start.x, high(q.x, q.z) + 1.1 + 1.5 * t * t - start.y, q.z - start.z).normalize();
}
function assist(start, dir, wide) { // 準心壓在行進中的機車上時自動加提前量，不分好壞
  let best = null, top = 0; for (const [o, p, v] of [...racers.filter(r => !r.down && r.root.visible).map(r => [r, r.root.position, r.speed]), ...riders.filter(r => r.v.type !== 'car' && !r.stun).map(r => [r, r.v.root.position, r.speed])]) {
    const d = new THREE.Vector3(p.x - start.x, p.y + 1.1 - start.y, p.z - start.z), l = d.length(); if (l > 60) continue; d.divideScalar(l); if (wide) d.y = dir.y; const c = d.dot(dir), need = wide ? 0.95 : Math.cos(Math.atan(1.1 / l) + 0.02); if (c > need && c > top) { top = c; best = lead(start, o, p, v); } } return best;
}

/* ---------- 工具列：指揮棒、漆彈槍 ---------- */
function hold(t) {
  if (t === 'gun' && ban > 0) { say(`漆彈槍停用中，還有 ${clock(ban)}`); return; }
  if (t !== 'gun' && aiming) aim(false); tool = t; batonHand.visible = t === 'baton'; gunHand.visible = t === 'gun'; $('gun').hidden = t !== 'gun' || !!fishing; draw($('wheelbtn'), t);
}
const clock = s => { s = Math.ceil(s); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
let banText = ''; function stepBan(dt) { if (running && ban > 0) ban = Math.max(0, ban - dt); const t = ban > 0 ? clock(ban) : ''; if (t === banText) return; banText = t; $('w-gun').classList.toggle('off', !!t); $('w-gun').dataset.label = t || '漆彈槍'; $('wheelbtn').dataset.label = t ? `槍 ${t}` : ''; }

function stepStudent(s, dt) {
  if (s.shock > 0) { s.shock -= dt; swing(s, false, dt); s.parts[2].rotation.x = s.parts[3].rotation.x = -2.7 + Math.sin(s.shock * 14) * 0.25; return; } // 舉手驚慌
  if (s.bike) { if (s.bike.state !== 'parked' || s.hunted) { if (s.bike.owner === s) s.bike.owner = null; s.bike = null; s.path = []; } else { if (follow(s, 2, dt)) { mount(s); return; } swing(s, true, dt, 6); return; } }
  if (!s.item && (s.again -= dt) < 0) give(s, pick(Object.keys(ITEMS)));
  if (s.rest > 0) { s.rest -= dt; swing(s, false, dt); return; }
  if (follow(s, s.speed, dt)) { s.rest = rand(1, 7); s.path = route(s.root.position, randomSpot(s.root.position, 15, 60)); }
  swing(s, true, dt, 6); s.parts[3].rotation.x *= 0.25;
}

/* ---------- 菩提樹下的午餐、鴿子、校狗 ---------- */
const lunchHour = () => hour >= 11 && hour < 13.5, diners = {live: [], group: null, on: null};
{ const G = new THREE.Group(); scene.add(G); let n = 0; const seat_ = (x, z, a, live) => { const p = person(); p.root.position.set(x, high(x, z) - 0.33, z); p.root.rotation.y = a; p.parts[0].rotation.x = p.parts[1].rotation.x = -1.5; p.parts[2].rotation.x = -0.9; p.parts[3].rotation.x = -1.1; if (live) { p.t = rand(0, 6); diners.live.push(p); } else G.add(p.root); };
  TABLES.forEach(([x, z, r], i) => { for (let k = 0; k < 4; k++) { if ((i * 3 + k * 5) % 7 === 0) continue; const a = r + k * Math.PI / 2; seat_(x + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95, a + Math.PI, n++ % 5 === 0); const y = high(x, z) + 0.77; box(0.26, 0.08, 0.19, pick(['#f3ead6', '#c8553d', '#3f6a4a', '#e9e6de']), x + Math.sin(a) * 0.32, y + 0.04, z + Math.cos(a) * 0.32, G).rotation.y = a; if (k % 2) tube(0.05, 0.04, 0.17, 7, pick(['#f7f4ea', '#8a5a3a', '#7fb0c9']), x + Math.sin(a + 0.6) * 0.34, y + 0.09, z + Math.cos(a + 0.6) * 0.34, G); } });
  for (const [x, z] of [[103, 252], [113, 252], [94, 249.6], [122, 249.6]]) for (const a of [0.8, 2.4, 4.7]) seat_(x + Math.sin(a) * 1.85, z + Math.cos(a) * 1.85, a, false); bake(G); diners.group = G; }
function stepDiners(dt) { const on = lunchHour() && Math.hypot(pos.x - 108, pos.z - 250) < 170; if (on !== diners.on) { diners.on = on; diners.group.visible = on; for (const p of diners.live) p.root.visible = on; } if (on) for (const p of diners.live) { p.t += dt; p.parts[3].rotation.x = -1.25 - Math.max(0, Math.sin(p.t * 1.3)) * 0.85; p.parts[2].rotation.x = -0.9 + Math.sin(p.t * 0.6) * 0.1; } }

const NB = 64, birds = [], ROOST = [{x: 108, z: 250, r: 15}, {x: 108, z: 166, r: 9}, {x: 108, z: 207, r: 13}, {x: 104, z: 312, r: 14}, {x: 77, z: 205, r: 9, thin: 1}, {x: 134, z: 215, r: 9, thin: 1}, {x: 108, z: 150, r: 7}];
const flock = (() => { const shape = parts => { const G = new THREE.Group(); parts(G); G.updateMatrixWorld(true); bake(G); return G.children.find(c => c.isMesh); }; const b = shape(g => { const m = ball(0.11, '#7d8792', 0, 0.17, 0, g); m.scale.set(0.8, 0.8, 1.45); const n = ball(0.06, '#4f7a6a', 0, 0.26, 0.12, g); n.scale.y = 1.4; ball(0.05, '#5c6673', 0, 0.35, 0.15, g); box(0.02, 0.02, 0.05, '#d9b28a', 0, 0.345, 0.21, g); box(0.09, 0.02, 0.15, '#474e58', 0, 0.17, -0.2, g); for (const x of [-0.035, 0.035]) box(0.015, 0.1, 0.015, '#c8553d', x, 0.05, 0.01, g); }), w = shape(g => { box(0.24, 0.015, 0.15, '#98a2ad', 0.13, 0, 0, g); box(0.09, 0.017, 0.12, '#3c434d', 0.28, 0, -0.02, g); });
  const B = new THREE.InstancedMesh(b.geometry, b.material, NB), W = new THREE.InstancedMesh(w.geometry, w.material, NB * 2); for (const m of [B, W]) { m.frustumCulled = false; m.castShadow = true; scene.add(m); } return {B, W}; })();
const landing = h => { for (let i = 0; i < 40; i++) { const a = rand(0, 6.3), d = Math.sqrt(Math.random()) * h.r, x = h.x + Math.sin(a) * d * (h.thin ? 0.12 : 1), z = h.z + Math.cos(a) * d * (h.thin ? 2.4 : 1); if (free(x, z, 0.3) && !onWall(x, z)) return {x, z}; } return {x: h.x, z: h.z}; };
const roostOf = i => lunchHour() ? (i < 46 ? 0 : 1 + i % 6) : i < 14 ? 0 : 1 + i % 6;
for (let i = 0; i < NB; i++) { const h = roostOf(i), p = landing(ROOST[h]); birds.push({i, home: h, x: p.x, z: p.z, y: high(p.x, p.z), a: rand(0, 6.3), t: rand(0, 4), peck: rand(0, 6), go: null, fly: null}); }
const takeOff = (b, home = b.home, far = false) => { b.home = home; let to = landing(ROOST[home]); for (let k = 0; k < 6 && dist(to, pos) < 9; k++) to = landing(ROOST[home]); b.go = null; b.fly = {x: b.x, y: b.y, z: b.z, to, t: 0, T: Math.max(rand(2.6, 4.2), Math.hypot(to.x - b.x, to.z - b.z) / 9) + (far ? rand(1, 4) : 0), h: rand(3.5, 5.5), s: rand(-6, 6)}; };
function coo() { tone(rand(300, 330), 250, 0.16, 0.035); setTimeout(() => tone(280, 330, 0.22, 0.035), 190); }
const FOLD = new THREE.Vector3(0.38, 1, 1.35), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), P4 = new THREE.Vector3(), S4 = new THREE.Vector3(1.25, 1.25, 1.25), W4 = new THREE.Matrix4();
function stepBirds(dt) {
  const dark = hour < 5.7 || hour > 18.4; flock.B.visible = flock.W.visible = !dark; if (dark) return; let flap = 0;
  for (const b of birds) { const want = roostOf(b.i), d = Math.hypot(b.x - pos.x, b.z - pos.z); let pitch = 0, wing = 1.35;
    if (b.fly) { const f = b.fly, k = Math.min(1, (f.t += dt) / f.T), e = k * k * (3 - 2 * k), y1 = high(f.to.x, f.to.z), dx = f.to.x - f.x, dz = f.to.z - f.z, l = Math.hypot(dx, dz) || 1, w = Math.sin(k * Math.PI) * f.s, x = f.x + dx * e - dz / l * w, z = f.z + dz * e + dx / l * w; if (k < 1) b.a = Math.atan2(x - b.x, z - b.z); b.x = x; b.z = z; b.y = f.y + (y1 - f.y) * e + Math.min(1, k * 5, (1 - k) * 4) * f.h; wing = Math.sin(performance.now() / 32 + b.i) * 0.9; pitch = k < 0.2 ? -0.5 : 0; if (k >= 1) { b.fly = null; b.y = y1; b.t = rand(0.3, 2); } }
    else { if (want !== b.home) { if (Math.random() < dt * 0.6) takeOff(b, want, true); } else if (d < (riding ? 6 : 2.6) || dogs.some(o => Math.hypot(o.root.position.x - b.x, o.root.position.z - b.z) < 1.5 && o.path.length)) { takeOff(b); flap++; }
      else if (b.go) { const dx = b.go.x - b.x, dz = b.go.z - b.z, l = Math.hypot(dx, dz), s = dt * 0.75; if (l <= s) b.go = null; else { b.a = Math.atan2(dx, dz); b.x += dx / l * s; b.z += dz / l * s; if (d < 60) b.y = high(b.x, b.z); pitch = Math.sin(performance.now() / 60 + b.i) * 0.07; } }
      else { b.peck += dt * 7; pitch = Math.sin(b.peck * 0.35 + b.i) > 0.1 ? Math.max(0, Math.sin(b.peck)) * 0.75 : 0; if ((b.t -= dt) < 0) { b.t = rand(1.5, 5); const a = rand(0, 6.3), r = rand(0.5, 2), x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, h = ROOST[b.home]; if (Math.hypot(x - h.x, z - h.z) < h.r * (h.thin ? 2.6 : 1.15) && !blocked(x, z)) b.go = {x, z}; if (d < 14 && Math.random() < 0.12) coo(); } } }
    E4.set(pitch, b.a, 0, 'YXZ'); Q4.setFromEuler(E4); M4.compose(P4.set(b.x, b.y, b.z), Q4, S4); flock.B.setMatrixAt(b.i, M4);
    for (const s of [0, 1]) { E4.set(0, s * Math.PI, b.fly ? wing : -1.35, 'YXZ'); W4.makeRotationFromEuler(E4); if (!b.fly) W4.scale(FOLD); W4.setPosition((s ? -1 : 1) * (b.fly ? 0.07 : 0.085), 0.215, b.fly ? 0 : -0.03); W4.premultiply(M4); flock.W.setMatrixAt(b.i * 2 + s, W4); } }
  flock.B.instanceMatrix.needsUpdate = flock.W.instanceMatrix.needsUpdate = true; if (flap) for (let i = 0; i < Math.min(4, flap); i++) setTimeout(() => tone(190, 90, 0.05, 0.05, 'triangle'), i * 60);
}
const DOGS = [{c: '#2b2624', m: '#2b2624', at: [[104, 247], [77, 190], [108, 172]]}, {c: '#b98148', m: '#e6cfa8', at: [[134, 200], [112, 246], [134, 250]]}, {c: '#e9e1d2', m: '#a8683a', at: [[104, 306], [100, 256], [118, 310]]}, {c: '#8a6a4a', m: '#2f2723', at: [[108, 158], [77, 120], [134, 120]]}];
const dogs = DOGS.map(({c, m, at}, i) => { const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); root.add(body); body.add(head, tail); const B = (w, h, d, col, x, y, z, g) => box(w, h, d, col, x, y, z, g);
  B(0.3, 0.3, 0.78, c, 0, 0.55, 0, body); B(0.32, 0.32, 0.26, i === 2 ? m : c, 0, 0.56, 0.24, body); B(0.24, 0.1, 0.6, m, 0, 0.42, 0, body); head.position.set(0, 0.76, 0.42); B(0.26, 0.24, 0.26, c, 0, 0.04, 0.05, head); B(0.14, 0.12, 0.2, m, 0, -0.02, 0.25, head); B(0.06, 0.05, 0.04, '#171313', 0, 0.02, 0.36, head); for (const x of [-0.1, 0.1]) { B(0.08, 0.15, 0.05, i === 2 ? m : c, x, 0.2, 0, head); B(0.035, 0.035, 0.02, '#171313', x * 0.65, 0.07, 0.185, head); } B(0.28, 0.06, 0.12, '#c22a2a', 0, 0.7, 0.36, body); tail.position.set(0, 0.66, -0.38); { const t = B(0.07, 0.38, 0.07, c, 0, 0.16, -0.08, tail); t.rotation.x = -0.5; }
  const legs = [[-0.1, 0.28], [0.1, 0.28], [-0.1, -0.3], [0.1, -0.3]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.44, z); body.add(p); B(0.09, 0.44, 0.09, c, 0, -0.22, 0, p); return p; }); bake(head); bake(tail); bake(body);
  const [x, z] = at[0]; root.position.set(x, high(x, z), z); root.rotation.y = rand(0, 6); scene.add(root); return {root, body, head, tail, legs, at, path: [], rest: rand(3, 20), pose: pick(['lie', 'sit', 'lie']), walk: 0, near: 0, bark: rand(4, 15), pal: 0}; });
function woof(d) { const v = 0.12 * Math.max(0, 1 - d / 35); if (v <= 0.01) return; tone(420, 190, 0.11, v, 'sawtooth'); setTimeout(() => tone(400, 170, 0.12, v, 'sawtooth'), 210); }
function stepDogs(dt) {
  const T = performance.now() / 1000; for (const o of dogs) { const p = o.root.position, d = dist(p, pos); if (d > 150 && o.rest > 0) { o.rest -= dt; continue; } let wag = 0.25, moving = false;
    if (d < 3.2 && !riding && o.pal <= 0 && (o.near += dt) > 1) { o.pal = rand(9, 16); o.near = 0; woof(d); } if (o.pal > 0) { o.pal -= dt; if (o.pal <= 0) { o.pal = 0; o.near = -25; o.rest = 0; } } // 靠近一下，牠會跟你走一段
    if (o.pal > 0) { wag = 0.8; o.pose = 'stand'; o.path = []; const dx = pos.x - p.x, dz = pos.z - p.z, a = Math.atan2(dx, dz); o.root.rotation.y += Math.atan2(Math.sin(a - o.root.rotation.y), Math.cos(a - o.root.rotation.y)) * Math.min(1, dt * 6); if (d > 2 && d < 25) { const s = Math.min(d - 1.8, 4.6 * dt), x = p.x + dx / d * s, z = p.z + dz / d * s; if (!blocked(x, z)) { p.set(x, high(x, z), z); moving = true; } } }
    else if (o.rest > 0) { o.rest -= dt; if ((o.bark -= dt) < 0) { o.bark = rand(18, 50); if (d < 35) woof(d); } if (o.rest <= 0) { const [x, z] = pick(o.at); o.path = route(p, randomSpot({x, z}, 0, 5)); o.pose = 'stand'; } }
    else if (follow(o, 1.7, dt)) { o.rest = rand(12, 45); o.pose = pick(['lie', 'sit', 'lie', 'stand']); } else moving = true;
    o.walk = moving ? o.walk + dt * 10 : 0; const s = Math.sin(o.walk) * 0.55, lie = o.pose === 'lie' && !moving, sit = o.pose === 'sit' && !moving; o.body.position.y = lie ? -0.3 : sit ? -0.15 : 0; o.body.rotation.x = sit ? -0.45 : 0; o.legs.forEach((l, i) => l.rotation.x = lie ? (i < 2 ? -1.5 : 1.4) : sit ? (i < 2 ? 0.45 : -1.05) : [s, -s, -s, s][i]); o.head.rotation.x = lie ? 0.15 : sit ? 0.4 : 0; o.head.rotation.y = lie ? 0 : Math.sin(T * 0.7 + o.at[0][0]) * 0.35; o.tail.rotation.z = Math.sin(T * (wag > 0.5 ? 16 : 5)) * wag; }
}
function startle() { for (const b of birds) if (!b.fly && Math.hypot(b.x - pos.x, b.z - pos.z) < 45) setTimeout(() => !b.fly && takeOff(b), rand(0, 250)); } // 槍聲

/* ---------- 清潔人員：每天固定時間來 ---------- */
function overnight() { // 猴子一整晚留下的東西，早上 7 點開始掃
  const night = [...zones.武嶺宿舍.wall, ...zones.翠亨宿舍.wall].flatMap(w => w.e.map(e => ({x: e.foot[0], z: e.foot[1]}))), hill = [...zones.翠亨道.at, ...zones.翠嶺道.at].filter(p => free(p.x, p.z, 1));
  for (let i = 0; i < 18; i++) { const p = pick(i % 2 || !hill.length ? night : hill); i % 3 ? drop(once('litter' + i % 3, litterShapes[i % 3]), p.x, p.z, 'litter') : drop(poopShape(), p.x, p.z, 'poop'); }
}
function cleaningTime() {
  for (const m of mess) m.today = true; // 只掃開工前就有的
  for (const {x, z} of [0, 1, 2, 3, 4].map(() => randomSpot(mess.length ? pick(mess) : pos, 4, 16))) {
    const c = makePerson({shirt: '#2f9c95', trousers: '#3d4a4a', cap: '#f4e3bd'}); c.root.position.set(x, high(x, z), z); c.path = []; c.exit = {x, z};
    box(0.05, 1.3, 0.05, '#b98b5a', 0, -0.5, 0.25, c.parts[3]); box(0.4, 0.2, 0.12, '#e2b84f', 0, -1.2, 0.25, c.parts[3]); cleaners.push(c);
  }
}
function stepCleaner(c, dt) {
  if (!c.job || !mess.includes(c.job)) {
    c.job = mess.filter(m => m.today && dist(m, c.root.position) < 260 && !cleaners.some(o => o !== c && o.job === m)).sort((a, b) => dist(a, c.root.position) - dist(b, c.root.position))[0];
    if (c.job) { c.path = [...route(c.root.position, c.job), c.job].map(({x, z}) => ({x, z})); c.out = false; } else if (!c.out) { c.out = true; c.path = route(c.root.position, c.exit); }
  }
  swing(c, true, dt, 11);
  if (follow(c, 8, dt)) {
    if (c.job) { scene.remove(c.job.root); mess.splice(mess.indexOf(c.job), 1); c.job = null; }
    else if (c.out) { scene.remove(c.root); cleaners.splice(cleaners.indexOf(c), 1); }
  }
}

/* ---------- 漆彈 ---------- */
const PAINT = ['#ff4fa0', '#33c5ff', '#ffe03a', '#7dff5a'];
const lookDir = () => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
function shoot() {
  if (!running || cool > 0 || tool !== 'gun' || fishing) return; cool = 0.35; bang(); startle();
  let start, dir;
  if (aiming) { dir = lookDir(); start = new THREE.Vector3(pos.x, pos.y + 1.68, pos.z).addScaledVector(dir, 0.6); dir = assist(start, dir, false) ?? dir; }
  else { // 第三人稱只會自動對準地面附近的猴子，高處要用瞄準
    start = new THREE.Vector3(pos.x, pos.y + 1.3, pos.z); dir = new THREE.Vector3(Math.sin(yaw), -0.03, Math.cos(yaw)); let best = 0.85;
    for (const m of monkeys) { const d = m.root.position.clone().sub(start); d.y += 0.6; if (m.root.position.y - high(m.root.position.x, m.root.position.z) > 2 || d.length() > 26) continue; d.normalize(); const a = d.x * Math.sin(yaw) + d.z * Math.cos(yaw); if (a > best) { best = a; dir = d; } }
    if (best === 0.85 && hour >= 18.5) dir = assist(start, dir, true) ?? dir;
    if (!riding) guard.root.rotation.y = Math.atan2(dir.x, dir.z);
  }
  const color = pick(PAINT); shots.push({m: ball(0.1, color, start.x, start.y, start.z), v: dir.clone().multiplyScalar(50), color, life: 1.6});
  for (const m of monkeys) { const d = dist(m.root.position, pos); if (d < 38) scare(m, 0.3 * (1 - d / 42)); } // 槍聲
}
function splat(color, x, y, z, parent = scene) { const s = ball(0.22, color, x, y, z, parent); s.scale.y = parent === scene ? 0.15 : 0.6; return s; }
function stepShot(s, dt) {
  const p = s.m.position; let end = (s.life -= dt) < 0;
  for (let i = 0; i < 5 && !end; i++) {
    s.v.y -= 3 * dt / 5; p.addScaledVector(s.v, dt / 5);
    const hit = monkeys.find(m => { const e = m.wall?.e, q = m.root.position; return Math.hypot(q.x + (e ? e.nx * 0.55 : 0) - p.x, q.y + (e ? 0.1 : 0.65) - p.y, q.z + (e ? e.nz * 0.55 : 0) - p.z) < 0.78; });
    if (hit) {
      splat(s.color, rand(-0.2, 0.2), rand(0.6, 0.9), rand(-0.3, 0.2), hit.root); burst(hit.root.position, s.color); cry(hit);
      if (!hit.hit) { hit.hit = true; today.monkeys++; score(); } say('打中猴子了'); scare(hit, 0.6); if (!hit.hurt) knock(hit, s.v); end = true;
    }
    else if (struck(p, s)) end = true;
    else if (p.y < high(p.x, p.z) + 0.1) { const q = splat(s.color, p.x, high(p.x, p.z) + 0.1, p.z); setTimeout(() => scene.remove(q), 9000); end = true; }
    else { const b = buildingAt(p.x, p.z, 0); if (b && p.y < b.top) end = true; }
  }
  if (end) { scene.remove(s.m); shots.splice(shots.indexOf(s), 1); }
}

/* ==================== 海堤釣魚 ==================== */
const SEA = -1.05; // 海面高度
// 名稱、公分範圍、常見程度、出現時段（省略是整天）、體色、肚子、體型（1 是一般，越大越長）
const FISH = [['花身雞魚', 12, 26, 9, null, '#9aa3a0', '#e6e4d6', 1], ['臭肚魚', 12, 28, 8, null, '#7d7a4e', '#b9b48a', 0.9], ['黑鯛', 18, 45, 5, null, '#4d5359', '#b9bdbd', 0.85], ['烏魚', 30, 58, 4, null, '#6f7f8c', '#e3e8ea', 1.3], ['虱目魚', 28, 60, 4, null, '#8fa3ad', '#f0f3f3', 1.3], ['石斑魚', 25, 62, 2, null, '#8a5a3a', '#d9b48a', 0.95], ['金鐘魚', 15, 34, 4, n => n, '#d9905a', '#f0d9b0', 0.8], ['白帶魚', 55, 115, 6, n => n, '#d7dee4', '#f4f7f8', 2.6], ['河豚', 12, 24, 3, null, '#8f8a55', '#f3f0de', 0.7]];
const JUNK = [['塑膠袋', '#e9eef0'], ['寶特瓶', '#8fd0d8'], ['拖鞋', '#3f7fbe']];
let fishing = null, pull = false, fishCam = null; const held = [];
function seaSpot() { // 面海、離海堤 7 公尺內；沙灘不算
  if (riding || aiming) return null; let best = null;
  for (const l of MAP.coast) for (let i = 1; i < l.length; i++) {
    const [a, b] = l[i - 1], [c, d] = l[i], u = c - a, v = d - b, L = Math.hypot(u, v); if (L < 0.1) continue; const t = Math.max(0, Math.min(1, ((pos.x - a) * u + (pos.z - b) * v) / (L * L))), x = a + u * t, z = b + v * t, D = Math.hypot(x - pos.x, z - pos.z); if (D > 7 || best && D >= best.D) continue;
    if (beaches.some(s => pip(s.poly, x, z) || toLine(s.poly, x, z, true) < 8)) continue; const s = pip(MAP.campus, x + v / L * 3, z - u / L * 3) ? -1 : 1, nx = v / L * s, nz = -u / L * s, at = k => [x + nx * k, z + nz * k];
    if ([7, 10, 13, 16].every(k => !pip(MAP.campus, ...at(k)) && !MAP.land.some(p => pip(p, ...at(k))))) best = {D, x: at(11.5)[0], z: at(11.5)[1]};
  } return best;
}
const rodPivot = new THREE.Group(); { tube(0.012, 0.035, 3.4, 5, '#2d3a44', 0, 1.7, 0, rodPivot); tube(0.04, 0.04, 0.5, 6, '#b5835a', 0, 0.1, 0, rodPivot); const r = tube(0.09, 0.09, 0.08, 10, '#d8f03c', 0, 0.42, 0.1, rodPivot); r.rotation.z = Math.PI / 2; } rodPivot.position.set(0.38, 1.12, 0.45); rodPivot.visible = false; guard.root.add(rodPivot);
const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)), new THREE.LineBasicMaterial({color: '#f4f2ea', transparent: true, opacity: 0.8})); line.frustumCulled = false; line.visible = false; scene.add(line);
const floatBob = new THREE.Group(); { ball(0.26, '#ff3b2a', 0, 0.12, 0, floatBob); ball(0.25, '#fff6e6', 0, 0, 0, floatBob); tube(0.035, 0.035, 0.6, 5, '#d8f03c', 0, 0.55, 0, floatBob); } floatBob.visible = false; scene.add(floatBob);
const ripple = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#e8fbff', transparent: true, depthWrite: false})); ripple.visible = false; scene.add(ripple);
function tone(f0, f1, len, vol = 0.12, type = 'sine') { if (!audio || !sound) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); }
function fishShape([, , , , , top, belly, k], cm) { // 依長度做出大小不同的魚
  const g = new THREE.Group(), L = Math.max(0.5, cm / 38), h = L * 0.36 / k, a = ball(0.5, top, 0, 0, 0, g); a.scale.set(h * 0.5, h, L); const b = ball(0.5, belly, 0, -h * 0.12, 0.01, g); b.scale.set(h * 0.46, h * 0.82, L * 0.96);
  const t = mesh(new THREE.ConeGeometry(h * 0.55, L * 0.3, 4), top, 0, 0, -L * 0.56, g); t.rotation.x = Math.PI / 2; t.scale.x = 0.25; const f = mesh(new THREE.ConeGeometry(L * 0.16, h * 0.5, 3), top, 0, h * 0.55, -L * 0.05, g); f.scale.x = 0.2; for (const s of [-1, 1]) ball(0.035 + h * 0.05, '#15151a', s * h * 0.2, h * 0.1, L * 0.36, g); return g;
}
function junkShape([n, c]) { const g = new THREE.Group(); if (n === '寶特瓶') { tube(0.12, 0.12, 0.4, 8, c, 0, 0, 0, g); tube(0.05, 0.1, 0.12, 8, c, 0, 0.25, 0, g); tube(0.055, 0.055, 0.05, 8, '#ffffff', 0, 0.33, 0, g); } else if (n === '拖鞋') { box(0.2, 0.06, 0.5, c, 0, 0, 0, g); box(0.22, 0.05, 0.1, '#f4f2ea', 0, 0.1, 0.08, g); } else { const b = ball(0.22, c, 0, 0, 0, g); b.scale.y = 1.3; tube(0.04, 0.12, 0.16, 6, c, 0, 0.32, 0, g); } return g; }
function fishUI() {
  const f = fishing, fight = f?.state === 'fight'; $('gun').hidden = !!f || tool !== 'gun'; $('side').hidden = !!f; if (f) closeWheel(); $('stick').hidden = !!f; $('fight').hidden = !fight; $('quit').hidden = !f; $('sea').hidden = !f && !seaAt;
  const [icon, label] = !f ? ['cast', '釣魚'] : fight ? ['reel', '按住捲線'] : f.state === 'bite' ? ['bite', '拉竿！'] : ['wait', '拉竿']; draw($('cast'), icon); $('cast').dataset.label = label; $('cast').setAttribute('aria-label', label); $('cast').className = f ? 'big' + (f.state === 'bite' ? ' now' : '') : '';
}
function startFishing() {
  const p = seaSpot(); if (!p || !running) return; aim(false); yaw = Math.atan2(p.x - pos.x, p.z - pos.z); pitch = 0.16; guard.root.rotation.y = yaw; pull = false;
  fishing = {state: 'cast', t: 0, x: p.x, z: p.z, from: {x: pos.x, z: pos.z}}; rodPivot.visible = line.visible = floatBob.visible = true; tone(900, 300, 0.35, 0.05, 'triangle'); fishUI();
}
function stopFishing(t) { if (!fishing) return; fishing = null; pull = false; rodPivot.visible = line.visible = floatBob.visible = ripple.visible = false; if (t) say(t); fishUI(); }
function recast() { const f = fishing; Object.assign(f, {state: 'cast', t: 0}); tone(900, 300, 0.35, 0.05, 'triangle'); fishUI(); }
function hook() { // 按下拉竿
  const f = fishing; if (!f) return startFishing(); if (f.state === 'wait') { say('還沒上鉤就拉竿，魚嚇跑了'); recast(); return; } if (f.state !== 'bite') return;
  const night = hour > 17.5 || hour < 6; if (Math.random() < 0.14) f.catch = {junk: pick(JUNK), power: 0.25}; else { const L = FISH.filter(q => !q[4] || q[4](night)); let r = Math.random() * L.reduce((a, q) => a + q[3], 0), q = L[0]; for (const c of L) if ((r -= c[3]) < 0) { q = c; break; } const k = Math.random() ** 1.7, cm = Math.round(q[1] + (q[2] - q[1]) * k); f.catch = {fish: q, cm, power: Math.min(1, 0.25 + k * 0.5 + q[2] / 260)}; }
  Object.assign(f, {state: 'fight', t: 0, got: 0.15, tense: 0.25, burst: 0}); say('上鉤了！按住捲線，線太緊就放開'); tone(300, 620, 0.2); fishUI();
}
function land_(c) { // 魚飛到手上
  const f = fishing, m = c.fish ? fishShape(c.fish, c.cm) : junkShape(c.junk); scene.add(m); held.push({m, t: 0, a: new THREE.Vector3(f.x, SEA, f.z)}); burst({x: f.x, y: SEA, z: f.z}, '#e8fbff'); tone(520, 1040, 0.3);
  if (c.junk) { today.junk++; say(`釣到${c.junk[0]}，順手帶走海洋垃圾`); } else if (c.fish[0] === '河豚') { today.fish++; say(`河豚 ${c.cm} 公分，有毒不能吃，放回海裡`); } else { today.fish++; if (c.cm > today.big) { say(`${c.fish[0]} ${c.cm} 公分${today.big ? '，今天最大條！' : '！'}`); } else say(`${c.fish[0]} ${c.cm} 公分！`); }
  if (c.fish && c.cm > today.big) { today.big = c.cm; today.bigName = c.fish[0]; } f.state = 'show'; f.t = 0; fishUI();
}
let seaAt = null;
function stepFishing(dt, look) {
  for (const h of [...held]) { h.t += dt; const k = Math.min(1, h.t / 0.7), s = Math.sin(guard.root.rotation.y), c = Math.cos(guard.root.rotation.y), to = new THREE.Vector3(pos.x + s * 0.3, pos.y + 2.55, pos.z + c * 0.3); h.m.position.lerpVectors(h.a, to, k); h.m.position.y += Math.sin(k * Math.PI) * 2.6; h.m.rotation.set(0, guard.root.rotation.y + Math.PI / 2, k < 1 ? h.t * 9 : Math.sin(h.t * 16) * 0.25 * Math.max(0, 2 - h.t)); if (h.t > 2.6) { scene.remove(h.m); held.splice(held.indexOf(h), 1); } }
  const f = fishing; if (!f) { if (look) { const s = running ? seaSpot() : null; if (!!s !== !!seaAt) { seaAt = s; fishUI(); } } return; }
  if (!running || riding || Math.hypot(pos.x - f.from.x, pos.z - f.from.z) > 1) { stopFishing(); return; }
  f.t += dt; let x = f.x, z = f.z, y = SEA + Math.sin(performance.now() / 420) * 0.05, bend = 0.75, wave = 0; $('law').hidden = true; near = null; marker.visible = false; sidearm.visible = false;
  guard.parts[2].rotation.x = -1; guard.parts[3].rotation.x = -1.15;
  if (f.state === 'cast') { const k = Math.min(1, f.t / 0.9), a = Math.max(0, (k - 0.35) / 0.65); bend = k < 0.35 ? 0.75 - k * 3.4 : -0.44 + a * 1.19; x = pos.x + (f.x - pos.x) * a; z = pos.z + (f.z - pos.z) * a; y = (pos.y + 2.6) * (1 - a) + SEA * a + Math.sin(a * Math.PI) * 3; if (k >= 1) { const rush = hour > 16.5 && hour < 19 || hour < 8; Object.assign(f, {state: 'wait', t: 0, end: rand(2.5, rush ? 6 : 9), nib: rand(1, 2.4)}); tone(240, 90, 0.18, 0.1); burst({x, y: SEA, z}, '#e8fbff'); fishUI(); } }
  else if (f.state === 'wait') { if (f.t > f.nib && f.t < f.nib + 0.25) { y -= 0.1; wave = 0.5; } if (f.t > f.nib + 1.4) f.nib = f.t + rand(0.3, 1.6); if (f.t > f.end) { f.state = 'bite'; f.t = 0; say('浮標沉了，快拉竿！'); tone(1200, 700, 0.12, 0.16); try { navigator.vibrate?.(120); } catch {} fishUI(); } }
  else if (f.state === 'bite') { y -= 0.62 + Math.sin(f.t * 30) * 0.06; wave = 1; bend = 0.95; if (f.t > 1.5) { say('太慢了，魚跑掉了'); recast(); } }
  else if (f.state === 'fight') { // 捲線：按住會拉近但線會變緊，放開會鬆
    const p = f.catch.power; if ((f.burst -= dt) < -rand(0.6, 1.6)) f.burst = rand(0.35, 0.8) * (0.6 + p); const kick = f.burst > 0 ? 1 : 0.35;
    f.tense += (pull ? 0.34 + p * 0.55 * kick : -0.75) * dt; f.got += (pull ? 0.42 - p * 0.24 : -0.05 - p * 0.09 * kick) * dt; f.tense = Math.max(0.05, f.tense); f.got = Math.max(0, f.got);
    const near_ = 1 - f.got * 0.28; x = pos.x + (f.x - pos.x) * near_ + Math.sin(f.t * 3.1) * p * 1.1 * near_; z = pos.z + (f.z - pos.z) * near_ + Math.cos(f.t * 2.6) * p * 1.1 * near_; y = SEA - 0.2; wave = 1; bend = 0.55 + f.tense * 0.35; $('got').style.width = f.got * 100 + '%'; $('tense').style.width = Math.min(1, f.tense) * 100 + '%'; $('tense').className = f.tense > 0.72 ? 'hot' : '';
    if (pull && (f.tick = (f.tick ?? 0) - dt) < 0) { f.tick = 0.09; tone(1500 + f.tense * 700, 1400, 0.03, 0.025, 'square'); }
    if (f.tense >= 1) { say(f.catch.junk ? '線斷了' : '線太緊，斷掉了，魚跑了'); tone(1800, 200, 0.15, 0.14, 'square'); recast(); } else if (f.got >= 1) land_(f.catch); else if (f.got <= 0 && f.t > 3) { say('放太鬆，魚脫鉤了'); recast(); }
  } else if (f.state === 'show') { bend = 0.35; x = pos.x + (f.x - pos.x) * 0.12; z = pos.z + (f.z - pos.z) * 0.12; y = pos.y + 1.9; if (f.t > 2.7) recast(); }
  floatBob.position.set(x, y, z); floatBob.visible = f.state !== 'show'; ripple.visible = wave > 0; if (wave) { const k = performance.now() / 700 % 1; ripple.position.set(x, SEA + 0.12, z); ripple.scale.setScalar(0.3 + k * 1.3); ripple.material.opacity = (1 - k) * 0.9 * wave; }
  rodPivot.rotation.x += (bend - rodPivot.rotation.x) * Math.min(1, dt * 12); guard.root.updateMatrixWorld(true); const tip = rodPivot.localToWorld(new THREE.Vector3(0, 3.4, 0)), a = line.geometry.attributes.position, sag = f.state === 'fight' ? (1 - Math.min(1, f.tense)) * 0.7 : 0.9; for (let i = 0; i < 12; i++) { const k = i / 11; a.setXYZ(i, tip.x + (x - tip.x) * k, tip.y + (y + 0.2 - tip.y) * k - Math.sin(k * Math.PI) * sag, tip.z + (z - tip.z) * k); } a.needsUpdate = true; line.visible = f.state !== 'show';
}

/* ==================== 介面 ==================== */
let msgTimer;
function say(t) { $('msg').textContent = t; $('msg').classList.add('on'); clearTimeout(msgTimer); msgTimer = setTimeout(() => $('msg').classList.remove('on'), 2400); }
function score() {
  $('nm').textContent = today.monkeys; $('nt').textContent = today.tickets; $('nw').textContent = today.tows; $('ny').textContent = yuan(today.money);
}
function endDay() { // 晚上 11 點下班，顯示當天紀錄
  stopFishing(); running = false; aim(false); hour = MAP.time.close; log.push({day, ...today});
  $('title').textContent = `第 ${day} 天下班`; const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  $('sum').innerHTML = row('打到猴子', `${today.monkeys} 隻`) + row('擊落山道猴子', `${today.racers} 人`) + (today.hurt ? row('誤打好學生', `${today.hurt} 次`) : '') + row('開單', `${today.tickets} 張`) + row('拖吊', `${today.tows} 台`) + row('抓錯', `${today.wrong} 台`) + row('幫學生搶回東西', `${today.returned} 樣`) + row('踩到大便', `${today.stepped} 次`) + row('釣到魚', `${today.fish} 條`) + (today.fish ? row('最大條', `${today.bigName} ${today.big} 公分`) : '') + (today.junk ? row('撈起海洋垃圾', `${today.junk} 件`) : '') + `<tr class="sum"><td>今天收入</td><td>${yuan(today.money)}</td></tr>`;
  $('past').textContent = log.length > 1 ? `累計 ${log.length} 天，共收入 ${yuan(log.reduce((a, b) => a + b.money, 0))}` : ''; $('end').hidden = false;
}
function newDay() { day++; ban = 0; for (const r of [...racers]) dropRacer(r); hour = MAP.time.open; today = blank(); morning(); overnight(); score(); $('end').hidden = true; running = true; say(`第 ${day} 天，早班開始`); }
function aim(on) { if (on && tool !== 'gun') { hold('gun'); if (tool !== 'gun') return; } if (on && riding) ride(false); aiming = on; $('aim').hidden = !on; $('cross').hidden = !on; gun.visible = on; guard.root.visible = !on; pitch = on ? 0 : 0.3; resize(); }
addEventListener('keydown', e => {
  if (!running || !$('intro').hidden || !$('atlas').hidden) return;
  keys[e.code] = 1; if (e.repeat && e.code !== 'Space') return;
  if (fishing || e.code === 'KeyG' && seaAt) { if (e.code === 'Space' || e.code === 'KeyG') { e.preventDefault(); if (!e.repeat) { pull = !!fishing; hook(); } } else if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyF', 'Escape'].includes(e.code)) stopFishing('收竿'); keys[e.code] = 0; return; }
  if (e.code === 'Space') { e.preventDefault(); jump(); } if (e.code === 'Digit1' || e.code === 'Numpad1') hold('baton'); if (e.code === 'Digit2' || e.code === 'Numpad2') hold('gun');
  if (e.code === 'KeyE' || e.code === 'KeyR') { if (tool === 'gun') say('拿著漆彈槍不能開單、拖吊'); else enforce(e.code === 'KeyE' ? 'ticket' : 'tow'); } if (e.code === 'KeyQ') aim(!aiming); if (e.code === 'KeyF') ride(!riding); if (e.code === 'KeyJ') shoot();
});
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'Space' || e.code === 'KeyG') pull = false; });
addEventListener('blur', () => { pull = false; for (const k in keys) keys[k] = 0; });
{
  const el = $('stick'), move = e => {
    const r = boxAt(el), [ex, ey] = screenAt(e), x = (ex - r.left - r.width / 2) / 46, y = (ey - r.top - r.height / 2) / 46, l = Math.max(1, Math.hypot(x, y));
    stick = {x: x / l, y: y / l}; $('knob').style.transform = `translate(${stick.x * 38}px,${stick.y * 38}px)`;
  }, stop = () => { stick = {x: 0, y: 0}; $('knob').style.transform = ''; };
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); move(e); });
  el.addEventListener('pointermove', e => el.hasPointerCapture(e.pointerId) && move(e));
  el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop);
  let look = null; const cv = $('c');
  addEventListener('contextmenu', e => e.preventDefault()); // 右鍵拖曳轉視角時不要跳出選單
  cv.addEventListener('pointerdown', e => { if (look) return; { const [x, y] = screenAt(e); look = {id: e.pointerId, x, y}; } cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (look?.id !== e.pointerId) return; const k = aiming ? 0.0035 : 0.006, [ex, ey] = screenAt(e);
    dragged = 1.6; yaw -= (ex - look.x) * k; pitch += (ey - look.y) * k * 0.8; pitch = aiming ? Math.min(0.9, Math.max(-1.3, pitch)) : Math.min(1.1, Math.max(0.08, pitch)); look.x = ex; look.y = ey;
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (look?.id === e.pointerId) look = null; });
  let press = null, mouse = false; addEventListener('pointerdown', e => mouse = e.pointerType === 'mouse', true); // 滑鼠：點左鍵發射，拖曳是轉視角
  cv.addEventListener('mousedown', e => { if (e.button === 0 && mouse) if (aiming) shoot(); else press = {x: e.clientX, y: e.clientY, t: performance.now()}; });
  addEventListener('mouseup', e => { if (e.button !== 0 || !press) return; if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && performance.now() - press.t < 350) shoot(); press = null; });
}

/* ==================== 主迴圈 ==================== */
const SKY = [[6, '#f6c9a4'], [8, '#b4dceb'], [15, '#a9d8ea'], [17, '#f7b27c'], [17.8, '#ef8a5f'], [18.4, '#8a5a78'], [19.2, '#2c3358'], [20.5, '#131c38'], [23, '#101730']].map(([h, c]) => [h, new THREE.Color(c)]);
function daylight() {
  let i = 1; while (i < SKY.length - 1 && SKY[i][0] < hour) i++;
  const [a, ca] = SKY[i - 1], [b, cb] = SKY[i]; scene.background.lerpColors(ca, cb, Math.min(1, Math.max(0, (hour - a) / (b - a)))); scene.fog.color.copy(scene.background);
  const n = Math.min(1, Math.max(0, (hour - 17.6) / 1.4)); // 0 白天，1 全黑
  sun.intensity = 2.6 - n * 2.1; sun.color.set('#ffe2b8').lerp(new THREE.Color('#9db4ff'), n); hemi.intensity = 2 - n * 1.15; hemi.color.set('#fff0dc').lerp(new THREE.Color('#93a6e0'), n);
  for (const k in facades) facades[k].emissiveIntensity = n * 0.9; glowMat.opacity = n * 0.3; bulbMat.color.set('#e8e4d8').lerp(new THREE.Color('#fff0b8'), n);
  torch.intensity = n * 14; torch.position.set(pos.x, pos.y + 2.1, pos.z); { const x = pos.x + Math.sin(yaw) * 9, z = pos.z + Math.cos(yaw) * 9; torch.target.position.set(x, aiming ? pos.y + 2.1 - Math.tan(pitch) * 9 : high(x, z) + 0.3, z); }
  sunDisc.visible = hour > 15.5 && hour < 19.2; sunDisc.position.set(pos.x - 400, pos.y + 34 + (17.5 - hour) * 24, pos.z - 10);
}
function sunOffset() { const k = Math.min(1, Math.max(0, (hour - 6) / 12.5)), a = Math.PI * (0.18 + k * 0.66); return new THREE.Vector3(Math.cos(a) * 65, 22 + Math.sin(a) * 45, 24); }
let place = '', tick = 0;
function step(dt) {
  pos.y -= air; if (air) { rise -= 18 * dt; air = Math.max(0, air + rise * dt); if (!air) rise = 0; }
  stepGate();
  if ((tick -= dt) < 0) { tick = 0.4; stream(); }
  cool -= dt; slow -= dt; stepBan(dt);
  if (running) {
    const before = hour; hour += dt / MAP.time.secondsPerHour;
    if (before < MAP.time.clean && hour >= MAP.time.clean) cleaningTime();
    if (before < MAP.time.night && hour >= MAP.time.night) nightfall();
    if (hour >= MAP.time.close) endDay();
    $('clock').textContent = `第 ${day} 天 ${String(hour | 0).padStart(2, '0')}:${String((hour % 1 * 6 | 0) * 10).padStart(2, '0')}${today.fish ? `　釣魚 ${today.fish}` : ''}`;
  }
  const ix = stick.x + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0), iy = -stick.y + (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0);
  const len = Math.hypot(ix, iy), moving = running && len > 0.12;
  if (riding) drive(running ? ix : 0, running ? iy : 0, dt);
  else if (moving) {
    const k = (slow > 0 ? 3 : aiming ? 4 : 8.5) * dt / Math.max(1, len), dx = (Math.sin(yaw) * iy - Math.cos(yaw) * ix) * k, dz = (Math.cos(yaw) * iy + Math.sin(yaw) * ix) * k, stuck = stop(pos.x, pos.z);
    if (stuck || !stop(pos.x + dx, pos.z)) pos.x += dx; if (stuck || !stop(pos.x, pos.z + dz)) pos.z += dz; pos.y = ground(pos.x, pos.z, pos.y);
    if (cool < 0) guard.root.rotation.y = Math.atan2(dx, dz);
    const p = !air && mess.find(m => m.kind === 'poop' && dist(m, pos) < 0.42 && Math.abs(m.root.position.y - pos.y) < 1.5);
    if (p) { scene.remove(p.root); mess.splice(mess.indexOf(p), 1); today.stepped++; slow = 4; say('踩到猴子大便了'); splat('#5a3b22', p.x, high(p.x, p.z) + 0.09, p.z); }
  }
  if (!riding) swing(guard, moving, dt, 11); if (air) [-0.9, 0.5, -0.5, -0.5].forEach((a, i) => guard.parts[i].rotation.x = a);
  if (tool === 'gun' && (!riding || cool > 0)) guard.parts[3].rotation.x = -1.4; guardHelmet.visible = riding;

  near = null; let best = 3.6; // 選最近、而且在視線前方的車
  if (tool === 'baton') for (const v of vehicles) {
    if (v.state !== 'parked' || Math.abs(v.root.position.y - pos.y) > 2.5) continue; const dx = v.slot.x - pos.x, dz = v.slot.z - pos.z, d = Math.hypot(dx, dz); if (d > (v.type === 'car' ? 4 : 2.8)) continue;
    const s = d - (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1); if (s < best) { best = s; near = v; }
  }
  sidearm.visible = !riding || cool > 0; rideButtons(); beacon.material.color.set(riding && performance.now() % 700 < 350 ? '#ff3b2a' : '#3f8cff');
  $('law').hidden = !near; marker.visible = !!near; if (near) marker.position.set(near.slot.x, high(near.slot.x, near.slot.z) + (near.type === 'car' ? 2.2 : 1.85) + Math.sin(performance.now() / 200) * 0.08, near.slot.z);

  stepFishing(dt, tick > 0.38);
  for (const j of [...jobs]) stepJob(j, dt);
  for (const v of [...vehicles]) if (v.state === 'ticketed' && (v.left -= dt) < 0 && dist(v.slot, pos) > 15) { removeVehicle(v); keepViolations(); }
  herding(dt); for (const m of [...monkeys]) stepMonkey(m, dt);
  for (const s of [...students]) stepStudent(s, dt); traffic(dt); stepDiners(dt); stepBirds(dt); stepDogs(dt); stepRacers(dt);
  for (const c of [...cleaners]) stepCleaner(c, dt);
  for (const s of [...shots]) stepShot(s, dt);
  for (const s of [...sparks]) stepSpark(s, dt);
  for (const m of mixers) m.update(dt);

  if (tick > 0.38) {
  const b = buildingAt(pos.x, pos.z, 15), a = MAP.areas.find(a => a.name && pos.x > a.box[0] && pos.x < a.box[2] && pos.z > a.box[1] && pos.z < a.box[3] && pip(a.poly, pos.x, pos.z));
  const shop = MAP.places.find(p => dist(p, pos) < 12), part = b?.parts?.reduce((a, c) => dist(c, pos) < dist(a, pos) ? c : a), hall = MAP.buildings.find(b => b.arcade && pip(b.arcade.poly, pos.x, pos.z)), way = MAP.roads.find(r => r.name && toLine(r.points, pos.x, pos.z) < r.width / 2 + 1);
  const now = (hall && ({工學院: '理工長廊', 管理學院: '社管長廊'}[hall.name] ?? hall.name + '一樓門口')) || (a?.kind !== 'beach' && a?.name) || shop?.name || part?.name || b?.name || a?.name || way?.name || (MAP.coast.some(l => toLine(l, pos.x, pos.z) < 22) ? '海堤' : ''); if (now !== place) $('place').textContent = place = now; }
  pos.y += air;
}
function view() {
  if (aiming) {
    camera.position.set(pos.x, pos.y + 1.68, pos.z); camera.lookAt(camera.position.clone().add(lookDir())); sun.target.position.copy(pos);
  } else if (fishing) { // 從背後高處看著海面的浮標
    const s = Math.sin(yaw), c = Math.cos(yaw), L = Math.hypot(fishing.x - pos.x, fishing.z - pos.z), want = new THREE.Vector3(pos.x - s * 4.6 - c * 1.7, pos.y + 6.4, pos.z - c * 4.6 + s * 1.7); fishCam ??= camera.position.clone(); fishCam.lerp(want, 0.12); camera.position.copy(fishCam); camera.lookAt(pos.x + s * L * 0.42 - c * 0.5, pos.y + 0.4, pos.z + c * L * 0.42 + s * 0.5); sun.target.position.copy(pos);
  } else {
    fishCam = null; const far = riding ? 9.5 : 7.5; let D = far; const s = Math.sin(yaw) * Math.cos(pitch), c = Math.cos(yaw) * Math.cos(pitch);
    for (let d = 1; d <= far; d += 0.5) if (inside(pos.x - s * d, pos.z - c * d, 0.9) || terrace(pos.x, pos.z) !== null && terrace(pos.x - s * d, pos.z - c * d) === null && slope(pos.x - s * d, pos.z - c * d) > pos.y + 1.2 + Math.sin(pitch) * d) { D = Math.max(1.2, d - 0.5); break; }
    camera.position.set(pos.x - s * D, 0, pos.z - c * D); camera.position.y = Math.max(pos.y + 1.7 + Math.sin(pitch) * D, high(camera.position.x, camera.position.z) + 0.7); { const d = deckAt(camera.position.x, camera.position.z); if (d !== null) camera.position.y = pos.y < d - 1.5 ? Math.min(camera.position.y, d - 1.2) : Math.max(camera.position.y, d + 0.7); } camera.lookAt(pos.x, pos.y + 1.9, pos.z); sun.target.position.copy(pos);
  }
  motor(riding && running && $('atlas').hidden && $('intro').hidden);
  daylight(); sun.position.copy(sun.target.position).add(sunOffset());
  renderer.render(scene, camera);
}
let turned = false, VW = innerWidth, VH = innerHeight; // 直拿手機時整個畫面轉 90 度，VW、VH 是轉完以後的寬高
const screenAt = e => turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY], boxAt = el => { const r = el.getBoundingClientRect(); return turned ? {left: r.top, top: innerWidth - r.right, width: r.height, height: r.width} : r; };
function resize() {
  turned = matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth; [VW, VH] = turned ? [innerHeight, innerWidth] : [innerWidth, innerHeight]; const s = document.body; s.classList.toggle('turned', turned); s.classList.toggle('low', VH < 480); s.classList.toggle('tiny', VH < 340); Object.assign(s.style, turned ? {width: VW + 'px', height: VH + 'px', transform: `translateX(${VH}px) rotate(90deg)`} : {width: '', height: '', transform: ''});
  renderer.setSize(VW, VH, false); camera.aspect = VW / VH;
  camera.fov = aiming ? 46 : VW < VH ? 70 : 58; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
const sideways = () => { if (matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }; // 能鎖就鎖成橫向；不能鎖時靠上面的旋轉

/* ---------- 按鈕圖案（自己畫的彩色圖，和猴子版同一種畫法） ---------- */
const K = '#3b1f2b', at = (x, y, k, body, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${body}</g>`;
const arrow = (up, c = '#25a244') => `<path d="${up ? 'M0-13 11 0H5v13H-5V0h-6z' : 'M0 13 11 0H5v-13H-5V0h-6z'}" fill="${c}" stroke="#fff" stroke-width="2.6"/>`;
const cross = `<path d="M-7-7 7 7M7-7-7 7" stroke="#fff" stroke-width="9"/><path d="M-7-7 7 7M7-7-7 7" stroke="#e01e37" stroke-width="5"/>`;
// 校安的臉（戴帽子），中心在 0,0，半徑約 16
const officer = `<g stroke="${K}" stroke-width="2.6"><circle r="15" cy="3" fill="#ffd9b5"/><path d="M-17-3c-3-18 37-18 34 0z" fill="#2f5fb3"/><path d="M-19-3h38c0 6-38 6-38 0z" fill="#1d2f5c"/></g><circle cy="-10" r="3" fill="#ffd23f"/><circle cx="-5.500" cy="6" r="2.200" fill="${K}"/><circle cx="5.500" cy="6" r="2.200" fill="${K}"/><path d="M-5 11q5 4 10 0" fill="none" stroke="${K}" stroke-width="2.400"/>`;
const ape = `<g stroke="${K}" stroke-width="2.6"><circle cx="-19" cy="-1" r="7" fill="#e9a98a"/><circle cx="19" cy="-1" r="7" fill="#e9a98a"/><circle r="19" fill="#9a5b2e"/></g><path d="M0-9C-5-15-15-12-14-3c0 3 1 5 2 7-1 9 5 13 12 13s13-4 12-13c1-2 2-4 2-7 1-9-9-12-14-6z" fill="#ffd9b5"/><circle cx="-6.500" cy="-4" r="2.700" fill="${K}"/><circle cx="6.500" cy="-4" r="2.700" fill="${K}"/><path d="M-6 7q6 6 12 0" fill="none" stroke="${K}" stroke-width="2.600"/>`;
const scooter = `<g stroke="${K}" stroke-width="2.6"><path d="M-21 6c0-11 9-13 17-12l3 12h7l7-20h4l4 21-6 5H-19z" fill="#4f8fe0"/><path d="M10-15h8" fill="none" stroke-width="4"/><circle cx="-13" cy="13" r="7.5" fill="#4a4a55"/><circle cx="17" cy="13" r="7.5" fill="#4a4a55"/><circle cx="-13" cy="13" r="2" fill="#fff"/><circle cx="17" cy="13" r="2" fill="#fff"/><path d="M-22-9c6-3 14-3 20 0v5h-20z" fill="#4a4a55"/></g>`;
const auto = `<g stroke="${K}" stroke-width="2.6"><path d="M-23 9V-2l7-2 7-10H7l8 10 8 3V9z" fill="#e8523f"/><path d="M-11-4l5-6h4v6zM2-10h4l5 6H2z" fill="#d9f1ff"/><circle cx="-12" cy="10" r="5.500" fill="#4a4a55"/><circle cx="13" cy="10" r="5.500" fill="#4a4a55"/></g>`;
const fist = `<g stroke="${K}" stroke-width="2.6"><path d="M-7 9h14v13H-7z" fill="#2f5fb3"/><rect x="-10" y="-8" width="20" height="18" rx="7" fill="#ffd9b5"/><path d="M-10-2h11M-10 4h11" fill="none" stroke-width="2"/></g>`;
const rifle = `<g stroke="${K}" stroke-width="2.6"><path d="M-25-3h12v9h-12z" fill="#4f8fe0"/><path d="M-13-6H8V6h-7l-3 12h-8l2-12h-5z" fill="#a8acb5"/><path d="M8-4h17v6H8z" fill="#ff5a36"/><ellipse cx="-3" cy="-13" rx="10" ry="7" fill="#d8f03c"/></g>`;
const splash = c => `<path d="M0-13c4 0 3 6 6 6s6-2 7 1-5 5-4 8 5 6 2 8-6-2-9-1-3 7-7 6-1-7-3-9-8 0-8-4 6-3 7-6-3-7 0-9 6 0 9 0z" fill="${c}" stroke="${K}" stroke-width="2.4"/>`;
const fish_ = `<g stroke="${K}" stroke-width="2.6"><path d="M10 0 21-9v18z" fill="#ff9a3d"/><path d="M-17 0C-9-13 6-12 13 0 6 12-9 13-17 0z" fill="#ff9a3d"/></g><circle cx="-8" cy="-3" r="2.400" fill="${K}"/><path d="M0-6q4 6 0 12" fill="none" stroke="${K}" stroke-width="2"/>`;
const rod = `<path d="M7 55 44 9" stroke="${K}" stroke-width="7.5"/><path d="M7 55 44 9" stroke="#c98a4b" stroke-width="3.500"/><circle cx="19" cy="46" r="5.500" fill="#a8acb5" stroke="${K}" stroke-width="2.600"/>`;
const sea = `<path d="M30 55q4-5 8 0t8 0 8 0 7 0" fill="none" stroke="#1f7fd0" stroke-width="4.500"/>`;
const bob = `<circle r="6.500" fill="#fff" stroke="${K}" stroke-width="2.600"/><path d="M-6.500 0a6.500 6.500 0 0 1 13 0z" fill="#e8423f" stroke="${K}" stroke-width="2.600"/>`;
const thread = y => `<path d="M44 9Q52 18 49 ${y}" fill="none" stroke="${K}" stroke-width="2.200"/>`;
const ICON = {
  ticket: at(26, 42, 1.12, auto) + `<g transform="translate(43 22) rotate(8)"><path d="M-12-17h24v35l-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#fff" stroke="${K}" stroke-width="2.800"/><path d="M6-8C2-13-7-11-6-6S7-2 6 4-4 9-7 4M0-14V11" fill="none" stroke="#e01e37" stroke-width="3.400"/></g>`,
  tow: `<g stroke="${K}" stroke-width="2.600"><path d="M29 46 12 17" fill="none" stroke="${K}" stroke-width="7"/><path d="M29 46 12 17" fill="none" stroke="#ffd23f" stroke-width="3"/><path d="M12 17v10" fill="none"/><path d="M24 41h18V26h11l8 11v14H24z" fill="#2fa58c"/><path d="M46 30h5l5 8H46z" fill="#d9f1ff"/><circle cx="33" cy="52" r="6" fill="#4a4a55"/><circle cx="52" cy="52" r="6" fill="#4a4a55"/></g>` + at(12, 38, .56, auto, -22),
  fire: at(24, 38, .92, rifle, -12) + at(50, 17, .82, splash('#ff4fa0')) + '<path d="M50 38l8 3M34 14l-4-6" stroke="#ffe03a" stroke-width="4"/>',
  baton: `<path d="M27 38 53 9" stroke="${K}" stroke-width="13"/><path d="M27 38 53 9" stroke="#ff3a26" stroke-width="8"/><path d="M36 25 48 12" stroke="#ffb3a8" stroke-width="2.500"/>` + at(22, 41, .95, fist, 20) + '<path d="M36 7l-3-4M59 24l4 2M45 4V0" stroke="#ffe14d" stroke-width="3.500"/>',
  gun: at(32, 33, 1.12, rifle, -12),
  aim: at(32, 33, .82, ape) + '<circle cx="32" cy="32" r="25" fill="none" stroke="#fff" stroke-width="7"/><path d="M32 1v13M32 50v13M1 32h13M50 32h13" stroke="#fff" stroke-width="7"/><circle cx="32" cy="32" r="25" fill="none" stroke="#e01e37" stroke-width="3.500"/><path d="M32 1v13M32 50v13M1 32h13M50 32h13" stroke="#e01e37" stroke-width="3.500"/>',
  ride: at(32, 42, 1.12, scooter) + at(27, 17, .88, officer), call: at(23, 43, .95, scooter) + `<g transform="translate(48 22) rotate(14)"><rect x="-8" y="-14" width="16" height="28" rx="3.500" fill="#4a4a55" stroke="#fff" stroke-width="2.600"/><path d="M-4-8h8V7h-8z" fill="#bfe6ff"/></g><path d="M31 8c-5 5-6 12-3 18M24 4c-7 7-8 17-4 25" fill="none" stroke="#ffe14d" stroke-width="3.500"/>`,
  off: at(23, 43, .95, scooter) + at(43, 18, .8, officer) + at(54, 45, .9, arrow(0, '#e8423f')),
  jump: `<g stroke="${K}" stroke-width="2.600"><path d="M18 30 7 22l4-5 11 6h8l11-6 4 5-11 8v8l9 9-5 6-12-9-12 9-5-6 9-9z" fill="#2f5fb3"/><path d="M20 27h12v11H20z" fill="#d8f03c"/></g>` + at(26, 15, .75, officer) + at(54, 29, .95, arrow(1)) + '<path d="M4 61h10M21 61h10M38 61h10" stroke="#fff" stroke-width="3.500"/>',
  cast: rod + thread(26) + at(47, 38, .82, fish_, 90) + sea, wait: rod + thread(44) + at(49, 46, 1, bob) + sea,
  bite: rod + thread(30) + at(47, 40, .9, fish_, 70) + `<path d="M12 6v16M12 30v1" stroke="#fff" stroke-width="10"/><path d="M12 6v16M12 30v1" stroke="#e01e37" stroke-width="6"/>` + sea,
  reel: `<g stroke="${K}" stroke-width="2.600"><circle cx="32" cy="34" r="15" fill="#a8acb5"/><circle cx="32" cy="34" r="6" fill="#fff"/><path d="M32 34 43 45" fill="none" stroke-width="6"/><circle cx="45" cy="47" r="5.500" fill="#e8423f"/></g><path d="M9 38A24 24 0 1 1 50 18" fill="none" stroke="#fff" stroke-width="8"/><path d="M9 38A24 24 0 1 1 50 18" fill="none" stroke="#25a244" stroke-width="4.500"/><path d="M57 25 43 23 54 11z" fill="#25a244" stroke="#fff" stroke-width="2"/>`,
  quit: rod + thread(26) + at(48, 40, 1.15, cross),
  sound: '<path d="M8 25h11l14-12v38L19 39H8z" fill="#fff"/><path d="M41 23c5 6 5 12 0 18M48 16c10 10 10 22 0 32" fill="none" stroke="#fff" stroke-width="5"/>', help: '<path d="M20 23c0-19 27-17 25-1 0 10-13 10-13 21M32 54v1" fill="none" stroke="#fff" stroke-width="6.500"/>'
};
ICON.unaim = ICON.aim + at(51, 51, 1, cross);
function draw(el, name) { if (el.dataset.now === name) return; el.dataset.now = name; el.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${ICON[name]}</svg>`; }
for (const el of document.querySelectorAll('[data-icon]')) draw(el, el.dataset.icon);
draw($('wheelbtn'), tool);
function rideButtons() { // 騎車時，跳的位置換成下車；輪盤上的騎車會跟著距離換
  const j = $('jump'), jl = riding ? '下車' : '跳', [icon, label] = riding ? ['off', '下車'] : dist(bike.position, pos) > 4 ? ['call', '叫機車'] : ['ride', '騎車'];
  draw(j, riding ? 'off' : 'jump'); if (j.dataset.label !== jl) { j.dataset.label = jl; j.dataset.key = riding ? 'F' : '空白'; j.setAttribute('aria-label', jl); }
  draw($('w-ride'), icon); if ($('w-ride').dataset.label !== label) { $('w-ride').dataset.label = label; drawWheel(); }
}

/* ---------- 動作輪盤：點一下換工具；按住滑到想要的動作再放開 ---------- */
const WHEEL = [['ride', () => ride(!riding)], ['gun', () => hold('gun')], ['aim', () => aim(!aiming)], ['baton', () => hold('baton')]]; // 方向：上、右、下、左
let spin = null;
function drawWheel() { $('wheel').hidden = !spin?.open; WHEEL.forEach(([id], i) => $('w-' + id).classList.toggle('on', spin?.pick === i)); $('w-name').textContent = spin?.pick >= 0 ? $('w-' + WHEEL[spin.pick][0]).dataset.label : '取消'; }
function closeWheel() { clearTimeout(spin?.timer); spin = null; drawWheel(); }
{
  const b = $('wheelbtn'), swap = () => { if (running) hold(tool === 'gun' ? 'baton' : 'gun'); };
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('pointerdown', e => { if (e.button || spin || !running) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} const [x, y] = screenAt(e); spin = {id: e.pointerId, x, y, at: e.timeStamp, pick: -1, open: false}; spin.timer = setTimeout(() => { if (spin) { spin.open = true; drawWheel(); } }, 180); });
  b.addEventListener('pointermove', e => { if (spin?.id !== e.pointerId) return; const [x, y] = screenAt(e), dx = x - spin.x, dy = y - spin.y; spin.pick = Math.hypot(dx, dy) > 22 ? Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 1 : 3 : dy > 0 ? 2 : 0 : -1; if (spin.pick >= 0) spin.open = true; drawWheel(); });
  b.addEventListener('pointerup', e => { if (spin?.id !== e.pointerId) return; const {pick} = spin, quick = e.timeStamp - spin.at < 350; closeWheel(); if (!running) return; if (pick < 0 && quick) swap(); else if (pick >= 0) WHEEL[pick][1](); });
  b.addEventListener('pointercancel', closeWheel); b.addEventListener('click', e => { if (e.detail === 0) swap(); });
}

/* ---------- 換模型（只有網站作者能在 map.json 填 model） ---------- */
function setModel(id, gltf) {
  const t = target(id); t.gltf = gltf; t.faces = 0;
  gltf?.scene.traverse(o => { if (o.isMesh) t.faces += Math.round((o.geometry.index ?? o.geometry.attributes.position).count / 3); });
  refresh(id);
}

/* ---------- 校園地圖 ---------- */
const spots = [...new Map([...MAP.buildings.filter(b => b.name).flatMap(b => b.parts ?? [b]).map(b => ({name: b.name, x: b.x, z: b.z})), ...MAP.areas.filter(a => a.name).map(a => ({name: a.name, x: (a.box[0] + a.box[2]) / 2, z: (a.box[1] + a.box[3]) / 2})), ...MAP.places.filter(p => ['restaurant', 'convenience', 'attraction'].includes(p.kind))].map(p => [p.name, p])).values()].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
$('dest').innerHTML = spots.map((p, i) => `<option value="${i}">${p.name}</option>`).join('');
function drawMap() {
  const c = $('plan'), W = c.clientWidth, H = W * (campusBox[3] - campusBox[1]) / (campusBox[2] - campusBox[0]), q = Math.min(3, devicePixelRatio), k = W / (campusBox[2] - campusBox[0]);
  c.style.height = H + 'px'; c.width = W * q; c.height = H * q; const g = c.getContext('2d'); g.scale(q, q);
  const X = x => (x - campusBox[0]) * k, Z = z => (z - campusBox[1]) * k, fill = (p, color) => { g.fillStyle = color; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.fill(); };
  g.fillStyle = '#2f8f98'; g.fillRect(0, 0, W, H); MAP.land.forEach(l => fill(l, '#5d8145')); fill(MAP.campus, '#a9c27c');
  for (const a of MAP.areas) fill(a.poly, a.kind === 'pitch' ? SPORT[a.sport] ?? AREA.pitch[0] : AREA[a.kind][0]);
  for (const r of MAP.roads) if (r.drive) { g.strokeStyle = '#fff6e6'; g.lineWidth = Math.max(1.4, r.width * k); g.beginPath(); r.points.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); }
  for (const b of MAP.buildings) fill(b.poly, '#a9523a');
  g.font = '500 11px "Noto Sans TC","PingFang TC",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; const used = [];
  for (const b of [...MAP.buildings].sort((a, b) => b.w * b.d - a.w * a.d).flatMap(b => b.parts ?? [b])) { const w = b.name.length * 11 / 2 + 3, x = Math.min(W - w, Math.max(w, X(b.x))), y = Z(b.z) + 4; if (!b.name || used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 13)) continue; used.push([x, y, w]); g.strokeStyle = '#fff6e6'; g.strokeText(b.name, x, y); g.fillStyle = '#3b1f2b'; g.fillText(b.name, x, y); }
  g.fillStyle = '#d8f03c'; g.strokeStyle = '#3b1f2b'; g.lineWidth = 3; g.beginPath(); g.arc(X(pos.x), Z(pos.z), 7, 0, 7); g.fill(); g.stroke();
}
function go(x, z) { // 移到離目標最近、站得住的地方
  for (const gap of [11, 6, 2.5]) for (let r = 0; r < 120; r += 1.5) for (let a = 0; a < 6.3; a += 0.4) { const p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (reachable(...p) && !blocked(...p) && !inside(...p, gap)) { landNow(); pos.set(p[0], high(...p), p[1]); if (r > 1) yaw = Math.atan2(x - p[0], z - p[1]); tick = 0; $('atlas').hidden = true; if (riding) { speed = 0; face = yaw; drive(0, 0, 0); } return; } }
}
/* ---------- 右上角小地圖（上方是北邊） ---------- */
const MINI = {k: 1.3, r: 75}, base = document.createElement('canvas');
{ const k = MINI.k, pad = 40, x0 = campusBox[0] - pad, z0 = campusBox[1] - pad; Object.assign(MINI, {x0, z0}); base.width = (campusBox[2] - campusBox[0] + pad * 2) * k; base.height = (campusBox[3] - campusBox[1] + pad * 2) * k; const g = base.getContext('2d'); g.scale(k, k); g.translate(-x0, -z0); g.lineJoin = g.lineCap = 'round';
  const path = p => { g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); }, fill = (p, c) => { path(p); g.closePath(); g.fillStyle = c; g.fill(); }, line = (p, w, c) => { path(p); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  g.fillStyle = '#2f8f98'; g.fillRect(x0, z0, base.width / k, base.height / k); MAP.land.forEach(l => fill(l, '#5d8145')); fill(MAP.campus, '#a9c27c'); for (const a of MAP.areas) fill(a.poly, a.kind === 'pitch' ? SPORT[a.sport] ?? AREA.pitch[0] : AREA[a.kind][0]);
  for (const r of MAP.roads) if (!r.drive) line(r.points, 2.2, '#e6d3ae'); for (const r of MAP.roads) if (r.drive) line(r.points, r.width + 1.6, '#8a7a72'); for (const r of MAP.roads) if (r.drive) line(r.points, r.width, '#fff6e6'); for (const b of MAP.buildings) { fill(b.poly, '#a9523a'); line([...b.poly, b.poly[0]], 0.8, '#6f3222'); }
  for (const p of LAND.patches) if (p.kind === 'stairs') { fill([p.a[0], p.a[1], p.b[1], p.b[0]], '#f0c24a'); } }
const miniNames = [...MAP.buildings.filter(b => b.name).flatMap(b => b.parts ?? [b]).map(b => ({name: b.name, x: b.x, z: b.z})), ...MAP.areas.filter(a => a.name && a.kind !== 'beach').map(a => ({name: a.name.replace(/機車停車場.*|停車場.*/, 'P'), x: (a.box[0] + a.box[2]) / 2, z: (a.box[1] + a.box[3]) / 2, small: 1})), ...['翠亨道', '翠嶺道', '理工一道', '理工二道'].flatMap(n => MAP.roads.filter(r => r.name === n).flatMap(r => r.points.filter((_, i) => i % 4 === 2).map(([x, z]) => ({name: n, x, z, small: 1}))))];
let miniAt = 0;
function drawMini() { // 每秒畫八次就夠
  const t = performance.now(); if (t - miniAt < 125) return; miniAt = t; const c = $('mini'), W = c.clientWidth, H = c.clientHeight, q = Math.min(2, devicePixelRatio); if (!W) return; if (c.width !== Math.round(W * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); } const g = c.getContext('2d'), s = W / 2 / MINI.r, X = x => W / 2 + (x - pos.x) * s, Z = z => H / 2 + (z - pos.z) * s; g.setTransform(q, 0, 0, q, 0, 0); g.fillStyle = '#2f8f98'; g.fillRect(0, 0, W, H);
  g.drawImage(base, X(MINI.x0), Z(MINI.z0), base.width / MINI.k * s, base.height / MINI.k * s);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.lineJoin = 'round'; const used = [[W / 2, H / 2, 12], [W - 12, 12, 9]]; for (const n of miniNames) { const f = n.small ? 9 : 11, w = n.name.length * f / 2, x = X(n.x), y = Z(n.z); if (x < w - 8 || x > W - w + 8 || y < 6 || y > H - 6 || used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 13)) continue; used.push([x, y, w]); g.font = `900 ${f}px "Noto Sans TC","PingFang TC",sans-serif`; g.strokeStyle = '#fff6e6'; g.strokeText(n.name, x, y); g.fillStyle = '#3b1f2b'; g.fillText(n.name, x, y); }
  if (!riding && dist(bike.position, pos) > 4) { const a = Math.min(W / 2 - 7, Math.abs((bike.position.x - pos.x) * s)) * Math.sign(bike.position.x - pos.x), b = Math.min(H / 2 - 7, Math.abs((bike.position.z - pos.z) * s)) * Math.sign(bike.position.z - pos.z); g.fillStyle = '#1f5fa8'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2 + a, H / 2 + b, 4, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI - yaw); g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 8); g.lineTo(0, 4); g.lineTo(-8, 8); g.closePath(); g.fillStyle = '#d8f03c'; g.strokeStyle = '#3b1f2b'; g.lineWidth = 2.5; g.stroke(); g.fill(); g.restore();
  g.fillStyle = '#3b1f2bd9'; g.beginPath(); g.arc(W - 12, 12, 8, 0, 7); g.fill(); g.fillStyle = '#fff6e6'; g.font = '900 10px "Noto Sans TC",sans-serif'; g.fillText('北', W - 12, 12.5);
}
$('help').onclick = () => { if (!running) return; stopFishing(); aim(false); $('go').textContent = '回到遊戲'; $('intro').hidden = false; $('intro').scrollTop = 0; };
addEventListener('keydown', e => { if (e.repeat || !running) return; const k = e.key.toLowerCase(); if (k === 'h') $('intro').hidden ? $('help').click() : $('intro').hidden = true; if (k === 'm' && $('intro').hidden) $('atlas').hidden ? $('map').click() : $('atlas').hidden = true; });
$('map').onclick = () => { stopFishing(); aim(false); $('atlas').hidden = false; drawMap(); { const c = $('plan'); $('atlas').scrollTop = c.offsetTop + c.clientHeight * (pos.z - campusBox[1]) / (campusBox[3] - campusBox[1]) - VH / 2; } };
$('plan').onclick = e => { const b = boxAt($('plan')), [ex, ey] = screenAt(e), k = (campusBox[2] - campusBox[0]) / b.width, x = campusBox[0] + (ex - b.left) * k, z = campusBox[1] + (ey - b.top) * k; if (!offCampus(x, z)) go(x, z); };
$('fly').onclick = () => { const p = spots[$('dest').value]; go(p.x, p.z); };
$('shut').onclick = () => $('atlas').hidden = true;

/* ---------- 開始 ---------- */
for (const s of slots) if (s.legal && Math.random() < (s.type === 'moto' ? 0.42 : 0.4)) park(s, s.type === 'car' ? !s.anyone || Math.random() < 0.3 : Math.random() < (s.anyone ? PERMIT.open : PERMIT.inside)); // 合法停放的車；開放停車場裡多半是沒有證的學生和訪客
stepRush(0, true);
stream();
for (let i = 0; i < 14; i++) addStudent();
overnight();
// 手機上第二根手指不會觸發 click，所以改成一按下就反應，才能邊推搖桿邊按
const tap = (id, f) => { const b = $(id); b.style.touchAction = 'none'; b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); f(); }); b.addEventListener('click', e => { if (e.detail === 0) f(); }); }; // detail 0 是用鍵盤按的
parkBike();
{ const c = $('cast'), up = () => pull = false; c.addEventListener('pointerdown', e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} if (!fishing) return; pull = true; hook(); }); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault()); let was = false; c.addEventListener('pointerdown', () => was = !!fishing, true); c.addEventListener('click', e => { if (e.detail === 0) { hook(); } else if (!was && !fishing) startFishing(); }); $('quit').onclick = () => stopFishing('收竿'); }
tap('fire', shoot); tap('jump', () => riding ? ride(false) : jump()); tap('aim', () => running && aim(false));
tap('ticket', () => enforce('ticket')); tap('tow', () => enforce('tow'));
$('snd').onclick = () => { sound = !sound; $('snd').setAttribute('aria-pressed', sound); };
$('go').onclick = () => { sideways(); $('intro').hidden = true; running = true; if (audio) return; try { audio ??= new AudioContext(); audio.resume(); } catch { audio = null; } };
$('again').onclick = newDay;
{ const h = window.claude?.hot?.data; if (h?.today) { today = {...blank(), ...h.today}; day = h.day; hour = h.hour; log = h.log ?? []; } } score();
window.claude?.hot?.snapshot?.(() => ({today, day, hour, log}));
$('go').disabled = false; $('go').textContent = '開始巡邏';
let last = performance.now();
renderer.setAnimationLoop(t => { const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; if ($('atlas').hidden && ($('intro').hidden || !running)) step(dt); view(); if (running) drawMini(); });

for (const id of [...MAP.buildings.map(b => b.id), ...Object.keys(kinds)]) if (target(id).model) // map.json 裡填了 model 的
  loader.loadAsync(target(id).model).then(g => setModel(id, g)).catch(e => { console.warn(e); say(`${target(id).name} 的模型載入失敗`); });

if (location.hostname === 'localhost') window.game = {THREE, seaSpot, hook, startFishing, stopFishing, fishing: () => fishing, setPull: v => pull = v, today: () => today, endDay, keyW: v => keys.KeyW = v, deckAt, ground, PIERS, LAND, bike, ride, drive, rider: () => ({riding, speed, face, yaw}), high, camera, knock, sparks, newDay, reachable, spots, blocked, go, MAP, inside, stream, onHill, riders, roadPath, nodeNear, checkpoint, keepRight, roadNet, buildingAt, rideIn, rideOut, mount, zones, noMonkey, herd: () => ({spell, troop, wary}), setTroop: v => troop = v, scare, mess, cleaners, students, aim, shoot, nearestRoad, step, view, renderer, pos, vehicles, monkeys, students, cleaners, mess, jobs, shots, slots, shoot, enforce, aim, cleaningTime,
  RUSH, racers, addRacers, SIGNAL, hold, jump, guard, camera, shots, misfire, state: () => ({tool, ban, air, aiming}), setBan: v => ban = v, scene, birds, dogs, mini: () => { miniAt = 0; drawMini(); }, view2: () => [turned, VW, VH, yaw, stick], stairs: () => LAND.patches.filter(p => p.kind === 'stairs'), look: (y, p) => { yaw = y; pitch = p ?? pitch; }, setHour: h => hour = h, stats: () => ({hour: +hour.toFixed(1), day, ...today, near: near && [near.type, near.why], calls: renderer.info.render.calls, tris: renderer.info.render.triangles})};
tElementById(id);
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
for (const b of MAP.buildings) if (b.arcade) { // 長廊的地磚
  const {line: [[ax, az], [bx, bz]], depth: D} = b.arcade, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, nx = uz * Math.sign(D), nz = -ux * Math.sign(D), w = Math.abs(D), rot = Math.atan2(ux, uz), at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
  b.arcade.poly = [at(0, -1.2), at(l, -1.2), at(l, w), at(0, w)]; cover(b.arcade.poly, '#8f8e8b', 0.06); for (let t = 1.3; t < l; t += 1.3) strip(...at(t, w / 2 - 0.6), rot + Math.PI / 2, w + 1.2, 0.03, '#77767a', 0.07); for (let o = 0; o < w; o += 1.2) for (let t = 15; t < l; t += 30) strip(...at(t, o), rot, 30, 0.03, '#77767a', 0.07);
}
const BRICK = '#b5674d', CAP = '#c98a72', glass = '#3d4a57';
function ringPaint(g, S) { // 圓環標線：用空拍的像素座標畫
  g.scale(S, S); const W = '#f3f1ea', Y = '#f0a93a', road = '#3c3c42', go = (p, close) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); }, disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(1140, 806, r, 0, 7); g.fill(); };
  const line = (p, c, w, close) => { g.strokeStyle = c; g.lineWidth = w; go(p, close); g.stroke(); }, hatch = (p, c, a, gap, w) => { g.save(); go(p, true); g.clip(); g.strokeStyle = c; g.lineWidth = w; const [x, y] = p[0], d = [Math.cos(a), Math.sin(a)]; for (let k = -1200; k < 1200; k += gap) { g.beginPath(); g.moveTo(x - d[1] * k - d[0] * 1500, y + d[0] * k - d[1] * 1500); g.lineTo(x - d[1] * k + d[0] * 1500, y + d[0] * k + d[1] * 1500); g.stroke(); } g.restore(); };
  g.fillStyle = road; g.fillRect(0, -50, 2600, 1600);
  disc(342, W); disc(334, road); g.strokeStyle = W; g.lineWidth = 9; for (let i = 0; i < 52; i++) { const a = i * Math.PI / 26; g.beginPath(); g.moveTo(1140 + Math.cos(a) * 250, 806 + Math.sin(a) * 250); g.lineTo(1140 + Math.cos(a) * 338, 806 + Math.sin(a) * 338); g.stroke(); } disc(254, W); disc(246, '#f2c04a');
  for (const [p, a] of [[[[1300, -20], [1265, 180], [1282, 355], [1150, 330], [1030, 345], [1130, 200]], -0.12], [[[672, 925], [700, 1010], [845, 1196], [680, 1250], [522, 1380], [600, 1130]], -0.75], [[[1610, 888], [1700, 960], [1880, 1010], [1720, 995], [1572, 1016]], 0.95]]) { hatch(p, Y, a, 24, 10); line(p, Y, 7, true); }
  for (const [p, a] of [[[[1455, 450], [1590, 590], [1740, 740], [1920, 858], [1760, 790], [1620, 650]], 0.15], [[[1160, 1308], [1500, 1268], [1700, 1212], [1860, 1166], [1720, 1160], [1450, 1210]], -0.75]]) { hatch(p, W, a, 24, 10); line(p, W, 6, true); }
  const arrow = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, f); g.strokeStyle = g.fillStyle = W; g.lineWidth = 13; g.beginPath(); g.moveTo(75, 0); g.quadraticCurveTo(-10, -8, -45, 18); g.stroke(); go([[-88, 32], [-28, -8], [-36, 46]], true); g.fill(); g.restore(); };
  arrow(1160, 408, 0, 1); arrow(835, 1040, -2.2, 1); arrow(1520, 925, 1.75, 1);
  const word = (t, pts, a) => [...t].forEach((c, i) => { g.save(); g.translate(...pts[i]); g.rotate(a); g.fillStyle = W; g.font = '900 86px "Noto Sans TC","PingFang TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 0, 0); g.restore(); });
  word('往校區', [[1350, 115], [1350, 222], [1348, 335]], 0); word('往柴山', [[515, 1145], [553, 1035], [595, 920]], 3.4); word('往市區', [[1800, 1090], [1685, 1092], [1572, 1096]], Math.PI / 2);
  for (const p of [[[1105, 152], [1040, 205], [1068, 230]], [[742, 1308], [664, 1374], [757, 1334]], [[1770, 882], [1860, 922], [1768, 910]]]) line(p, W, 8, true);
  for (const [x, y, a] of [[990, 298, 0.55], [845, 1275, 1.45], [1680, 842, -0.72]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = W; for (let k = -2; k < 2.5; k++) for (const o of [-14, 14]) g.fillRect(k * 32 - 11, o - 7, 22, 13); g.restore(); }
  line([[1130, -10], [985, 180], [860, 335], [730, 515], [605, 700], [525, 850], [478, 970], [445, 1130], [428, 1460]], '#d4546a', 7); line([[1405, -10], [1410, 180], [1438, 330], [1497, 475], [1605, 595], [1755, 738], [1900, 852]], '#c83a4a', 7); line([[720, 1440], [850, 1364], [950, 1329], [1200, 1299], [1500, 1264], [1700, 1209], [1866, 1160]], '#c83a4a', 7);
}
for (const p of LAND.patches) {
  if (p.kind === 'disc') { const g = new THREE.Group(); scene.add(g); for (let i = 0; i < p.steps; i++) tube(p.r - i * p.run, p.r - i * p.run, 1.2, 40, i % 2 ? '#c4beb3' : '#b3ada2', p.c[0], p.y0 + p.rise * (i + 1) - 0.6, p.c[1], g); bake(g); continue; }
  if (p.kind === 'plate') { // 架高的路面，外圍補擋土牆
    const S = 0.75, geo = new THREE.ShapeGeometry(shapeOf(p.poly)).rotateX(-Math.PI / 2), a = geo.attributes.position, uv = []; for (let i = 0; i < a.count; i++) uv.push(((a.getZ(i) - p.origin[1]) / p.scale + 1140) / 2600, 1 - ((806 - (a.getX(i) - p.origin[0]) / p.scale) + 50) / 1550);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const t = canvasTex(2600 * S, 1550 * S, c => { c.translate(0, 50 * S); ringPaint(c, S); }); t.anisotropy = 8; const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map: t})); m.position.y = p.y; m.receiveShadow = true; scene.add(m);
    const g = new THREE.Group(); scene.add(g); loft([...p.poly, p.poly[0]].map(q => [q[0], q[1], p.y]), 0, -7, 0, -0.01, '#a39a8d', g);
    for (let i = 0; i < 32; i++) { const k = i * Math.PI / 16; tube(0.05, 0.06, 0.5, 5, '#f0a93a', p.origin[0] + Math.cos(k) * 7.6, p.y + 0.25, p.origin[1] + Math.sin(k) * 7.6, g); } bake(g); continue;
  }
  const g = new THREE.Group(); scene.add(g); const at = (t, u) => [p.a[0][0] + p.n[0] * t + p.d[0] * u, p.a[0][1] + p.n[1] * t + p.d[1] * u], L = t => p.u0 * t / p.len, R = t => p.w + (p.u1 - p.w) * t / p.len, rot = Math.atan2(p.n[0], p.n[1]);
  if (p.paint) { // 彩繪樓梯：白踏面，立面連起來是一幅海（自己畫的圖案）
    const t = canvasTex(1024, 512, c => { const G = c.createLinearGradient(0, 512, 0, 0); G.addColorStop(0, '#0e2f6e'); G.addColorStop(0.35, '#1c62ad'); G.addColorStop(0.7, '#4fb0d6'); G.addColorStop(1, '#c9eef2'); c.fillStyle = G; c.fillRect(0, 0, 1024, 512); c.lineCap = 'round';
      for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? '#ffffffaa' : '#9fdcf0aa'; c.lineWidth = 9 + i % 3 * 5; c.beginPath(); const y = 40 + i * 54; c.moveTo(-20, y); for (let x = 0; x < 1100; x += 180) c.bezierCurveTo(x + 50, y - 46, x + 110, y + 46, x + 180, y + (i % 2 ? 8 : -8)); c.stroke(); }
      const fish = (x, y, s, col, d = 1) => { c.save(); c.translate(x, y); c.scale(s * d, s); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 34, 17, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-26, 0); c.lineTo(-56, -20); c.lineTo(-50, 0); c.lineTo(-56, 20); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(18, -4, 5, 0, 7); c.fill(); c.restore(); };
      c.save(); c.translate(330, 300); c.fillStyle = '#f4fbff'; c.beginPath(); c.moveTo(-190, 0); c.bezierCurveTo(-120, -120, 90, -120, 170, -10); c.bezierCurveTo(200, 10, 250, -10, 262, -62); c.bezierCurveTo(300, -40, 330, -50, 340, -74); c.bezierCurveTo(345, 0, 270, 50, 190, 60); c.bezierCurveTo(60, 110, -150, 90, -190, 0); c.fill(); c.fillStyle = '#12408a'; c.beginPath(); c.arc(-120, -8, 9, 0, 7); c.fill(); c.strokeStyle = '#7fbfe0'; c.lineWidth = 7; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-150 + i * 18, 34 + i * 9); c.quadraticCurveTo(-40, 74 + i * 5, 60, 48 + i * 7); c.stroke(); } c.restore();
      for (const [x, y, s, k, d] of [[760, 170, 1.1, '#f2b84b', 1], [850, 220, 0.9, '#f2b84b', 1], [720, 240, 0.8, '#ef7f6a', 1], [900, 400, 1.3, '#ffffff', -1], [650, 430, 0.9, '#9fe0e6', -1], [120, 130, 0.9, '#ef7f6a', 1], [210, 90, 0.7, '#f2b84b', 1]]) fish(x, y, s, k, d);
      c.save(); c.translate(830, 320); c.fillStyle = '#3d9a86'; c.beginPath(); c.ellipse(0, 0, 60, 44, 0, 0, 7); c.fill(); for (const [x, y, r] of [[66, -4, 18], [38, -46, 16], [38, 46, 16], [-46, -36, 13], [-46, 36, 13]]) { c.beginPath(); c.ellipse(x, y, r * 1.3, r * 0.8, y / 50, 0, 7); c.fill(); } c.strokeStyle = '#d8f3e6'; c.lineWidth = 5; c.beginPath(); c.moveTo(-40, 0); c.lineTo(40, 0); c.moveTo(-16, -36); c.lineTo(-16, 36); c.moveTo(18, -36); c.lineTo(18, 36); c.stroke(); c.restore();
      c.fillStyle = '#ffffffcc'; for (let i = 0; i < 46; i++) { c.beginPath(); c.arc(i * 97 % 1024, i * 61 % 512, 3 + i % 4 * 2, 0, 7); c.fill(); } }); t.anisotropy = 8;
    const P = [], U = [], n = p.steps; p.marks.forEach(([t0, , y], i) => { const a = at(t0 - 0.012, L(t0)), b = at(t0 - 0.012, R(t0)), l = y - (p.y1 - p.y0) / n, v0 = i / n, v1 = (i + 1) / n; for (const [q, h, u, v] of [[a, l, 0, v0], [b, l, 1, v0], [b, y, 1, v1], [a, l, 0, v0], [b, y, 1, v1], [a, y, 0, v1]]) { P.push(q[0], h, q[1]); U.push(u, v); } });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.computeVertexNormals(); scene.add(new THREE.Mesh(o, new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide, color: '#e6e6e6'})));
    p.marks.forEach(([t0, t1, y]) => { const c = at((t0 + t1) / 2, p.w / 2); box(p.w, y - p.y0 + 2.4, t1 - t0 + 0.02, '#eef2f2', c[0], (y + p.y0) / 2 - 1.2, c[1], g).rotation.y = rot; });
    for (const u of [0.35, p.w / 2, p.w - 0.35]) { const M = p.marks.filter((_, i) => i % 3 === 0 || i === n - 1).map(([t0, t1, y]) => { const q = at((t0 + t1) / 2, u); return [q[0], q[1], y, 0]; }); for (const h of [0.5, 0.9]) loft(M, -0.025, h, 0.025, h + 0.05, '#cdd3d4', g); M.forEach(q => tube(0.025, 0.025, 0.9, 5, '#cdd3d4', q[0], q[2] + 0.45, q[1], g)); }
    for (const u of [-3.4, 0, 3.4]) { const q = at(p.len + 0.12, p.w / 2 + u); box(2.8, 2.9, 0.14, '#2f4652', q[0], p.y1 + 1.45, q[1], g).rotation.y = rot; const k = at(p.len + 0.03, p.w / 2 + u); box(0.08, 2.9, 0.1, '#dfe3e4', k[0], p.y1 + 1.45, k[1], g).rotation.y = rot; box(3, 0.14, 0.2, '#dfe3e4', k[0], p.y1 + 2.95, k[1], g).rotation.y = rot; }
    { const q = at(p.len - 0.5, p.w / 2); box(p.w, 0.22, 1.5, '#d9d5ca', q[0], p.y1 + 3.35, q[1], g).rotation.y = rot; const s = at(p.len - 1.3, p.w / 2); goldWord(scene, '綜合大樓', 5.6, 1.4, 190, s[0], p.y1 + 4.25, s[1], '#fdf6e4').rotation.y = rot + Math.PI; }
  } else if (p.kind === 'stairs') p.marks.forEach(([t0, t1, y, edge], i) => { // 每一階；每段起點和平台有黃色止滑條
    const a = L(t0), b = R(t0), c = at((t0 + t1) / 2, (a + b) / 2); box(b - a, y - p.y0 + 2.4, t1 - t0 + 0.02, i % 2 ? '#a9a59c' : '#9b978e', c[0], (y + p.y0) / 2 - 1.2, c[1], g).rotation.y = rot;
    const e = at(t0 + 0.09, (a + b) / 2); box(b - a - 0.1, 0.03, edge ? 0.14 : 0.05, edge ? '#e8d23c' : '#d6d2c6', e[0], y + 0.012, e[1], g).rotation.y = rot;
  });
  else { // 坡道與白色扶手
    const n = 6, line = u => Array.from({length: n + 1}, (_, i) => { const q = at(p.len * i / n, u); return [q[0], q[1], p.y0 + (p.y1 - p.y0) * i / n, 0]; });
    const mid = line(p.w / 2), h = p.w / 2; loft(mid, -h, 0.02, h, 0.02, '#b9b4a8', g); for (const s of [-1, 1]) { loft(mid, s * h, -1.6, s * h, 0.12, BRICK, g); for (const y of [0.5, 0.92]) loft(mid, s * h, y, s * h, y + 0.06, '#f4f2ea', g); for (const q of line(s < 0 ? 0 : p.w)) tube(0.03, 0.03, 0.95, 5, '#f4f2ea', q[0], q[2] + 0.47, q[1], g); }
    loft(mid, -h, 0.02, h, 0.02, '#b9b4a8', g);
  }
  bake(g);
}
cover([[-63, 374], [-46, 374], [-46.5, 424], [-60, 424]], '#e6cfa2', 0.03); // 會館前的沙灘
for (const t of LAND.terraces ?? []) { // 地板：往內縮一點點，才不會被旁邊的路面拉高
  cover(t.floor, t.f || t.road ? '#5d5560' : '#b5ada0', 0.01); }
for (const t of LAND.terraces ?? []) {
  const g = new THREE.Group(), E = [...t.poly, t.poly[0]], inT = (x, z) => LAND.terraces.some(q => q !== t && pip(q.poly, x, z)), P = [], own = (x, z) => t.f ? t.f(x, z) : t.y; scene.add(g);
  for (let i = 1; i < E.length; i++) { const [a, b] = E[i - 1], [c, d] = E[i], l = Math.hypot(c - a, d - b); if (l < 0.1) continue; let nx = (d - b) / l, nz = -(c - a) / l; if (pip(t.poly, (a + c) / 2 + nx * 0.05, (b + d) / 2 + nz * 0.05)) { nx = -nx; nz = -nz; } const n = Math.max(1, Math.round(l / 1.5));
    for (let k = 0; k < n; k++) { const p = [a + (c - a) * k / n, b + (d - b) * k / n], q = [a + (c - a) * (k + 1) / n, b + (d - b) * (k + 1) / n]; if (inT((p[0] + q[0]) / 2 + nx * 0.3, (p[1] + q[1]) / 2 + nz * 0.3)) continue; const Y = [p, q].map(v => [own(...v), slope(...v)]), lo = Y.map(v => Math.min(...v) - 0.25), hi = Y.map(v => Math.max(...v) - 0.005); P.push(p[0], lo[0], p[1], q[0], lo[1], q[1], q[0], hi[1], q[1], p[0], lo[0], p[1], q[0], hi[1], q[1], p[0], hi[0], p[1], p[0], lo[0], p[1], q[0], hi[1], q[1], q[0], lo[1], q[1], p[0], lo[0], p[1], p[0], hi[0], p[1], q[0], hi[1], q[1]); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.computeVertexNormals(); mesh(o, '#a39d91', 0, 0, 0, g); bake(g); }
(MAP.terraceWalls ?? []).forEach((w, k_) => { const side = k_ === 1; // 0：山側卵石牆；1：右側人行道的黑欄杆
  const P = []; w.forEach((p, i) => { const q = w[i + 1]; if (!q) return P.push(p); const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5)); for (let k = 0; k < n; k++) P.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  const lowest = (x, z) => { let y = 1e9; for (let a = 0; a < 6.2; a += 0.52) y = Math.min(y, terrace(x + Math.cos(a) * 0.25, z + Math.sin(a) * 0.25) ?? 1e9); return y; }, g = new THREE.Group(); scene.add(g);
  const L = P.map(([x, z]) => { const y = lowest(x, z), top = slope(x, z); return [x, z, y, Math.max(0.15, top - y + 0.12)]; });
  for (const e of [-0.14, 0.14]) loft(L, e, -3, e, 'top', side ? '#a9a297' : '#857f73', g); loft(L, -0.2, 'top', 0.2, 'top', '#d6d0c4', g);
  const R = L.map(q => [q[0], q[1], q[2] + q[3], 0]); for (const h of [0.45, 0.95]) loft(R, 0, h, 0, h + 0.07, side ? '#26282b' : '#4b4f4c', g); R.forEach((q, i) => i % 2 || tube(0.04, 0.04, 1, 5, side ? '#26282b' : '#4b4f4c', q[0], q[2] + 0.5, q[1], g));
  for (let i = 1; i < L.length; i += 3) { const q = L[i]; if (q[3] > 1.6) tube(0.05, 0.05, 0.42, 6, '#5f5a52', q[0], q[2] + 0.7, q[1], g).rotation.x = Math.PI / 2; } bake(g); // 洩水孔
  MAP.walls.push({kind: 'lot', top: 1.1, points: P, box: boxOf(P)});
});
const leafy = ['#3f6b34', '#4a7a3b', '#35602f', '#557f3e'];
const cobbles = {};
const cobble = tint => cobbles[tint] ??= (() => { // 嵌卵石的擋土牆
  const t = canvasTex(256, 256, c => { c.fillStyle = tint; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = (i + (j % 2) / 2 + 0.25) * 28.4 + rand(-3, 3), y = (j + 0.5) * 28.4 + rand(-3, 3), a = rand(6, 10), b = rand(5, 8); for (const ox of [0, -256]) { c.fillStyle = '#00000055'; c.beginPath(); c.ellipse(x + ox + 1.5, y + 3, a + 1, b + 1, 0, 0, 7); c.fill(); c.fillStyle = pick(['#8a8478', '#9b9588', '#7a756b', '#a8a294']); c.beginPath(); c.ellipse(x + ox, y, a, b, 0, 0, 7); c.fill(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide}); })();
const vine = ['#3f6b34', '#4a7a3b', '#5d8a3f', '#6f9a48'];
function blob(r, c, x, y, z, sy = 1) { const m = mesh(new THREE.IcosahedronGeometry(r, 0), c, x, y, z, tile(x, z)); m.rotation.set(rand(0, 6), rand(0, 6), 0); m.scale.y = sy; return m; }
if (MAP.lane) { // 全家前往圖資後門的下坡車道：照使用者拍的影片
  const {o, u, s0, s1, y: Y} = MAP.lane, at = (s, k) => [o[0] + u[0] * s - u[1] * k, o[1] + u[1] * s + u[0] * k], rot = Math.atan2(u[0], u[1]), g = new THREE.Group(), n = 12, W = '#a7a49b', S = (s, k, len, wid, c, y) => { const q = at(s, k); strip(q[0], q[1], rot, len, wid, c, y); }; scene.add(g);
  for (let i = 0; i < n; i++) S(s0 + (s1 - s0) * (i + 0.5) / n, 3.4, (s1 - s0) / n + 0.02, 1.7, W, 0.06);
  for (let s = s0 + 1; s < s1 - 0.4; s += 0.85) S(s, 3.45, 0.07, 1.4, '#dfe2e2', 0.085); // 防滑條
  const curb = Array.from({length: 13}, (_, i) => { const q = at(s0 + (s1 - s0) * i / 12, 2.45); return [q[0], q[1], high(q[0], q[1]), 0]; }); for (const e of [-0.1, 0.1]) loft(curb, e, 0, e, 0.17, '#dc9a2e', g); loft(curb, -0.1, 0.17, 0.1, 0.17, '#efb23f', g);
  for (const k of [-0.4, 0, 0.4]) S(s0 + 5 + k, -0.1, 0.18, 4.6, '#e9e7dc', 0.085); S(s1 - 0.3, 0.75, 0.5, 6.3, '#3a393b', 0.09); // 減速線、截水溝
  for (const s of [s0 + 1, (s0 + s1) / 2, s1 - 1]) { const q = at(s, 2.75), h = high(q[0], q[1]); tube(0.07, 0.09, 6, 7, '#7d8489', q[0], h + 3, q[1], g); box(0.2, 0.14, 0.9, '#c9cdcf', q[0], h + 6, q[1], g).rotation.y = rot + 1.57; for (const v of [1.5, 1.8]) tube(0.1, 0.1, 0.14, 7, '#e79a35', q[0], h + v, q[1], g); MAP.walls.push({kind: 'pier', points: [[q[0] - 0.05, q[1]], [q[0] + 0.05, q[1]]], box: [q[0] - 0.05, q[1], q[0] + 0.05, q[1]]}); }
  { const q = at(s0 + 0.2, 3.9), h = high(q[0], q[1]), m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(128, 128, c => { c.fillStyle = '#c8202c'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f7f4ea'; c.beginPath(); c.arc(64, 64, 46, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#1d1d20'; c.lineWidth = 7; for (const x of [42, 88]) { c.beginPath(); c.arc(x, 82, 10, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(42, 80); c.lineTo(62, 74); c.lineTo(80, 74); c.lineTo(84, 50); c.lineTo(76, 46); c.stroke(); c.fillRect(38, 60, 26, 9); c.strokeStyle = '#c8202c'; c.lineWidth = 10; c.beginPath(); c.moveTo(32, 32); c.lineTo(96, 96); c.stroke(); })})); m.position.set(q[0], h + 2.9, q[1]); m.rotation.y = rot + Math.PI; scene.add(m); tube(0.035, 0.035, 3.2, 6, '#b9bfbc', q[0] + u[0] * 0.05, h + 1.6, q[1] + u[1] * 0.05, g);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 1.3), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(80, 260, c => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, 80, 260); c.fillStyle = '#c8202c'; c.font = '900 50px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...'機車禁行'].forEach((k, i) => c.fillText(k, 40, 36 + i * 62)); })})); t.position.set(q[0] - u[0] * 0.03, h + 1.75, q[1] - u[1] * 0.03); t.rotation.y = rot + Math.PI; scene.add(t); }
  { const q = [58.6, 55.3], h = high(...q); tube(0.05, 0.05, 3.1, 7, '#9aa1a3', q[0], h + 1.55, q[1], g); tube(0.3, 0.34, 0.3, 10, '#8d8a84', q[0], h + 0.15, q[1], g); const m = tube(0.62, 0.62, 0.1, 20, '#8fa3ad', q[0], h + 3.3, q[1], g); m.rotation.set(Math.PI / 2, 0, 1.2); for (const [x, z] of [[55.3, 54.2], [56.6, 54.4], [60.1, 54.9]]) { const v = high(x, z); tube(0.06, 0.07, 0.9, 7, '#e8c93c', x, v + 0.45, z, g); tube(0.075, 0.075, 0.12, 7, '#f4f2ea', x, v + 0.65, z, g); } } // 反光鏡、黃色警示柱
  for (let s = s0 + 5; s < s1 + 1; s += 1.5) { const k = -3.4 - Math.max(0, s - 12) * 0.06, q = at(s, k), h = slope(q[0], q[1]); blob(rand(0.7, 1.1), pick(leafy), q[0], h + 0.5, q[1], 0.8); if (s > 11) { const w = at(s, k - 1.3); blob(rand(0.9, 1.5), pick(leafy), w[0], slope(w[0], w[1]) + rand(0.8, 1.5), w[1], 0.9); } } // 山側的樹叢
  cover([[54, 49.5], [66.2, 49.5], [66.7, 52.9], [64.8, 57.5], [60.5, 55.4], [57, 53.7], [54, 53.2]], '#5d5560', 0.052); // 岔路口補柏油
  { const seg = P => { const o = []; P.forEach((p, i) => { const q = P[i + 1]; if (!q) return o.push(p); const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6)); for (let k = 0; k < n; k++) o.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); return o.map(([x, z]) => [x, z, slope(x, z), 0]); }; // 左轉前的人行道：黃緣石、矮花台、黑欄杆
    const C = seg([[30, 53.65], [54, 53.4], [57.5, 54], [61.5, 55.8], at(s0, 2.45)]); for (const e of [-0.1, 0.1]) loft(C, e, 0, e, 0.17, '#dc9a2e', g); loft(C, -0.1, 0.17, 0.1, 0.17, '#efb23f', g);
    const B = seg([[30, 56.7], [54, 56.7], [60, 58.3], at(s0, 4.4)]); for (const e of [-0.16, 0.16]) loft(B, e, -0.8, e, 0.7, '#a5a198', g); loft(B, -0.16, 0.7, 0.16, 0.7, '#bfbbb0', g); MAP.walls.push({kind: 'planter', top: 0.7, points: B.map(q => [q[0], q[1]]), box: boxOf(B)}); const R = B.slice(-8); for (const h of [1.05, 1.5]) loft(R, 0.1, h, 0.1, h + 0.07, '#26282b', g); R.forEach(q => tube(0.04, 0.04, 0.85, 5, '#26282b', q[0], q[2] + 1.1, q[1] + 0.1, g));
    B.slice(0, -6).forEach((q, i) => { if (i % 2 === 0) blob(rand(0.55, 0.8), pick(leafy), q[0], q[2] + 0.55, q[1] + 1, 0.8); }); }
  cover([[52, 45.4], [88, 45.2], [88, 46.4], [52, 46.7]], '#a7a49b', 0.05);
  { const t = canvasTex(128, 128, c => { c.fillStyle = '#7d7b75'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { c.fillStyle = pick(['#a3a19a', '#9b9992', '#aba9a1']); c.fillRect(i % 2 * 64 + 2, (i >> 1) * 64 + 2, 60, 60); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; for (const [a, b, c, d, H = Y] of [[132.5, 67.5, 137.4, 84.1], [74.4, 66.4, 79.2, 80], [137.4, 77, 172, 84], [172, 75.2, 179.6, 87, 21.45]]) { const q = new THREE.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), u = q.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * (c - a) / 1.6, u.getY(i) * (d - b) / 1.6); const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({map: t})); m.position.set((a + c) / 2, H + 0.075, (b + d) / 2); m.receiveShadow = true; scene.add(m); } }
  { // 往管停的路口：綠底白線的行人穿越道、藍色指標、黃欄杆、小巴
    const J = [13.2, 70.5], h = high(...J); for (let i = 0; i < 9; i++) { strip(17.4 + i * 0.62, 80.4, 0, 3.4, 0.64, i % 2 ? '#eef3ec' : '#63bf97', 0.09); } tube(0.06, 0.07, 4, 7, '#8aa6b5', J[0], h + 2, J[1], g); mesh(new THREE.SphereGeometry(0.34, 12, 8), '#f4f6f4', J[0], h + 4.4, J[1], g).scale.set(0.8, 1.3, 0.3);
    [['管停', '海堤'], ['圖資大樓', '行政大樓'], ['體育館', '文學院'], ['路易莎', '海工館']].forEach((r, i) => r.forEach((w, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.4), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(216, 64, c => { c.fillStyle = '#5fb4d8'; c.fillRect(0, 0, 216, 64); c.fillStyle = '#fff'; c.font = '900 40px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 108, 34, 200); })})); m.position.set(J[0] + (k ? 0.78 : -0.78), h + 3.6 - i * 0.48, J[1]); scene.add(m); }));
    const E = [[15.9, 60], [15.9, 71.5], [14.4, 73.8], [10, 73.4]], R = []; E.forEach((p, i) => { const q = E[i + 1]; if (!q) return R.push(p); const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5); for (let k = 0; k < n; k++) R.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); const Q = R.map(([x, z]) => [x, z, high(x, z), 0]); for (const v of [0.5, 1]) loft(Q, 0, v, 0, v + 0.08, '#e0962e', g); Q.forEach(q => tube(0.04, 0.04, 1.05, 5, '#e0962e', q[0], q[2] + 0.52, q[1], g)); MAP.walls.push({kind: 'rail', top: 1, points: R, box: boxOf(R)});
    for (let i = 0; i < 9; i++) blob(rand(0.5, 0.8), pick(['#6f9a3a', '#7faa3f', '#4a7a3b']), 12.4 + rand(-1, 1.6), high(12.5, 60 + i * 1.3) + 0.4, 59.5 + i * 1.3, 0.8);
  }
  const pave = canvasTex(128, 128, c => { c.fillStyle = '#6f6d69'; c.fillRect(0, 0, 128, 128); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 64 + (j % 2) * 32, y = j * 32; c.fillStyle = pick(['#a9a69e', '#b2afa7', '#a19e97']); c.beginPath(); c.moveTo(x + 3, y + 3); c.lineTo(x + 20, y + 6); c.lineTo(x + 42, y); c.lineTo(x + 61, y + 3); c.lineTo(x + 59, y + 16); c.lineTo(x + 63, y + 29); c.lineTo(x + 42, y + 26); c.lineTo(x + 20, y + 32); c.lineTo(x + 3, y + 29); c.lineTo(x + 5, y + 16); c.closePath(); c.fill(); } }); pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.anisotropy = 8;
  const T = LAND.terraces.find(t => !t.f), geo = new THREE.ShapeGeometry(shapeOf(T.poly)).rotateX(-Math.PI / 2), P = geo.attributes.position, uv = []; for (let i = 0; i < P.count; i++) uv.push(P.getX(i) / 1.1, P.getZ(i) / 1.1); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map: pave})); m.position.y = Y + 0.052; m.receiveShadow = true; scene.add(m); // 連鎖磚
  for (const x of [118, 121.4]) { for (const [dx, dz, w, l] of [[0, 0, 3.2, 0.12], [0, 2.4, 3.2, 0.12], [-1.6, 1.2, 0.12, 2.5], [1.6, 1.2, 0.12, 2.5]]) strip(x + dx, 67.0 + dz, 0, l, w, '#3f8fc0', 0.07); for (let i = 0; i < 4; i++) strip(x - 1.1 + i * 0.75, 68.2, 0.6, 2.2, 0.18, '#f4f2ea', 0.068); } // 無障礙車位
  { const q = [87.2, 61], v = Y; box(1.1, 0.8, 0.05, '#e6df2c', q[0], v + 1.5, q[1], g).rotation.y = rot + 1.57; tube(0.03, 0.03, 1.4, 5, '#9aa1a3', q[0], v + 0.7, q[1], g); mesh(new THREE.ConeGeometry(0.2, 0.6, 8), '#e8632c', 88, v + 0.33, 62.4, g); }
  bake(g);
}
if (MAP.lane) { // 電資大樓樓下（照街景）
  const g = new THREE.Group(), line = (x, a, b, n = 12) => Array.from({length: n + 1}, (_, i) => { const z = a + (b - a) * i / n; return [x, z, high(x, z), 0]; }), wd = '#7d4a3e', wd2 = '#94584a'; scene.add(g);
  cover([[184.5, 88.5], [188.4, 88.5], [188.2, 114], [184.3, 114]], wd2, 0.09); for (let z = 88.8; z < 114; z += 0.62) strip(186.3, z, 0, 0.05, 3.8, '#6b3e34', 0.1); // 木棧道
  { const R = line(184.7, 88.6, 113.8, 13); for (const h of [0.12, 1]) loft(R, 0, h, 0, h + 0.12, wd, g); R.forEach((q, i) => { box(0.2, 1.25, 0.2, wd, q[0], q[2] + 0.62, q[1], g); const p = R[i + 1]; if (p) for (const s of [-1, 1]) { const m = box(0.07, 0.09, 2.05, wd, q[0], (q[2] + p[2]) / 2 + 0.58, (q[1] + p[1]) / 2, g); m.rotation.x = s * 0.44; } }); MAP.walls.push({kind: 'rail', top: 1.1, points: R.map(q => [q[0], q[1]]), box: boxOf(R)}); }
  { const B = line(188.2, 90, 113, 8); for (const e of [-0.28, 0.28]) loft(B, e, 0, e, 0.5, wd, g); loft(B, -0.32, 0.5, 0.32, 0.5, wd2, g); MAP.walls.push({kind: 'bed', top: 0.5, points: B.map(q => [q[0], q[1]]), box: boxOf(B)}); }
  for (const [a, b] of [[88, 120.6], [129.5, 176]]) for (let z = a; z < b; z += 1.2) { const y = high(193.75, z); box(0.26, 0.24, 1.2, Math.round(z / 1.2) % 2 ? '#e3b53a' : '#26262a', 193.75, y + 0.1, z, tile(194, z)); } // 黃黑相間的緣石
  for (const [a, b] of [[90, 119.4], [130.6, 176]]) { const W = line(196.12, a, b, 14).map(q => [q[0], q[1], 21.4 + Math.max(0, q[1] - 150) * 0.0083, 0]); for (const e of [-0.2, 0.2]) loft(W, e, -1.2, e, 0.42, '#a5a198', g); loft(W, -0.2, 0.42, 0.2, 0.42, '#c0bcb1', g); MAP.walls.push({kind: 'planter', top: 0.5, points: W.map(q => [q[0], q[1]]), box: boxOf(W)}); }
  for (const z of [121, 129]) { const y0 = high(193, z), L = [[193.6, z, y0, 0], [196.3, z, high(197, z), 0]]; for (const e of [-0.18, 0.18]) loft(L, e, -0.5, e, 0.55, '#a5a198', g); loft(L, -0.18, 0.55, 0.18, 0.55, '#c0bcb1', g); MAP.walls.push({kind: 'cheek', top: 0.6, points: L.map(q => [q[0], q[1]]), box: boxOf(L)}); }
  tube(0.05, 0.05, 2.6, 7, '#9aa1a3', 194.4, high(194.4, 120.4) + 1.3, 120.4, g); { const m = tube(0.5, 0.5, 0.09, 20, '#8fa3ad', 194.4, high(194.4, 120.4) + 2.7, 120.4, g); m.rotation.set(Math.PI / 2, 0, 1.2); }
  for (const x of [186.5, 187.6, 188.7]) strip(x, 117.5, 0, 4.6, 0.5, '#f1efe6', 0.09); for (let k = 0; k < 5; k++) strip(201, 122.6 + k * 1.1, 1.57 + (k % 2 ? 0.5 : -0.5), 4.4, 0.12, '#f1d25a', 0.09); // 斑馬線、禁停網線
  for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) strip(213 + i * 3, 114 + k * 6.6, 0, 1.9, 1.9, '#a9826c', 0.062); // 廣場上的磚塊方格
  for (const [a, b] of [[113.6, 118.2], [129.6, 134], [136, 141]]) { for (const [x, z, w, d] of [[210.2, (a + b) / 2, 0.35, b - a], [208.6, (a + b) / 2, 0.35, b - a], [209.4, a, 1.9, 0.35], [209.4, b, 1.9, 0.35]]) box(w, 1.05, d, '#aaa69c', x, high(209.4, (a + b) / 2) + 0.42, z, g); MAP.walls.push({kind: 'planter', top: 1, points: [[209.4, a], [209.4, b]], box: [209.4, a, 209.4, b]}); MAP.walls.push({kind: 'planter', top: 1, points: [[210.1, a], [210.1, b]], box: [210.1, a, 210.1, b]}); }
  { const y = high(241.5, 122.2); box(4.6, 1.4, 4.4, '#a5a198', 242.3, y + 0.1, 122.2, g); for (const [x, z] of [[240.4, 120.4], [244.2, 120.4], [240.4, 124], [244.2, 124]]) box(0.22, 2.4, 0.22, '#8b867b', x, y + 2, z, g); for (let i = 0; i < 6; i++) box(0.16, 0.18, 4.6, '#8b867b', 240.3 + i * 0.8, y + 3.2, 122.2, g); MAP.walls.push({kind: 'planter', top: 2, points: [[240.2, 120.6], [240.2, 123.8], [244.2, 123.8], [244.2, 120.6]], box: [240.2, 120.6, 244.2, 123.8]}); } // 兩座樓梯中間的棚架平台
  cover([[203.2, 109.6], [206.6, 109.6], [206.6, 145.6], [203.2, 145.6]], '#5d5560', 0.05); cover([[179.8, 73.2], [189.4, 73.2], [189.4, 88.3], [179.8, 88.3]], '#5d5560', 0.05); cover([[189.3, 73.2], [195.3, 75.4], [193.5, 80], [189.3, 80]], '#5d5560', 0.049);
  const paint = (t, x, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(128, 512, c => { c.fillStyle = '#eceae2'; c.font = '900 118px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...t].forEach((k, i) => c.fillText(k, 64, 64 + i * 128)); })})); const o = new THREE.Group(); seat(o, x, z, 0, 0.1); m.rotation.x = -Math.PI / 2; o.add(m); scene.add(o); }; paint('理工一道', 191.1, 106, 1.5, 6); paint('理工二道', 201.4, 111, 1.5, 6);
  bake(g);
}
const TABLES = [[98.4, 252.6, 0.3], [98.8, 256, 0.9], [104.6, 256.8, 0.7], [117.4, 252.8, 0.5], [118.3, 256.1, 0.1], [90.2, 253.6, 0.6], [116.6, 247.8, 0.9], [99.4, 247.6, 0.4], [125.2, 254.6, 0.2]];
function bodhi({x, z, size: k}, g) { // 菩提樹：好幾股併在一起的粗樹幹、往外斜伸的大枝、圍著樹幹的木椅
  const y = high(x, z), up = new THREE.Vector3(0, 1, 0), V = (a, b, c) => new THREE.Vector3(x + a * k, y + b * k, z + c * k), arm = (a, b, r0, r1, c) => { const d = new THREE.Vector3().subVectors(b, a), m = tube(r1 * k, r0 * k, d.length(), 7, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, g); m.quaternion.setFromUnitVectors(up, d.normalize()); }, bark = ['#8d7a66', '#7f6c59', '#97846f'], green = ['#6fa03e', '#5d8f38', '#7fb04a', '#4f8233', '#8abb55'];
  tube(0.62 * k, 0.95 * k, 1.3 * k, 9, bark[1], x, y + 0.6 * k, z, g);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + rand(-0.15, 0.15), s = Math.sin(a), c = Math.cos(a), f = rand(2.6, 3.4), m = V(s * 1.15, f, c * 1.15), e = V(s * rand(3, 3.8), rand(5.2, 6.4), c * rand(3, 3.8)), t = V(s * rand(5, 6.2), rand(6.6, 8), c * rand(5, 6.2)); arm(V(s * 0.45, -0.2, c * 0.45), m, 0.42, 0.3, bark[i % 3]); arm(m, e, 0.29, 0.17, bark[i % 3]); arm(e, t, 0.16, 0.06, bark[i % 3]); arm(m, V(s * 1.6, 7.4, c * 1.6), 0.2, 0.08, bark[(i + 1) % 3]);
    for (let q = 0; q < 5; q++) { const w = rand(1.3, 2.2) * k, o = mesh(new THREE.IcosahedronGeometry(w, 0), pick(green), t.x + rand(-2, 2), t.y + rand(-0.9, 1.4), t.z + rand(-2, 2), g); o.scale.y = 0.72; o.rotation.set(0, rand(0, 6), 0); } }
  for (let i = 0; i < 16; i++) { const a = rand(0, 6.3), d = Math.sqrt(Math.random()) * 4.6 * k, w = rand(1.8, 2.7) * k, o = mesh(new THREE.IcosahedronGeometry(w, 0), pick(green), x + Math.sin(a) * d, y + (10 - d * 0.35) * k + rand(-1, 0.8), z + Math.cos(a) * d, g); o.scale.y = 0.75; o.rotation.set(0, rand(0, 6), 0); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const b = box(1.35, 0.1, 0.55, '#6d4a35', x + Math.sin(a) * 1.75, y + 0.5, z + Math.cos(a) * 1.75, g); b.rotation.y = a; box(1.2, 0.45, 0.12, '#4d3426', x + Math.sin(a) * 1.7, y + 0.23, z + Math.cos(a) * 1.7, g).rotation.y = a; box(1.05, 0.5, 0.08, '#6d4a35', x + Math.sin(a) * 1.42, y + 0.8, z + Math.cos(a) * 1.42, g).rotation.y = a; }
  MAP.walls.push({kind: 'trunk', points: [[x - 1.3, z], [x + 1.3, z]], box: [x - 1.3, z, x + 1.3, z]}, {kind: 'trunk', points: [[x, z - 1.3], [x, z + 1.3]], box: [x, z - 1.3, x, z + 1.3]});
}
const nearStairs = (x, z, r) => LAND.patches.some(p => { if (p.kind !== 'stairs') return false; const q = [p.a[0], p.a[1], p.b[1], p.b[0]]; return pip(q, x, z) || toLine([...q, q[0]], x, z) < r; });
function ribbon(L, w, color, up, parent) { // 每 1 公尺、橫向每 0.8 公尺都量一次高度
  const P = []; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b))); for (let k = 0; k < n; k++) P.push([a + (c - a) * k / n, b + (d - b) * k / n]); } P.push(L[L.length - 1]);
  const m = Math.max(1, Math.ceil(w / 0.8)), at = (i, j) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = (j / m - 0.5) * w, x = P[i][0] - (b[1] - a[1]) / l * o, z = P[i][1] + (b[0] - a[0]) / l * o; return [x, high(x, z) + up, z]; }, p = [];
  for (let i = 1; i < P.length; i++) for (let j = 1; j <= m; j++) { const a = at(i - 1, j - 1), b = at(i, j - 1), c = at(i, j), d = at(i - 1, j); p.push(...a, ...c, ...b, ...a, ...d, ...c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); const q = mesh(o, color, 0, 0, 0, parent); q.receiveShadow = true; q.castShadow = false;
}
function roadside(r) { // 沿路邊一整條的東西：擋土牆、樹林、護欄、緣石……
  const P = r.line, n = P.length, nor = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, L = P.map(([x, z]) => [x, z, high(x, z), 0]);
  const solid = kind => MAP.walls.push({kind, top: r.h, points: P.map(q => [...q, 1]), box: boxOf(P)}), g = tile(...P[n >> 1]), seg = f => { for (let i = 1; i < n; i++) { const [a, b] = P[i - 1], [c, d] = P[i]; f((a + c) / 2, (b + d) / 2, Math.atan2(c - a, d - b), Math.hypot(c - a, d - b), i); } };
  if (r.k === 'walk' && r.w > 1) ribbon(L, r.w, r.color, r.w < 2 ? 0.1 : 0.085, g);
  else if (r.k === 'paint' || r.k === 'walk') seg((x, z, rot, l) => strip(x, z, rot, l + (r.w > 1 ? 0.5 : 0.04), r.w, r.color, r.k === 'paint' ? 0.085 : 0.075));
  else if (r.k === 'curb') { loft(L, -0.13, 0, -0.13, 0.2, '#d9a02e', g); loft(L, 0.13, 0, 0.13, 0.2, '#d9a02e', g); loft(L, -0.13, 0.2, 0.13, 0.2, '#edb53c', g); seg((x, z, rot) => { box(0.28, 0.21, 0.05, '#8f7a4a', x, high(x, z) + 0.1, z, tile(x, z)).rotation.y = rot; }); }
  else if (r.k === 'cobble') { // 牆面往山側傾斜
    const p = [], uv = []; let u = 0; const at = i => { const [a, b] = nor(i), s = r.side * r.lean; return [[L[i][0], L[i][2] - 1, L[i][1]], [L[i][0] + a * s, L[i][2] + r.h, L[i][1] + b * s]]; };
    for (let i = 1; i < n; i++) { const [a, d] = at(i - 1), [b, c] = at(i), v = u + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 2.6, h = (r.h + 1) / 2.6; p.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(u, 0, v, 0, v, h, u, 0, v, h, u, h); u = v; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.computeVertexNormals(); mesh(o, cobble(r.tint)); loft(L, r.side * r.lean, r.h, r.side * (r.lean + 0.45), r.h, '#a8a294', g); solid('cobble');
  } else if (r.k === 'forest') for (let i = 0; i < n; i++) for (let k = 0; k < r.rows; k++) { // 山坡樹林，越後面越高
    const [a, b] = nor(i), o = r.side * (k * 2.6 + rand(-0.6, 0.8)), x = L[i][0] + a * o + rand(-0.7, 0.7), z = L[i][1] + b * o + rand(-0.7, 0.7); if (MAP.buildings.some(q => toLine(q.poly, x, z, true) < 3 || pip(q.poly, x, z)) || MAP.roads.some(d => d.drive && toLine(d.points, x, z) < d.width / 2 + 2.8) || nearStairs(x, z, 2.2)) continue;
    const s = rand(1.2, 1.9) * (0.85 + k * 0.2) * r.big, y = high(x, z) + r.lift + k * 0.9; blob(s, pick([...leafy, '#6a8a42', '#5b6b3a']), x, y + s * 0.35, z, 1.15); if (k && (i + k) % 4 === 0) { const h = rand(3.5, 6) * r.big; tube(0.1, 0.18, h, 5, '#6b5744', x, y + h / 2, z, tile(x, z)); for (let q = 0; q < 3; q++) blob(rand(1, 1.7) * r.big, pick(leafy), x + rand(-1.2, 1.2), y + h + rand(-0.6, 0.8), z + rand(-1.2, 1.2)); }
  } else if (r.k === 'hedge') { for (const [x, z, y] of L) for (let k = 0; k < 2; k++) blob(rand(0.8, 1.15), pick(leafy), x + rand(-0.4, 0.4), y + r.h * (k ? 0.75 : 0.3), z + rand(-0.4, 0.4)); solid('hedge'); }
  else if (r.k === 'rail') { for (const y of [0.45, 0.9]) { loft(L, -0.04, y, -0.04, y + 0.1, r.color, g); loft(L, 0.04, y, 0.04, y + 0.1, r.color, g); loft(L, -0.04, y + 0.1, 0.04, y + 0.1, r.color, g); } for (const [x, z, y] of L) box(0.12, 1.1, 0.12, r.color, x, y + 0.5, z, tile(x, z)); solid('rail'); }
  else if (r.k === 'log') { for (const y of [0.35, 0.7, 1.05]) { loft(L, -0.06, r.up + y, -0.06, r.up + y + 0.13, '#b7a68a', g); loft(L, 0.06, r.up + y, 0.06, r.up + y + 0.13, '#b7a68a', g); loft(L, -0.06, r.up + y + 0.13, 0.06, r.up + y + 0.13, '#cbbb9e', g); } for (const [x, z, y] of L) tube(0.09, 0.1, 1.6, 6, '#a8977b', x, y + r.up + 0.55, z, tile(x, z)); }
  else if (r.k === 'teal') { for (const o of [-0.14, 0.14]) loft(L, o, -0.8, o, r.h, '#5fc0ad', g); loft(L, -0.17, r.h, 0.17, r.h, '#7fd3c1', g); solid('teal'); }
  else if (r.k === 'posts') for (const [x, z, y] of L) { const t = tile(x, z); tube(0.05, 0.07, 0.8, 7, '#efa52c', x, y + 0.45, z, t); tube(0.12, 0.13, 0.06, 8, '#d98f22', x, y + 0.08, z, t); for (const h of [0.58, 0.74]) tube(0.064, 0.066, 0.07, 7, '#f7f4ea', x, y + h, z, t); }
  else if (r.k === 'canopy') { // 彎向馬路的鐵架，上面爬滿藤蔓
    const s = -r.side; L.forEach(([x, z, y], i) => { const [a, b] = nor(i), t = tile(x, z), q = o => [x + a * o * s, z + b * o * s]; if (i % 2 === 0) { tube(0.06, 0.07, 2.6, 6, '#c3c7c4', x, y + 1.3, z, t); for (const [o, h, w] of [[0.18, 2.85, 0.35], [0.62, 3.3, 0.95]]) { const c = q(o), m = tube(0.055, 0.055, 0.75, 6, '#c3c7c4', c[0], y + h, c[1], t); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a * s * Math.sin(w), Math.cos(w), b * s * Math.sin(w))); } }
      for (let k = 0; k < (r.bare ? 2 : 9); k++) { const o = r.bare ? rand(-0.9, -0.1) : rand(-0.5, 1.9), c = q(o), e = 1 - k % 3 / 4; blob(rand(0.42, 0.7), pick(['#5d8a3f', '#6f9a48', '#7dab4e', '#4a7a3b']), c[0] - b * rand(-1, 1), y + 3.05 + Math.min(1, Math.max(0, o)) * 0.55 + rand(-0.1, 0.15), c[1] + a * rand(-1, 1), 0.5); } for (let k = 0; k < 2; k++) { const c = q(rand(-1.6, -1.1)); blob(rand(0.5, 0.9), pick(leafy), c[0] + rand(-0.8, 0.8), y + rand(1.6, 3), c[1] + rand(-0.8, 0.8), 1.3); } });
    for (const h of [2, 2.7]) loft(L, 0, h, 0, h + 0.06, '#c3c7c4', g); if (r.bare) for (const [o, h] of [[0.35, 3.2], [0.95, 3.52]]) loft(L, -r.side * o, h, -r.side * o, h + 0.06, '#c3c7c4', g);
  } else if (r.k === 'chevron') L.forEach(([x, z, y], i) => { if (i % 2) return; const w = nor(i), k = Math.sign(w[0] * (MAP_MID[0] - x) + w[1] * (MAP_MID[1] - z)) || 1, rot = Math.atan2(w[0] * k, w[1] * k) + 0.5, m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.75), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(64, 80, c => { c.fillStyle = '#1d1d1f'; c.fillRect(0, 0, 64, 80); c.strokeStyle = '#f5a623'; c.lineWidth = 15; c.beginPath(); c.moveTo(48, 8); c.lineTo(18, 40); c.lineTo(48, 72); c.stroke(); })})); m.position.set(x, y + 1.7, z); m.rotation.y = rot; scene.add(m); tube(0.035, 0.035, 1.4, 5, '#9aa0a0', x, y + 0.9, z, tile(x, z)); });
  else if (r.k === 'wires') { // 電線桿與電線
    let last = null; for (let i = 6; i < n; i += 15) { const [x, z, y] = L[i], [a, b] = nor(i), t = tile(x, z), ends = [-0.8, 0, 0.8].map(o => [x + a * o, y + 9.3, z + b * o]); tube(0.13, 0.2, 10, 7, '#a9a59c', x, y + 4.9, z, t); const m = box(0.1, 0.12, 1.9, '#8b8780', x, y + 9.2, z, t); m.rotation.y = Math.atan2(a, b);
      if (last) ends.forEach((e, k) => { const s = last[k], W = Array.from({length: 7}, (_, j) => { const q = j / 6; return [s[0] + (e[0] - s[0]) * q, s[2] + (e[2] - s[2]) * q, s[1] + (e[1] - s[1]) * q - 1.1 * 4 * q * (1 - q), 0]; }); loft(W, 0, 0, 0, 0.035, '#3a3a3e', t); loft(W, -0.018, 0, 0.018, 0, '#3a3a3e', t); }); last = ends; }
  }
}
function archWall(spans, w, h, foot, spring) { // 開了拱洞的牆：spans 是每個拱的 [左, 右]
  const s = new THREE.Shape(); s.moveTo(0, -foot); for (const [a, b] of spans) { s.lineTo(a, -foot); s.lineTo(a, spring); s.absarc((a + b) / 2, spring, (b - a) / 2, Math.PI, 0, true); s.lineTo(b, -foot); } s.lineTo(w, -foot); s.lineTo(w, h); s.lineTo(0, h); s.closePath();
  return new THREE.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: false, curveSegments: 9});
}
{ const b = MAP.buildings.find(b => b.style === 'tunnel'), a = rad(b.angle), at = (f, s) => [b.x - Math.cos(a) * (b.w / 2 + f) - Math.sin(a) * s, b.z + Math.sin(a) * (b.w / 2 + f) - Math.cos(a) * s]; cover([at(-13, -4.3), at(16, -8), at(16, 8), at(-13, 4.3)], '#9b9489', 0.075); for (let i = 0; i < 13; i++) strip(...at(-8 + i * 1.8, 0), -a + Math.PI * 0 , i < 5 ? 8.6 : 12, 0.85, '#6b6866', 0.08);
  for (const [r, c] of [[13, 6], [19, 9]]) for (let i = 0; i < 16; i++) { const f = t => at(15 - Math.sin(t) * r * 0.75, c - Math.cos(t) * r * 0.9), p = f(i * 0.075 + 0.15), q = f(i * 0.075 + 0.225); strip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[0] - p[0], q[1] - p[1]), Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.05, 0.2, '#79c3d6', 0.085); } }
const RED = '#b3513f';
function blockLetter(t, c, x, G) { // 站在草地上的立體字母
  const bar = (w, h, a, b, r = 0) => { const m = box(w, h, 0.45, c, x + a, 0.2 + b, 0, G); m.rotation.z = r; };
  if (t === 'N') { bar(0.4, 2, -0.55, 1); bar(0.4, 2, 0.55, 1); bar(0.4, 2.1, 0, 1, 0.5); } else if (t === 'U') { bar(0.4, 1.7, -0.55, 1.15); bar(0.4, 1.7, 0.55, 1.15); bar(1.3, 0.42, 0, 0.21); } else if (t === 'Y') { bar(0.4, 1, 0, 0.5); bar(0.4, 1.25, -0.35, 1.45, 0.55); bar(0.4, 1.25, 0.35, 1.45, -0.55); } else { for (const y of [0.2, 1, 1.8]) bar(1.35, 0.4, 0, y); bar(0.4, 0.8, -0.48, 1.4); bar(0.4, 0.8, 0.48, 0.6); }
}
function pavilion(o, g) { // 白色圓亭與銅像
  const y = high(o.x, o.z), G = new THREE.Group(), w = '#efece4', bz = '#5b5a4c'; G.position.set(o.x, y, o.z); g.add(G);
  tube(8.3, 8.3, 1.5, 44, w, 0, 7.6, 0, G); tube(8.5, 8.5, 0.18, 44, '#dcd8ce', 0, 8.4, 0, G); tube(8.4, 8.4, 0.16, 44, '#cfcabf', 0, 6.85, 0, G); tube(5.6, 4.7, 1, 24, '#d9d3c6', 0, 6.3, 0, G);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.26; for (const [r, h, d] of [[5.2, 6.35, 1.5], [6.4, 6.6, 0.9]]) { const m = box(0.5, 0.55, d, '#cfc7b8', Math.sin(a) * r, h, Math.cos(a) * r, G); m.rotation.y = a; } }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.52, x = Math.sin(a) * 5, z = Math.cos(a) * 5; for (const k of [-0.42, 0.42]) box(0.62, 6, 0.8, w, x + Math.cos(a) * k, 3, z - Math.sin(a) * k, G).rotation.y = a; const X = o.x + x, Z = o.z + z; MAP.walls.push({kind: 'pier', points: [[X - 0.3, Z], [X + 0.3, Z]], box: [X - 0.3, Z, X + 0.3, Z]}); }
  box(2.2, 1.5, 2.2, '#8d877c', 0, 0.75, 0, G); box(2.5, 0.2, 2.5, '#a39d91', 0, 1.5, 0, G); // 台座與銅像
  box(1.1, 0.9, 0.9, bz, 0, 2.05, -0.2, G); box(0.95, 1.2, 0.6, bz, 0, 3, -0.3, G); for (const s of [-1, 1]) { box(0.34, 0.36, 1, bz, s * 0.27, 2.55, 0.3, G); box(0.32, 0.95, 0.34, bz, s * 0.27, 2.1, 0.72, G); box(0.26, 0.9, 0.3, bz, s * 0.6, 3.05, -0.15, G); } ball(0.36, bz, 0, 3.95, -0.25, G); MAP.walls.push({kind: 'pier', points: [[o.x - 1, o.z], [o.x + 1, o.z]], box: [o.x - 1, o.z, o.x + 1, o.z]});
}
function goldWord(G, t, w, h, px, x, y, z, c = '#e0b565') { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(1024, Math.round(1024 * h / w), g => { g.fillStyle = c; g.font = `900 ${px}px "Noto Sans TC","PingFang TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 512 * h / w, 1000); })})); m.position.set(x, y, z); G.add(m); return m; }
function frontOf(b, g) { const [[ax, az], [bx, bz]] = b.front, G = new THREE.Group(); G.position.set((ax + bx) / 2 - b.x, 0, (az + bz) / 2 - b.z); G.rotation.y = Math.atan2(-(bz - az), bx - ax); g.add(G); return [G, Math.hypot(bx - ax, bz - az), (w, h, d, c, x, y, z) => box(w, h, d, c, x, y, z, G), (x, z, r = 0.3) => { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position), a = v.x + b.x, c = v.z + b.z; MAP.walls.push({kind: 'pier', points: [[a - r, c], [a + r, c]], box: [a - r, c, a + r, c]}); }]; }
function libraryFront(b, g) { // 圖資大樓：三排窗、磚柱、上面有三個拱的屋頂
  const [G, W, X, pier] = frontOf(b, g), D = 74, br = '#ab4f3b', dk = '#8f3f2f', gl = '#33454f'; X(W + 0.2, 30.4, 5.2, br, 0, 22.6, -2.5); X(W, 0.12, 5, '#cfcac0', 0, 7.35, -2.5); for (let i = 0; i < 9; i++) X(W, 0.03, 0.05, '#a9a59c', 0, 7.27, -0.5 - i * 0.5);
  for (const x of [-W / 2 + 1.1, -6.3, 6.3, W / 2 - 1.1]) { tube(0.85, 0.95, 33, 16, '#bf5f4b', x, 16.5, 0.5, G); pier(x, 0.5); }
  for (let f = 0; f < 8; f++) for (const x of [-12, 0, 12]) { const y = 10.6 + f * 3.02; X(9.4, 3, 0.7, f % 2 ? '#b25542' : '#ad513e', x, y - 0.4, 0.2); for (let k = 0; k < 6; k++) { const a = x + (k - 2.5) * 1.5; X(1.15, 1.35, 0.1, '#6e3226', a, y, 0.53); X(1, 1.1, 0.1, gl, a, y - 0.08, 0.57); X(0.05, 1.1, 0.05, '#1c2024', a, y - 0.08, 0.64); X(1.15, 0.22, 0.08, dk, a, y - 1.05, 0.55); } for (const h of [-1.4, -1.7]) X(9.4, 0.03, 0.05, '#e6b9a5', x, y + h, 0.55); }
  goldWord(G, 'Library and Information Building', 8.6, 0.7, 66, 0, 8.25, 0.62, '#efd48a');
  X(W - 0.4, 7.4, 0.16, '#a64c39', 0, 3.7, -4.6); X(8.6, 6, 0.2, '#1f2428', 0, 3.6, -4.55); for (let i = -5; i <= 5; i++) X(0.08, 6, 0.1, '#7d858a', i * 0.86, 3.6, -4.4); for (const y of [2.9, 4.9]) X(8.6, 0.1, 0.1, '#7d858a', 0, y, -4.4); X(8.6, 0.22, 0.06, '#c9b48a', 0, 1.5, -4.36); for (const s of [-1, 1]) { X(1.3, 7.2, 0.4, '#b85a44', s * 5, 3.7, -4.5); for (const y of [2.2, 5.5]) for (let k = 0; k < 7; k++) { X(1.1, 1.4, 0.14, '#6e3226', s * (7 + k * 1.6), y, -4.5); X(0.95, 1.15, 0.14, y < 3 ? '#8fa9ad' : gl, s * (7 + k * 1.6), y, -4.45); } } // 內縮的一、二樓
  for (const x of [-7.6, -5.2, 5.2, 7.6]) X(0.55, 0.9, 3.4, '#9d978b', x, 0.35, 4.2);
  for (const [w, y, h] of [[W + 1.6, 32.9, 0.8], [W + 3, 36, 5.6]]) X(w, h, D + (w - W), br, 0, y, -D / 2); X(W + 3.4, 0.4, D + 3.4, '#c98a72', 0, 38.9, -D / 2); X(W + 3.1, 0.25, D + 3.1, '#c98a72', 0, 33.4, -D / 2);
  const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(5, 0); s.lineTo(5, 1); s.quadraticCurveTo(0, 2.7, -5, 1); s.closePath(); for (const x of [-11.6, 0, 11.6]) { mesh(new THREE.ShapeGeometry(s, 8), '#5e2a20', x, 34, 1.56, G).scale.set(1.05, 1.08, 1); mesh(new THREE.ShapeGeometry(s, 8), '#2f2523', x, 34.1, 1.6, G); }
  goldWord(G, '圖　書　資　訊　大　樓', 18, 1.4, 64, 0, 37.6, 1.58);
}
function gymFront(b, g) { // 體育館西面：高門廊、兩側矮門廊、水泥柱
  const [G, W, X, pier] = frontOf(b, g), con = '#d3cbb9', br = '#b0583f', dk = '#26282c', base = '#7a2a2a'; X(31, 17, 46, br, 0, 8.5, -24); X(31.4, 0.3, 46.4, con, 0, 17.05, -24); X(36, 12.6, 40, br, 0, 6.3, -24.6); X(36.3, 0.25, 40.3, con, 0, 12.7, -24.6);
  X(26, 6.2, 0.3, '#3a2a28', 0, 3.1, 0.12); for (const s of [-1, 1]) { // 兩側
    for (const x of [9.2, 11.6]) { X(2.2, 1.9, 0.2, dk, s * x, 4.6, 0.35); for (const k of [-0.6, 0, 0.6]) X(0.06, 1.9, 0.06, '#8d9094', s * x + k, 4.6, 0.5); } X(6.6, 0.4, 1.8, con, s * 10.2, 3.3, 0.95); X(7.4, 0.8, 3.6, con, s * 10.2, 6.1, 1.7); X(7, 0.25, 3.3, '#efe9da', s * 10.2, 5.6, 1.6);
    for (const x of [9, 13]) { tube(0.42, 0.42, 5.8, 12, con, s * x, 2.9, 2.9, G); tube(0.45, 0.45, 0.4, 12, base, s * x, 0.2, 2.9, G); pier(s * x, 2.9, 0.1); }
    for (let i = 0; i < 3; i++) { X(0.9, 0.75, 0.6, '#e9e6de', s * 14.4, 1.4 + i * 1, 0.6); mesh(new THREE.CircleGeometry(0.26, 12), '#6d747a', s * 14.4, 1.4 + i, 0.92, G); } X(3.6, 0.35, 0.4, '#eee9dc', s * 11, 0.45, 3.6); }
  X(16.4, 1, 7.4, con, 0, 8.4, 3.6); X(16, 1.5, 7, br, 0, 9.55, 3.4); X(16.4, 0.25, 7.4, con, 0, 10.35, 3.4); X(15.4, 0.2, 6.8, '#efe9da', 0, 7.85, 3.5); for (let i = -3; i <= 3; i++) X(0.16, 0.35, 6.8, con, i * 2.1, 7.7, 3.5); for (let i = 0; i < 4; i++) X(15.4, 0.35, 0.16, con, 0, 7.7, 1 + i * 1.7); // 井字天花板
  for (const x of [-7.2, -2.7, 2.7, 7.2]) { tube(0.55, 0.55, 7.7, 14, con, x, 3.85, 6.3, G); tube(0.58, 0.58, 0.5, 14, base, x, 0.25, 6.3, G); X(0.9, 0.7, 1.4, con, x, 7.7, 6.3); pier(x, 6.3); } for (const x of [-4.4, 4.4]) { tube(0.42, 0.42, 7.7, 12, con, x, 3.85, 1.2, G); tube(0.45, 0.45, 0.4, 12, base, x, 0.2, 1.2, G); pier(x, 1.2, 0.1); }
  X(8, 2.6, 0.2, '#111417', 0, 1.35, 0.35); for (let i = -3; i <= 3; i++) X(0.1, 2.6, 0.1, '#7d858a', i * 1.2, 1.35, 0.5); X(8, 1.4, 0.2, '#17191c', 0, 4.3, 0.35); for (const [x, c] of [[-5.7, '#4b9fae'], [5.5, '#e9c53c'], [7.4, '#3f7fbe']]) { X(1.6, 2.4, 0.1, c, x, 1.5, 0.4); X(1.2, 0.3, 0.05, '#fff6e6', x, 2.2, 0.47); }
  goldWord(G, 'Gymnasium', 4.6, 0.8, 150, 0, 9.55, 6.93, '#ead9a6'); goldWord(G, '體　　　育　　　館', 13, 1.7, 88, 0, 14.9, -0.9, '#ead08a');
  for (const [x, z] of [[-6.6, 12.4], [0, 12.8], [8.6, 12.6]]) { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position), y = high(v.x + b.x, v.z + b.z) - b.base; mesh(new THREE.ConeGeometry(0.2, 0.75, 9), '#ec5a2a', x, y + 0.42, z, G); tube(0.12, 0.15, 0.14, 9, '#f7f4ea', x, y + 0.42, z, G); X(0.42, 0.06, 0.42, '#ec5a2a', x, y + 0.04, z); }
}
function cafeFront(b, g) { // 路易莎咖啡：米色灰泥牆、木窗、灰瓦斜屋頂，前面有玻璃小屋
  const [G, , X] = frontOf(b, g), wall = '#e2dcc3', wood = '#a56c38', gl = '#3f4a4c', tile = '#6e6a66', eave = '#ede7d4';
  const win = (x, y, z, r, w, h) => { const W = new THREE.Group(); W.position.set(x, y, z); W.rotation.y = r; g.add(W); box(w + 0.24, h + 0.24, 0.1, wood, 0, 0, 0.03, W); box(w, h, 0.1, gl, 0, 0, 0.07, W); for (let i = 1; i < Math.round(w / 0.75); i++) box(0.09, h, 0.06, wood, -w / 2 + i * w / Math.round(w / 0.75), 0, 0.12, W); for (const k of [-0.17, 0.17]) box(w, 0.06, 0.06, wood, 0, k * h, 0.12, W); };
  const P = b.poly, porch = q => q[0] > 1; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 5 || porch(p) || porch(q)) continue; let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; if (pip(P, (p[0] + q[0]) / 2 + nx * 0.4, (p[1] + q[1]) / 2 + nz * 0.4)) { nx = -nx; nz = -nz; } const n = Math.floor(l / 3.4); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * t + nx * 0.02 - b.x, z = p[1] + (q[1] - p[1]) * t + nz * 0.02 - b.z, r = Math.atan2(nx, nz); win(x, 1.9, z, r, 2.1, 1.7); win(x, 5.4, z, r, 2.7, 1.3); } }
  for (let k = 0; k < 4; k++) win(0.05 - b.x, 5.6, 116.6 + k * 3.2 - b.z, Math.PI / 2, 2.8, 1.2);
  const hip = (x0, x1, z0, z1, y, h) => { const o = 1, a = x0 - o - b.x, c = x1 + o - b.x, d = z0 - o - b.z, e = z1 + o - b.z, along_ = c - a > e - d, s = Math.min(c - a, e - d) / 2, r0 = along_ ? [a + s, y + h, (d + e) / 2] : [(a + c) / 2, y + h, d + s], r1 = along_ ? [c - s, y + h, (d + e) / 2] : [(a + c) / 2, y + h, e - s], A = [a, y, d], B = [c, y, d], C = [c, y, e], D = [a, y, e], q = along_ ? [A, r0, r1, A, r1, B, B, r1, C, C, r1, r0, C, r0, D, D, r0, A] : [A, r0, B, B, r0, r1, B, r1, C, C, r1, D, D, r1, r0, D, r0, A], m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); m.computeVertexNormals(); mesh(m, tile, 0, 0, 0, g); box(c - a, 0.18, e - d, '#8a5a34', (a + c) / 2, y - 0.08, (d + e) / 2, g); };
  hip(-20.7, 0, 98.9, 108, 7.1, 2.4); hip(-21.6, -0.3, 130.2, 138, 7.1, 2.4); hip(-9.5, 0, 98.9, 138, 7.15, 2.7);
  X(13.4, 4.5, 8.2, wall, -3, 2.25, 4); X(13.8, 0.3, 8.6, eave, -3, 4.6, 4); X(2.6, 2.6, 0.1, gl, 0.6, 1.4, 8.12); for (const k of [-1.3, -0.45, 0.45, 1.3]) X(0.12, 2.6, 0.14, wood, 0.6 + k, 1.4, 8.16); X(2.8, 0.14, 0.14, wood, 0.6, 2.75, 8.16); X(3.6, 0.18, 1.4, '#c2bcb0', 0.6, 0.05, 8.8);
  goldWord(G, '路易莎咖啡', 5.2, 1, 180, -5.6, 1.5, 8.14, '#fbf8ee'); // 只寫店名，不用商標
  X(7.6, 3.6, 5.6, wall, -16, 1.8, 6.4); X(9.2, 0.32, 7.6, eave, -16, 3.75, 6.6); X(6.4, 3, 0.12, gl, -16, 1.6, 9.22); for (let i = 0; i <= 6; i++) X(0.13, 3, 0.16, wood, -19.2 + i * 6.4 / 6, 1.6, 9.28); for (const y of [0.15, 1.2, 2.1, 2.55, 3.1]) X(6.5, 0.12, 0.16, wood, -16, y, 9.28); for (let i = 0; i < 12; i++) X(0.12, 0.9, 0.1, '#efe6d0', -18.9 + i * 0.53, 0.65, 9.3); // 玻璃小屋
  for (const x of [8.5, 11.5]) { X(0.9, 1.7, 0.9, '#cfc7b2', x, 0.8, 10); X(1.1, 0.16, 1.1, '#a39a8d', x, 1.7, 10); } for (let i = 0; i < 7; i++) X(0.05, 1.2, 0.05, '#2b2b2e', 9.1 + i * 0.3, 0.7, 10);
  const R = [[-19.6, 3.8], [-19.6, 9], [-12.4, 9], [-12.4, 3.8]].map(([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position); return [v.x + b.x, v.z + b.z, 3.6]; }); MAP.walls.push({kind: 'kiosk', points: [...R, R[0], R[2], R[1], R[3]], box: boxOf(R)});
}
function tunnelFront(b, g) { // 隧道口：米白色拱門、拱心石、往裡面延伸的隧道
  const G = new THREE.Group(), w = '#e6dfce', w2 = '#d3c9b4', R = 4.5; G.rotation.y = -Math.PI / 2; G.position.set(-b.w / 2, 0, 0); g.add(G); const X = (a, h, d, c, x, y, z) => box(a, h, d, c, x, y, z, G);
  const s = new THREE.Shape(); s.moveTo(-11, -1.5); s.lineTo(-R, -1.5); s.lineTo(-R, 1.2); s.absarc(0, 1.2, R, Math.PI, 0, true); s.lineTo(R, -1.5); s.lineTo(11, -1.5); s.lineTo(11, 9.2); s.lineTo(-11, 9.2); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, {depth: 0.8, bevelEnabled: false, curveSegments: 20}), w, 0, 0, -0.8, G);
  for (const [y, h, d] of [[7.1, 0.45, 0.5], [9.3, 0.5, 0.7]]) X(22.4, h, d, w2, 0, y, 0.15); for (const x of [-7.4, 7.4]) X(1.4, 7, 0.35, w2, x, 3.4, 0.12); X(4.6, 1.1, 0.12, '#2d3b36', 0, 8.2, 0.08); goldWord(G, '道　隧　灣　子　西', 4.4, 0.95, 150, 0, 8.2, 0.16, '#d79a4a');
  for (let i = 0; i < 17; i++) { if (i === 8) continue; const a = (i + 0.5) / 17 * Math.PI, m = X(0.75, 1, 0.22, '#efe9da', Math.cos(a) * (R + 0.62), 1.2 + Math.sin(a) * (R + 0.62), 0.08); m.rotation.z = a - Math.PI / 2; } const key = X(1, 1.5, 0.6, '#efe9da', 0, R + 2, 0.2); key.rotation.z = 0; ball(0.3, w2, 0, R + 1.9, 0.6, G);
  const ring = new THREE.TorusGeometry(R + 1.35, 0.13, 5, 30, Math.PI); mesh(ring, w2, 0, 1.2, 0.05, G);
  const n = 20, L = 13, p = []; for (let i = -1; i <= n; i++) { const q = k => k < 0 ? [-R, -1.5] : k > n ? [R, -1.5] : [-Math.cos(k / n * Math.PI) * R, 1.2 + Math.sin(k / n * Math.PI) * R], [a, c] = q(i), [d, e] = q(i + 1); for (let j = 0; j < 4; j++) { const z0 = -0.6 - j * L / 4, z1 = z0 - L / 4; p.push([a, c, z0, a, c, z1, d, e, z1, a, c, z0, d, e, z1, d, e, z0].concat([j])); } }
  ['#cfc6b2', '#8d8678', '#524d46', '#2a2724'].forEach((c, j) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p.filter(q => q[18] === j).flatMap(q => q.slice(0, 18)), 3)); o.computeVertexNormals(); mesh(o, new THREE.MeshLambertMaterial({color: c, side: THREE.DoubleSide, flatShading: true}), 0, 0, 0, G); });
  mesh(new THREE.PlaneGeometry(2 * R, 8), new THREE.MeshBasicMaterial({color: '#0d0b0c'}), 0, 2.6, -L - 0.5, G); for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.17 / (1 + i * 0.35), 6, 5), new THREE.MeshBasicMaterial({color: '#ffe3a0'}), 0.1 * i, i < 4 ? 5.4 : 5.2 - (i - 3) * 0.55, i < 4 ? -2 - i * 3 : -L - 0.35, G); mesh(new THREE.PlaneGeometry(0.5, 0.8), new THREE.MeshBasicMaterial({color: '#cfe3e6'}), 1.1, 1.3, -L - 0.4, G);
  for (const x of [-R + 0.5, R - 0.5]) X(0.9, 0.7, L, '#a29c92', x, 0.2, -L / 2 - 0.4); X(1.7, 2, 0.9, '#d9cfb5', -3.5, 1, 0.9); for (let i = 0; i < 9; i++) X(3, 0.13, 0.1, '#b89b78', -6, 0.2 + i * 0.2, 1.7); X(1.5, 0.9, 0.06, '#f4f2ea', -7, 1.4, 1.8);
  const poster = (x, z, r, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.8), new THREE.MeshLambertMaterial({side: THREE.DoubleSide, map: canvasTex(128, 190, f)})); m.position.set(x, 1.45, z); m.rotation.set(-0.1, r, 0, 'YXZ'); G.add(m); };
  poster(-8.6, 3, 0.15, c => { c.fillStyle = '#f6f3ea'; c.fillRect(0, 0, 128, 190); for (const [a, x, y, w2, h] of [['#f2a93b', 26, 70, 78, 60], ['#2f7fae', 14, 116, 100, 38], ['#d8452f', 46, 86, 40, 34], ['#7fb35a', 14, 22, 24, 30]]) { c.fillStyle = a; c.fillRect(x, y, w2, h); } }); poster(6.2, 2, -0.12, c => { c.fillStyle = '#f8f7f2'; c.fillRect(0, 0, 128, 190); c.fillStyle = '#9a9a9a'; for (let i = 0; i < 16; i++) c.fillRect(i % 2 ? 70 : 12, 24 + (i >> 1) * 17, 44, 4); c.fillStyle = '#d8452f'; c.fillRect(50, 10, 28, 6); });
  X(14.5, 0.6, 1.4, '#6d5f56', 12.5, 0.2, 2.4).rotation.y = -0.6; for (const s of [-1, 1]) X(0.5, 5.4, 0.4, '#eadfca', s * 9.4, 8.3, 3.2).rotation.z = s * 0.7; X(0.8, 0.5, 0.3, '#6d747a', 0, 9.8, 0.4);
  for (let i = 0; i < 70; i++) { const x = rand(-12, 12), z = rand(-13, -0.8), y = 9.6 - z * 0.35; if (i % 3) ball(rand(1, 1.9), pick([...leafy, '#5b6b3a']), x, y + rand(-0.4, 1), z, G); else { const h = rand(5, 9); tube(0.06, 0.13, h, 5, '#a8765a', x, y + h / 2 - 1, z, G).rotation.z = rand(-0.12, 0.12); ball(rand(1.1, 1.8), pick(leafy), x, y + h - 1, z, G); } }
  X(22, 0.6, 14, '#5f7a3e', 0, 9.2, -7.6);  for (const x of [-10.9, 10.9]) X(0.3, 10.4, 14, w2, x, 4.2, -7.6);
}
function litGate(o, g) { // 文學院：拱廊、階梯兩側和左翼的拱
  const at = (a, k) => [o.o[0] + o.u[0] * a + o.n[0] * k, o.o[1] + o.u[1] * a + o.n[1] * k], rot = Math.atan2(o.n[0], o.n[1]), Y = land(...at(48, -14)), W = o.a1 - o.a0, G = new THREE.Group(), c0 = at(o.a0, 0); G.position.set(c0[0], Y, c0[1]); G.rotation.y = rot; g.add(G);
  const block = (a, k) => { const q = at(a, k); MAP.walls.push({kind: 'pier', points: [[q[0] - 0.05, q[1]], [q[0] + 0.05, q[1]]], box: [q[0] - 0.05, q[1], q[0] + 0.05, q[1]]}); };
  const sp = [[0.9, 5.2], [6.1, 11.9], [12.8, 17.1]]; for (const z of [-0.7, -5.4]) mesh(archWall(sp, W, z > -1 ? 10.2 : 9.2, 5, 3.4), z > -1 ? RED : '#e3d3b4', 0, 0, z, G); box(W, 0.3, 5.4, '#ded6c8', W / 2, 9, -2.8, G); box(W, 0.35, 0.8, '#c9b9a4', W / 2, 10.3, -0.4, G);
  for (let i = 0; i < 5; i++) { box(W / 5 - 1, 0.12, 0.72, '#efe6d6', W / 10 + i * W / 5, 9.75, -0.41, G); const d = box(0.55, 0.55, 0.08, '#8f8a80', 0.2 + i * (W - 0.4) / 4, 7.4, -0.08, G); d.rotation.z = Math.PI / 4; }
  for (const x of [0.45, 5.65, 12.35, W - 0.45]) for (const k of [-0.4, -5.1]) block(o.a0 + x, k);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshBasicMaterial({map: canvasTex(384, 132, c => { c.fillStyle = '#4c5553'; c.fillRect(0, 0, 384, 132); c.fillStyle = '#f1e9d8'; c.font = '900 92px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('文學院', 192, 72); })})); sg.position.set(9, 8, 0.02); G.add(sg);
  // 左翼的一排拱
  const n = 6, w = 36, gw = new THREE.Group(), c1 = at(2.6, 2.4); gw.position.set(c1[0], Y, c1[1]); gw.rotation.y = rot; g.add(gw); mesh(archWall(Array.from({length: n}, (_, i) => [i * w / n + 0.6, (i + 1) * w / n - 0.6]), w, 4.6, 7, 0.9), RED, 0, 0, -0.6, gw); box(w, 0.3, 2.5, '#c9b9a4', w / 2, 4.7, -1.2, gw); for (let i = 0; i <= n; i++) block(2.6 + i * w / n, 2.1);
  // 階梯兩側的清水模牆與不鏽鋼扶手
  const line = (a, off) => Array.from({length: 13}, (_, i) => { const k = 10.4 - i * (a > 50 ? 0.82 : 0.82), q = at(a, k), r = at(a + off, Math.min(9.9, k)); return [q[0], q[1], high(...r), 0]; });
  for (const [a, off] of [[40.1, 0.6], [56.8, -0.6]]) { const L = line(a, off); for (const e of [-0.2, 0.2]) loft(L, e, -5, e, 0.55, '#a29c92', g); loft(L, -0.2, 0.55, 0.2, 0.55, '#c4beb3', g); for (const h of [0.85, 1.15, 1.45]) loft(L, 0, h, 0, h + 0.05, '#dfe3e4', g); L.forEach((q, i) => i % 2 || tube(0.03, 0.03, 1, 5, '#dfe3e4', q[0], q[2] + 1, q[1], g)); MAP.walls.push({kind: 'cheek', points: L.map(q => [q[0], q[1]]), box: boxOf(L)}); }
  for (const a of [45.7, 51.1]) { const L = line(a, 0); for (const h of [0.55, 0.95]) { loft(L, -0.025, h, 0.025, h, '#eef1f1', g); loft(L, 0, h - 0.05, 0, h, '#dfe3e4', g); } L.forEach((q, i) => i % 3 || tube(0.03, 0.03, 0.95, 5, '#dfe3e4', q[0], q[2] + 0.47, q[1], g)); }
}
const MAP_MID = [206, 40]; // 大彎道的內側
for (const sc of MAP.scenes) {
  const g = new THREE.Group(); scene.add(g);
  for (const p of sc.planters) { // 紅磚花台：牆頂水平，裡面填土
    const top = Math.max(...p.line.map(q => high(...q))) * 0.4 + Math.min(...p.line.map(q => high(...q))) * 0.6 + p.height, dense = []; p.line.forEach((q, i) => { const n = p.line[i + 1]; if (!n) return dense.push(q); for (let k = 0; k < 4; k++) dense.push([q[0] + (n[0] - q[0]) * k / 4, q[1] + (n[1] - q[1]) * k / 4]); });
    const flat = !p.follow && (!p.hedge || p.line.length > 2), L = dense.map(([x, z]) => { const y = high(x, z); return [x, z, y, flat ? Math.max(0.5, top - y) : p.height]; }); loft(L, -0.18, -1.5, -0.18, 'top', BRICK, g); loft(L, 0.18, -1.5, 0.18, 'top', BRICK, g); loft(L, -0.24, 'top', 0.24, 'top', CAP, g);
    MAP.walls.push({kind: 'brick', points: p.line.map(q => [...q, 1]), box: boxOf(p.line)});
    if (p.soil) plate(p.soil, '#6d7f43', top - 0.25, g);
    if (p.hedge) for (const [x, z, y, h] of L) for (let k = 0; k < 2; k++) ball(rand(0.35, 0.6), pick([...leafy, '#7f9a4a']), x + rand(-0.2, 0.9) * (x > 30 ? 1 : 0.5), y + h + 0.12, z + rand(-0.5, 0.5), g);
    if (p.soil) { sc.soil = top - 0.25; for (const [x, z] of dense) for (let k = 0; k < 2; k++) ball(rand(0.4, 0.7), pick(leafy), x + rand(0.4, 1.3), top + 0.1, z - rand(0.3, 1.2), g); }
  }
  for (const p of sc.paves ?? []) cover(p, '#a8a39a', 0.05);
  for (const r of sc.runs ?? []) roadside(r);
  for (const r of sc.rails ?? []) { // 護欄
    const L = r.map(([x, z]) => [x, z, LAND.patches.find(p => p.kind === 'plate').y, 0]); for (const y of [0.45, 0.85]) loft(L, 0, y, 0, y + 0.14, '#e9ecea', g); loft(L, 0, 0, 0, 0.2, '#8d9a94', g); L.forEach(q => tube(0.05, 0.05, 1, 5, '#c9ccc8', q[0], q[2] + 0.5, q[1], g)); MAP.walls.push({kind: 'rail', points: r.map(q => [...q, 1]), box: boxOf(r)});
  }
  for (const o of sc.props) {
    if (o.type === 'gate') { litGate(o, g); continue; }
    if (o.type === 'bikes') { // 公共自行車站
      const gap = o.plain ? 0.62 : 1.15, n = Math.floor((o.z1 - o.z0) / gap), pave = '#dfe3e4'; for (let i = 0; i < n; i++) { const z = o.z0 + i * gap, y = high(o.x, z), G = new THREE.Group(); G.position.set(o.x, y, z); g.add(G); const fr = o.plain ? pick(['#2f5fa8', '#b8323a', '#2c2f33', '#3f8f5a', '#d8d6cf', '#7a4a9a', '#e0a02e']) : '#eceff0'; if (o.plain) { if (i % 9 === 7) continue; G.rotation.z = 0; G.rotation.y = rand(-0.12, 0.12); } else { box(0.7, 0.06, 0.45, pave, 0.55, 0.04, 0, G); box(0.12, 0.95, 0.22, '#eceff0', 0.62, 0.5, 0, G); box(0.13, 0.4, 0.23, '#f0a03a', 0.62, 0.4, 0, G); if (i % 7 > 4) continue; }
        for (const k of [0.3, -0.75]) { const m = mesh(new THREE.TorusGeometry(0.32, 0.035, 5, 14), '#26262a', k, 0.36, 0.12, G); } const bar = (w, h, c, x, yy, r = 0) => { const m = box(w, h, 0.07, c, x, yy, 0.12, G); m.rotation.z = r; }; bar(0.85, 0.07, fr, -0.2, 0.5, -0.12); bar(0.07, 0.75, fr, -0.5, 0.65, 0.12); bar(0.07, 0.8, fr, 0.2, 0.72, 0.18); bar(0.3, 0.08, '#26262a', -0.55, 1.02); box(0.06, 0.05, 0.6, '#26262a', 0.14, 1.12, 0.12, G); box(0.34, 0.28, 0.4, '#54585c', 0.36, 0.95, 0.12, G); if (!o.plain) bar(0.5, 0.3, '#f4bb35', -0.78, 0.66); }
      const L = [[o.x + 1.6, o.z0 - 1], [o.x + 1.6, o.z1]].map(([x, z]) => [x, z, high(x, z), 0]), M = Array.from({length: 9}, (_, i) => { const x = o.x + 1.6, z = o.z0 - 1 + (o.z1 - o.z0 + 1) * i / 8; return [x, z, high(x, z), 0]; }); for (const e of [-0.15, 0.15]) loft(M, e, -0.6, e, 0.3, '#a29c92', g); loft(M, -0.15, 0.3, 0.15, 0.3, '#c4beb3', g); MAP.walls.push({kind: 'bikes', points: [[o.x + 0.2, o.z0], [o.x + 0.2, o.z1]], box: [o.x + 0.2, o.z0, o.x + 0.2, o.z1]}); continue; }
    if (o.type === 'bed') { const y = high(o.x, o.z); box(3, 0.4, 2, '#b3ada2', o.x, y + 0.05, o.z, g); for (const k of [-0.8, 0, 0.8]) { const m = ball(0.75, pick(leafy), o.x + k, y + 0.6, o.z, g); m.scale.y = 0.75; } MAP.walls.push({kind: 'bed', points: [[o.x - 1, o.z], [o.x + 1, o.z]], box: [o.x - 1, o.z, o.x + 1, o.z]}); continue; }
    if (o.type === 'ubars') { const y = high(o.x, o.z); for (const k of [-1.1, 1.1]) tube(0.05, 0.05, 1, 7, '#f0b51f', o.x + k, y + 0.5, o.z, g); const m = tube(0.05, 0.05, 2.3, 7, '#f0b51f', o.x, y + 1, o.z, g); m.rotation.z = Math.PI / 2; MAP.walls.push({kind: 'bar', top: 1, points: [[o.x - 1.1, o.z], [o.x + 1.1, o.z]], box: [o.x - 1.1, o.z, o.x + 1.1, o.z]}); continue; }
    if (o.type === 'hlane') { // H棟前的車道：地上的字、停止線、車位旁的柏油
      const word = (t, x, z, w, h, r) => { const n = t.length; [...t].forEach((k, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(128, 128, c => { c.fillStyle = '#eceae2'; c.font = '900 118px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 64, 68); })})), O = new THREE.Group(), s = (i - (n - 1) / 2) * h; seat(O, x + Math.sin(r) * s, z + Math.cos(r) * s, r, 0.1); m.rotation.x = -Math.PI / 2; O.add(m); scene.add(O); }); };
      { const r = MAP.roads.find(r => r.double && r.points.some(p => Math.hypot(p[0] - 289.7, p[1] - 67.9) < 0.5)), k = r.points.findIndex(p => Math.hypot(p[0] - 289.7, p[1] - 67.9) < 0.5), at_ = r.points.reduce((o, p, i) => (o.push(i ? o[i - 1] + Math.hypot(p[0] - r.points[i - 1][0], p[1] - r.points[i - 1][1]) : 0), o), []), s0 = (r.at ??= at_)[k]; [...'翠亨道'].forEach((t, i) => { const q = along(r, s0 - 0.4 - i * 2), n = [-Math.cos(q.rot), Math.sin(q.rot)], e = n[1] > 0 ? 1 : -1; word(t, q.x + n[0] * 1.6 * e, q.z + n[1] * 1.6 * e, 1.9, 1.7, q.rot); }); { const q = along(r, s0 + 2.3), n = [-Math.cos(q.rot), Math.sin(q.rot)], e = n[1] > 0 ? 1 : -1; strip(q.x + n[0] * 1.55 * e, q.z + n[1] * 1.55 * e, q.rot, 0.35, 2.7, '#f1efe6', 0.09); } } word('慢', 304.3, 86, 1.7, 2.2, Math.PI); strip(304.4, 79.4, 0, 0.35, 3, '#f1efe6', 0.09); strip(299.7, 92, 0, 26, 0.12, '#f1efe6', 0.088);
      for (const [x, z] of [[299, 74.6], [309, 75.6]]) { const y = high(x, z); tube(0.17, 0.2, 1.1, 8, '#efa52c', x, y + 0.5, z, g); tube(0.06, 0.07, 4.6, 7, '#5a6570', x, y + 2.8, z, g); box(0.9, 0.12, 0.28, '#dfe3e4', x - 0.35, y + 5.1, z, g); }
      { const y = high(307.6, 82); tube(0.14, 0.16, 0.8, 8, '#c22a2a', 307.6, y + 0.4, 82, g); ball(0.17, '#c22a2a', 307.6, y + 0.86, 82, g); }
      for (let i = 0; i < 5; i++) { const z = 86 + i * 5, y = high(307.2, z); box(0.35, 0.75, 0.95, '#dcdad2', 307.25, y + 0.5, z, g); tube(0.27, 0.27, 0.03, 12, '#8b8d8f', 307.06, y + 0.5, z, g).rotation.z = Math.PI / 2; } continue; }
    if (o.type === 'eehall') { // 電資一樓：鏤空磚牆、公布欄、大廳開口、無障礙坡道
      const y = high(o.x - 0.8, o.z - 2), X = (w, h, d, c, z, v, dx = 0) => box(d, h, w, c, o.x - 0.12 - dx, y + v, z, g), br = '#a9523a'; X(9.4, 6.2, 0.14, br, 137, 2.9); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { X(2.7, 1.5, 0.1, '#6d2f20', 133.9 + k * 3, 1.6 + r * 1.9 + 0.6, 0.06); for (let i = 0; i < 6; i++) X(0.08, 1.5, 0.06, '#c98a68', 132.8 + k * 3 + i * 0.44, 1.6 + r * 1.9 + 0.6, 0.12); for (let i = 0; i < 4; i++) X(2.7, 0.08, 0.06, '#c98a68', 133.9 + k * 3, 1.7 + r * 1.9 + i * 0.36, 0.12); } X(9.4, 0.5, 0.2, '#b9b5aa', 137, 1.5, 0.05); X(4, 1.2, 0.1, '#8a6a48', 134.5, 0.9, 0.16); X(3.6, 0.95, 0.06, '#c9b58f', 134.5, 0.9, 0.22); X(0.8, 0.6, 0.05, '#4b9fae', 134, 0.95, 0.27);
      X(14, 3, 0.16, '#14181b', 124.6, 1.5); X(14, 0.9, 0.5, br, 124.6, 3.5, 0.1); X(14, 2.6, 0.14, '#1f262b', 124.6, 5.4); X(14, 0.08, 0.1, '#c9ccc8', 124.6, 4.9, 0.1); X(1.6, 1, 0.1, '#6fa6d8', 122, 2, 0.12); X(2.6, 0.75, 0.7, '#e8e2d0', 125.5, 0.4, 0.8); for (let i = 0; i < 5; i++) X(0.12, 3, 0.1, '#6d747a', 118.4 + i * 3.1, 1.5, 0.12);
      const a = high(260, 137), R = Array.from({length: 6}, (_, i) => { const x = 261.4 + i * 1.3; return [x, 134.2, Math.max(high(x, 134.2), a + (y - a) * i / 5), 0]; }); for (const e of [-0.12, 0.12]) loft(R, e, -1, e, 0.35, '#b9b5aa', g); loft(R, -0.12, 0.35, 0.12, 0.35, '#d0cbbf', g); for (const h of [0.75, 1.05]) loft(R, 0, h, 0, h + 0.05, '#dfe3e4', g); MAP.walls.push({kind: 'bar', top: 1, points: R.map(q => [q[0], q[1]]), box: boxOf(R)}); continue; }
    if (o.type === 'cheeks') { // 樓梯兩側的弧形矮牆
      for (const s of [0, 1]) { const [ax, az] = o.a[s], [bx, bz] = o.b[s], [cx, cz] = o.a[1 - s], w = Math.hypot(cx - ax, cz - az), ix = (cx - ax) / w * 0.4, iz = (cz - az) / w * 0.4, L = Array.from({length: 15}, (_, i) => { const t = -0.05 + i * 1.05 / 14, x = ax + (bx - ax) * t, z = az + (bz - az) * t, k = Math.min(1, Math.max(0.01, t)), y = high(ax + (bx - ax) * k + ix, az + (bz - az) * k + iz); return [x - ix * 0.6, z - iz * 0.6, y, 0]; }); for (const e of [-0.2, 0.2]) loft(L, e, -3, e, 0.5, '#8f8a80', g); loft(L, -0.2, 0.5, 0.2, 0.5, '#b5afa3', g); MAP.walls.push({kind: 'cheek', top: 0.6, points: L.map(q => [q[0], q[1]]), box: boxOf(L)}); } continue; }
    if (o.type === 'vsign') { const y = high(o.x, o.z), m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.3), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(128, 474, c => { c.fillStyle = '#f0d43a'; c.fillRect(0, 0, 128, 474); c.fillStyle = '#26262a'; c.fillRect(0, 430, 128, 44); c.fillRect(8, 14, 34, 400); c.fillStyle = '#f7f4ea'; for (let i = 0; i < 7; i++) c.fillRect(13, 22 + i * 56, 24, 42); c.fillStyle = '#1d1d1f'; c.font = '900 66px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...o.text].forEach((t, i) => c.fillText(t, 85, 52 + i * 80)); })})); m.position.set(o.x, y + 1.7, o.z); m.rotation.y = o.rot; scene.add(m); tube(0.04, 0.04, 2.8, 6, '#b9bfbc', o.x - 0.05, y + 1.4, o.z - 0.06, g); continue; }
    if (o.type === 'hall') { const y = high(o.x, o.z + 1), Z = o.z + 0.06, dk = '#3a211b', br = '#b0634a'; for (const k of [-4.4, 0, 4.4]) { box(3.6, 3, 0.12, dk, o.x + k, y + 1.5, Z, g); box(3.6, 2.4, 0.12, dk, o.x + k, y + 5.6, Z, g); box(3.8, 0.2, 0.5, '#d9b9a4', o.x + k, y + 6.9, Z + 0.15, g); } for (const k of [-6.6, -2.2, 2.2, 6.6]) box(0.7, 7.4, 0.7, br, o.x + k, y + 3.7, Z + 0.2, g); box(14, 1.4, 0.5, br, o.x, y + 3.7, Z + 0.25, g); const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.2), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(1024, 102, c => { c.fillStyle = '#e8c069'; c.font = '900 84px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['莊', '山', '亨', '翠'].forEach((t, i) => c.fillText(t, 130 + i * 255, 54)); })})); w.position.set(o.x, y + 3.75, Z + 0.52); scene.add(w);
      for (let i = 0; i < 7; i++) { const x = o.x + (i < 4 ? 9.4 + i * 2.8 : -9.6 - (i - 4) * 3); box(0.95, 0.75, 0.4, '#e6e4dc', x, y + 1.1, Z + 0.2, g); tube(0.27, 0.27, 0.06, 12, '#77797c', x - 0.12, y + 1.1, Z + 0.42, g).rotation.x = Math.PI / 2; } for (const x of [-14, -8, 8.2, 14.5, 19]) box(0.12, 16, 0.12, '#dcdad2', o.x + x, y + 8, Z + 0.08, g); for (const [x, z] of [[351, 21.8], [357, 21.8], [362.4, 21.2]]) { box(0.8, 1.5, 0.8, '#b7a47c', x, high(x, z - 1) + 0.7, z, g); box(1, 0.18, 1, '#cdbb94', x, high(x, z - 1) + 1.5, z, g); } continue; }
    if (o.type === 'pavilion') { pavilion(o, g); continue; }
    if (o.type === 'letters') { const G = new THREE.Group(), y = high(o.x, o.z); G.position.set(o.x, y, o.z); G.rotation.y = o.rot; g.add(G); const C = ['#1f8a4c', '#e87a22', '#f2c01e', '#2456b8', '#d3262f']; box(9.4, 0.15, 0.8, '#6d6a66', 0, 0.1, 0, G); [...o.text].forEach((t, i) => blockLetter(t, C[i], -3.8 + i * 1.9, G)); MAP.walls.push({kind: 'letters', points: [[o.x - 4.6, o.z], [o.x + 4.6, o.z]], box: [o.x - 4.6, o.z, o.x + 4.6, o.z]}); continue; }
    if (o.type === 'autogate') { // 進出兩道自動柵欄、票亭機、右邊給機車走的缺口
      cover([[106.6, 449.4], [162, 449.4], [162, 470.4], [106.6, 470.4]], '#5d5560', 0.042); for (const X of [124, 134, 144]) { strip(X, 457.9, Math.PI / 2, 1.8, 0.14, '#f1efe6', 0.09); for (const e of [-1, 1]) strip(X - 0.7 + 1.4, 457.9 + e * 0.25, Math.PI / 2 + e * 0.7, 0.8, 0.14, '#f1efe6', 0.091); }
      const {x, z} = o, y = high(x, z); box(6.6, 0.22, 1, '#d9a02e', x, y + 0.08, z, g); box(5.8, 0.24, 0.8, '#cfcabd', x, y + 0.1, z, g);
      for (const [dx, side, hz] of [[-1.6, -1, 0.28], [1.6, 1, -0.28]]) { box(0.5, 1.2, 0.5, '#f0902a', x + dx, y + 0.75, z, g); box(0.54, 0.12, 0.54, '#3b3b3f', x + dx, y + 1.4, z, g); box(0.34, 1.35, 0.4, '#e9ecee', x + dx + 1.1 * side, y + 0.85, z, g); box(0.24, 0.3, 0.42, '#2b3940', x + dx + 1.1 * side, y + 1.2, z, g);
        const P = new THREE.Group(), arm = new THREE.Group(); P.position.set(x + dx, y + 1.02, z); P.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(P); P.add(arm); for (let i = 0; i < 8; i++) box(0.48, 0.1, 0.07, i % 2 ? '#e0302a' : '#fff6e6', 0.34 + i * 0.48, 0, 0, arm); bake(arm); const lamp = mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({color: '#ff3b2a'}), x + dx, y + 1.52, z, scene); autoArms.push({x: x + dx, z: z + side * 2.3, arm, lamp, lift: 0, side: 1}); }
      for (let k = 0; k < 7; k++) { const X = x - 4 + k * 1.5; tube(0.055, 0.07, 0.85, 7, '#ef8a2a', X, high(X, z + 4.75) + 0.42, z + 4.75, g); tube(0.075, 0.075, 0.09, 7, '#fff6e6', X, high(X, z + 4.75) + 0.6, z + 4.75, g); }
      for (const [X, Z] of [[x + 5.4, z - 2.3], [x + 5.4, z + 2.3]]) { for (const e of [-2, 2]) { strip(X, Z + e * 0.95, Math.PI / 2, 3.8, 0.1, '#f2c53d', 0.09); strip(X + e * 0.95, Z, 0, 3.8, 0.1, '#f2c53d', 0.09); } for (const r of [Math.PI / 4, -Math.PI / 4]) for (const e of [-0.9, 0.9]) strip(X + e * 0.7, Z + (r > 0 ? -e : e) * 0.7, r, 2.9, 0.1, '#f2c53d', 0.09); }
      { const X = x - 3.2, Z = z - 6.2, h = high(X, Z); for (const e of [-1, 1]) tube(0.04, 0.04, 2.6, 6, '#c9ccc8', X, h + 1.3, Z + e * 1, g); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1), new THREE.MeshBasicMaterial({map: canvasTex(384, 160, c => { c.fillStyle = '#2456b8'; c.fillRect(0, 0, 384, 160); c.fillStyle = '#fff'; c.font = '900 58px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('來賓停車場', 192, 56); c.font = '900 36px "Noto Sans TC","PingFang TC",sans-serif'; c.fillText('汽車請停車取票', 192, 118); }), side: THREE.DoubleSide})); m.position.set(X, h + 2.2, Z); m.rotation.y = -Math.PI / 2; scene.add(m); }
      MAP.walls.push({kind: 'machine', points: [[x - 3, z], [x + 3, z]], box: [x - 3, z, x + 3, z]}); continue; }
    if (o.type === 'bodhi') { bodhi(o, g); continue; }
    if (o.type === 'cafe') { const y = high(o.x - 2, o.z), X = (w, h, d, c, x, v, z) => box(w, h, d, c, o.x + x, y + v, o.z + z, g); X(3.4, 3.1, 8.4, '#6f7276', 0.4, 1.5, 0); X(4, 0.7, 9, '#8a8e92', 0.2, 3.1, 0); X(0.1, 1.5, 6, '#f1d9a4', -1.36, 1.75, 0); X(0.12, 0.08, 6.2, '#3a3d40', -1.4, 2.5, 0); X(0.6, 1.05, 6.4, '#4a4d51', -1.55, 0.5, 0); for (let i = 0; i < 6; i++) X(0.25, 0.3, 0.3, pick(['#e9e2d0', '#c8553d', '#5b8a4a']), -1.5, 1.2, -2.5 + i); { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.62), new THREE.MeshBasicMaterial({map: canvasTex(512, 80, c => { c.fillStyle = '#8a8e92'; c.fillRect(0, 0, 512, 80); c.fillStyle = '#fff'; c.font = '900 56px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('校園咖啡 CAFE', 256, 43); })})); m.position.set(o.x - 1.83, y + 3.1, o.z); m.rotation.y = -Math.PI / 2; scene.add(m); } MAP.walls.push({kind: 'cafe', points: [[o.x - 1.4, o.z - 4], [o.x - 1.4, o.z + 4], [o.x + 1.8, o.z + 4], [o.x + 1.8, o.z - 4], [o.x - 1.4, o.z - 4]], box: [o.x - 1.4, o.z - 4, o.x + 1.8, o.z + 4]}); continue; }
    if (o.type === 'bodhiplaza') { cover([[85, 244.4], [96, 243.6], [108, 243], [120, 243.6], [130, 244.4], [130, 258], [85, 258]], '#8d5648', 0.055); for (let x = 86; x < 130; x += 1.6) strip(x, 251, 0, 13, 0.05, '#7b493d', 0.06); for (let z = 245; z < 258; z += 1.6) strip(107.5, z, 0, 0.05, 44, '#7b493d', 0.06);
      for (const x of [105, 111]) { const y = high(x, 244.4); tube(0.42, 0.3, 0.75, 10, '#e8eef0', x, y + 0.4, 244.4, g); tube(0.43, 0.43, 0.12, 10, '#3f7fb0', x, y + 0.6, 244.4, g); ball(0.45, '#5d8a3f', x, y + 1.05, 244.4, g); }
      for (const [x, z, r] of TABLES) { const y = high(x, z); tube(0.55, 0.55, 0.05, 14, '#7a6a58', x, y + 0.74, z, g); tube(0.04, 0.04, 0.72, 6, '#3c4a44', x, y + 0.37, z, g); tube(0.3, 0.3, 0.04, 8, '#3c4a44', x, y + 0.03, z, g); for (let k = 0; k < 4; k++) { const a = r + k * Math.PI / 2, G = new THREE.Group(); G.position.set(x + Math.sin(a) * 0.95, high(x + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95), z + Math.cos(a) * 0.95); G.rotation.y = a; g.add(G); box(0.46, 0.05, 0.44, '#c08a52', 0, 0.45, 0, G); box(0.46, 0.5, 0.05, '#c08a52', 0, 0.75, 0.22, G); for (const [p, q] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.2], [0.2, 0.2]]) box(0.04, 0.45, 0.04, '#3f5a50', p, 0.22, q, G); } MAP.walls.push({kind: 'table', top: 0.8, points: [[x - 0.2, z], [x + 0.2, z]], box: [x - 0.2, z, x + 0.2, z]}); } continue; }
    if (o.type === 'slabbench') { const y = high(o.x, o.z); box(4.6, 0.14, 0.7, '#4a3a34', o.x, y + 0.62, o.z, g); for (const k of [-1.8, 1.8]) box(0.5, 0.55, 0.55, '#26262a', o.x + k, y + 0.27, o.z, g); continue; }
    if (o.type === 'umbrella') { const y = high(o.x, o.z); tube(0.03, 0.03, 2.5, 5, '#d8d8d2', o.x, y + 1.25, o.z, g); mesh(new THREE.ConeGeometry(1.6, 0.6, 8), '#f4f2ea', o.x, y + 2.6, o.z, g); tube(0.5, 0.5, 0.05, 10, '#e9e6de', o.x, y + 0.72, o.z, g); for (const k of [0, 2, 4]) box(0.42, 0.42, 0.42, '#c8553d', o.x + Math.sin(k) * 1, y + 0.22, o.z + Math.cos(k) * 1, g); continue; }
    if (o.type === 'fanpalm') { const y = high(o.x, o.z); tube(0.24, 0.3, 2.6, 7, '#7d6650', o.x, y + 1.2, o.z, g); for (let i = 0; i < 14; i++) { const m = box(0.05, 1.7, 0.75, pick(leafy), o.x, y + 2.7, o.z, g); m.rotation.set(0.5 + (i % 3) * 0.5, i * 0.9, 0, 'YXZ'); m.translateY(0.75); } continue; }
    if (o.type === 'rain') { // 枝條張開的大樹
      const {x, z, size: k} = o, y = land(x, z), t = tile(x, z), up = new THREE.Vector3(0, 1, 0), limb = (a, b, r0, r1) => { const d = new THREE.Vector3().subVectors(b, a), m = tube(r1, r0, d.length(), 6, '#7a6753', (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, t); m.quaternion.setFromUnitVectors(up, d.normalize()); }, V = (a, b, c) => new THREE.Vector3(x + a * k, y + b * k, z + c * k);
      { const f = o.slim ? 0.45 : 1; limb(V(0, -0.4, 0), V(0.15, 2.8, 0.1), 0.42 * k * f, 0.32 * k * f); } for (let i = 0; i < 6; i++) { const a = i * 1.05 + rand(-0.3, 0.3), m = V(Math.sin(a) * 1.5, rand(4, 4.8), Math.cos(a) * 1.5), e = V(Math.sin(a) * 3.4, rand(5.8, 7), Math.cos(a) * 3.4); limb(V(0.15, 2.7, 0.1), m, 0.2 * k, 0.14 * k); limb(m, e, 0.13 * k, 0.06 * k); for (let q = 0; q < 3; q++) blob(rand(0.9, 1.5) * k, pick(leafy), e.x + rand(-1.2, 1.2), e.y + rand(-0.2, 0.9), e.z + rand(-1.2, 1.2), 0.65); }
      for (let i = 0; i < 5; i++) blob(rand(1.2, 1.7) * k, pick(leafy), x + rand(-1.8, 1.8) * k, y + rand(6.6, 7.6) * k, z + rand(-1.8, 1.8) * k, 0.65); MAP.walls.push({kind: 'trunk', points: [[x - 0.1, z], [x + 0.1, z]], box: [x - 0.1, z, x + 0.1, z]}); continue; }
    if (o.type === 'block') { for (let i = 0; i < 5; i++) { const k = (i - 2) * 0.36, x = o.x + Math.sin(o.rot) * k, z = o.z + Math.cos(o.rot) * k; box(0.5, 0.62, 0.36, i % 2 ? '#f1efe6' : '#26262a', x, high(x, z) + 0.3, z, tile(x, z)).rotation.y = o.rot; } continue; }
    if (o.type === 'bag') { const y = high(o.x, o.z); blob(0.42, '#1f1f24', o.x, y + 0.28, o.z, 0.8); blob(0.14, '#1f1f24', o.x, y + 0.66, o.z); continue; }
    const {x, z} = o, r = o.type === 'crosswalk' ? rad(o.rot) : o.rot ?? 0, y = high(x, z), fx = (a, b) => [x + Math.cos(r) * a + Math.sin(r) * b, z - Math.sin(r) * a + Math.cos(r) * b];
    const text = (t, w, h, bg, ink, dx, dy, dz) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: canvasTex(512, Math.round(512 * h / w), c => { c.fillStyle = bg; c.fillRect(0, 0, 512, 512); c.fillStyle = ink; c.font = `900 ${Math.min(512 / t.length * 0.9, 460 * h / w)}px "Noto Sans TC","PingFang TC",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 256, 256 * h / w + 6, 490); })})); const q = fx(dx, dz); c.position.set(q[0], y + dy, q[1]); c.rotation.y = r; scene.add(c); };
    if (o.type === 'banyan') { // 大榕樹與垂下的氣根
      const b = Math.max(y, sc.soil ?? y); for (let i = 0; i < 7; i++) { const a = i * 0.9, m = tube(rand(0.18, 0.3), rand(0.4, 0.6), 6.5, 6, pick(['#6b5744', '#5d4b3b']), x + Math.sin(a) * 0.55, b + 3, z + Math.cos(a) * 0.55, g); m.rotation.set(Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16); }
      for (let i = 0; i < 26; i++) { const a = rand(0, 6.3), d = Math.sqrt(Math.random()) * 6.8; mesh(new THREE.IcosahedronGeometry(rand(2, 3.2), 0), pick(leafy), x + Math.sin(a) * d, b + 8.4 - d * 0.28 + rand(-0.9, 2.6), z + Math.cos(a) * d, g).rotation.set(rand(0, 6), rand(0, 6), 0); }
      for (let i = 0; i < 90; i++) { const a = rand(0, 6.3), d = rand(1.5, 7), l = rand(1.6, 4.6), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; tube(0.02, 0.045, l, 3, pick(['#9a5b3c', '#7d4a33', '#a86a48']), px, b + 6.3 - d * 0.2 - l / 2, pz, g); }
    } else if (o.type === 'tree') { const k = o.size, b = land(x, z); tube(0.25 * k, 0.4 * k, 4.4 * k, 6, '#6b5744', x, b + 2.1 * k, z, g); for (let i = 0; i < 9; i++) { const a = rand(0, 6.3), d = rand(0.5, 2.9) * k; mesh(new THREE.IcosahedronGeometry(rand(1.5, 2.3) * k, 0), pick(leafy), x + Math.sin(a) * d, b + rand(4.2, 6.6) * k, z + Math.cos(a) * d, g).rotation.set(rand(0, 6), rand(0, 6), 0); }
    } else if (o.type === 'tower') { const b = land(x, z) - 3; tube(o.r, o.r, o.h + 3, 18, BRICK, x, b + (o.h + 3) / 2, z, g); for (const k of [0.35, 0.55, 0.75]) tube(o.r + 0.03, o.r + 0.03, 0.9, 18, '#7d7a55', x, b + 3 + o.h * k, z, g); tube(o.r + 0.15, o.r + 0.15, 0.4, 18, CAP, x, b + o.h + 3, z, g);
    } else if (o.type === 'mast') { tube(0.12, 0.2, 9, 8, '#c9ccc8', x, y + 4.5, z, g); for (let i = 0; i < 5; i++) { const a = i * 1.26; box(0.3, 0.16, 0.5, '#e9ecea', x + Math.sin(a) * 0.7, y + 8.2, z + Math.cos(a) * 0.7, g).rotation.y = a; }
    } else if (o.type === 'sign') text(o.text, 6, 1.2, '#f3efe4', '#2b2b2b', o.h, 0, 0.5);
    else if (o.type === 'conifer') { tube(0.15, 0.25, 2, 6, '#5d4b3b', x, y + 1, z, g); for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(1.75 - i * 0.24, 2.4, 7), leafy[i % 4], x + rand(-0.15, 0.15), y + 2 + i * 1.25, z, g).rotation.y = i; }
    else if (o.type === 'shop') { const c = fx(0, 0.1); box(9, 3, 0.3, '#ece8dc', c[0], y + 1.5, c[1], g); for (const k of [-3.2, -1.1, 1.1, 3.2]) { const q = fx(k, 0.27); box(1.9, 2.3, 0.06, '#8fb7c4', q[0], y + 1.2, q[1], g); } const e = fx(0, 0.8); box(9.6, 0.25, 1.8, CAP, e[0], y + 3.75, e[1], g); text(o.text, 6, 0.8, '#fdfcf6', '#2b6f8f', 0, 3.2, 0.32); }
    else if (o.type === 'board') { const h = o.h ?? 1.7; tube(0.035, 0.035, h, 5, '#d8d8d2', x, y + h / 2, z, g); text(o.text, 1.25, 0.62, o.color, o.ink, 0, h, 0.05); const q = fx(0, 0.01); box(1.29, 0.66, 0.05, '#c9c9c2', q[0], y + h, q[1], g).rotation.y = r; }
    else if (o.type === 'mirror') { tube(0.04, 0.04, 2.3, 6, '#c9c9c2', x, y + 1.15, z, g); const m = tube(0.42, 0.42, 0.08, 18, '#a7bcc6', x, y + 2.2, z, g); m.rotation.set(Math.PI / 2, 0, -r); }
    else if (o.type === 'bench') { for (const [a, w, h, u] of [[0, 1.8, 0.09, 0.5], [-0.8, 0.1, 0.5, 0.25], [0.8, 0.1, 0.5, 0.25]]) { const q = fx(a, 0); box(w, h, 0.45, '#d9b45a', q[0], y + u, q[1], g).rotation.y = r; } }
    else if (o.type === 'crosswalk') for (let k = -o.width / 2 + 0.4; k < o.width / 2; k += 0.9) { const c = x + Math.cos(r) * k, d = z - Math.sin(r) * k; strip(c, d, r, 3, 0.45, '#f1efe6', 0.085); }
  }
  for (const b of sc.bays ?? []) { // 凸窗
    const [[ax, az], [bx, bz]] = b.wall, l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 6.8), nx = (bz - az) / l, nz = -(bx - ax) / l, rot = Math.atan2(nx, nz), B = buildingBase(b.wall);
    for (let i = 0; i < n; i++) for (let f = 1; f <= b.floors; f++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = B + f * 3.6 + 1.5; if (y > B + 27) continue;
      const put = (w, h, d, c, o, v) => box(w, h, d, c, x + nx * o, y + v, z + nz * o, g).rotation.y = rot; put(2.9, 0.9, 1.1, BRICK, 0.55, -1.15); put(2.7, 1.5, 1, glass, 0.5, 0.05); put(2.95, 0.25, 1.15, BRICK, 0.57, 0.92); for (const k of [-0.45, 0.45]) box(0.06, 1.5, 0.05, '#20272e', x + nx * 1.02 + (bx - ax) / l * k, y + 0.05, z + nz * 1.02 + (bz - az) / l * k, g).rotation.y = rot; }
  }
  bake(g);
}
function buildingBase(w) { const b = MAP.buildings.find(b => toLine(b.poly, (w[0][0] + w[1][0]) / 2, (w[0][1] + w[1][1]) / 2, true) < 2); return baseOf(b); }
function baseOf(b) { const hs = b.poly.flatMap(([x, z], i) => { const q = b.poly[(i + 1) % b.poly.length]; return [high(x, z), high((x + q[0]) / 2, (z + q[1]) / 2)]; }).sort((a, c) => a - c); return b.floor ?? (b.name === '學生活動中心' ? high(27, 16) - 3.5 : hs[hs.length * (b.style ? 0.4 : 0.85) | 0]); }
for (const r of MAP.roads) if (r.kind === 'steps') { // 一階一階的樓梯，兩側有矮牆和扶手
  let odd = 0; for (let i = 1; i < r.points.length; i++) {
    const [a, b] = r.points[i - 1], [c, d] = r.points[i], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 0.42)), rot = Math.atan2(c - a, d - b);
    for (let k = 0; k < n; k++) { const x = a + (c - a) * (k + 0.5) / n, z = b + (d - b) * (k + 0.5) / n, y = Math.max(high(a + (c - a) * k / n, b + (d - b) * k / n), high(a + (c - a) * (k + 1) / n, b + (d - b) * (k + 1) / n)); box(r.width, 2.6, l / n + 0.02, odd++ % 2 ? '#cdc4b4' : '#b7ad9d', x, y - 1.26, z, tile(x, z)).rotation.y = rot; }
    const m = Math.max(1, Math.ceil(l / 1.5)), g = tile(a, b), h = r.width / 2, ux = (c - a) / l, uz = (d - b) / l;
    for (const s of [-1, 1]) { const L = Array.from({length: m + 1}, (_, k) => { const x = a + (c - a) * k / m, z = b + (d - b) * k / m, y = high(x, z), o = s * (h + 0.3), side = patchAt(x - uz * o, z + ux * o) ?? land(x - uz * o, z + ux * o); return [x, z, y, Math.max(0.42, Math.min(3.2, side - y + 0.25))]; }), low = L.map(([x, z, y]) => { const o = s * (h + 0.3); return Math.min(0, land(x - uz * o, z + ux * o) - y) - 0.8; }), D = L.map((q, k) => [q[0], q[1], q[2] + low[k], q[3] - low[k]]); loft(D, s * h, 0, s * h, 'top', '#c9bfb2', g); loft(D, s * (h + 0.22), 0, s * (h + 0.22), 'top', '#c9bfb2', g); loft(L, s * h, 'top', s * (h + 0.22), 'top', '#e4dccd', g);
      if (l > 5) { const o = s * (h - 0.12); loft(L, o, 0.88, o, 0.95, '#4b5d70', g); for (let k = 0; k <= m; k += 2) { const [x, z, y] = L[k]; tube(0.025, 0.025, 0.9, 4, '#4b5d70', x - uz * o, y + 0.45, z + ux * o, g); } } }
  }
}
for (const r of MAP.roads) {
  const foot = r.kind === 'footway' || r.kind === 'path', c = r.drive ? '#5d5560' : foot ? '#d9c9ae' : '#bfae96', y = r.drive ? 0.055 : 0.045;
  r.at = [0]; for (let i = 1; i < r.points.length; i++) {
    const [a, b] = r.points[i - 1], [e, d] = r.points[i], l = Math.hypot(e - a, d - b), rot = Math.atan2(e - a, d - b); r.at.push(r.at[i - 1] + l);
    if (r.lane && i > 2) continue; // 進停車場後是連鎖磚
    if (!r.bridge) for (let k = 0, n = Math.ceil(l / 60); k < n; k++) { const t = (k + 0.5) / n; strip(a + (e - a) * t, b + (d - b) * t, rot, l / n, r.width, c, y); }
    if (r.width > 6 && !r.bridge && !r.double) for (let k = 3; k < l - 1; k += 7) strip(a + (e - a) * k / l, b + (d - b) * k / l, rot, 2.6, 0.16, '#f4d977', 0.08);
    if (i < r.points.length - 1 && !r.bridge && !(r.lane && i > 1)) { const m = new THREE.Mesh(new THREE.CircleGeometry(r.width / 2, 10).rotateX(-Math.PI / 2), mat(c)); m.position.set(e, y, d); drape(m); }
  }
  r.length = r.at.at(-1);
  if (r.double) { // 雙黃線：順著彎道畫，斑馬線和 H 棟路口留空
    const cw = MAP.scenes.flatMap(s => s.props).filter(p => p.type === 'crosswalk'), cut = (x, z) => cw.some(c => { const a = rad(c.rot), dx = x - c.x, dz = z - c.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < c.width / 2 + 0.6 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 2.4; }) || Math.hypot(x - 302.6, z - 70.4) < 6.2;
    const at = s => { let x = 0, z = 0; for (const o of [-2, -1, 0, 1, 2]) { const q = along(r, Math.min(r.length - 0.2, Math.max(0.2, s + o))); x += q.x / 5; z += q.z / 5; } return [x, z]; }; let run = []; const flush = () => { if (run.length > 1) for (const o of [-0.13, 0.13]) loft(run.map(([x, z]) => [x, z, high(x, z), 0]), o - 0.05, 0.085, o + 0.05, 0.085, '#e9b93f', tile(...run[run.length >> 1])); run = []; };
    for (let s = 1.5; s < r.length - 2; s += 1) { const p = at(s); if (cut(...p)) { flush(); continue; } run.push(p); if (run.length > 24) { const q = run[run.length - 1]; flush(); run = [q]; } } flush(); }
}
const drives = MAP.roads.filter(r => r.drive && !r.bridge);
function along(r, s) { // 道路上 s 公尺處的位置與方向，超出兩端就直線延伸
  let i = 1; while (i < r.at.length - 1 && r.at[i] < s) i++;
  const [a, b] = r.points[i - 1], [c, d] = r.points[i], l = r.at[i] - r.at[i - 1], t = (s - r.at[i - 1]) / l;
  return {x: a + (c - a) * t, z: b + (d - b) * t, rot: Math.atan2(c - a, d - b)};
}
function nearestRoad(p) {
  let best = {d: 1e9}; for (const r of drives) for (let i = 1; i < r.points.length; i++) {
    const [a, b] = r.points[i - 1], [c, e] = r.points[i], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((p.x - a) * u + (p.z - b) * v) / (u * u + v * v || 1))), d = Math.hypot(a + u * t - p.x, b + v * t - p.z) + (r.length < 25 ? 8 : 0);
    if (d < best.d) best = {d, r, s: r.at[i - 1] + t * (r.at[i] - r.at[i - 1])}; } return best;
}
const TREE_TOP = 6.15;
for (const [x, z] of MAP.trees) { // 椰子樹
  const g = tile(x, z), y = high(x, z); tube(0.16, 0.28, 6.6, 5, '#8a6a4f', x, y + 2.7, z, g);
  for (let i = 0; i < 6; i++) { const leaf = mesh(new THREE.ConeGeometry(0.45, 3, 3), '#4f8a45', x, y + 6, z, g); leaf.geometry.translate(0, 1.5, 0); leaf.rotation.set(1.85, i * 1.05, 0, 'YXZ'); }
}

/* ---------- 停車格與紅線（全部由 map.json 決定） ---------- */
const slots = [];
for (const l of MAP.lots) {
  const th = rad(l.heading), ph = th + rad(l.slant), W = l.width, L = l.length, c = l.color;
  const u = l.parallel ? [Math.sin(th), Math.cos(th)] : [Math.cos(th), -Math.sin(th)]; // 整排延伸的方向
  const f = [Math.sin(ph), Math.cos(ph)], span = l.parallel ? L : W / Math.cos(rad(l.slant)), pitch = span + l.gap;
  const uRot = Math.atan2(u[0], u[1]), side = [Math.cos(th), -Math.sin(th)];
  if (l.type === 'moto') strip(l.x, l.z, uRot, pitch * l.count + 0.5, L + 0.3, '#7a737d', 0.05);
  for (let i = 0; i < l.count; i++) {
    const k = (i - (l.count - 1) / 2) * pitch, x = l.x + u[0] * k, z = l.z + u[1] * k;
    if (!PIERS.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.7) && !MAP.roads.some(r => r.kind === 'steps' && toLine(r.points, x, z) < (l.type === 'car' ? 3.2 : 2.3))) slots.push({x, z, rot: ph, type: l.type, legal: true, anyone: l.anyone, area: l.area});
    for (const e of [-1, 1]) {
      if (l.parallel) { // 路邊平行停車
        strip(x + u[0] * e * L / 2, z + u[1] * e * L / 2, uRot + Math.PI / 2, W + l.line, l.line, c);
        strip(x + side[0] * e * W / 2, z + side[1] * e * W / 2, uRot, L, l.line, c);
      } else {
        strip(x + u[0] * e * span / 2, z + u[1] * e * span / 2, ph, L, l.line, c);
        if (e > 0 || !l.open) strip(x + f[0] * e * L / 2, z + f[1] * e * L / 2, uRot, span + l.line, l.line, c);
      }
    }
  }
}
for (const r of MAP.redLines) {
  const rot = rad(r.rot); if (!r.drawn) strip(r.x, r.z, rot, r.length, 0.15, '#e0302a', 0.09);
  r.spots.forEach((type, i) => {
    const k = (i - (r.spots.length - 1) / 2) * 5.5, o = type === 'car' ? 1.15 : 0.7;
    slots.push({x: r.x + r.inward[0] * o + Math.sin(rot) * k, z: r.z + r.inward[1] * o + Math.cos(rot) * k, rot, type, legal: false});
  });
}
// 沒畫停車格的地方：路邊、大樓門口、晚上的 L 棟對面人行道
for (const s of MAP.strays) slots.push({x: s.x, z: s.z, rot: rad(s.rot), type: s.type, legal: false, stray: s.where, night: s.night, rush: s.rush});
const lamps = [];
for (const r of drives) if (!r.lane && r.name !== '國研停車場車道') for (let s = 14; s < r.length - 4; s += 34) { // 路燈
  const q = along(r, s), o = (Math.round(s / 34) % 2 ? 1 : -1) * (r.width / 2 + 0.7), x = q.x + Math.cos(q.rot) * o, z = q.z - Math.sin(q.rot) * o;
  if (MAP.buildings.some(b => b.style === 'tunnel' && Math.hypot(b.x - x, b.z - z) < 24) || LAND.patches.some(p => p.poly && toLine(p.poly, x, z, true) < 3 || p.poly && pip(p.poly, x, z)) || !pip(MAP.campus, x, z) || MAP.buildings.some(b => pip(b.poly, x, z) || toLine(b.poly, x, z, true) < 1) || slots.some(t => Math.hypot(t.x - x, t.z - z) < 2) || drives.some(d => d !== r && toLine(d.points, x, z) < d.width / 2 + 0.4)) continue;
  tube(0.07, 0.1, 5.4, 5, '#5b6166', x, high(x, z) + 2.3, z, tile(x, z)); lamps.push([x, z]);
}
const bulbMat = new THREE.MeshBasicMaterial({color: '#e8e4d8'}), glowMat = new THREE.MeshBasicMaterial({color: '#ffcf7a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false});
const bulbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.24, 1), bulbMat, lamps.length), glows = new THREE.InstancedMesh(new THREE.CircleGeometry(5.5, 20).rotateX(-Math.PI / 2), glowMat, lamps.length);
lamps.forEach(([x, z], i) => { bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, high(x, z) + 5.1, z)); const o = new THREE.Object3D(); seat(o, x, z, 0, 0.16); o.updateMatrix(); glows.setMatrixAt(i, o.matrix); });
bulbs.frustumCulled = glows.frustumCulled = false; scene.add(bulbs, glows);
function stepArms(dt) { for (const a of autoArms) { const near_ = riders.some(r => r.v.type === 'car' && dist(r.v.root.position, a) < 8.5) || jobs.some(j => dist(j.truck.position, a) < 13); a.hold = near_ ? 1.4 : Math.max(0, (a.hold ?? 0) - dt); a.lift += ((a.hold > 0 ? 1 : 0) - a.lift) * Math.min(1, dt * 2.6); a.arm.rotation.z = a.side * a.lift * 1.35; a.lamp.material.color.set(a.lift > 0.7 ? '#39d06a' : '#ff3b2a'); } }
let checkpoint = null; // 活動中心管制哨：9 到 18 點有警衛，只放汽車過
for (const g of MAP.gates) { // 車輛管制哨：崗亭和升起的柵欄
  const main = g.name === '活動中心管制哨', r = rad(g.rot) + (main && -Math.sin(rad(g.rot)) < 0 ? Math.PI : 0), o = g.width / 2 + (main ? 2.6 : 1.4), x = g.x + Math.cos(r) * o, z = g.z - Math.sin(r) * o, y = high(x, z), t = tile(x, z), at = (k, h) => [x - Math.cos(r) * k, y + h, z + Math.sin(r) * k];
  const put = (w, h, d, c, k, u) => { const m = box(w, h, d, c, ...at(k, u), t); m.rotation.y = r; return m; };
  put(1.7, 1.1, 1.9, '#f3efe4', 0, 0.45); put(1.6, 1.1, 1.8, '#4b5d70', 0, 1.5); put(2.1, 0.2, 2.3, '#c73e3a', 0, 2.15); put(0.3, 1.1, 0.3, '#f4c53a', 1.3, 0.5);
  if (main) { const G = new THREE.Group(); G.position.set(...at(1.5, 1.1)); G.rotation.y = r; scene.add(G); const arm = new THREE.Group(); G.add(arm); for (let i = 0; i < 9; i++) box(0.8, 0.12, 0.1, i % 2 ? '#fff6e6' : '#e0302a', -0.5 - i * 0.8, 0, 0, arm); bake(arm); box(0.25, 0.4, 0.3, '#f4c53a', 0.2, 0, 0, G); checkpoint = {x: g.x, z: g.z, arm, lift: 1, spot: at(2, 0), face: r - Math.PI / 2}; continue; }
  for (let i = 0; i < 5; i++) { const m = put(0.8, 0.1, 0.1, i % 2 ? '#fff6e6' : '#e0302a', 1.45 + i * 0.27, 1.2 + i * 0.75); m.rotation.set(0, r, -1.22, 'YXZ'); }
}
for (const g of tiles.values()) bake(g);
for (const f of flats.values()) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(f.c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, bakedMat); m.receiveShadow = true; scene.add(m);
}
flats.clear();
for (const d of MAP.decals ?? []) new THREE.TextureLoader().load(d.image, t => { // 自己拍的地面照片
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({map: t}));
  seat(m, d.x, d.z, rad(d.rotate || 0), 0.095); m.receiveShadow = true; scene.add(m);
}, undefined, () => say(`讀不到 ${d.image}`));

/* ---------- 建築 ---------- */
function canvasTex(w, h, draw, c = document.createElement('canvas')) {
  c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const facades = {};
const facade = (color, kind = 'teach') => facades[color + kind] ??= (() => { // 一格是一個開間、一層樓：磚縫、內縮的窗、窗台；宿舍多了氣窗、冷氣和水管
  const N = 128, dorm = kind === 'dorm', win = dorm ? [[12, 30, 72, 44]] : [[20, 28, 88, 58]];
  const t = canvasTex(N, N, g => {
    g.fillStyle = color; g.fillRect(0, 0, N, N); for (let y = 0, r = 0; y < N; y += 8, r++) { g.fillStyle = 'rgba(255,232,210,.17)'; g.fillRect(0, y, N, 1); for (let x = r % 2 * 8; x < N; x += 16) g.fillRect(x, y, 1, 8); g.fillStyle = `rgba(0,0,0,${0.02 + (r * 7 % 5) * 0.012})`; g.fillRect((r * 37) % 112, y + 1, 16, 7); }
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 10, N, 5); g.fillStyle = 'rgba(255,225,200,.16)'; g.fillRect(0, 0, N, 10);
    for (const [x, y, w, h] of win) { g.fillStyle = 'rgba(40,14,8,.62)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,220,195,.18)'; g.fillRect(x + w - 5, y + 8, 5, h - 8); const X = x + 5, Y = y + 9, W = w - 10, H = h - 12, q = g.createLinearGradient(0, Y, W * 0.6, Y + H); q.addColorStop(0, '#6f8894'); q.addColorStop(0.5, '#43555f'); q.addColorStop(1, '#2f3d46'); g.fillStyle = q; g.fillRect(X, Y, W, H); g.fillStyle = dorm ? '#d9d6cc' : '#20262b'; const n = dorm ? 3 : 4; for (let i = 0; i <= n; i++) g.fillRect(X + (W - 3) * i / n, Y, 3, H); for (const k of dorm ? [0, 0.3, 1] : [0, 0.72, 1]) g.fillRect(X, Y + (H - 3) * k, W, 3); g.fillStyle = '#d3bfa6'; g.fillRect(x - 3, y + h, w + 6, 5); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 3, y + h + 5, w + 6, 3); }
    if (dorm) { g.fillStyle = '#e4e1d7'; g.fillRect(90, 78, 30, 21); g.fillStyle = '#8b8d8f'; g.beginPath(); g.arc(101, 88, 7.5, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(90, 99, 30, 4); g.fillStyle = '#d8d3c6'; g.fillRect(122, 0, 3, N); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  const lit = canvasTex(N, N, g => { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); for (const [x, y, w, h] of win) { g.fillStyle = '#ffc868'; g.fillRect(x + 7, y + 11, w / 2 - 10, h - 16); g.fillStyle = '#7a5a2c'; g.fillRect(x + w / 2, y + 11, w / 2 - 8, h - 16); } });
  lit.wrapS = lit.wrapT = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({map: t, emissiveMap: lit, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide});
})();
const kindOf = b => /宿舍|武嶺/.test(b.name) ? 'dorm' : 'teach';
function containers(b, g) { // 兩層彩色貨櫃（照街景）：下層藍、上層黃，西南角紅色
  const xs = b.poly.map(p => p[0]), zs = b.poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = 6, d = (z1 - z0) / n, w = x1 - x0, X = (a, h, c, col, x, y, z) => box(a, h, c, col, x - b.x, y, z - b.z, g);
  for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const z = z0 + d * (i + 0.5), col = i === 2 || i === 5 && f ? '#c5303a' : f ? '#eeb02f' : '#2f4f97', y = f * 2.9 + 1.45, s = '#' + new THREE.Color(col).multiplyScalar(0.8).getHexString(); X(w, 2.8, d - 0.12, col, (x0 + x1) / 2, y, z); X(w + 0.06, 0.14, d - 0.04, '#33363b', (x0 + x1) / 2, y + 1.38, z); X(w + 0.06, 0.14, d - 0.04, '#33363b', (x0 + x1) / 2, y - 1.38, z);
    for (const e of [x0 - 0.03, x1 + 0.03]) { for (const k of [-0.5, 0.5]) X(0.14, 2.8, 0.14, '#33363b', e, y, z + k * (d - 0.2)); for (let k = -4; k <= 4; k++) X(0.05, 2.4, 0.1, s, e, y, z + k * d / 10); if (i !== 2) { X(0.1, 1.3, 1.3, '#f1efe6', e, y + 0.1, z); X(0.14, 1.1, 1.1, '#5d7f8e', e, y + 0.1, z); } } }
  for (const e of [z0 + 0.02, z1 - 0.02]) for (let f = 0; f < 2; f++) for (let k = 1; k < 30; k++) X(0.12, 2.4, 0.07, f ? '#c5303a' : '#263f7a', x0 + k * w / 30, f * 2.9 + 1.45, e);
  for (let k = 0; k < 4; k++) { X(1.6, 1.4, 0.12, '#f1efe6', x0 + 2 + k * 3.7, 4.4, z1 + 0.03); X(1.4, 1.2, 0.16, '#5d7f8e', x0 + 2 + k * 3.7, 4.4, z1 + 0.03); } X(2, 2.2, 0.16, '#33363b', x0 + 5, 1.2, z1 + 0.03);
}
const wayParts = (b, x0, z0, x1, z1) => { // 一面牆切成幾段，通道的地方標記出來
  const c = [0, 1]; if (b.ways && Math.abs(x1 - x0) < 1.2) for (const w of b.ways) if ((x0 > w[0] - 1 && x0 < w[2] + 1)) for (const z of [w[1], w[3]]) { const t = (z - z0) / (z1 - z0); if (t > 0 && t < 1) c.push(t); } c.sort((a, d) => a - d);
  return c.slice(1).map((t, i) => { const s = c[i], m = (s + t) / 2, z = z0 + (z1 - z0) * m, x = x0 + (x1 - x0) * m; return {s, t, way: !!b.ways?.some(w => x > w[0] - 1 && x < w[2] + 1 && z > w[1] && z < w[3])}; }); };
function relief(b, g) { // 樓層線和壁柱，讓牆面有深淺
  const floors = Math.max(1, Math.round(b.h / 3.5)), fh = b.h / floors, c = new THREE.Color(b.color), beam = '#' + c.clone().lerp(new THREE.Color('#e8c4a8'), 0.22).getHexString(), pier_ = '#' + c.clone().multiplyScalar(0.86).getHexString();
  b.poly.forEach(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], l = Math.hypot(x1 - x0, z1 - z0); if (l < 5) return; let nx = (z1 - z0) / l, nz = -(x1 - x0) / l; if (pip(b.poly, (x0 + x1) / 2 + nx * 0.3, (z0 + z1) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; }
    if (b.arcade && [0.25, 0.5, 0.75].some(k => pip(b.arcade.poly, x0 + (x1 - x0) * k + nx * 0.5, z0 + (z1 - z0) * k + nz * 0.5))) return; const rot = Math.atan2(-(z1 - z0), x1 - x0), at = (k, o) => [x0 + (x1 - x0) * k + nx * o - b.x, z0 + (z1 - z0) * k + nz * o - b.z];
    const m = at(0.5, 0.1); for (let f = 1; f < floors; f++) box(l + 0.3, 0.34, 0.34, beam, m[0], f * fh - 0.1, m[1], g).rotation.y = rot; const u = Math.max(1, Math.round(l / 3.4)), n = Math.max(1, Math.round(u / 3)); for (let k = 0; k <= n; k++) { const q = at(Math.round(u * k / n) / u, 0.14); if (inWay(b, q[0] + b.x, q[1] + b.z, 0.8) || b.ways?.some(w => Math.abs(q[0] + b.x - w[0]) < 2 && q[1] + b.z > w[1] - 0.5 && q[1] + b.z < w[3] + 0.5)) continue; box(0.55, b.h, 0.42, pier_, q[0], b.h / 2, q[1], g).rotation.y = rot; } });
}
const FEATURE = {
  學生活動中心(b, g) { [...'活動中心'].forEach((t, i) => goldWord(g, t, 1.7, 1.7, 900, 39.2 - b.x, 22.6 - i * 2.1, 42.4 - b.z)); },
  工學院(b, g) { // 理工長廊北端：第一扇門（關著）、花格磚牆、凹進去的第二扇門 → 中庭 → 樓梯 → 一樓大廳 → 理工一道
    const X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, v, z - b.z, g), y0 = 14.4 - b.base, c = b.color, top = b.h, yh = 21.45 - b.base, tan = '#a94a33', win = (n, x, y, z, side) => { for (let i = 0; i < n; i++) side ? X(0.14, 1.6, 2, '#33434c', x, y, z + i * 2.9) : X(2, 1.6, 0.14, '#33434c', x + i * 2.9, y, z); };
    const roof = (x0, x1, z0, z1, from) => { X(x1 - x0, top - from, z1 - z0, c, (x0 + x1) / 2, (top + from) / 2, (z0 + z1) / 2); X(x1 - x0 + 0.1, 0.3, z1 - z0 + 0.1, '#d9c7ae', (x0 + x1) / 2, top + 0.12, (z0 + z1) / 2); X(x1 - x0 - 0.1, 0.2, z1 - z0 - 0.1, '#cfcabd', (x0 + x1) / 2, from - 0.05, (z0 + z1) / 2); };
    roof(137.3, 152, 76.9, 84.1, y0 + 4.4); win(2, 152.1, y0 + 7, 79, 1); win(2, 152.1, y0 + 10.5, 79, 1); roof(172, 179.6, 75.1, 87.1, yh + 4.3); win(4, 179.72, yh + 5.6, 76.9, 1); win(4, 171.9, yh + 5.6, 76.9, 1);
    { const x = 137.18; X(0.1, 3, 3.4, '#15191b', x, y0 + 1.5, 69.6); for (let i = 0; i <= 12; i++) X(0.05, 2.9, 0.05, '#2b3136', x - 0.08, y0 + 1.5, 68 + i * 0.27); X(0.08, 0.08, 3.4, '#2b3136', x - 0.08, y0 + 2.4, 69.6); X(0.5, 5, 0.6, tan, x - 0.1, y0 + 2.5, 71.7); X(0.5, 5, 0.6, tan, x - 0.1, y0 + 2.5, 76.7); } // 第一扇門
    { const x = 137.2; X(0.12, 4.6, 4.5, '#4a241c', x, y0 + 2.4, 74.2); for (const z of [72.1, 74.2, 76.3]) X(0.16, 4.7, 0.16, '#dcd9d0', x - 0.04, y0 + 2.4, z); for (const v of [0.1, 1.7, 3.3, 4.7]) X(0.16, 0.16, 4.3, '#dcd9d0', x - 0.04, y0 + v, 74.2); for (let i = 0; i < 14; i++) for (let k = 0; k < 14; k++) (i + k) % 2 && X(0.06, 0.13, 0.13, '#8f4a35', x - 0.07, y0 + 0.4 + k * 0.32, 72.35 + i * 0.28); } // 花格磚牆
    X(1.2, 0.1, 0.3, '#fdf6d8', 141, y0 + 4.3, 80.4); X(1.2, 0.1, 0.3, '#fdf6d8', 176, yh + 4.2, 81); X(0.06, 0.55, 0.35, '#f4f2ea', 141, y0 + 1.7, 83.92);
    for (const z of [77.4, 83.6]) X(0.8, 4.5, 0.8, tan, 151.7, y0 + 2.2, z); X(3, 0.45, 0.5, '#d9d6cd', 154.2, y0 + 0.22, 77.5); X(3, 0.45, 0.5, '#d9d6cd', 154.2, y0 + 0.22, 83.5);
    for (const [z, w] of [[75.5, 0.7], [80, 0.8], [84.6, 0.8], [87, 0.6]]) X(0.9, 4.4, w, tan, 179.35, yh + 2.1, z); X(0.12, 4.2, 1.9, '#4a241c', 173, yh + 2.1, 85.8); for (const v of [0.2, 2.1, 4]) X(0.18, 0.12, 1.9, '#dcd9d0', 172.95, yh + v, 85.8); for (const z of [79.9, 84.6]) X(2.4, 0.95, 0.35, '#a5a198', 180.8, yh - 0.35, z);
    for (let i = 0; i < 22; i++) { const x = 157.5 + i * 0.68, y = Math.max(0, (i + 0.5) / 22) * (yh - y0) + y0; X(0.7, 1.1, 0.75, '#b9b5aa', x, y + 0.15, 80.3); if (i % 2) ball(rand(0.34, 0.48), pick(leafy), x - b.x, y + 0.85, 80.3 - b.z, g); } }, // 樓梯中間的花台
  國研大樓(b, g) { // 灰色翼牆、白色圓塔、屋簷
    const X = (w, h, d, c, x, y, z) => box(w, h, d, c, x - b.x, y, z - b.z, g), gray = '#9fa3a3', white = '#e6e8e6'; tube(5.6, 5.6, b.h + 3.5, 26, white, 113.5 - b.x, (b.h + 3.5) / 2, 474.5 - b.z, g); for (let f = 0; f < 5; f++) for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.36, m = X(0.75, 1, 0.12, '#3d4d57', 113.5 + Math.sin(a) * 5.62, 2.6 + f * 3.3, 474.5 + Math.cos(a) * -5.62); m.rotation.y = -a; }
    for (let i = 0; i < 9; i++) { const z = 486 + i * 3.6; X(1, 9 + (i % 9) * 0.25, 0.7, gray, 109.35, 4.6, z); X(1.2, 0.8, 3.2, gray, 109.4, 9 + i * 0.25, z); } X(24, 0.6, 67, '#c9cbc8', 121, b.h + 1.1, 503.5); X(26, 0.5, 4.5, gray, 125, 4.6, 469.6); for (let i = 0; i < 5; i++) X(0.7, 4.6, 0.7, gray, 114 + i * 5.6, 2.2, 468); const s = goldWord(g, '國際研究大樓', 9, 1.1, 118, 126 - b.x, 5.7, 469.2 - b.z, '#f7f4ea'); s.rotation.y = Math.PI; X(9.6, 1.4, 0.2, '#4b5257', 126, 5.7, 469.35); X(8, 3.4, 0.2, '#26343c', 126, 1.8, 471.3); },
  電資大樓(b, g) { // 東北角：沒有窗的牆、白色橫帶、每層一個小陽台；東側的門廳
    const X = (w, h, d, c, x, y, z) => box(w, h, d, c, x - b.x, y, z - b.z, g), fh = b.h / 10, red = '#93402f', wt = '#cfc8ba', y0 = high(294, 95) - b.base - 1.5;
    X(8.9, b.h - y0, 0.5, red, 294.9, (b.h + y0) / 2, 101.05); X(0.5, b.h - y0, 13, red, 290.85, (b.h + y0) / 2, 94.8);
    for (let f = 3; f < 10; f++) { const y = f * fh + 0.3; if (y < y0 + 2) continue; X(8.95, 0.5, 0.6, wt, 294.9, y, 101.05); X(0.6, 0.5, 13.05, wt, 290.85, y, 94.8); X(2.7, 1.15, 2.5, '#b9b3a8', 292.4, y + 0.35, 99.7); X(2.5, 1.9, 0.1, '#241c1c', 292.4, y + 1.85, 100.75); }
    X(2.7, 1.4, 2.5, '#b9b3a8', 292.4, b.h + 0.2, 99.7);
    const e = 299.05, v = high(301, 127) - b.base; X(0.3, 5.4, 17, '#2a1c1a', e + 0.12, v + 2.9, 127); for (let i = 0; i < 6; i++) X(0.9, 5.6, 0.9, '#a14a36', e + 0.6, v + 2.9, 119 + i * 3.2); X(1.1, 0.8, 17.6, '#a14a36', e + 0.6, v + 6, 127); X(1.2, 0.2, 17.8, '#d3bfa6', e + 0.6, v + 6.45, 127);
    for (const z of [123.8, 130.2]) X(0.12, 2.5, 2.4, '#d9d6cc', e + 0.32, v + 1.8, z); for (let k = 0; k < 3; k++) X(1.9 - k * 0.45, 0.17, 16.6, k % 2 ? '#c9c4b8' : '#b5afa3', e + 0.95 - k * 0.22, v + 0.1 + k * 0.17, 127); },
  H棟宿舍(b, g) { const y = high(317, 78) - b.base, X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, y + v, z - b.z, g), br = '#b0523a'; X(10.5, 2.2, 1.6, br, 317, 5, 79.3); X(10.8, 0.2, 1.8, '#d3bfa6', 317, 6.2, 79.3); X(9.6, 3.7, 0.2, '#2a2f33', 317, 1.9, 79.95); for (const k of [-4.6, -1.6, 1.6, 4.6]) X(0.5, 3.8, 0.6, br, 317 + k, 1.9, 79.7); for (const k of [-0.75, 0.75]) X(1.3, 2.6, 0.12, '#6d8791', 317 + k, 1.35, 79.75); for (const x of [-3.1, 3.1]) for (let i = 0; i < 8; i++) X(2.3, 0.12, 0.12, '#c7cac8', 317 + x, 0.6 + i * 0.4, 79.75); goldWord(g, 'H棟女生宿舍', 7.6, 1.2, 150, 317 - b.x, y + 5.05, 78.48 - b.z).rotation.y = Math.PI; },
  圖資大樓(b, g) { // 通往理工學院的空橋
    const X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, v, z - b.z, g), br = '#a34c38'; { const y0 = 14.4 - b.base, xs = [92, 100.5, 109, 117.5, 126]; X(37.4, 7.2, 3.6, br, 109.3, y0 + 9.2, 71.3); X(37.6, 0.35, 3.8, '#c9b3a2', 109.3, y0 + 5.5, 71.25); for (const f of [7.6, 11]) { X(37.5, 0.3, 3.75, '#8f3d2a', 109.3, y0 + f + 1.5, 71.25); for (let i = 0; i < 12; i++) X(2.1, 1.3, 0.12, '#33434c', 92.6 + i * 3.05, y0 + f + 0.2, 69.46); } for (const x of xs) { tube(0.55, 0.55, 5.6, 14, br, x - b.x, y0 + 2.7, 70.2 - b.z, g); MAP.walls.push({kind: 'pier', points: [[x - 0.35, 70.2], [x + 0.35, 70.2]], box: [x - 0.35, 70.2, x + 0.35, 70.2]}); } for (const [x, w] of [[96.2, 6.6], [121.7, 6.6]]) { X(w, 0.65, 0.45, '#d9d6cd', x, y0 + 0.32, 70.2); MAP.walls.push({kind: 'bed', top: 0.6, points: [[x - w / 2, 70.2], [x + w / 2, 70.2]], box: [x - w / 2, 70.2, x + w / 2, 70.2]}); } X(36, 5.2, 0.2, '#6b2f25', 109.3, y0 + 2.6, 72.75); X(6.4, 2.9, 0.16, '#e9c98a', 109.3, y0 + 1.45, 72.6); for (let i = 0; i <= 4; i++) X(0.12, 2.9, 0.2, '#2b2f33', 106.1 + i * 1.6, y0 + 1.45, 72.55); X(6.6, 0.16, 0.2, '#2b2f33', 109.3, y0 + 2.95, 72.55); for (const x of [97, 121.5]) { X(7, 1.3, 0.14, '#cfd3c9', x, y0 + 1.9, 72.6); for (let i = 0; i <= 5; i++) X(0.1, 1.3, 0.2, '#2b2f33', x - 3.5 + i * 1.4, y0 + 1.9, 72.55); } goldWord(g, '圖書與資訊大樓', 7.6, 0.8, 100, 109.3 - b.x, y0 + 4.2, 72.5 - b.z).rotation.y = Math.PI; } X(10.4, 1.5, 3.4, br, 84.4, 8.6, 80.5); X(10.4, 0.9, 3.4, br, 84.4, 11.3, 80.5); for (const z of [78.85, 82.15]) { X(10.4, 1.6, 0.1, '#4c616c', 84.4, 10.1, z); for (let i = 0; i < 9; i++) X(0.1, 1.6, 0.16, '#dfe2df', 80.2 + i * 1.05, 10.1, z); } for (let i = 0; i < 9; i++) { X(0.5, 0.85, 1, '#dddbd2', 89.2, 0.5, 84 + i * 1.35); if (i < 6) X(0.45, 0.85, 1, '#dddbd2', 128.5, 0.5, 86 + i * 1.35); } const bar = (x, z, w) => { for (const k of [-1, 1]) X(0.1, 0.95, 0.1, '#e0a02e', x + k * w / 2, 0.48, z); for (const v of [0.4, 0.95]) X(w + 0.1, 0.1, 0.1, '#e0a02e', x, v, z); }; bar(129.6, 77.2, 1.9); bar(84.6, 77.6, 2.6); for (let i = 0; i < 12; i++) for (const k of [-0.3, 0.3]) X(0.09, 0.9, 0.09, i % 2 ? '#e8c93c' : '#26282b', 80 + 0.3 + k, 0.4, 84 + i * 1.1).rotation.z = k * 1.6; X(6, 1.5, 3.4, br, 130.2, 8.6, 80.5); X(6, 0.9, 3.4, br, 130.2, 11.3, 80.5); for (const z of [78.85, 82.15]) { X(6, 1.6, 0.1, '#4c616c', 130.2, 10.1, z); for (let i = 0; i < 6; i++) X(0.1, 1.6, 0.16, '#dfe2df', 127.8 + i, 10.1, z); } },
};
const sign = text => new THREE.MeshBasicMaterial({map: canvasTex(512, 112, g => {
  g.fillStyle = '#3b1f2b'; g.fillRect(0, 0, 512, 112);
  g.fillStyle = '#fff6e6'; g.font = '900 68px "Noto Sans TC","PingFang TC",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 60, 480);
})});
function arcade(b, g) { // 長廊：磚柱、水泥梁、天花板，上面樓層蓋在走廊上
  const {line: [[ax, az], [bx, bz]], depth: D, clear: H} = b.arcade, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, s = Math.sign(D), nx = uz * s, nz = -ux * s, w = Math.abs(D), rot = Math.atan2(ux, uz), n = Math.round(l / 5.2), P = (t, o) => [ax + ux * t + nx * o - b.x, az + uz * t + nz * o - b.z];
  const face = (p, q, u) => { const k = [p[0], H, p[1], q[0], H, q[1], q[0], b.h, q[1], p[0], H, p[1], q[0], b.h, q[1], p[0], b.h, p[1]], o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(k, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute((F => [0, 0, u, 0, u, F, 0, 0, u, F, 0, F])(Math.round((b.h - H) / 3.5)), 2)); o.computeVertexNormals(); mesh(o, facade(b.color), 0, 0, 0, g); };
  face(P(0, 0), P(l, 0), Math.round(l / 3.4)); face(P(0, 0), P(0, w), 1); face(P(l, 0), P(l, w), 1);
  const slab = (o, ww, y, h, c) => { const q = P(l / 2, o); box(ww, h, l, c, q[0], y, q[1], g).rotation.y = rot; }; slab(w / 2, w, H + 0.1, 0.2, '#e8e2d6'); slab(w / 2, w + 0.1, b.h + 0.1, 0.25, '#d9c7ae'); slab(0, 0.5, b.h + 0.3, 0.8, '#efdfc6'); slab(0.55, 1.1, H - 0.2, 0.5, '#aaa498');
  for (let i = 0; i <= n; i++) { const t = Math.min(l - 0.7, Math.max(0.7, i * l / n)), q = P(t, 0.85), X = q[0] + b.x, Z = q[1] + b.z, y = high(X, Z) - b.base, m = P(t, w / 2); box(1.7, H - y + 0.6, 1.15, '#a94a33', q[0], (H + y) / 2 - 0.3, q[1], g).rotation.y = rot; box(1.76, 0.35, 1.21, '#8f3d2a', q[0], y + 0.17, q[1], g).rotation.y = rot; box(w, 0.6, 0.75, '#b7b1a5', m[0], H - 0.3, m[1], g).rotation.y = rot;
    const k = P(t, 1.82); box(0.22, 0.42, 0.24, '#1d1d20', k[0], y + 3.4, k[1], g).rotation.y = rot; MAP.walls.push({kind: 'pier', points: [[X - 0.3, Z], [X + 0.3, Z]], box: [X - 0.3, Z, X + 0.3, Z]});
    if (i < n && i % 6 !== 2 && !b.ways?.some(v => Math.abs(P(t + l / n / 2, 0)[1] + b.z - (v[1] + v[3]) / 2) < 4) && pip(b.poly, P(t + l / n / 2, w + 0.6)[0] + b.x, P(t + l / n / 2, w + 0.6)[1] + b.z)) { const c = P(t + l / n / 2, w - 0.06), v = high(c[0] + b.x, c[1] + b.z) - b.base; if (i % 3 === 0) box(0.14, 1.5, 3, '#3c4650', c[0], v + 1.6, c[1], g).rotation.y = rot; else if (i % 3 === 1) box(0.16, 1.6, 3.4, '#cfc6b6', c[0], v + 4.9, c[1], g).rotation.y = rot; } }
}
function adminFront(b, g) { // 行政大樓正面：四根圓柱、出挑的上層、弧形陽台
  const [[ax, az], [bx, bz]] = b.front, W = Math.hypot(bx - ax, bz - az), G = new THREE.Group(), con = '#bdb3a2', dk = '#22262b', br = '#a9503c'; G.position.set((ax + bx) / 2 - b.x, 0, (az + bz) / 2 - b.z); G.rotation.y = Math.atan2(-(bz - az), bx - ax); g.add(G);
  const X = (w, h, d, c, x, y, z) => box(w, h, d, c, x, y, z, G), D = 38.7;
  X(W - 5, 16, 0.5, br, 0, 8, -3.7); X(W - 2, 0.25, 6.4, '#c2bcb0', 0, 0.05, -0.6); X(24, 0.14, 1.2, '#c2bcb0', 0, -0.03, 3.1);
  for (const x of [-11, 11]) { for (const [y, h] of [[2, 3.2], [5.9, 2]]) for (const k of [-3.1, 0, 3.1]) X(2.6, h, 0.2, dk, x + k, y, -3.4); } // 一、二樓
  X(10.4, 4.3, 0.25, dk, 0, 2.2, -3.3); for (let i = -2; i <= 2; i++) X(0.1, 4.3, 0.1, '#6d747a', i * 2.1, 2.2, -3.12); X(10.4, 0.1, 0.1, '#6d747a', 0, 3.1, -3.12); X(14, 0.85, 3, con, 0, 4.9, -2.2); for (const x of [-3.4, 0, 3.4]) X(2.9, 1.7, 0.2, dk, x, 6.3, -3.3);
  for (const [y, w, d] of [[8.7, W - 4, 3.6], [12.2, W - 3, 3.8], [15.5, W - 2, 4]]) X(w, 0.75, d, con, 0, y, -d / 2 - 0.2); // 樓板
  for (const y of [10.45, 13.85]) for (let i = 0; i < 9; i++) { X(3.5, 2.3, 0.2, dk, (i - 4) * 4.25, y, -3.3); for (const k of [-0.9, 0, 0.9]) X(0.05, 2.3, 0.05, '#59606a', (i - 4) * 4.25 + k, y, -3.17); X(3.5, 0.05, 0.05, '#59606a', (i - 4) * 4.25, y, -3.17); }
  const taper = (y0, y1, w0, w1, f0, f1, c) => { const p = [[-w0 / 2, y0, f0], [w0 / 2, y0, f0], [w1 / 2, y1, f1], [-w1 / 2, y1, f1], [-w0 / 2, y0, -D], [w0 / 2, y0, -D], [w1 / 2, y1, -D], [-w1 / 2, y1, -D]], q = [[0, 1, 2, 3], [1, 5, 6, 2], [5, 4, 7, 6], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]].flatMap(([a, b, c, d]) => [a, b, c, a, c, d]).flatMap(i => p[i]), o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); o.computeVertexNormals(); mesh(o, c, 0, 0, 0, G); };
  taper(15.9, 17.6, W - 5, W + 1, -1.2, 0.8, con); taper(17.6, 20.6, W + 1, W, 0.8, 0.5, br); taper(20.6, 25.2, W, W - 3, 0.5, -0.7, br); X(W + 0.4, 0.3, 0.6, con, 0, 20.6, 0.45); X(W + 1.2, 0.3, 0.5, con, 0, 17.6, 0.75);
  for (let i = 0; i < 11; i++) { X(3.3, 1.6, 0.2, '#38505a', (i - 5) * 4.05, 19.2, 0.68); for (const k of [-0.8, 0, 0.8]) X(0.06, 1.6, 0.06, '#8d979b', (i - 5) * 4.05 + k, 19.2, 0.8); X(0.4, 2.9, 0.4, con, (i - 5.5) * 4.05, 19.1, 0.72); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) X(0.2, 1.6, 3.4, '#38505a', s * (W / 2 + 0.28), 19.2, -2.6 - i * 4.5); // 側面的窗
  const arch = new THREE.Shape(); arch.moveTo(-5, 0); arch.lineTo(5, 0); arch.lineTo(5, 0.9); arch.quadraticCurveTo(0, 2.6, -5, 0.9); arch.closePath(); for (const [k, c, z] of [[1.08, '#8a3a2a', 0.42], [1, '#ecd9ae', 0.5]]) { const m = mesh(new THREE.ShapeGeometry(arch, 8), c, 0, 20.95, z, G); m.scale.set(k, k, 1); m.rotation.x = -0.25; } for (let i = -4; i <= 4; i++) X(0.07, 1.5, 0.06, '#b79a68', i * 1.1, 21.7, 0.42).rotation.x = -0.25;
  const hue = [['#d8487a', '#f0a24a', '#bfe0d6'], ['#3f97a8', '#8fcbbf', '#f3e7bd'], ['#d99a3a', '#f3d98a', '#c8e2d8'], ['#3f8fb0', '#9ad0cb', '#e9efd8']]; // 四根圓柱，下半段彩繪
  [-16.8, -6.4, 6.4, 16.8].forEach((x, i) => { tube(0.75, 0.75, 16, 14, con, x, 8, -0.6, G); hue[i].forEach((c, k) => tube(0.79, 0.79, 1.75, 14, c, x, 1 + k * 1.75, -0.6, G)); X(1, 0.9, 2.2, con, x, 15.6, 0.1); });
  tube(6.2, 5.9, 2.3, 26, br, 0, 9.3, -2.6, G); tube(6.35, 6.35, 0.3, 26, con, 0, 10.5, -2.6, G); tube(6, 6, 0.35, 26, con, 0, 8.05, -2.6, G); for (let i = 0; i <= 18; i++) { const a = -1.35 + i * 0.15; X(0.06, 0.8, 0.06, '#2b2b2e', Math.sin(a) * 6.1, 11, -2.6 + Math.cos(a) * 6.1); } const ring = mesh(new THREE.TorusGeometry(6.1, 0.05, 5, 24, Math.PI), '#2b2b2e', 0, 11.4, -2.6, G); ring.rotation.x = Math.PI / 2;
  const word = (t, w, h, px, x, y, z, c = '#e8c069', bend) => { const m = new THREE.Mesh(bend ? new THREE.CylinderGeometry(bend, bend, h, 18, 1, true, -w / bend / 2, w / bend) : new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({transparent: true, map: canvasTex(1024, Math.round(1024 * h / w), g => { g.fillStyle = c; g.font = `900 ${px}px "Noto Sans TC","PingFang TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 512 * h / w, 1000); })})); m.position.set(x, y, z); G.add(m); return m; };
  word('行　政　大　樓', 9.4, 1.5, 120, 0, 9.55, -2.6, '#ecc774', 6.27); word('Administration Building', 6, 0.5, 70, 0, 8.65, -2.6, '#d8b878', 6.2); word('National Sun Yat-sen University', 10.5, 0.7, 60, 0, 4.92, -0.66, '#8a5a2a'); word('國　立　中　山　大　學', 24, 1.4, 56, 0, 24.2, -0.36, '#e0b565').rotation.x = -0.25;
  for (const x of [-13.6, 13.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7), new THREE.MeshLambertMaterial({map: canvasTex(128, 344, g => { const r = g.createLinearGradient(0, 0, 0, 344); r.addColorStop(0, '#a9dbe6'); r.addColorStop(0.45, '#f5f3e6'); r.addColorStop(0.8, '#f2a9b8'); r.addColorStop(1, '#d8487a'); g.fillStyle = r; g.fillRect(0, 0, 128, 344); g.strokeStyle = '#3f97a8'; g.lineWidth = 7; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 60 + i * 22); g.bezierCurveTo(40, 20 + i * 22, 80, 110 + i * 22, 128, 60 + i * 22); g.stroke(); } })})); m.position.set(x, 4, -3); G.add(m); }
  for (const x of [-6.6, 6.6]) { X(2, 1.5, 2.4, '#a8a196', x, 0.75, 3.2); X(2.2, 0.2, 2.6, '#b9b2a6', x, 1.55, 3.2); const s = '#79756d'; X(0.85, 0.7, 1.4, s, x, 2, 3); X(0.9, 1.2, 0.7, s, x, 2.5, 3.5).rotation.x = -0.15; ball(0.62, s, x, 3.3, 3.75, G); X(0.5, 0.4, 0.35, s, x, 3.15, 4.3); for (const k of [-0.28, 0.28]) X(0.24, 1, 0.24, s, x + k, 2.1, 4.05); } // 石獅
  tube(0.05, 0.06, 5, 6, '#d8d8d2', 0, 27.6, -1.6, G); X(1.9, 1.2, 0.04, '#d0202c', 1, 29.3, -1.6); X(0.95, 0.6, 0.06, '#1f3f94', 0.5, 29.6, -1.6);
  for (const s of [-1, 1]) { // 兩側花圃：修剪成一層層的松、圓球灌木、白花盆
    for (const [x, z] of [[17.5, 6.5], [20.5, 9]]) { tube(0.1, 0.16, 3.4, 6, '#6b5744', s * x, 1.7, z, G); for (let i = 0; i < 7; i++) { const a = i * 2.2, m = ball(0.75 - i * 0.06, pick(leafy), s * x + Math.sin(a) * (0.85 - i * 0.1), 0.9 + i * 0.42, z + Math.cos(a) * (0.85 - i * 0.1), G); m.scale.y = 0.5; } }
    for (const [x, z, r] of [[14.6, 9, 0.8], [16, 11, 0.9], [20, 12.5, 1]]) ball(r, '#7f9a3a', s * x, r * 0.6, z, G); X(8, 0.7, 0.8, '#4a7a3b', s * 17, 0.3, 13.6); X(7, 0.5, 1, '#d9b93f', s * 17.4, 0.25, 14.7); X(8.5, 0.12, 11, '#8a9a52', s * 17.4, 0.02, 9);
    for (const x of [10.5, 13]) { tube(0.9, 0.5, 0.7, 12, '#e9e6de', s * x, 0.45, 4.2, G); for (let i = 0; i < 6; i++) { const m = X(0.12, 1.4, 0.3, '#4f8a45', s * x, 1.2, 4.2); m.rotation.set(0.75, i * 1.05, 0, 'YXZ'); m.translateY(0.3); } } }
  const pier = (x, z) => { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position), a = v.x + b.x, c = v.z + b.z; MAP.walls.push({kind: 'pier', points: [[a - 0.4, c], [a + 0.4, c]], box: [a - 0.4, c, a + 0.4, c]}); }; for (const x of [-16.8, -6.4, 6.4, 16.8]) pier(x, -0.6); for (const x of [-6.6, 6.6]) pier(x, 3.2);
}
const board = (g, t, sub_, bg, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: canvasTex(512, Math.round(512 * h / w), c => { const H = 512 * h / w; c.fillStyle = bg; c.fillRect(0, 0, 512, H); c.fillStyle = '#ffffff22'; c.beginPath(); c.ellipse(420, H, 170, H * 0.45, 0, 0, 7); c.fill(); c.fillStyle = '#fdfbf2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${H * 0.5 | 0}px "Noto Sans TC","PingFang TC",sans-serif`; c.fillText(t, 256, H * (sub_ ? 0.4 : 0.54), 480); if (sub_) { c.font = `700 ${H * 0.2 | 0}px sans-serif`; c.fillText(sub_, 256, H * 0.8, 480); } })})); m.position.set(x, y, z); g.add(m); return m; };
function wingFront(b, g) { // 活動中心東翼：一層層外挑的磚牆板、內縮的暗窗帶（照使用者的照片）
  const X = (w, h, d, c, x, v, z) => box(w, h, d, c, x - b.x, v, z - b.z, g), br = '#b5604b', br2 = '#a8553f', dk = '#23292d', gl = '#52656e', con = '#a9a69c', x0 = 43.4, x1 = 87.4, W = x1 - x0, m = (x0 + x1) / 2, Z = 42.0;
  X(W, b.h - 0.3, 0.12, dk, m, b.h / 2 - 0.1, Z);
  for (const [y, h, d, c, a = x0, e = x1] of [[3.4, 1.6, 1.3, br, x0, 74], [7.8, 2, 1.1, br], [11.7, 2.4, 1.5, br2], [16.8, 3.8, 1.1, br]]) X(e - a, h, d, c, (a + e) / 2, y, Z + d / 2);
  X(13, 2.9, 2.1, br, 80.9, 11.6, Z + 1.05); X(10.6, 3.2, 1.7, br2, 82.1, 8.3, Z + 0.85); X(1.6, 11.6, 1.7, br, x0 + 0.8, 5.8, Z + 0.85); // 右端外挑的量體、左邊的柱
  for (const x of [54.6, 63.4, 72.2, 81]) { X(0.8, 2.7, 0.8, con, x, 5.5, Z + 0.5); X(0.8, 1.8, 0.5, con, x, 9.7, Z + 0.25); X(0.8, 2.1, 0.5, con, x, 13.9, Z + 0.25); }
  for (const [y, h] of [[9.65, 1.6], [13.9, 1.9]]) { X(W - 3, h, 0.08, gl, m, y, Z + 0.1); for (let x = x0 + 2; x < x1; x += 1.45) X(0.09, h, 0.1, '#1c2124', x, y, Z + 0.16); X(W - 3, 0.09, 0.1, '#1c2124', m, y + 0.35, Z + 0.16); }
  X(20, 0.07, 0.07, '#e6e8e6', 54, 4.55, Z + 1.2); for (let x = 45; x < 64; x += 2.2) X(0.06, 0.4, 0.06, '#e6e8e6', x, 4.35, Z + 1.2); // 走廊扶手
  const ac = (x, y, z, s = 1) => { X(1.1 * s, 0.85 * s, 0.45, '#e4e2da', x, y, z); const f = tube(0.3 * s, 0.3 * s, 0.06, 12, '#6d7073', x - 0.12 - b.x, y, z + 0.24 - b.z, g); f.rotation.x = Math.PI / 2; }; for (let i = 0; i < 4; i++) ac(64.8 + i * 1.7, 13.4, Z + 1.2); for (const [x, y] of [[63.6, 3], [63.6, 3.9], [65.2, 3], [65.2, 3.9], [67.4, 3.3], [68.9, 3.3]]) ac(x, y, Z + 1.6, 1); X(1.2, 2.4, 0.7, '#dcdad2', 61.6, 3.1, Z + 1.7); ac(46.4, 9.4, Z + 0.7);
  for (let i = 0; i < 12; i++) { const x = 65 + i * 1.5, q = X(0.35, 0.9, 0.35, i % 3 ? '#9c2f52' : '#4a7a3b', x, 4.7, Z + 0.5); q.rotation.y = i; } // 走廊邊的盆栽
  board(g, '校園書局', 'Campus Bookstore', '#1f4a36', 8.4, 1.9, 50.2 - b.x, 8.1, Z + 1.75 - b.z); board(g, '郵局　POST', '', '#1c8f55', 6.4, 1.4, 66.4 - b.x, 7.9, Z + 1.2 - b.z); board(g, '附設醫務室', 'Clinic', '#2f9f78', 4.6, 1.2, 84.4 - b.x, 7.6, Z + 1.8 - b.z);
  const L = (x, z) => high(x, z) - b.base; for (let x = 66; x < 86; x += 1.3) { const y = L(x, 44.6); X(1.35, 0.7, 0.9, pick(['#3f6b34', '#4a7a3b']), x, y + 0.3, 43.9); X(1.35, 0.45, 0.8, pick(['#e3c33a', '#d9b93f', '#e8e4d2']), x, y + 0.2, 44.7); X(1.32, 0.4, 0.25, '#a5a198', x, y + 0.15, 45.4).rotation.z = 0.04; }
  for (const [x, c] of [[62.2, '#1f7a46'], [63.3, '#c62f38']]) { const y = L(x, 45); X(0.75, 1, 0.55, c, x, y + 0.95, 45); X(0.8, 0.12, 0.6, c, x, y + 1.5, 45); X(0.2, 0.5, 0.2, '#4b4f4c', x, y + 0.25, 45); } // 郵筒
}
const TEAL = (() => { const t = canvasTex(128, 64, c => { const G = c.createLinearGradient(0, 0, 40, 64); G.addColorStop(0, '#8fe0cf'); G.addColorStop(0.5, '#4fae9f'); G.addColorStop(1, '#2f7f78'); c.fillStyle = G; c.fillRect(0, 0, 128, 64); c.fillStyle = '#23383c55'; c.fillRect(64, 0, 32, 64); c.fillStyle = '#eef1ef'; for (let i = 0; i < 4; i++) c.fillRect(i * 32, 0, 4, 64); c.fillRect(0, 0, 128, 3); c.fillRect(0, 61, 128, 3); }); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({map: t}); })();
function hotel(b, g) { // 西子灣沙灘會館：白色外斜樓板、藍綠帶狀窗、屋頂圓形瞭望塔
  const V = b.poly.map(([x, z]) => [x - b.x, z - b.z]), n = V.length, area = V.reduce((s, p, i) => { const q = V[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1, N = V.map((p, i) => { const q = V[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l * sg, -(q[0] - p[0]) / l * sg]; });
  const out = d => V.map((p, i) => { const a = N[(i + n - 1) % n], c = N[i], k = Math.max(0.45, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) / k * d, p[1] + (a[1] + c[1]) / k * d]; });
  const WHITE = new THREE.MeshLambertMaterial({color: '#fbfbf8'});
  const band = (d0, y0, d1, y1, m) => { const A = out(d0), B = out(d1), P = [], U = [], Q = [], glassy = m === TEAL; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.max(1, Math.round(Math.hypot(V[j][0] - V[i][0], V[j][1] - V[i][1]) / 5.6)), q = [[A[i], y0, 0, 0], [A[j], y0, l, 0], [B[j], y1, l, 1], [B[i], y1, 0, 1]], up = glassy ? 0.2 : 1.1, s = Math.hypot(1, up); for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) { P.push(q[k][0][0], q[k][1], q[k][0][1]); U.push(q[k][2], q[k][3]); Q.push(N[i][0] / s, up / s, N[i][1] / s); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); const M = mesh(o, glassy ? TEAL : WHITE, 0, 0, 0, g); M.receiveShadow = false; };
  const W = '#f5f6f3', F = b.h / 4; for (let f = 0; f < 4; f++) { const y = f * F; band(0, y, 0, y + F - 1.45, TEAL); band(0, y + F - 1.45, 0.95, y + F, W); band(0.95, y + F, 0, y + F, '#e4e6e2'); band(0, y - 0.02, 0.1, y + 0.45, W); }
  V.forEach((p, i) => { const q = V[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k <= Math.floor(l / 11); k++) { const t = l < 11 ? 0 : k / Math.floor(l / 11), c = N[i]; box(0.5, b.h, 0.5, W, p[0] + (q[0] - p[0]) * t - c[0] * 0.24, b.h / 2, p[1] + (q[1] - p[1]) * t - c[1] * 0.24, g).rotation.y = Math.atan2(c[0], c[1]); } });
  const roof = plate(b.poly, '#dfe1dc', b.h, g); roof.position.set(-b.x, b.h, -b.z); roof.castShadow = true;
  const x = -27.5 - b.x, z = 409 - b.z, y = b.h, T = (r1, r0, h, v, c) => tube(r1, r0, h, 30, c, x, y + v + h / 2, z, g); T(4.6, 4.6, 1.4, 0, W); T(7.6, 6, 1.7, 1.3, W); T(7.9, 7.5, 2.1, 3, '#2b3438'); T(8.6, 8.2, 1.3, 5.1, W); T(8.3, 8.6, 0.3, 6.4, '#e4e6e2'); T(3.9, 4.1, 2.2, 6.6, W);
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, m = box(0.22, 2.3, 0.6, W, x + Math.sin(a) * 7.85, y + 4.05, z + Math.cos(a) * 7.85, g); m.rotation.set(0.17, a, 0, 'YXZ'); }
  const e = goldWord(g, '西子灣沙灘會館', 11, 1.25, 118, 2.15 - b.x, b.h - 0.65, 383 - b.z, '#4a5a60'); e.rotation.set(0, Math.PI / 2, 0); box(0.12, 1.5, 12, W, 2.05 - b.x, b.h - 0.65, 383 - b.z, g); // 面蓮海路的入口
  { const lx = 1.1 - b.x; box(3.4, 0.35, 9, W, lx + 1.6, 3.5, 374 - b.z, g); for (const k of [-3.8, 3.8]) box(0.4, 3.6, 0.4, W, lx + 2.9, 1.7, 374 + k - b.z, g); box(0.2, 2.8, 6, '#2f4a50', lx + 0.15, 1.4, 374 - b.z, g); }
  for (let i = 0; i < 6; i++) { const X = -52 - b.x, Z = 382 + i * 6.2 - b.z, h = high(-52, 382 + i * 6.2) - b.base, th = i % 3 === 1; tube(0.05, 0.05, 2.6, 5, '#8a6a48', X, h + 1.3, Z, g); mesh(new THREE.ConeGeometry(1.9, th ? 1.2 : 0.6, 10), th ? '#c9a463' : '#f5f2e8', X, h + 2.7, Z, g); for (const k of [-0.95, 0.95]) { box(2, 0.14, 0.7, '#a9713f', X, h + 0.35, Z + k, g); box(0.8, 0.12, 0.7, '#a9713f', X + 1.25, h + 0.55, Z + k, g).rotation.z = 0.6; } } // 沙灘傘與躺椅
}
function blockBuilding(b) {
  const g = new THREE.Group();
  if (b.style === 'admin' && !b.part) { g.add(blockBuilding({...b, part: true, h: 16})); adminFront(b, g); return bake(g); }
  if (b.style === 'library' && !b.part) { g.add(blockBuilding({...b, part: true, h: 33})); libraryFront(b, g); FEATURE[b.name](b, g); return bake(g); }
  if (b.style === 'cafe' && !b.part) { g.add(blockBuilding({...b, part: true, poly: b.poly.filter(p => p[0] < 1)})); cafeFront(b, g); return bake(g); }
  if (b.style === 'gym' && !b.part) { g.add(blockBuilding({...b, part: true, h: 10})); gymFront(b, g); return bake(g); }
  if (b.style === 'wing' && !b.part) { g.add(blockBuilding({...b, part: true})); wingFront(b, g); return bake(g); }
  if (b.name === '中山貨櫃創業基地') { containers(b, g); return bake(g); }
  if (b.style === 'hotel') { hotel(b, g); return bake(g); }
  if (b.style === 'tunnel') { tunnelFront(b, g); return bake(g); }
  if (b.style === 'tunnel-old') {
    box(b.w, b.h, b.d, b.color, 0, b.h / 2, 0, g);
    mesh(new THREE.CircleGeometry(4.6, 24, 0, Math.PI), new THREE.MeshBasicMaterial({color: '#1d1318'}), -b.w / 2 - 0.05, 0.05, 0, g).rotation.y = -Math.PI / 2;
    mesh(new THREE.TorusGeometry(4.8, 0.4, 6, 24, Math.PI), '#e7dcc8', -b.w / 2, 0, 0, g).rotation.y = -Math.PI / 2;
    return g;
  }
  // 依真實外框拉出牆面
  const p = [], uv = [], floors = Math.max(1, Math.round(b.h / 3.5));
  for (const ring of [b.poly, ...b.holes]) ring.forEach(([x0, z0], i) => {
    const [x1, z1] = ring[(i + 1) % ring.length], u = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3.4)); if (Math.hypot(x1 - x0, z1 - z0) < 0.05) return;
    const [a, c, d, e] = [x0 - b.x, z0 - b.z, x1 - b.x, z1 - b.z];
    for (const {s, t, way} of wayParts(b, x0, z0, x1, z1)) { const A = a + (d - a) * s, C = c + (e - c) * s, D = a + (d - a) * t, E = c + (e - c) * t, y = way ? 3.45 : 0, v = y / b.h * floors; p.push(A, y, C, D, y, E, D, b.h, E, A, y, C, D, b.h, E, A, b.h, C); uv.push(u * s, v, u * t, v, u * t, floors, u * s, v, u * t, floors, u * s, floors); }
  });
  for (const w of b.ways ?? []) { const lo = -2.6, len = w[2] - w[0] - 1.3, X = (w[0] + w[2]) / 2 + 0.3, zc = (w[1] + w[3]) / 2; for (const z of [w[1] - 0.12, w[3] + 0.12]) { box(len, 3.45 - lo, 0.26, '#a94a33', X - b.x, (3.45 + lo) / 2, z - b.z, g); box(len, 0.12, 0.3, '#d9c7ae', X - b.x, 3.2, z - b.z, g); } box(len, 0.2, w[3] - w[1] + 0.4, '#e8e2d6', X - b.x, 3.5, zc - b.z, g); for (const k of [-3, 1.5]) box(1.1, 0.08, 0.3, '#fdf6d8', X + k - b.x, 3.36, zc - b.z, g); box(0.5, 0.55, w[3] - w[1] + 0.9, '#d9c7ae', w[0] + 0.9 - b.x, 3.65, zc - b.z, g); for (const z of [w[1] - 0.3, w[3] + 0.3]) box(0.5, 6, 0.5, '#8f3d2a', w[0] + 0.9 - b.x, 0.4, z - b.z, g); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  if (pip(b.poly, (b.poly[0][0] + b.poly[1][0]) / 2 - (b.poly[1][1] - b.poly[0][1]) * 0.01, (b.poly[0][1] + b.poly[1][1]) / 2 + (b.poly[1][0] - b.poly[0][0]) * 0.01) === (geo.attributes.normal.getX(0) * -(b.poly[1][1] - b.poly[0][1]) + geo.attributes.normal.getZ(0) * (b.poly[1][0] - b.poly[0][0]) > 0)) {
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + k], p[i + 3 + k]] = [p[i + 3 + k], p[i + k]]; // 牆面朝外，光影才正確
    for (let i = 0; i < uv.length; i += 6) for (let k = 0; k < 2; k++) [uv[i + k], uv[i + 2 + k]] = [uv[i + 2 + k], uv[i + k]];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  }
  mesh(geo, b.style === 'gym' ? b.color : b.style === 'cafe' ? '#e2dcc3' : facade(b.color, kindOf(b)), 0, 0, 0, g);
  if (b.arcade) arcade(b, g); if (!b.style) relief(b, g); if (!b.style) FEATURE[b.name]?.(b, g);
  const roof = plate(b.poly, '#d9c7ae', b.h, g, b.holes); roof.position.set(-b.x, b.h, -b.z); roof.castShadow = true;
  b.poly.forEach(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], l = Math.hypot(x1 - x0, z1 - z0); if (l > 1) box(0.5, 0.8, l + 0.4, '#efdfc6', (x0 + x1) / 2 - b.x, b.h + 0.3, (z0 + z1) / 2 - b.z, g).rotation.y = Math.atan2(x1 - x0, z1 - z0); });
  return bake(g);
}
const wholeFloor = (b, y) => { const fh = b.h / Math.max(1, Math.round(b.h / 3.5)), f = Math.floor(y / fh), r = y / fh - f; return r < 0.02 ? y : r < 0.27 ? (f + 0.3) * fh - 0.4 : (f + 0.94) * fh - 0.4; }; // 土埋到窗戶一半的那層，整層做成水泥牆，不留半截窗
const footing = new THREE.MeshLambertMaterial({color: '#a39a8d', side: THREE.DoubleSide, flatShading: true});
await document.fonts.load('900 68px "Noto Sans TC"', '文學院').catch(() => {});
for (const b of MAP.buildings) {
  b.box = boxOf(b.poly); b.root = new THREE.Group(); scene.add(b.root);
  const hs = b.poly.flatMap(([x, z], i) => { const q = b.poly[(i + 1) % b.poly.length]; return [high(x, z), high((x + q[0]) / 2, (z + q[1]) / 2)]; }).sort((a, c) => a - c);
  b.base = b.style === 'tunnel' ? high(b.x - Math.cos(rad(b.angle)) * b.w / 2, b.z + Math.sin(rad(b.angle)) * b.w / 2) : b.arcade ? high((b.arcade.line[0][0] + b.arcade.line[1][0]) / 2, (b.arcade.line[0][1] + b.arcade.line[1][1]) / 2) : baseOf(b); b.top = b.base + b.h + 0.6; b.root.position.set(b.x, b.base, b.z);
  { const p = [], low = hs[0] - b.base - 1.5; // 地基：往下補到地面以下，坡上才不會懸空
    b.poly.forEach(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], a = x0 - b.x, c = z0 - b.z, d = x1 - b.x, e = z1 - b.z; for (const {s, t, way} of wayParts(b, x0, z0, x1, z1)) { if (way) continue; const A = a + (d - a) * s, C = c + (e - c) * s, D = a + (d - a) * t, E = c + (e - c) * t; p.push(A, low, C, D, low, E, D, 0, E, A, low, C, D, 0, E, A, 0, C); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); mesh(g, footing, 0, 0, 0, b.root);
    if (!b.style) { const fh = b.h / Math.max(1, Math.round(b.h / 3.5)), P = [], U = []; for (const {a, c, d, e, l, n} of b.poly.map(([x0, z0], i) => { const [x1, z1] = b.poly[(i + 1) % b.poly.length], l = Math.hypot(x1 - x0, z1 - z0); let nx = (z1 - z0) / (l || 1), nz = -(x1 - x0) / (l || 1); if (pip(b.poly, (x0 + x1) / 2 + nx * 0.3, (z0 + z1) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; } const n = Math.max(1, Math.round(l / 3.4)), at = t => high(x0 + (x1 - x0) * t + nx * 0.7, z0 + (z1 - z0) * t + nz * 0.7) - b.base; return {a: [x0 - b.x + nx * 0.03, z0 - b.z + nz * 0.03], c: [x1 - b.x + nx * 0.03, z1 - b.z + nz * 0.03], d: at, l, n}; })) { if (l < 3) continue; // 一樓以下露出來的樓層也做成磚牆和窗
        for (let k = 0; k < n; k++) { const y = Math.max(d(k / n), d((k + 1) / n)), m = Math.floor((-y - 0.35 * fh) / fh + 0.35); if (m < 1) continue; { const X = a[0] + (c[0] - a[0]) * (k + 0.5) / n + b.x, Z = a[1] + (c[1] - a[1]) * (k + 0.5) / n + b.z; if (b.ways?.some(w => X > w[0] - 1 && X < w[2] + 1 && Z > w[1] - 1.8 && Z < w[3] + 1.8)) continue; } const p = [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n], q = [a[0] + (c[0] - a[0]) * (k + 1) / n, a[1] + (c[1] - a[1]) * (k + 1) / n]; P.push(p[0], -m * fh, p[1], q[0], -m * fh, q[1], q[0], 0, q[1], p[0], -m * fh, p[1], q[0], 0, q[1], p[0], 0, p[1]); U.push(0, 0, 1, 0, 1, m, 0, 0, 1, m, 0, m); } }
      if (P.length) { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.computeVertexNormals(); mesh(o, facade(b.color, kindOf(b)), 0, 0, 0, b.root); } } }
  { const E = [...b.poly, b.poly[0]], g = new THREE.Group(); let cx = 0, any = false; // 土比一樓地板高的地方
    for (let i = 1; i < E.length; i++) { const [x0, z0] = E[i - 1], [x1, z1] = E[i], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.6) continue; let nx = (z1 - z0) / l, nz = -(x1 - x0) / l; if (pip(b.poly, (x0 + x1) / 2 + nx * 0.3, (z0 + z1) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; } const n = Math.max(1, Math.round(l / 3)), at = k => { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; return [x, z, high(x + nx * 0.7, z + nz * 0.7) - b.base]; };
      if (b.style && b.style !== 'gym' || b.arcade && Math.abs(x0 - x1) < 2 && l > 100) continue; for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1), h = b.style ? Math.max(p[2], q[2]) : wholeFloor(b, Math.max(p[2], q[2])); if (h < 0.3) continue; any = true; const m = box(l / n + 0.02, h + 0.5, 0.24, '#a39a8d', (p[0] + q[0]) / 2 - b.x + nx * 0.06, (h + 0.5) / 2 - 0.1, (p[1] + q[1]) / 2 - b.z + nz * 0.06, g); m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); } } if (any) b.root.add(bake(g)); }
  b.block = blockBuilding(b); b.root.add(b.block); if (b.style === 'tunnel') b.block.rotation.y = rad(b.angle);
  if (!b.name || b.style) continue; const boards = (b.parts ?? [b]).map(p => ({p, m: sign(p.name)})), boardAt = (x, z) => boards.reduce((a, c) => Math.hypot(c.p.x - x, c.p.z - z) < Math.hypot(a.p.x - x, a.p.z - z) ? c : a).m;
  const put = (x, y, z, r, w = 9) => { if (MAP.scenes.some(s => s.props.some(p => p.type === 'hall' && Math.hypot(p.x - b.x - x, p.z - b.z - z) < 10))) return; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4.57), boardAt(b.x + x, b.z + z)); q.position.set(x, y, z); q.rotation.y = r; b.root.add(q); };
  if (b.style === 'tunnel') { const a = rad(b.angle), o = b.w / 2 + 0.7; put(-Math.cos(a) * o, 7.6, Math.sin(a) * o, a - Math.PI / 2); continue; }
  const edges = b.poly.map((p, i) => { const q = b.poly[(i + 1) % b.poly.length]; return {p, q, l: Math.hypot(q[0] - p[0], q[1] - p[1])}; }).sort((a, c) => c.l - a.l).slice(0, 5); // 最長的幾面牆掛招牌
  for (const {p, q, l} of edges) { if (l < 6) continue;
    let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; const cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2; if (pip(b.poly, cx + nx * 0.5, cz + nz * 0.5)) { nx = -nx; nz = -nz; }
    for (let k = 0, n = Math.max(1, Math.round(l / 60)); k < n; k++) { const t = (k + 0.5) / n; const wx = p[0] + (q[0] - p[0]) * t, wz = p[1] + (q[1] - p[1]) * t; put(wx + nx * 0.35 - b.x, Math.min(Math.max(4.6, high(wx + nx * 2, wz + nz * 2) - b.base + 4.2), b.h - 1.4), p[1] + (q[1] - p[1]) * t + nz * 0.35 - b.z, Math.atan2(nx, nz), Math.min(9, l * 0.8)); }
  }
}

/* ==================== 模型匯入 ==================== */
const loader = new GLTFLoader(), mixers = new Set();
function fit(gltf, size, scale, rotate) { // 自動置中、貼地、縮放
  const inner = cloneRig(gltf.scene), wrap = new THREE.Group();
  inner.rotation.y = rad(rotate); inner.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(inner), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  const k = Math.min(size[0] / (s.x || 1), size[1] / (s.y || 1), size[2] / (s.z || 1)) * scale;
  inner.position.set(-c.x, -bb.min.y, -c.z); wrap.add(inner); wrap.scale.setScalar(k);
  wrap.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  if (gltf.animations.length) { wrap.mixer = new THREE.AnimationMixer(inner); wrap.mixer.clipAction(gltf.animations[0]).play(); }
  return wrap;
}
function swap(holder, block, gltf, size, scale, rotate) {
  if (holder.custom) { holder.remove(holder.custom); mixers.delete(holder.custom.mixer); holder.custom = null; }
  block.visible = !gltf;
  if (!gltf) return;
  holder.custom = fit(gltf, size, scale, rotate); holder.add(holder.custom);
  if (holder.custom.mixer) mixers.add(holder.custom.mixer);
}
const SIZE = {car: [2, 1.8, 4.4], moto: [0.8, 1.25, 1.9], monkey: [1.3, 1.3, 1.5]};
const kinds = {car: {name: '所有汽車'}, moto: {name: '所有機車'}, monkey: {name: '所有猴子'}};
for (const k in kinds) Object.assign(kinds[k], {model: null, scale: 1, rotate: 0}, MAP.models[k]);
const dress = (kind, o) => swap(o.root, o.block, kinds[kind].gltf, SIZE[kind], kinds[kind].scale, kinds[kind].rotate);
const target = id => kinds[id] ?? MAP.buildings.find(b => b.id === id);
function refresh(id) {
  if (kinds[id]) { for (const o of id === 'monkey' ? monkeys : vehicles.filter(v => v.type === id)) dress(id, o); return; }
  const b = target(id); swap(b.root, b.block, b.gltf, [b.w, b.h, b.d], b.scale, b.rotate); if (b.root.custom) b.root.custom.rotation.y = rad(b.angle);
}
function discard(o) { scene.remove(o.root); mixers.delete(o.root.custom?.mixer); }

/* ==================== 人、車、猴子的外形 ==================== */
// 車證：猴子騎機車
function drawPermit(g) {
  const o = (x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
  const line = (w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  o(128, 128, 126, '#fff6e6'); o(128, 128, 114, '#ff8a2a'); 
  for (const x of [78, 182]) { o(x, 186, 25, '#2b1b22'); o(x, 186, 10, '#fff6e6'); }
  line(20, '#1f7f8c', [70, 160], [120, 164], [150, 164], [172, 112]); line(9, '#2b1b22', [160, 108], [184, 104]);
  line(17, '#6f4a30', [98, 150], [128, 138], [136, 162]); o(100, 128, 24, '#6f4a30', 32); line(11, '#6f4a30', [106, 112], [140, 122], [166, 106]);
  line(8, '#6f4a30', [80, 150], [54, 140], [52, 112], [66, 104]);
  o(112, 78, 30, '#6f4a30'); o(84, 78, 10, '#f0b79a'); o(120, 84, 21, '#f0b79a', 19); o(114, 78, 4, '#2b1b22'); o(129, 78, 4, '#2b1b22'); line(4, '#2b1b22', [113, 92], [122, 96], [131, 91]);
}
const permitMat = new THREE.MeshBasicMaterial({map: canvasTex(256, 256, drawPermit, $('permit')), transparent: true, alphaTest: 0.5});
const permitGeo = new THREE.CircleGeometry(0.19, 24);
// 教職員停車證：掛在車窗的藍色吊牌，猴子開汽車
function drawStaff(g) {
  g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(4, 4, 184, 248, 20); g.fill(); g.fillStyle = '#1f5fa8'; g.beginPath(); g.roundRect(14, 14, 164, 228, 14); g.fill();
  g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(66, 24, 60, 14, 7); g.fill();
  const o = (x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
  o(96, 84, 27, '#6f4a30'); o(70, 84, 9, '#f0b79a'); o(122, 84, 9, '#f0b79a'); o(96, 90, 19, '#f0b79a', 17); o(89, 84, 4, '#2b1b22'); o(103, 84, 4, '#2b1b22');
  g.fillStyle = '#ff8a2a'; g.beginPath(); g.roundRect(34, 108, 124, 40, 14); g.fill(); o(60, 150, 15, '#2b1b22'); o(132, 150, 15, '#2b1b22'); o(46, 124, 7, '#fff3c0'); o(146, 124, 7, '#fff3c0');
  g.fillStyle = '#fff6e6'; g.font = '900 44px "Noto Sans TC","PingFang TC",sans-serif'; g.textAlign = 'center'; g.fillText('教職員', 96, 216);
}
const staffMat = new THREE.MeshBasicMaterial({map: canvasTex(192, 256, drawStaff, $('staff')), transparent: true, alphaTest: 0.5}), staffGeo = new THREE.PlaneGeometry(0.42, 0.56);

function limb(g, x, y, c, w, h) { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); box(w, h, w, c, 0, -h / 2, 0, p); return p; }
function makePerson({shirt, trousers, hair, cap, vest}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  box(0.6, 0.72, 0.34, vest ?? shirt, 0, 1.12, 0, body); if (vest) box(0.62, 0.1, 0.36, '#fff6e6', 0, 1.1, 0, body);
  ball(0.25, '#e9b48c', 0, 1.72, 0, body);
  if (cap) { tube(0.27, 0.27, 0.16, 10, cap, 0, 1.92, 0, body); box(0.34, 0.05, 0.24, cap, 0, 1.86, 0.28, body); }
  else { const h = ball(0.27, hair, 0, 1.8, -0.05, body); h.scale.y = 0.8; }
  bake(body);
  const parts = [limb(root, -0.16, 0.78, trousers, 0.22, 0.78), limb(root, 0.16, 0.78, trousers, 0.22, 0.78), limb(root, -0.4, 1.44, shirt, 0.17, 0.66), limb(root, 0.4, 1.44, shirt, 0.17, 0.66)];
  scene.add(root); return {root, parts, walk: 0};
}
function swing(p, moving, dt, rate = 9) { p.walk = moving ? p.walk + dt * rate : 0; const s = Math.sin(p.walk) * 0.6; p.parts.forEach((l, i) => l.rotation.x = [s, -s, -s, s][i]); }

const cache = {};
const once = (key, make) => (cache[key] ??= bake(make())).clone(); // 同款共用同一份模型
const wheel = (g, x, y, z, r, w) => tube(r, r, w, 12, '#241c22', x, y, z, g).rotation.z = Math.PI / 2;
const CAR_COLORS = ['#e8e2d6', '#c73e3a', '#3f6fa3', '#4a4a52', '#e2a33b'], MOTO_COLORS = ['#f4efe4', '#26262c', '#2f7fa0', '#c94c3f', '#8fb8a4', '#e6b93c'];
const carShape = c => once('car' + c, () => {
  const g = new THREE.Group();
  box(1.8, 0.62, 4.2, c, 0, 0.62, 0, g); box(1.55, 0.6, 2.1, '#34414f', 0, 1.2, -0.2, g); box(1.5, 0.08, 1.9, c, 0, 1.53, -0.2, g);
  for (const x of [-0.85, 0.85]) for (const z of [-1.3, 1.3]) wheel(g, x, 0.36, z, 0.36, 0.25);
  for (const x of [-0.6, 0.6]) box(0.35, 0.18, 0.05, '#fff3c0', x, 0.68, 2.11, g);
  return g;
});
const motoShape = (c, bare = false) => once('moto' + c + bare, () => { // bare：拆掉後照鏡
  const g = new THREE.Group();
  wheel(g, 0, 0.27, 0.66, 0.27, 0.13); wheel(g, 0, 0.27, -0.62, 0.27, 0.15);
  box(0.36, 0.1, 0.62, '#3a3540', 0, 0.36, 0.16, g); box(0.42, 0.4, 0.86, c, 0, 0.55, -0.48, g); box(0.36, 0.12, 0.8, '#2b2428', 0, 0.81, -0.42, g);
  const shield = box(0.44, 0.66, 0.1, c, 0, 0.72, 0.52, g); shield.rotation.x = -0.2;
  tube(0.035, 0.035, 0.5, 6, '#3a3540', 0, 0.92, 0.45, g); box(0.24, 0.17, 0.2, c, 0, 1.08, 0.46, g); box(0.14, 0.1, 0.05, '#fff3c0', 0, 1.08, 0.58, g);
  box(0.68, 0.05, 0.06, '#241c22', 0, 1.12, 0.4, g);
  if (!bare) for (const x of [-0.3, 0.3]) { tube(0.012, 0.012, 0.22, 4, '#241c22', x, 1.22, 0.42, g); box(0.14, 0.09, 0.03, '#4b5d70', x, 1.34, 0.42, g); }
  box(0.22, 0.13, 0.03, '#f7f7f2', 0, 0.42, -0.95, g); box(0.26, 0.07, 0.05, '#d43a2e', 0, 0.72, -0.92, g);
  return g;
});
const helmetShape = c => once('helmet' + c, () => { const g = new THREE.Group(); ball(0.34, c, 0, 1.8, -0.02, g); box(0.44, 0.17, 0.1, '#26323f', 0, 1.75, 0.29, g); return g; });
const HELMETS = ['#f4efe4', '#26262c', '#c94c3f', '#2f7fa0', '#e6b93c'];
const batonShape = () => once('baton', () => { const g = new THREE.Group(); box(0.09, 0.09, 0.24, '#26262c', 0, 0, -0.08, g); box(0.12, 0.12, 0.03, '#26262c', 0, 0, 0.05, g); box(0.1, 0.1, 0.62, '#ff3a26', 0, 0, 0.37, g); box(0.11, 0.11, 0.05, '#ffd9c9', 0, 0, 0.67, g); return g; });
const gunShape = () => once('gun', () => { // 漆彈槍，槍口朝 +z：機匣、槍管、彈斗、氣瓶
  const g = new THREE.Group(), t = (r1, r2, h, c, y, z) => { tube(r1, r2, h, 12, c, 0, y, z, g).rotation.x = Math.PI / 2; };
  box(0.11, 0.15, 0.4, '#2b2f3a', 0, 0, 0.02, g); box(0.115, 0.05, 0.3, '#ff5a36', 0, 0.03, 0.03, g); t(0.034, 0.034, 0.5, '#1c1e25', 0.025, 0.46); t(0.046, 0.046, 0.1, '#ff5a36', 0.025, 0.7);
  box(0.07, 0.2, 0.09, '#1c1e25', 0, -0.15, -0.08, g).rotation.x = 0.25; box(0.06, 0.15, 0.07, '#1c1e25', 0, -0.13, 0.16, g); box(0.02, 0.07, 0.02, '#d9dde2', 0, -0.1, 0.0, g);
  tube(0.03, 0.03, 0.09, 8, '#1c1e25', 0, 0.11, 0.08, g); const h = ball(0.12, '#d8f03c', 0, 0.22, 0.04, g); h.scale.set(0.85, 0.8, 1.3); box(0.1, 0.02, 0.12, '#93a516', 0, 0.315, 0.04, g);
  t(0.06, 0.06, 0.26, '#3f8cff', -0.05, -0.33); t(0.03, 0.03, 0.08, '#d9dde2', -0.05, -0.18); return g;
});
const monkeyShape = () => once('monkey', () => {
  const g = new THREE.Group();
  ball(0.36, '#8b6b4d', 0, 0.55, -0.1, g).scale.set(0.9, 0.95, 1.25);
  ball(0.25, '#8b6b4d', 0, 0.96, 0.34, g); ball(0.17, '#e79d86', 0, 0.94, 0.48, g).scale.z = 0.7;
  for (const x of [-0.24, 0.24]) ball(0.08, '#e79d86', x, 1.03, 0.32, g);
  for (const x of [-0.08, 0.08]) ball(0.035, '#1d1318', x, 0.99, 0.61, g);
  for (const x of [-0.2, 0.2]) for (const z of [-0.35, 0.22]) box(0.13, 0.42, 0.13, '#6f543c', x, 0.21, z, g);
  mesh(new THREE.TorusGeometry(0.3, 0.05, 5, 10, 3.6), '#6f543c', 0, 0.8, -0.62, g).rotation.y = Math.PI / 2;
  return g;
});
const teethShape = () => once('teeth', () => { // 齜牙時才露出來
  const g = new THREE.Group(); box(0.27, 0.19, 0.05, '#5c1220', 0, 0.86, 0.63, g); box(0.25, 0.045, 0.04, '#fffdf2', 0, 0.925, 0.665, g); box(0.25, 0.04, 0.04, '#fffdf2', 0, 0.795, 0.665, g);
  for (const x of [-0.09, 0.09]) { const t = mesh(new THREE.ConeGeometry(0.03, 0.1, 4), '#fffdf2', x, 0.875, 0.68, g); t.rotation.x = Math.PI; mesh(new THREE.ConeGeometry(0.025, 0.07, 4), '#fffdf2', x * 0.75, 0.84, 0.68, g); }
  for (const x of [-0.1, 0.1]) box(0.1, 0.03, 0.03, '#2b1b22', x, 1.06, 0.6, g).rotation.z = x > 0 ? 0.5 : -0.5; return g;
});
const ITEMS = {
  塑膠袋: () => { const g = new THREE.Group(); ball(0.2, '#fbfbf7', 0, -0.2, 0, g).scale.y = 1.15; for (const x of [-0.09, 0.09]) box(0.03, 0.18, 0.03, '#e0504a', x, -0.02, 0, g); return g; },
  便當: () => { const g = new THREE.Group(); box(0.34, 0.12, 0.26, '#f2c14e', 0, -0.12, 0, g); box(0.36, 0.03, 0.28, '#d8553b', 0, -0.05, 0, g); return g; },
  手提袋: () => { const g = new THREE.Group(); box(0.32, 0.34, 0.12, '#4d7c8a', 0, -0.26, 0, g); for (const x of [-0.09, 0.09]) box(0.03, 0.16, 0.03, '#2f4f59', x, -0.02, 0, g); return g; }
};
const itemMesh = type => once(type, ITEMS[type]);
const litterShapes = [
  () => { const g = new THREE.Group(); ball(0.17, '#fbfbf7', 0, 0.08, 0, g).scale.y = 0.45; return g; },
  () => { const g = new THREE.Group(); box(0.32, 0.05, 0.26, '#f2c14e', 0, 0.03, 0, g); box(0.3, 0.04, 0.24, '#d8553b', 0.26, 0.05, 0.1, g).rotation.z = 0.5; return g; },
  () => { const g = new THREE.Group(); tube(0.09, 0.07, 0.24, 8, '#e9e4d8', 0, 0.09, 0, g).rotation.z = Math.PI / 2; return g; }
];
const poopShape = () => once('poop', () => { const g = new THREE.Group(); tube(0.1, 0.17, 0.1, 8, '#5a3b22', 0, 0.06, 0, g); tube(0.05, 0.1, 0.09, 8, '#6b472a', 0, 0.15, 0, g); mesh(new THREE.ConeGeometry(0.05, 0.09, 8), '#5a3b22', 0, 0.23, 0, g); return g; });
function makeTruck() {
  const g = once('truck', () => {
    const g = new THREE.Group();
    box(2, 0.4, 5.6, '#33303a', 0, 0.7, 0, g); box(2, 1.7, 1.7, '#ffc53a', 0, 1.6, 1.9, g); box(1.8, 0.7, 0.1, '#34414f', 0, 1.9, 2.78, g);
    box(0.25, 1.6, 0.25, '#ff5a36', 0, 1.7, 0.75, g); box(0.2, 0.2, 3, '#ff5a36', 0, 2.5, -0.6, g); box(1, 0.2, 0.3, '#ff3b2a', 0, 2.55, 1.9, g);
    for (const x of [-0.95, 0.95]) for (const z of [-1.7, 1.7]) wheel(g, x, 0.48, z, 0.48, 0.3);
    return g;
  });
  scene.add(g); return g;
}

/* ==================== 碰撞與找路 ==================== */
function inWay(b, x, z, r) { return b.ways?.some(w => x > w[0] - r && x < w[2] + r && z > w[1] + Math.min(r, 0.4) && z < w[3] - Math.min(r, 0.4)); } // 一樓穿過去的通道
const touches = (b, x, z, r) => !inWay(b, x, z, r) && x > b.box[0] - r && z > b.box[1] - r && x < b.box[2] + r && z < b.box[3] + r && (pip(b.poly, x, z) && !b.holes.some(h => pip(h, x, z)) || r > 0 && [b.poly, ...b.holes].some(k => toLine(k, x, z, true) < r));
const buildingAt = (x, z, r) => MAP.buildings.find(b => touches(b, x, z, r));
const inside = (x, z, r) => !!buildingAt(x, z, r);
const campusBox = boxOf(MAP.campus);
function onVehicle(x, z, carsOnly = false) {
  return vehicles.some(v => {
    if (carsOnly && v.type !== 'car') return false;
    const dx = x - v.slot.x, dz = z - v.slot.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || v.state === 'towing' || v.state === 'moving') return false;
    const s = Math.sin(v.slot.rot), c = Math.cos(v.slot.rot), car = v.type === 'car';
    return Math.abs(dx * c - dz * s) < (car ? 1.25 : 0.55) && Math.abs(dx * s + dz * c) < (car ? 2.45 : 1.2);
  });
}
const offCampus = (x, z) => !pip(MAP.campus, x, z) || MAP.areas.some(a => a.kind === 'water' && x > a.box[0] && x < a.box[2] && z > a.box[1] && z < a.box[3] && pip(a.poly, x, z));
const onWall = (x, z, r = 0.42) => MAP.walls.some(w => x > w.box[0] - r && x < w.box[2] + r && z > w.box[1] - r && z < w.box[3] + r && toLine(w.points, x, z) < r) || PIERS.some(p => Math.hypot(p[0] - x, p[1] - z) < r + 0.6);
for (const w of MAP.wild) w.box = boxOf(w.poly);
const onHill = (x, z) => MAP.wild.some(w => x > w.box[0] && x < w.box[2] && z > w.box[1] && z < w.box[3] && pip(w.poly, x, z) && !w.holes.some(h => pip(h, x, z))); // 圍起來的山坡，人不能進去
const blocked = (x, z) => offCampus(x, z) || onHill(x, z) || inside(x, z, 0.5) || onVehicle(x, z) || onWall(x, z);
const cliff = (x, z) => { const y = ground(x, z, pos.y), d = deckAt(x, z); return Math.abs(y - pos.y) > 1.2 || d !== null && y < d - 1.5 && d - y < 2.6; }; // 橋邊、橋下太低的地方過不去
const onDeck = (x, z) => { const d = deckAt(x, z); return d !== null && pos.y > d - 1.5; };
const onStairs = (x, z) => LAND.patches.some(p => (p.kind === 'stairs' && x > Math.min(p.a[0][0], p.a[1][0], p.b[0][0], p.b[1][0]) - 0.1 && x < Math.max(p.a[0][0], p.a[1][0], p.b[0][0], p.b[1][0]) + 0.1 && z > Math.min(p.a[0][1], p.a[1][1], p.b[0][1], p.b[1][1]) - 0.1 && z < Math.max(p.a[0][1], p.a[1][1], p.b[0][1], p.b[1][1]) + 0.1 && inStairs(p, x, z)) || p.kind === 'disc' && Math.hypot(x - p.c[0], z - p.c[1]) < p.r) || stepAt(x, z) !== null; // 機車騎不上樓梯
const inStairs = (p, x, z) => { const dx = x - p.a[0][0], dz = z - p.a[0][1], t = dx * p.n[0] + dz * p.n[1], u = dx * p.d[0] + dz * p.d[1]; return t > 0.05 && t < p.len - 0.05 && u > Math.min(0, p.u0) && u < Math.max(p.w, p.u1); };
const stop = (x, z) => riding && onStairs(x, z) && !onStairs(pos.x, pos.z) || cliff(x, z) || (onDeck(x, z) ? deckAt(x, z, 0.7) === null && deckAt(x, z) - high(x, z) > 0.8 : air > 0.45 ? offCampus(x, z) || onHill(x, z) || inside(x, z, 0.5) || onVehicle(x, z, true) || onWall(x, z) : blocked(x, z)); // 跳起來可以越過機車；玩家走不過去的地方；在橋上不受橋下的車和橋墩影響
const X0 = campusBox[0], Z0 = campusBox[1], NX = Math.ceil((campusBox[2] - X0) / 2) + 1, NZ = Math.ceil((campusBox[3] - Z0) / 2) + 1;
const cell = (x, z) => [Math.min(NX - 1, Math.max(0, Math.round((x - X0) / 2))), Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / 2)))];
const wall = new Uint8Array(NX * NZ).fill(1); // 先塗滿，再挖出校園可走的地方
function paint(poly, v) {
  for (let j = 0; j < NZ; j++) {
    const z = Z0 + j * 2 + 0.01, xs = []; poly.forEach(([a, b], i) => { const [c, d] = poly[(i + 1) % poly.length]; if (b > z !== d > z) xs.push(a + (z - b) / (d - b) * (c - a)); }); xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let k = Math.max(0, Math.ceil((xs[i] - X0) / 2)); k < NX && X0 + k * 2 <= xs[i + 1]; k++) wall[j * NX + k] = v;
  }
}
paint(MAP.campus, 0); for (const w of MAP.wild) { paint(w.poly, 1); for (const h of w.holes) paint(h, 0); } for (const a of MAP.areas) if (a.kind === 'water') paint(a.poly, 1);
for (const b of MAP.buildings) { const [i0, j0] = cell(b.box[0] - 2, b.box[1] - 2), [i1, j1] = cell(b.box[2] + 2, b.box[3] + 2); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (touches(b, X0 + i * 2, Z0 + j * 2, 0.8)) wall[j * NX + i] = 1; }
for (const w of MAP.walls) if (!w.auto) { const [i0, j0] = cell(w.box[0] - 2, w.box[1] - 2), [i1, j1] = cell(w.box[2] + 2, w.box[3] + 2); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (toLine(w.points, X0 + i * 2, Z0 + j * 2) < 1.12) wall[j * NX + i] = 1; }
const reach = new Uint8Array(NX * NZ); // 從起點走得到的地方，避免人和猴子困在中庭
{ const [i, j] = cell(MAP.start.x, MAP.start.z), q = [j * NX + i]; reach[q[0]] = 1;
  while (q.length) { const n = q.pop(), x = n % NX; for (const o of [x > 0 && n - 1, x < NX - 1 && n + 1, n - NX, n + NX]) if (o !== false && o >= 0 && o < reach.length && !reach[o] && !wall[o]) { reach[o] = 1; q.push(o); } } }
const gate = {x: 144, open: null, leaves: [], cells: [], w: {kind: 'gate', auto: 1, top: 2.4, points: [[144, 77], [144, 84]], box: [144, 77, 144, 84]}}; // 理工長廊北端的門，7 點到 18 點開
if (MAP.lane) {
  for (const s of [0, 1]) { const G = new THREE.Group(), L = 3.45; G.position.set(gate.x, MAP.lane.y + 0.08, s ? 83.95 : 77.05); for (const v of [0.12, 1.25, 2.35]) box(0.07, 0.08, L, '#1b1d1f', 0, v, (s ? -1 : 1) * L / 2, G); for (let i = 0; i <= 22; i++) box(i % 11 ? 0.03 : 0.08, 2.3, i % 11 ? 0.03 : 0.08, '#1b1d1f', 0, 1.22, (s ? -1 : 1) * L * i / 22, G); box(0.05, 0.5, 0.7, '#1b1d1f', 0, 1.2, (s ? -1 : 1) * 3.05, G); bake(G); scene.add(G); gate.leaves.push([G, s ? -1 : 1]); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({map: canvasTex(300, 100, c => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, 300, 100); c.fillStyle = '#2b2f33'; c.font = '900 44px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7～18 時開放', 150, 52, 280); })})); m.position.set(140.6, MAP.lane.y + 2.6, 83.9); m.rotation.y = Math.PI; scene.add(m);
  MAP.walls.push(gate.w); for (let j = 0; j < NZ; j++) { const z = Z0 + j * 2; if (z > 76 && z < 85) for (let i = 0; i < NX; i++) if (Math.abs(X0 + i * 2 - gate.x) < 1.12 && !wall[j * NX + i]) gate.cells.push(j * NX + i); }
}
function stepGate() { const on = hour >= 7 && hour < 18; if (on === gate.open || !MAP.lane) return; gate.open = on; gate.w.box = on ? [1e6, 1e6, 1e6, 1e6] : [144, 77, 144, 84]; for (const k of gate.cells) wall[k] = on ? 0 : 1; for (const [G, s] of gate.leaves) G.rotation.y = on ? s * 1.5 : 0; }
const reachable = (x, z) => { const [i, j] = cell(x, z); return reach[j * NX + i] === 1; };
function route(from, to) { // 在 2 公尺方格上找最短路，學生和清潔人員會繞過建築
  const [ax, az] = cell(from.x, from.z), [bx, bz] = cell(to.x, to.z), prev = new Int32Array(NX * NZ).fill(-1), start = bz * NX + bx, q = [start];
  prev[start] = start; const goal = az * NX + ax;
  for (let h = 0; h < q.length && h < 25000 && prev[goal] < 0; h++) {
    const i = q[h], x = i % NX, z = i / NX | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, nz = z + dz, n = nz * NX + nx;
      if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ || prev[n] >= 0 || (wall[n] && n !== goal) || (dx && dz && (wall[z * NX + nx] || wall[nz * NX + x]))) continue;
      prev[n] = i; q.push(n);
    }
  }
  const path = []; if (prev[goal] < 0) return path;
  for (let i = goal; i !== start;) { i = prev[i]; path.push({x: X0 + i % NX * 2, z: Z0 + (i / NX | 0) * 2}); }
  return path;
}
const loose = (x, z, r) => !offCampus(x, z) && !inside(x, z, r); // 猴子能去的地方，山坡也可以
const free = (x, z, r) => reachable(x, z) && !offCampus(x, z) && !inside(x, z, r);
function randomSpot(near = pos, a = 12, b = 95) { // 在某點附近找一塊空地
  for (let i = 0; i < 200; i++) { const t = rand(0, 6.3), d = rand(a, b), p = {x: near.x + Math.sin(t) * d, z: near.z + Math.cos(t) * d}; if (free(p.x, p.z, 1.2)) return p; } return {x: near.x, z: near.z};
}
function follow(p, speed, dt) { // 沿路徑走一步，走完回傳 true
  const to = p.path[0]; if (!to) return true;
  const r = p.root.position, dx = to.x - r.x, dz = to.z - r.z, l = Math.hypot(dx, dz), k = speed * dt;
  if (l <= k) { p.path.shift(); return !p.path.length; }
  r.x += dx / l * k; r.z += dz / l * k; r.y = high(r.x, r.z); p.root.rotation.y = Math.atan2(dx, dz); return false;
}

/* ==================== 遊戲狀態 ==================== */
const vehicles = [], monkeys = [], students = [], cleaners = [], mess = [], shots = [], jobs = [];
const guard = makePerson({shirt: '#26304f', trousers: '#26304f', cap: '#26304f', vest: '#d8f03c'}), pos = guard.root.position;
const sidearm = new THREE.Group(), batonHand = batonShape(), gunHand = gunShape(); sidearm.position.set(0, -0.62, 0.04); guard.parts[3].add(sidearm); sidearm.add(batonHand, gunHand); gunHand.visible = false; gunHand.rotation.x = 1.4; gunHand.position.set(0, -0.08, 0.05); // 手臂往前伸時槍身是水平的
const guardHelmet = helmetShape('#f4f7fa'); guardHelmet.visible = false; guard.root.add(guardHelmet);
const gun = new THREE.Group(); camera.add(gun); gun.position.set(0.27, -0.33, -0.85); gun.visible = false; { const m = gunShape(); m.rotation.y = Math.PI + 0.12; m.scale.setScalar(0.62); gun.add(m); }
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 4), new THREE.MeshBasicMaterial({color: '#d8f03c'})); marker.rotation.x = Math.PI; scene.add(marker);

pos.set(MAP.start.x, high(MAP.start.x, MAP.start.z), MAP.start.z);
let yaw = 3.13, pitch = 0.24, aiming = false, stick = {x: 0, y: 0}, running = false, cool = 0, slow = 0, near = null;
let tool = 'baton', ban = 0, air = 0, rise = 0; // 手上拿的東西、漆彈槍停用秒數、跳起來的高度和速度
let hour = MAP.time.start, day = 1, log = []; // log 是過去每天的紀錄
const blank = () => ({monkeys: 0, racers: 0, hurt: 0, tickets: 0, tows: 0, money: 0, wrong: 0, stepped: 0, returned: 0, fish: 0, junk: 0, big: 0, bigName: ''});
let today = blank();
const yuan = n => '$' + n.toLocaleString('en-US');
const keys = {};

/* ---------- 校安巡邏機車 ---------- */
const bike = new THREE.Group(), beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({color: '#3f8cff'}));
{
  const g = new THREE.Group(); g.add(motoShape('#f4f7fa'));
  box(0.43, 0.12, 0.88, '#1f5fa8', 0, 0.55, -0.48, g); box(0.4, 0.34, 0.36, '#f4f7fa', 0, 1.04, -0.92, g); box(0.42, 0.08, 0.38, '#d8f03c', 0, 1.04, -0.92, g); tube(0.02, 0.02, 0.5, 5, '#3a3540', 0, 1.42, -1.02, g);
  const m = new THREE.MeshBasicMaterial({map: canvasTex(256, 96, c => { c.fillStyle = '#1f5fa8'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#fff'; c.font = '900 72px "Noto Sans TC","PingFang TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('校安', 128, 52); })});
  for (const [w, y, z, r, t] of [[0.36, 0.78, 0.6, 0, -0.2], [0.34, 1.04, -1.112, Math.PI, 0]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.375), m); p.position.set(0, y, z); p.rotation.set(t, r, 0, 'YXZ'); g.add(p); }
  bake(g); beacon.position.set(0, 1.7, -1.02); g.add(beacon); bike.add(g); scene.add(bike);
}
let riding = false, speed = 0, face = 0, lean = 0, dragged = 0, engine = null;
const level = () => { const y = pos.y; return (x, z) => ground(x, z, y); };
const parkBike = () => { for (let a = 0; a < 6.3; a += 0.5) { const x = pos.x + Math.cos(yaw + a) * 1.7, z = pos.z - Math.sin(yaw + a) * 1.7; if (!stop(x, z)) { seat(bike, x, z, yaw, 0, level()); face = yaw; return; } } seat(bike, pos.x, pos.z, yaw, 0, level()); face = yaw; };
const landNow = () => { pos.y -= air; air = rise = 0; };
function jump() { if (running && !riding && !fishing && !air) { rise = 6.2; air = 0.001; pos.y += air; } }
function ride(on) { // 上車、下車；機車太遠就直接牽到身邊
  if (!running || on === riding) return; landNow();
  if (on) { if (aiming) aim(false); if (dist(bike.position, pos) > 4 || Math.abs(bike.position.y - pos.y) > 2) { parkBike(); return; } pos.set(bike.position.x, bike.position.y, bike.position.z); }
  riding = on; speed = lean = 0; drive(0, 0, 0);
  if (!on) {
    const y = guard.root.rotation; y.set(0, face, 0);
    for (const a of [1.57, -1.57, 3.14, 0]) { const x = pos.x + Math.sin(face + a) * 1.1, z = pos.z + Math.cos(face + a) * 1.1; if (!stop(x, z)) { pos.x = x; pos.z = z; break; } } pos.y = ground(pos.x, pos.z, pos.y);
  }
}
function drive(ix, iy, dt) {
  const len = Math.min(1, Math.hypot(ix, iy)), go = len > 0.12;
  let turn = 0; if (go) { // 往搖桿方向轉彎，速度越快轉得越慢
    const want = yaw - Math.atan2(ix, iy), d = Math.atan2(Math.sin(want - face), Math.cos(want - face)); turn = Math.max(-1, Math.min(1, d * 2)); face += Math.sign(d) * Math.min(Math.abs(d), (3.4 - speed * 0.1) * dt);
    speed += ((Math.abs(d) > 1.6 ? 3 : 15 * len) - speed) * Math.min(1, dt * (Math.abs(d) > 1.6 ? 3 : 0.9));
  } else speed = Math.max(0, speed - dt * 11);
  const dx = Math.sin(face) * speed * dt, dz = Math.cos(face) * speed * dt, stuck = stop(pos.x, pos.z), ox = pos.x, oz = pos.z;
  if (stuck || !stop(pos.x + dx, pos.z)) pos.x += dx; if (stuck || !stop(pos.x, pos.z + dz)) pos.z += dz; pos.y = ground(pos.x, pos.z, pos.y);
  if (dt && Math.hypot(pos.x - ox, pos.z - oz) < speed * dt * 0.8) speed *= Math.max(0, 1 - dt * 9); // 擦撞減速
  lean += (-turn * Math.min(1, speed / 9) * 0.32 - lean) * Math.min(1, dt * 7);
  if ((dragged -= dt) < 0 && speed > 2) { const d = Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)); if (Math.abs(d) < 2.4) yaw += d * Math.min(1, dt * 1.6); } // 鏡頭自動跟到車後
  if (riding) {
    seat(bike, pos.x + Math.sin(face) * 0.32, pos.z + Math.cos(face) * 0.32, face, 0, level()); const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lean); bike.quaternion.multiply(q);
    { const y = ground(pos.x, pos.z, pos.y); seat(guard.root, pos.x, pos.z, face, 0, level()); pos.y = y; } guard.root.quaternion.multiply(q); [-1.4, -1.4, -1.05, -1.05].forEach((a, i) => guard.parts[i].rotation.x = a);
  }
}
function motor(on) { // 引擎聲
  if (!audio) return; if (!engine) { const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f).connect(g).connect(audio.destination); o.start(); engine = {o, g}; }
  engine.g.gain.setTargetAtTime(on && sound ? 0.05 + speed * 0.003 : 0, audio.currentTime, 0.08); engine.o.frequency.setTargetAtTime(48 + speed * 7, audio.currentTime, 0.08);
}

/* ---------- 車輛 ---------- */
const PERMIT = {inside: 0.5, open: 0.25, stray: 0.35}; // 機車有貼車證的比例：要車證的停車格、不用證的停車場、違停的
function park(slot, permit = true) {
  const type = slot.type, block = type === 'car' ? carShape(pick(CAR_COLORS)) : motoShape(pick(MOTO_COLORS)), root = new THREE.Group();
  root.add(block);
  seat(root, slot.x, slot.z, slot.rot + rand(-0.05, 0.05));
  if (type === 'moto' && permit) for (const [y, z, r] of [[0.76, 0.62, 0], [0.62, -0.955, Math.PI]]) { // 車頭、車尾各貼一張
    const s = new THREE.Mesh(permitGeo, permitMat); s.position.set(0, y, z); s.rotation.set(r ? 0 : -0.2, r, 0); root.add(s); (root.stickers ??= []).push(s);
  }
  if (type === 'car' && permit) for (const [z, r] of [[0.87, 0], [-1.27, Math.PI]]) { // 前後車窗都看得到
    const s = new THREE.Mesh(staffGeo, staffMat); s.position.set(0.35, 1.2, z); s.rotation.y = r; root.add(s); (root.stickers ??= []).push(s);
  }
  const v = {root, block, type, slot, permit, state: 'parked', why: slot.night ? '違停在人行道上' : slot.stray ? '停在沒畫停車格的地方' : !slot.legal ? '停在紅線上' : permit || slot.anyone ? null : type === 'moto' ? '沒有貼車證' : '沒有教職員停車證'};
  slot.v = v; vehicles.push(v); dress(type, v); return v;
}
function removeVehicle(v) { discard(v); vehicles.splice(vehicles.indexOf(v), 1); v.slot.v = null; v.gone = true; }
const rareCar = () => Math.random() < 0.03 && !vehicles.some(v => v.type === 'car' && v.why); // 校內幾乎沒有違停的汽車，全校最多一台
function keepViolations() { // 玩家周圍隨時維持 7 台違規車
  for (let n = vehicles.filter(v => v.why && v.state === 'parked' && dist(v.slot, pos) < 130).length; n < 7; n++) {
    const cars = rareCar(), list = slots.filter(s => (s.type === 'moto' || cars) && !s.v && !s.night && !s.rush && dist(s, pos) > (running ? 45 : 12) && dist(s, pos) < 130 && (!s.legal || !s.anyone)), red = list.filter(s => !s.legal);
    if (!list.length) return; const s = pick(red.length && Math.random() < 0.65 ? red : list); park(s, !s.legal && Math.random() < PERMIT.stray); // 停紅線的，有證也算違規
  }
}
// 各停車場什麼時候擠爆：at(幾點) 是 0 到 1，1 就是格子全滿、旁邊也停滿
const classTime = h => h < 8 ? 0.15 : h < 9 ? 0.6 : h < 12 ? 1 : h < 13 ? 0.5 : h < 16 ? 1 : h < 17.5 ? 0.5 : 0.1;
const RUSH = {
  國研: {at: h => h < 7 ? 0.65 : h < 7.3 ? 0.85 : h < 11.5 ? 1 : h < 13 ? 0.6 : h < 16 ? 0.35 : 0.1, own: s => s.anyone && s.x > 108 && s.x < 162 && s.z > 430 && s.z < 472},
  管停: {at: classTime, own: s => s.area === '管停'},
  活動中心前停車場: {at: classTime, own: s => s.type === 'moto' && s.area === '活動中心前路橋下機車停車場'},
  圖資後門: {at: h => h < 18 ? 0.1 : h < 19 ? 0.6 : h < 22 ? 1 : 0.5, own: s => s.type === 'moto' && s.area === '圖資大樓後方停車場'},
};
for (const k in RUSH) { const r = RUSH[k]; r.slots = slots.filter(s => s.legal && r.own(s)); r.extra = slots.filter(s => s.rush === k); r.t = 0; }
const unseen = s => { const d = dist(s, pos); return d > 26 || d > 4 && ((s.x - pos.x) * Math.sin(yaw) + (s.z - pos.z) * Math.cos(yaw)) / d < 0.1; };
function stepRush(dt, all = false) {
  for (const key in RUSH) { const r = RUSH[key]; if (!all && (r.t -= dt) > 0) continue; r.t = 0.35; const k = r.at(hour);
    const balance = (list, want, permit) => { for (let i = 0; i < (all ? list.length : 5); i++) { const n = list.reduce((a, s) => a + (s.v ? 1 : 0), 0); if (n < want) { const s = pick(list.filter(s => !s.v && (all || unseen(s)))); if (!s) return; park(s, permit(s)); } else if (!all && n > want + 3) { const s = pick(list.filter(s => s.v && s.v.state === 'parked' && !s.v.owner && s.v !== near && unseen(s))); if (!s) return; removeVehicle(s.v); } else return; } };
    balance(r.extra, r.extra.length * k, () => Math.random() < PERMIT.stray); balance(r.slots, r.slots.length * (0.42 + k * 0.56), s => s.type === 'car' ? !s.anyone || Math.random() < 0.3 : Math.random() < (s.anyone ? PERMIT.open : PERMIT.inside)); }
}
function nightfall() { // 天黑後 L 棟對面人行道開始有人違停，隔天早上騎走
  for (const s of slots) if (s.night && !s.v && Math.random() < 0.7) park(s, Math.random() < PERMIT.stray);
}
function morning() { for (const v of [...vehicles]) if (v.slot.night && (v.state === 'parked' || v.state === 'ticketed')) removeVehicle(v); }
function stream() { // 只把附近的車放進場景；離太遠的人挪到附近
  const close = vehicles.filter(v => v.type === 'moto').map(v => dist(v.root.position, pos)).sort((a, b) => a - b)[130] ?? 65; // 機車太多時只畫最近的 130 台
  for (const v of vehicles) {
    const d = dist(v.root.position, pos), on = d < (v.type === 'car' ? 110 : Math.min(65, close)); if (on !== !!v.root.parent) on ? scene.add(v.root) : scene.remove(v.root);
    if (on && v.root.stickers) for (const s of v.root.stickers) s.visible = d < 18;
  }
  for (const s of students) if (dist(s.root.position, pos) > 130) { if (s.bike) { s.bike.owner = null; s.bike = null; } const p = randomSpot(pos, 45, 95); s.root.position.set(p.x, high(p.x, p.z), p.z); s.path = route(p, randomSpot(p, 15, 60)); s.hunted = false; }
  for (const m of [...mess]) if (mess.length > 50 && dist(m, pos) > 170) { scene.remove(m.root); mess.splice(mess.indexOf(m), 1); }
  keepViolations();
}
function enforce(kind) { // 開單或拖吊，二選一
  const v = near; if (!running || !v) return;
  if (!v.why) { today.wrong++; say(v.slot.anyone ? '這裡不用證就能停，抓錯了' : v.type === 'moto' ? '有停格子也有車證，抓錯了' : '有教職員停車證，抓錯了'); return; }
  if (kind === 'ticket') {
    v.state = 'ticketed'; v.left = 25; today.tickets++; today.money += MAP.fees.ticket; say(`${v.why}，開單 +${yuan(MAP.fees.ticket)}`);
    box(0.3, 0.02, 0.2, '#fff27a', 0, v.type === 'car' ? 1.0 : 0.89, v.type === 'car' ? 1.2 : -0.3, v.root).rotation.x = v.type === 'car' ? 0.4 : 0; score();
  } else { say(`${v.why}，拖車出發了`); callTruck(v); }
}
function callTruck(v) {
  v.state = 'waiting';
  let {r, s, d} = nearestRoad(v.slot), out = null;
  if (d > 14) { // 離馬路太遠（例如橋下）：拖車開進停車場再原路開出去
    const start = along(r, s), pts = []; for (let k = Math.max(0, s - 40); k < s; k += 8) { const q = along(r, k); pts.push([q.x, q.z]); } pts.push([start.x, start.z]);
    const path = route(start, v.slot); let n = path.length; while (n > 1 && slots.some(o => dist(o, path[n - 1]) < 3)) n--; for (let k = 2; k < n; k += 3) pts.push([path[k].x, path[k].z]);
    if (pts.length > 1) { const make = p => { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.max(0.01, Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))); return {points: p, at, length: at.at(-1)}; }; r = make(pts); out = make([...pts].reverse()); s = r.length - 2.2; }
  }
  const car = v.type === 'car', back = car ? 4.8 : 1.2, stop = s + back + 1, from = Math.max(-6, stop - 60), truck = makeTruck();
  jobs.push({out, v, truck, r, back, lift: car ? 0.35 : 0.9, s: from, stop, end: Math.max(stop + 40, Math.min(r.length + 6, stop + 110)), phase: 0, t: 0});
}
function stepJob(j, dt) {
  const r = j.v.root;
  if (j.phase === 0) { j.s = Math.min(j.stop, j.s + 16 * dt); if (j.s === j.stop) { j.phase = 1; j.v.state = 'towing'; } }
  else if (j.phase === 1) {
    j.t = Math.min(1, j.t + dt / 1.6); const q = along(j.r, j.stop - j.back), a = j.v.slot, k = j.t;
    seat(r, a.x + (q.x - a.x) * k, a.z + (q.z - a.z) * k, a.rot + Math.atan2(Math.sin(q.rot - a.rot), Math.cos(q.rot - a.rot)) * k, j.lift * k + Math.sin(k * Math.PI) * 0.9); if (k === 1) { j.phase = 2; if (j.out) { j.r = j.out; j.s = j.back; j.end = j.r.length + 12; } }
  } else { j.s += 13 * dt; const q = along(j.r, j.s - j.back); seat(r, q.x, q.z, q.rot, j.lift); }
  const q = along(j.r, j.s); seat(j.truck, q.x, q.z, q.rot);
  if (j.s > j.end) { scene.remove(j.truck); removeVehicle(j.v); jobs.splice(jobs.indexOf(j), 1); const fee = v => v.type === 'car' ? MAP.fees.towCar : MAP.fees.towMoto; today.tows++; today.money += fee(j.v); say(`${j.v.type === 'car' ? '汽車' : '機車'}拖走了 +${yuan(fee(j.v))}`); keepViolations(); score(); }
}

/* ---------- 聲音 ---------- */
let audio = null, sound = true;
function output(p, base) { // 依方向與距離調整左右聲道和音量
  const d = p ? dist(p, pos) : 0, rel = p ? Math.atan2(p.x - pos.x, p.z - pos.z) - yaw : 0;
  const g = audio.createGain(), s = audio.createStereoPanner(), f = audio.createBiquadFilter();
  g.gain.value = base / (1 + d / 9); s.pan.value = p ? -Math.sin(rel) * 0.9 : 0; f.type = 'lowpass'; f.frequency.value = p && Math.cos(rel) < 0 ? 1800 : 9000;
  f.connect(g).connect(s).connect(audio.destination); return f;
}
function hiss(m) { // 齜牙的嘶吼
  if (!audio || !sound) return;
  const n = audio.sampleRate * 0.7 | 0, b = audio.createBuffer(1, n, audio.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = rand(-1, 1) * Math.sin(Math.PI * i / n) * (0.7 + 0.3 * Math.sin(i / 160));
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.8; s.buffer = b; s.connect(f).connect(output(m.root.position, 0.9)); s.start();
}
function cry(m) {
  const p = m.root.position; if (dist(p, pos) > 55) return;   if (!audio || !sound) return;
  const out = output(p, 0.5);
  for (let i = 0, t = audio.currentTime; i < 3; i++, t += 0.17) {
    const o = audio.createOscillator(), g = audio.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(rand(800, 1000), t); o.frequency.exponentialRampToValueAtTime(rand(1700, 2200), t + 0.06); o.frequency.exponentialRampToValueAtTime(700, t + 0.14);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.16);
  }
}
function bang() {
  if (!audio || !sound) return;
  const n = audio.sampleRate * 0.14 | 0, b = audio.createBuffer(1, n, audio.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = rand(-1, 1) * (1 - i / n) ** 4;
  const s = audio.createBufferSource(); s.buffer = b; s.connect(output(null, 0.6)); s.start();
}

/* ---------- 猴子在哪裡、什麼時候出現 ---------- */
// 用餐時間下山；教學區、操場和海堤幾乎沒有；晚上聚在武嶺、翠亨宿舍外牆
const noMonkey = (x, z) => x > 15 && x < 192 && z > 60 && z < 470 || z > 430 || MAP.coast.some(l => toLine(l, x, z) < 28) || MAP.areas.some(a => ['pitch', 'beach'].includes(a.kind) && toLine(a.poly, x, z, true) < 6);
const mealOf = h => h >= 8 && h < 9 ? '早餐' : h >= 11 && h < 13 ? '午餐' : h >= 17 && h < 18.5 ? '晚餐' : '';
const lateAt = h => h >= 18.5 || h < 5.5;
const roadPoints = (name, ok) => MAP.roads.filter(r => r.name === name && r.points.length > 8).flatMap(r => { const out = []; for (let s = 6; s < r.length - 6; s += 9) { const q = along(r, s); for (const o of [-9, -6, 6, 9]) { const x = q.x + Math.cos(q.rot) * o, z = q.z - Math.sin(q.rot) * o; if (ok(x, z) && !noMonkey(x, z) && loose(x, z, 1)) out.push({x, z}); } } return out; });
const around = (cx, cz, r) => { const out = []; for (let i = 0; i < 900 && out.length < 60; i++) { const x = cx + rand(-r, r), z = cz + rand(-r, r); if (free(x, z, 0.8)) out.push({x, z}); } return out; };
const aroundB = name => { const b = MAP.buildings.find(b => b.name === name), out = []; for (let i = 0; i < 2500 && out.length < 70; i++) { const x = rand(b.box[0] - 24, b.box[2] + 24), z = rand(b.box[1] - 24, b.box[3] + 24); if (free(x, z, 0.8) && !noMonkey(x, z) && toLine(b.poly, x, z, true) < 24) out.push({x, z}); } return out; }; // 某棟樓周圍
const dorms = MAP.buildings.filter(b => b.name === '翠亨宿舍' || /^武嶺/.test(b.name));
const walls = dorms.map(b => ({b, e: b.poly.map((p, i) => { const q = b.poly[(i + 1) % b.poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; const cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2; if (pip(b.poly, cx + nx * 0.4, cz + nz * 0.4)) { nx = -nx; nz = -nz; } return {p, q, l, nx, nz, foot: [cx + nx * 1.6, cz + nz * 1.6]}; }).filter(e => e.l > 3.5 && free(e.foot[0], e.foot[1], 0.7) && !MAP.buildings.some(o => o !== b && toLine(o.poly, ...e.foot, true) < 2)) })).filter(w => w.e.length);
const zones = {
  翠亨道: {at: roadPoints('翠亨道', x => x > 185), rest: 1, meal: 5, late: 0},
  翠嶺道: {at: roadPoints('翠嶺道', () => true), rest: 2, meal: 6, late: 1},
  電資四樓停車場: {at: around(304, 118, 13), rest: 0, meal: 3, late: 0},
  電資一樓樓梯: {at: [...around(243, 117.4, 8).filter(p => Math.abs(p.z - 117.4) < 1.4 && p.x > 237 && p.x < 250), ...around(243, 127, 8).filter(p => Math.abs(p.z - 127) < 1.4 && p.x > 237 && p.x < 250), ...around(261, 128, 9).filter(p => p.x > 258.5 && p.x < 263)], rest: 0, meal: 0, late: 0, troop: 11, tight: 5.5},
  文學院: {at: aroundB('文學院'), rest: 5, meal: 9, late: 3}, // 靠近柴山，平常就比較多
  藝術大樓: {at: aroundB('藝術大樓'), rest: 5, meal: 8, late: 3},
  武嶺宿舍: {wall: walls.filter(w => w.b.name !== '翠亨宿舍'), rest: 0, meal: 0, late: 8},
  翠亨宿舍: {wall: walls.filter(w => w.b.name === '翠亨宿舍'), rest: 0, meal: 0, late: 8},
};
const highSpots = [...MAP.scenes.flatMap(s => s.runs ?? []).filter(r => r.k === 'cobble').flatMap(r => r.line.filter((_, i) => i % 3 === 1).map(([x, z]) => ({x, z, y: high(x, z) + r.h}))), ...MAP.scenes.flatMap(s => s.props).filter(p => p.type === 'rain').map(p => ({x: p.x, z: p.z, y: land(p.x, p.z) + 7.9 * p.size}))].filter(p => !noMonkey(p.x, p.z)); // 擋土牆頂、大樹上
let troop = false, spell = '', wary = {}, herd = 0;
function herding(dt) { // 依時段補猴子或讓牠們慢慢離開
  if (!running || (herd -= dt) > 0) return; herd = 0.7;
  const meal = mealOf(hour), late = lateAt(hour), now = meal || (late ? '晚上' : '平常');
  if (now !== spell) { spell = now; wary = {}; troop = !!meal && Math.random() < 0.45; }
  for (const name in zones) {
    const Z = zones[name], mine = monkeys.filter(m => m.zone === name && !m.leaving), want = Math.max(0, (meal ? Z.meal : late ? Z.late : Z.rest) + (troop && Z.troop || 0) - (wary[name] ?? 0));
    if (mine.length < want) for (let i = 0; i < (Z.troop ? 3 : 1); i++) addMonkey(name); else if (mine.length > want) { const m = mine.find(m => !m.hurt && !m.chase) ?? mine[0]; if (dist(m.root.position, pos) > 120) { discard(m); monkeys.splice(monkeys.indexOf(m), 1); } else if (!m.hurt) retreat(m); }
  }
}
function retreat(m) { if (m.wall) letGo(m); if (m.chase) m.chase.hunted = false; m.chase = null; if (m.item) { m.root.remove(m.item.mesh); m.item = null; } m.bare = 0; m.teeth.visible = false; m.leaving = 1; m.dest = hideout(m.root.position); }
function letGo(m) { const {e} = m.wall, p = m.root.position; m.wall = null; m.root.rotation.x = 0; p.x += e.nx * 0.8; p.z += e.nz * 0.8; m.y = p.y; m.at = null; }
function cling(m, w, e, u, y) { m.wall = {w, e, u, y, tu: u, ty: y, wait: rand(1, 6)}; m.dest = null; m.at = {x: 0, z: 0}; placeWall(m, 0); }
function placeWall(m, turn) { const {e, u, y} = m.wall, t = u / e.l; m.root.position.set(e.p[0] + (e.q[0] - e.p[0]) * t + e.nx * 0.12, y, e.p[1] + (e.q[1] - e.p[1]) * t + e.nz * 0.12); m.root.rotation.set(-Math.PI / 2, Math.atan2(-e.nx, -e.nz), turn, 'YXZ'); }
function stepWall(m, dt) { // 貼著外牆爬上爬下，偶爾停下來
  const w = m.wall, du = w.tu - w.u, dy = w.ty - w.y, l = Math.hypot(du, dy);
  if (l < 0.05) { if ((w.wait -= dt) < 0) { w.wait = rand(4, 14); w.tu = Math.max(0.8, Math.min(w.e.l - 0.8, w.u + rand(-7, 7))); w.ty = wallY(w.w.b, w.e); } placeWall(m, Math.sin(m.t * 1.3) * 0.12); return; }
  const k = Math.min(1, (1.6 + m.fear * 5) * dt / l); w.u += du * k; w.y += dy * k; const side = -(w.e.q[0] - w.e.p[0]) / w.e.l * w.e.nz + (w.e.q[1] - w.e.p[1]) / w.e.l * w.e.nx; placeWall(m, Math.atan2(du * Math.sign(side), dy) + Math.sin(m.t * 11) * 0.1);
}
const wallY = (b, e) => { const lo = Math.max(b.base, high(...e.foot)) + 1.6; return rand(lo, Math.max(lo + 0.5, b.top - 1.6)); };

/* ---------- 猴子 ---------- */
const wallTop = (x, z) => { let h = 0; for (const w of MAP.walls) if (x > w.box[0] - 0.4 && x < w.box[2] + 0.4 && z > w.box[1] - 0.4 && z < w.box[3] + 0.4 && w.kind !== 'pier' && toLine(w.points, x, z) < 0.4) h = Math.max(h, (w.top ?? w.points[0][2] ?? 1) + 0.05); return h; }; // 圍牆、欄杆的頂端
function perch(m, away) { // 選一個落腳點：樹上、屋頂、車頂或地面
  const Z = zones[m.zone];
  if (Z?.wall) { if (m.wall) { m.wall.wait = 0; return null; } const e = m.edge.e; return {x: e.foot[0], z: e.foot[1], y: high(...e.foot), climb: true}; } // 回到牆腳再爬上去
  if (Z?.tight) { const g = pick(Z.at), q = away ? (d => ({x: g.x + (g.x - pos.x) / d * 7, z: g.z + (g.z - pos.z) / d * 7}))(dist(g, pos) || 1) : g, o = free(q.x, q.z, 0.8) ? q : g; return {x: o.x, z: o.z, y: high(o.x, o.z)}; }
  const c = away ? (d => ({x: m.root.position.x + (m.root.position.x - pos.x) / d * 16, z: m.root.position.z + (m.root.position.z - pos.z) / d * 16}))(dist(m.root.position, pos) || 1) : m.home, k = Math.random();
  const close = (list, r) => list.filter(p => Math.hypot(p.x - c.x, p.z - c.z) < r && !noMonkey(p.x, p.z));
  const trees = close([...MAP.trees.map(([x, z]) => ({x, z, y: high(x, z) + TREE_TOP})), ...highSpots], 28), cars = close(vehicles.filter(v => v.state === 'parked' && Math.abs(v.slot.x - c.x) < 24).map(v => ({x: v.slot.x, z: v.slot.z, y: high(v.slot.x, v.slot.z) + (v.type === 'car' ? 1.57 : 0.87), v})), 24);
  const roofs = close(MAP.buildings.filter(b => b.h < 19 && b.style !== 'tunnel').flatMap(b => b.poly.map(([x, z], i) => { const q = b.poly[(i + 1) % b.poly.length], t = Math.random(); return {x: x + (q[0] - x) * t, z: z + (q[1] - z) * t, y: b.top}; })), 32);
  if (k < 0.35 && trees.length) return pick(trees);
  if (k < 0.5 && roofs.length) return pick(roofs);
  if (k < 0.72 && cars.length) return pick(cars);
  for (let i = 0; i < 20; i++) { const g = {x: c.x + rand(-9, 9), z: c.z + rand(-9, 9)}; if (loose(g.x, g.z, 1) && !noMonkey(g.x, g.z)) return {...g, y: high(g.x, g.z)}; }
  const g = randomSpot(c, 0, 30); return {...g, y: high(g.x, g.z)};
}
function addMonkey(zone) {
  const root = new THREE.Group(), block = monkeyShape(), Z = zones[zone]; root.add(block); scene.add(root); let home, edge;
  if (Z.wall) { edge = [0, 1, 2].map(() => { const w = pick(Z.wall); return {w, e: pick(w.e)}; }).sort((a, b) => Math.hypot(a.e.foot[0] - pos.x, a.e.foot[1] - pos.z) - Math.hypot(b.e.foot[0] - pos.x, b.e.foot[1] - pos.z))[0]; home = {x: edge.e.foot[0], z: edge.e.foot[1]}; } // 稍微偏向玩家那一側
  else home = [pick(Z.at), pick(Z.at)].sort((a, b) => dist(a, pos) - dist(b, pos))[0];
  const m = {root, block, zone, edge, home, fear: 0, wait: rand(2, 9), cry: rand(3, 25), hungry: rand(4, 18), poop: rand(50, 160), t: rand(0, 9), dest: null, at: null, chase: null, item: null, leaving: 0, hurt: null, bare: 0, grr: rand(0, 4), wall: null};
  root.rotation.order = 'YXZ'; m.teeth = teethShape(); m.teeth.visible = false; root.add(m.teeth);
  if (Z.wall) { if (dist(home, pos) > 45) cling(m, edge.w, edge.e, rand(0.8, edge.e.l - 0.8), wallY(edge.w.b, edge.e)); else { root.position.set(home.x, high(home.x, home.z), home.z); m.dest = perch(m); } }
  else if (dist(home, pos) > 45) { m.at = perch(m); root.position.set(m.at.x, m.at.y, m.at.z); root.rotation.y = rand(0, 6); }
  else { let p = null; for (let i = 0; i < 60 && !p; i++) { const a = rand(0, 6.3), d = rand(30, 55), q = {x: home.x + Math.sin(a) * d, z: home.z + Math.cos(a) * d}; if (dist(q, pos) > 38 && loose(q.x, q.z, 1) && !noMonkey(q.x, q.z)) p = q; } p ??= home; root.position.set(p.x, high(p.x, p.z), p.z); m.dest = perch(m); } // 在附近的話就從遠一點的地方跑過來
  monkeys.push(m); dress('monkey', m); return m;
}
function hideout(p) { // 往最近的山邊逃
  const h = MAP.hills.reduce((a, b) => Math.hypot(b[0] - p.x, b[1] - p.z) < Math.hypot(a[0] - p.x, a[1] - p.z) ? b : a); return {x: h[0], z: h[1], y: high(h[0], h[1])};
}
function scare(m, amount) {
  if (m.leaving) return;
  m.fear += amount; if (m.chase) m.chase.hunted = false; m.chase = null;
  if (m.item && m.fear > 0.45) { // 嚇到就鬆手，東西還給學生
    const s = m.victim; m.root.remove(m.item.mesh); if (s && !s.item) { give(s, m.item.type); today.returned++; say(`${m.item.type}搶回來了`); } m.item = null;
  }
  if (m.fear >= 1) { if (m.wall) letGo(m); wary[m.zone] = (wary[m.zone] ?? 0) + 1; m.leaving = 1; m.dest = hideout(m.root.position); }
  else if (amount > 0.12) setTimeout(() => { if (!m.leaving && !m.hurt) { m.bare = 0; m.dest = perch(m, true); } }, rand(200, 1300)); // 有的先跑，有的慢半拍
}
function drop(shape, x, z, kind) {
  if (mess.length > 60) return; seat(shape, x, z, rand(0, 6), 0.09); scene.add(shape); mess.push({root: shape, x, z, kind});
}
function outsideOf(x, z) { // 從屋頂或車上丟下來時，落在旁邊的地上
  for (let i = 0; i < 30; i++) { const a = rand(0, 7), r = 0.9 + i * 0.3, p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (!blocked(...p)) return p; } return null;
}
const sparks = []; // 飛濺的顏料
function burst(p, color) {
  for (let i = 0; i < 12; i++) { const a = rand(0, 6.3); sparks.push({m: ball(rand(0.05, 0.11), color, p.x, p.y + 0.7, p.z), v: new THREE.Vector3(Math.sin(a) * rand(1, 4), rand(2, 5.5), Math.cos(a) * rand(1, 4)), life: 0.8}); }
}
function stepSpark(s, dt) { s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt); s.m.scale.setScalar(Math.max(0.01, s.life / 0.8)); if ((s.life -= dt) < 0) { scene.remove(s.m); sparks.splice(sparks.indexOf(s), 1); } }
function knock(m, v) { // 被打中：往後翻滾，在高處就摔下來
  if (m.wall) letGo(m); const p = m.root.position, b = buildingAt(p.x, p.z, 0), l = Math.hypot(v.x, v.z) || 1;
  if (m.wall) letGo(m); m.bare = 0; m.teeth.visible = false; m.at = null;
  if (!m.stars) { m.stars = new THREE.Group(); m.stars.position.y = 1.45; for (let i = 0; i < 3; i++) mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({color: '#ffe03a'}), Math.sin(i * 2.1) * 0.38, 0, Math.cos(i * 2.1) * 0.38, m.stars); m.root.add(m.stars); }
  m.hurt = {vy: 4.6, x: v.x / l * 2.6, z: v.z / l * 2.6, floor: b ? b.top : 0, on: !!b, land: 0}; m.root.rotation.y = Math.atan2(-v.x, -v.z);
}
function stepHurt(m, dt) {
  const h = m.hurt, p = m.root.position, r = m.root.rotation; m.stars.rotation.y += dt * 7;
  if (!h.land) {
    const x = p.x + h.x * dt, z = p.z + h.z * dt; if (!!buildingAt(x, z, h.on ? 0 : 0.5) === h.on) { p.x = x; p.z = z; }
    if (!h.on) h.floor = high(p.x, p.z); h.vy -= 14 * dt; p.y += h.vy * dt; r.x -= 10.5 * dt;
    if (p.y <= h.floor && h.vy < 0) { p.y = h.floor; r.x = 0; h.land = 0.001; }
  } else { // 落地壓扁再彈回來，暈一下
    h.land += dt; const k = Math.min(1, h.land / 0.35), q = 1 - 0.5 * Math.sin(k * Math.PI); m.root.scale.set(1 + (1 - q) * 0.6, q, 1 + (1 - q) * 0.6); r.z = Math.sin(h.land * 16) * 0.16 * (1 - Math.min(1, h.land / 0.9));
    if (h.land > 0.9) { m.root.scale.setScalar(1); r.z = 0; m.root.remove(m.stars); m.stars = null; m.hurt = null; m.y = p.y; m.dest = m.leaving ? hideout(p) : perch(m, true); }
  }
}
function stepMonkey(m, dt) {
  const p = m.root.position; m.t += dt; m.fear = Math.max(0, m.fear - dt * 0.012);
  if (m.hurt) { stepHurt(m, dt); return; }
  if (m.wall) { if ((m.cry -= dt) < 0) { m.cry = rand(16, 45); if (running) cry(m); } if ((m.poop -= dt) < 0) { m.poop = rand(80, 180); const [x, z] = m.wall.e.foot; drop(poopShape(), x, z, 'poop'); } stepWall(m, dt); return; }
  if (m.bare > 0) { // 面向人、壓低身體、發抖齜牙
    m.bare -= dt; const r = m.root.rotation, on = m.bare > 0; r.y = Math.atan2(pos.x - p.x, pos.z - p.z); r.x = on ? 0.2 : 0; r.z = on ? Math.sin(m.t * 45) * 0.035 : 0;
    m.teeth.visible = on; m.teeth.scale.y = 1; if (on) return;
  }
  if (running && !m.leaving && !m.chase && !m.item && (m.grr -= dt) < 0 && dist(p, pos) < 8 && Math.abs(p.y - pos.y) < 8) { // 看到人，有時候會齜牙
    m.grr = rand(3, 8); if (Math.random() < 0.6) { m.bare = 1.9; m.grr += 6; hiss(m); return; }
  }
  if ((m.cry -= dt) < 0) { m.cry = rand(14, 40); if (running) cry(m); }
  if (!m.leaving) {
    if ((m.poop -= dt) < 0) { m.poop = rand(60, 140); const o = outsideOf(p.x, p.z); if (o) drop(poopShape(), ...o, 'poop'); }
    if (m.at?.v?.state && (m.at.v.gone || m.at.v.state === 'towing' || m.at.v.state === 'moving')) { m.at = null; m.dest = perch(m); }
    if (!m.item && !m.chase && (m.hungry -= dt) < 0) { // 找附近拿著東西的學生，最愛塑膠袋
      const s = students.filter(s => s.item && !s.hunted && !noMonkey(s.root.position.x, s.root.position.z) && dist(s.root.position, p) < (s.item.type === '塑膠袋' ? 26 : 13)).sort((a, b) => dist(a.root.position, p) - dist(b.root.position, p))[0];
      if (s) { m.chase = s; s.hunted = true; } else m.hungry = 3;
    }
    if (m.chase && (m.tired = (m.tired ?? 14) - dt) < 0) { m.chase.hunted = false; m.chase = null; m.hungry = rand(10, 25); m.dest = perch(m); }
    if (!m.chase) m.tired = 14; if (m.chase) {
      const s = m.chase, q = s.root.position; m.dest = {x: q.x, z: q.z, y: q.y};
      if (!s.item || noMonkey(q.x, q.z)) { m.chase = null; s.hunted = false; m.dest = perch(m); }
      else if (dist(q, p) < 1 && Math.abs(p.y - q.y) < 1) {
        const type = s.item.type; s.hold.remove(s.item.mesh); s.item = null; s.hunted = false; s.shock = 4; s.again = 30;
        m.item = {type, mesh: itemMesh(type)}; m.item.mesh.position.set(0, 0.86, 0.72); m.root.add(m.item.mesh);
        m.victim = s; m.chase = null; m.hungry = rand(25, 60); m.eat = 9; m.dest = perch(m);
      }
    } else if (m.item && !m.dest && (m.eat -= dt) < 0) { // 吃完亂丟
      m.root.remove(m.item.mesh); m.item = null; const o = outsideOf(p.x, p.z); if (o) drop(once('litter' + (Math.random() * 3 | 0), pick(litterShapes)), ...o, 'litter');
    }
    if (!m.dest && !m.item && (m.wait -= dt) < 0) { m.wait = rand(6, 16); m.dest = perch(m); }
  } else m.leaving = Math.min(10, m.leaving + dt * 1.8);
  if (m.dest) {
    m.at = null; const g = m.dest, dx = g.x - p.x, dz = g.z - p.z, l = Math.hypot(dx, dz), speed = m.leaving ? 2.5 + m.leaving : m.chase || m.item ? 6 : 2.6 + m.fear * 6;
    const k = l > 0.05 ? Math.min(1, speed * dt / l) : 0, x = p.x + dx * k, z = p.z + dz * k, B = buildingAt(x, z, 0.35), climb = dt * (4.5 + speed * 0.7); m.y ??= p.y; let pose = 0, hop = 0;
    const y = B ? B.top : l < 0.6 ? g.y : high(x, z) + (hop = wallTop(x, z));
    if ((B || hop) && m.y < y - 0.35) { m.y = Math.min(y, m.y + climb); pose = -1; } // 遇到牆：先爬上去再往前
    else if (!B && m.y > y + 0.9 && !buildingAt(p.x, p.z, 0.35) && buildingAt(p.x, p.z, 1)) { m.y = Math.max(y, m.y - climb * 1.3); pose = 1; } // 從屋頂沿著牆爬下來
    else { p.x = x; p.z = z; if (Math.abs(y - m.y) < 0.6) m.y = y; else { if (l < 0.6 && y > m.y + 1) pose = -1; m.y += Math.sign(y - m.y) * Math.min(Math.abs(y - m.y), dt * 9); } } // 平常貼著坡面跑、爬樹
    if (l > 0.05) m.root.rotation.y = Math.atan2(dx, dz); m.root.rotation.x = pose * Math.PI / 2;
    p.y = m.y + (l > 0.6 && !pose ? Math.abs(Math.sin(m.t * (3 + speed))) * 0.25 : 0);
    if (l < 0.06 && Math.abs(m.y - g.y) < 0.05) { m.at = g; m.dest = null; p.y = g.y; m.root.rotation.x = 0; if (g.climb && !m.leaving && !m.item) { const {w, e} = m.edge; cling(m, w, e, e.l / 2, g.y + 0.3); m.wall.ty = wallY(w.b, e); } }
  }
  if (m.leaving && (dist(p, pos) > 120 || !pip(MAP.campus, p.x, p.z))) { discard(m); monkeys.splice(monkeys.indexOf(m), 1); }
}

/* ---------- 學生 ---------- */
function give(s, type) { s.item = {type, mesh: itemMesh(type)}; s.hold.add(s.item.mesh); }
function person() { return makePerson({shirt: pick(['#f4f0e6', '#7fb0c9', '#e58a6b', '#5b6a8c', '#d9b44a', '#a85c74']), trousers: pick(['#34405c', '#5c5148', '#2b2a30']), hair: pick(['#2a1d1a', '#4a3226', '#19171c'])}); }
function walker(s, p) { // 開始走路的學生
  if (!s.hold) { s.hold = new THREE.Group(); s.hold.position.y = -0.62; s.parts[3].add(s.hold); }
  s.root.position.set(p.x, high(p.x, p.z), p.z); s.root.rotation.set(0, rand(0, 6), 0); s.path = route(p, randomSpot(p, 15, 60)); Object.assign(s, {rest: 0, shock: 0, again: 0, hunted: false, bike: null, speed: rand(1.3, 2)}); if (!s.item) give(s, pick(['塑膠袋', '塑膠袋', '便當', '手提袋'])); students.push(s);
}
function addStudent() { walker(person(), randomSpot()); }

/* ---------- 學生騎車來停、騎車離開 ---------- */
const roadNet = []; { // 把馬路接成一張路網
  for (const r of drives) { let last = null; const n = Math.max(1, Math.round(r.length / 7)); for (let i = 0; i <= n; i++) { const q = along(r, r.length * i / n), N = {x: q.x, z: q.z, r, to: []}; if (last) { last.to.push(N); N.to.push(last); } roadNet.push(N); last = N; } }
  for (const a of roadNet) { const ends = a.to.length < 2; let best = null; for (const b of roadNet) if (a.r !== b.r) { const d = dist(a, b); if (d < 3) { if (!a.to.includes(b)) { a.to.push(b); b.to.push(a); } } else if (ends && d < 9 && (!best || d < best.d)) best = {b, d}; } if (best && !a.to.includes(best.b)) { a.to.push(best.b); best.b.to.push(a); } }
}
const nodeNear = p => roadNet.reduce((a, b) => dist(b, p) < dist(a, p) ? b : a);
const onDuty = () => hour >= 9 && hour < 18;
const passable = (a, b, type) => type !== 'car' && (a.r.lane || b.r.lane) ? false : type === 'car' ? a.r.name !== '機車道' && b.r.name !== '機車道' : !(checkpoint && onDuty() && Math.min(dist(a, checkpoint), dist(b, checkpoint)) < 5 && dist({x: (a.x + b.x) / 2, z: (a.z + b.z) / 2}, checkpoint) < 6 && a.r.name !== '機車道' && b.r.name !== '機車道');
function roadPath(from, type = 'moto') { // 從某個路口出發，到每個路口的最短路
  const D = new Map([[from, 0]]), prev = new Map(), q = [from]; while (q.length) { let k = 0; for (let i = 1; i < q.length; i++) if (D.get(q[i]) < D.get(q[k])) k = i; const a = q.splice(k, 1)[0]; for (const b of a.to) { if (!passable(a, b, type)) continue; const d = D.get(a) + dist(a, b); if (d < (D.get(b) ?? 1e9)) { if (!D.has(b)) q.push(b); D.set(b, d); prev.set(b, a); } } }
  return {D, trace: n => { const out = [n]; while (prev.has(n)) out.push(n = prev.get(n)); return out; }}; // 從 n 走回 from
}
const keepRight = L => L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = dist(a, b) || 1; return {x: p.x - (b.z - a.z) / l * 1.2, z: p.z + (b.x - a.x) / l * 1.2}; }); // 靠右騎
const riders = []; let nextRide = 4;
function gearUp(s, helmet = true) { // 騎車時的安全帽和車燈
  if (!s.gear) { s.gear = new THREE.Group(); s.root.add(s.gear); s.lamp = new THREE.Group(); s.gear.add(s.lamp); if (helmet) s.gear.add(helmetShape(pick(HELMETS)));
    const m = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, c); o.position.set(x, y, z); s.lamp.add(o); return o; }; m(LAMP.dot, LAMP.front, 0, 1.08, 0.96); m(LAMP.bar, LAMP.tail, 0, 0.72, -0.63); m(LAMP.pool, glowMat, 0, 0.12, 3.4); }
  s.gear.visible = true;
}
const LAMP = {dot: new THREE.SphereGeometry(0.1, 8, 6), bar: new THREE.BoxGeometry(0.28, 0.09, 0.06), pool: new THREE.CircleGeometry(1.9, 20).rotateX(-Math.PI / 2), front: new THREE.MeshBasicMaterial({color: '#fff3c0'}), tail: new THREE.MeshBasicMaterial({color: '#ff3b2a'})};
function sit(s, v) { if (v.type !== 'car') gearUp(s); s.hold && (s.hold.visible = false); v.root.add(s.root); s.root.position.set(0, 0, -0.32); s.root.rotation.set(0, 0, 0); [-1.4, -1.4, -1.05, -1.05].forEach((a, i) => s.parts[i].rotation.x = a); }
function rideIn(type = Math.random() < 0.25 ? 'car' : 'moto') { // 從看不到的地方騎進來找位子
  const wrong = vehicles.filter(v => v.why && v.state === 'parked' && dist(v.slot, pos) < 130).length, bad = type === 'car' ? rareCar() : Math.random() < 0.3 && wrong < 12, list = slots.filter(s => s.type === type && !s.v && s.legal === !bad && (!s.night || lateAt(hour)) && (!s.rush || RUSH[s.rush].at(hour) === 1) && dist(s, pos) > 7 && dist(s, pos) < 60 && reachable(s.x, s.z) !== null); if (!list.length) return;
  const slot = pick(list), end = nodeNear(slot); if (dist(end, slot) > 45) return; const {D, trace} = roadPath(end, type), start = pick([...D].filter(([n, d]) => d > 60 && d < 260 && dist(n, pos) > 75).map(([n]) => n)); if (!start) return;
  const v = park(slot, slot.legal ? Math.random() < (type === 'car' ? slot.anyone ? 0.3 : 1 : slot.anyone ? PERMIT.open : PERMIT.inside) : Math.random() < PERMIT.stray), last = dist(end, slot) > 5 ? route(end, slot) : []; v.state = 'moving'; v.home = slot; v.slot = {...slot}; const s = person(); sit(s, v); s.root.visible = type !== 'car';
  const path = [...keepRight(trace(start)), ...last.slice(1, -1)]; v.root.position.set(path[0].x, 0, path[0].z); riders.push({v, s, path, into: slot, speed: 6, face: Math.atan2(path[1 % path.length].x - path[0].x, path[1 % path.length].z - path[0].z)});
}
function rideOut() { // 附近的學生走去牽車
  const v = pick(vehicles.filter(v => v.type === 'moto' && v.state === 'parked' && !v.owner && v !== near && dist(v.slot, pos) > 5 && dist(v.slot, pos) < 55)); if (!v) return;
  const s = students.filter(s => !s.hunted && !s.bike && s.shock <= 0 && dist(s.root.position, v.slot) < 45).sort((a, b) => dist(a.root.position, v.slot) - dist(b.root.position, v.slot))[0]; if (!s) return;
  const path = route(s.root.position, v.slot); if (!path.length) return; s.bike = v; v.owner = s; s.path = path; s.rest = 0;
}
function mount(s) { const v = s.bike, slot = v.slot, from = nodeNear(slot), {D, trace} = roadPath(from), end = pick([...D].filter(([n, d]) => d > 60 && dist(n, pos) > 90).map(([n]) => n)); s.bike = null; v.owner = null; if (!end || dist(from, slot) > 45) return; students.splice(students.indexOf(s), 1); sit(s, v); slot.v = null; v.state = 'moving'; v.slot = {...slot, v: null};
  const out = dist(from, slot) > 5 ? route(slot, from).slice(1) : []; riders.push({v, s, path: [...out, ...keepRight(trace(end).reverse())], into: null, speed: 0, face: slot.rot + Math.PI, back: 0.9}); }
function stepRider(r, dt) {
  const p = r.v.root.position, gone = () => { discard(r.v); vehicles.splice(vehicles.indexOf(r.v), 1); r.v.gone = true; riders.splice(riders.indexOf(r), 1); };
  if (r.s.lamp) r.s.lamp.visible = hour > 17.8;
  if (r.stun > 0) { r.stun -= dt; r.speed = 0; r.s.parts[2].rotation.x = r.s.parts[3].rotation.x = r.stun > 0 ? -2.7 + Math.sin(r.stun * 14) * 0.25 : -1.05; return; } // 被漆彈打到，停下來舉手
  if (r.back > 0) { r.back -= dt; const a = r.v.slot.rot; p.x -= Math.sin(a) * dt * 1.6; p.z -= Math.cos(a) * dt * 1.6; seat(r.v.root, p.x, p.z, a); r.face = a; return; } // 先倒車出來
  const to = r.path[0] ?? r.into; if (!to || !r.into && dist(p, pos) > 125) return gone();
  const dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz), fx = Math.sin(r.face), fz = Math.cos(r.face), ahead = (q, w) => { const a = q.x - p.x, b = q.z - p.z, f = a * fx + b * fz; return f > 0.3 && f < 4.5 && Math.abs(a * fz - b * fx) < w; };
  const yieldTo = running && (mustStop(p, fx, fz, r.v.type === 'car' ? 3.4 : 2) || r.v.type === 'car' && checkpoint && onDuty() && checkpoint.lift < 0.7 && ahead(checkpoint, 3) || r.v.type === 'car' && autoArms.some(a => a.lift < 0.75 && ahead(a, 1.6)) || ahead(pos, r.v.type === 'car' ? 1.8 : 1.3) || riders.some(o => o !== r && ahead(o.v.root.position, 0.9) && Math.cos(o.face - r.face) > 0.3)), last = !r.path.length, want = yieldTo ? 0 : last ? 2.2 : r.path.length < 5 && r.into ? 4 : 7.5; r.speed += (want - r.speed) * Math.min(1, dt * (yieldTo ? 8 : 1.6));
  const k = Math.min(1, r.speed * dt / (l || 1)); p.x += dx * k; p.z += dz * k; const aim_ = last && l < 1.2 ? r.into.rot : Math.atan2(dx, dz), d = Math.atan2(Math.sin(aim_ - r.face), Math.cos(aim_ - r.face)); if (l > 0.05) r.face += d * Math.min(1, dt * 5); seat(r.v.root, p.x, p.z, r.face); r.v.slot.x = p.x; r.v.slot.z = p.z; r.v.slot.rot = r.face;
  if (!last && l < 1.3) r.path.shift();
  if (last && l < 0.12) { // 停好、下車走路
    const v = r.v, s = r.s, slot = r.into; s.root.visible = true; if (s.gear) s.gear.visible = false; v.slot = slot; slot.v = v; v.state = 'parked'; seat(v.root, slot.x, slot.z, slot.rot); riders.splice(riders.indexOf(r), 1); scene.add(s.root); s.parts.forEach(q => q.rotation.x = 0); let q = null; for (const a of [1.57, -1.57, 3.14, 0]) for (const e of [1, 1.5, 2.2]) { const o = {x: slot.x + Math.sin(slot.rot + a) * e, z: slot.z + Math.cos(slot.rot + a) * e}; if (!q && !blocked(o.x, o.z)) q = o; } walker(s, q ?? slot);
    if (students.length > 15) { const o = students.filter(o => o !== s && !o.hunted && !o.bike && !monkeys.some(m => m.victim === o && m.item)).sort((a, b) => dist(b.root.position, pos) - dist(a.root.position, pos))[0]; if (o && dist(o.root.position, pos) > 35) { scene.remove(o.root); students.splice(students.indexOf(o), 1); } }
  }
}
const watch = makePerson({shirt: '#e9edf0', trousers: '#26304f', cap: '#26304f'}); if (checkpoint) { watch.root.position.set(checkpoint.spot[0], high(checkpoint.spot[0], checkpoint.spot[2]), checkpoint.spot[2]); watch.root.rotation.y = checkpoint.face; }
function guardPost(dt) { // 汽車或校安接近就升起柵欄
  if (!checkpoint) return; const on = onDuty(), c = checkpoint, near_ = !on || dist(pos, c) < 9 || riders.some(r => r.v.type === 'car' && dist(r.v.root.position, c) < 14); watch.root.visible = on;
  c.lift += ((near_ ? 1 : 0) - c.lift) * Math.min(1, dt * 3); c.arm.rotation.z = -c.lift * 1.25; watch.parts[2].rotation.x = near_ && on ? -2.4 + Math.sin(performance.now() / 180) * 0.3 : 0;
}
function traffic(dt) { guardPost(dt); stepArms(dt); stepRush(dt); for (const r of [...riders]) stepRider(r, dt); if (!running || (nextRide -= dt) > 0) return; nextRide = rand(5, 11); if (riders.length < 4) (Math.random() < 0.55 || students.length < 9 ? () => rideIn() : rideOut)(); }
/* ---------- 行人穿越道紅綠燈（位置是示意） ---------- */
const SIGNAL = {x: -49.2, z: 101, face: 0.046, t: 0, red: false, heads: []};
{ const {x, z, face} = SIGNAL, S = Math.sin(face), C = Math.cos(face), at = (a, b) => [x + a * C + b * S, z - a * S + b * C], G = new THREE.Group(); scene.add(G);
  const flat = (a, b, w, d) => { const [X, Z] = at(a, b), m = box(w, 0.02, d, '#f4f1e8', X, high(X, Z) + 0.07, Z, G); m.rotation.y = face; }; for (let a = -2.8; a <= 2.8; a += 0.8) flat(a, 0, 0.42, 2.6); flat(-1.7, 3.4, 3.2, 0.35); flat(1.7, -3.4, 3.2, 0.35);
  for (const [a, b, r] of [[4.3, 2.6, 0], [-4.3, -2.6, Math.PI]]) { const [X, Z] = at(a, b), y = high(X, Z), h = new THREE.Group(); h.position.set(X, y, Z); h.rotation.y = face + r; G.add(h); tube(0.07, 0.09, 4.6, 8, '#5b6570', 0, 2.3, 0, h); box(2.1, 0.09, 0.09, '#5b6570', -1, 4.5, 0, h); box(1.35, 0.48, 0.24, '#23262e', -1.75, 4.5, 0, h);
    h.lights = ['#ff3b2a', '#ffc23a', '#37e07a'].map((c, i) => [1, -1].map(s => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshBasicMaterial({color: c})); m.position.set(-1.75 + (i - 1) * 0.42, 4.5, 0.13 * s); if (s < 0) m.rotation.y = Math.PI; m.lit = new THREE.Color(c); h.add(m); return m; })); SIGNAL.heads.push(h); }
  bake(G); }
function stepSignal(dt) { const s = SIGNAL; s.t = (s.t + dt) % 27; const on = s.t < 14 ? 2 : s.t < 16 ? 1 : 0; if (on === s.on) return; s.on = on; s.red = on === 0; for (const h of s.heads) h.lights.forEach((l, i) => l.forEach(m => m.material.color.copy(m.lit).multiplyScalar(i === on ? 1 : 0.16))); }
const mustStop = (p, fx, fz, gap) => { if (SIGNAL.on === 2) return false; const a = SIGNAL.x - p.x, b = SIGNAL.z - p.z, f = a * fx + b * fz; return f > 3 + gap * 0.5 && f < 5.5 + gap && Math.abs(a * fz - b * fx) < 4.5; };

/* ---------- 晚上跑山的山道猴子 ---------- */
const racers = [], FLAME = new THREE.MeshBasicMaterial({color: '#ff9a2e'}), flameGeo = new THREE.ConeGeometry(0.09, 0.4, 7).rotateX(-Math.PI / 2); let nextRace = 5, roar = null;
const raceTime = () => hour >= 19 && hour < 22.8;
function addRacers() { // 從遠方騎來，經過玩家附近，再往另一頭離開
  const mid = nodeNear(pos), {D, trace} = roadPath(mid), far = [...D].filter(([n, d]) => d > 110 && d < 420 && dist(n, pos) > 95).map(([n]) => n); if (!far.length) return;
  const start = pick(far), come = trace(start), set = new Set(come.slice(0, -2)); let end = null, low = 1e9; for (let i = 0; i < 14; i++) { const n = pick(far), same = trace(n).filter(q => set.has(q)).length; if (same < low) { low = same; end = n; } }
  const path = keepRight([...come, ...trace(end).reverse().slice(1)]); if (path.length < 6) return;
  for (let i = 0, n = pick([1, 2, 2, 3]); i < n; i++) {
    const wrong = ['嚴重超速', '沒戴安全帽', '改裝排氣管', '沒有後照鏡'].filter((_, k) => Math.random() < [0.8, 0.5, 0.5, 0.45][k]); if (!wrong.length) wrong.push('嚴重超速', '改裝排氣管');
    const root = new THREE.Group(), s = person(); scene.remove(s.root); root.add(motoShape(pick(MOTO_COLORS), wrong.includes('沒有後照鏡'))); gearUp(s, !wrong.includes('沒戴安全帽')); s.root.position.set(0, 0, -0.32); [-1.4, -1.4, -1.15, -1.15].forEach((a, i) => s.parts[i].rotation.x = a); root.add(s.root);
    const r = {root, s, wrong, path: path.map(p => ({...p})), x: path[0].x, z: path[0].z, face: Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z), speed: 6, top: wrong.includes('嚴重超速') ? rand(16, 19) : rand(7, 8.5), wait: i * rand(0.7, 1.3), off: 0, lean: 0, gone: 0};
    if (wrong.includes('改裝排氣管')) { const g = new THREE.Group(), a = tube(0.085, 0.06, 0.8, 10, '#e3e7ec', 0, 0, 0, g); a.rotation.x = Math.PI / 2; const b = tube(0.1, 0.1, 0.12, 10, '#c0452c', 0, 0, -0.42, g); b.rotation.x = Math.PI / 2; bake(g); g.position.set(0.29, 0.56, -0.86); g.rotation.x = 0.5; r.flame = new THREE.Mesh(flameGeo, FLAME); r.flame.position.z = -0.66; g.add(r.flame); root.add(g); }
    root.visible = false; scene.add(root); racers.push(r);
  }
}
function stepRacers(dt) {
  stepSignal(dt); if (running && raceTime() && (nextRace -= dt) < 0) { nextRace = rand(9, 16); if (racers.filter(r => !r.down).length < 4) addRacers(); }
  for (const r of [...racers]) r.down ? stepCrash(r, dt) : stepRacer(r, dt);
  if (!audio) return; let best = 0, who = null; for (const r of racers) if (!r.down && r.root.visible) { const v = (r.flame ? 1 : 0.35) * Math.max(0, 1 - dist(r, pos) / 75) ** 2; if (v > best) { best = v; who = r; } } // 最近那台的引擎聲
  if (!roar) { if (!who) return; const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; o.connect(f).connect(g).connect(audio.destination); o.start(); roar = {o, g}; }
  roar.g.gain.setTargetAtTime(sound && running ? best * 0.13 : 0, audio.currentTime, 0.08); if (who) roar.o.frequency.setTargetAtTime(62 + who.speed * 9 + Math.sin(performance.now() / 45) * 6, audio.currentTime, 0.06);
}
const dropRacer = r => { scene.remove(r.root, r.s.root); racers.splice(racers.indexOf(r), 1); };
function stepRacer(r, dt) {
  if ((r.wait -= dt) > 0) return; r.root.visible = true; let left = r.speed * dt; const ox = r.x, oz = r.z;
  while (left > 0 && r.path.length) { const q = r.path[0], l = dist(q, r); if (l > left) { r.x += (q.x - r.x) / l * left; r.z += (q.z - r.z) / l * left; left = 0; } else { r.x = q.x; r.z = q.z; left -= l; r.path.shift(); } }
  if (!r.path.length || dist(r, pos) > 330) return dropRacer(r);
  const a = r.path[Math.min(1, r.path.length - 1)], b = r.path[Math.min(3, r.path.length - 1)], want = Math.atan2(a.x - r.x, a.z - r.z), next = Math.atan2(b.x - a.x, b.z - a.z), bend = b === a ? 0 : Math.abs(Math.atan2(Math.sin(next - want), Math.cos(next - want))), d = Math.atan2(Math.sin(want - r.face), Math.cos(want - r.face));
  r.face += d * Math.min(1, dt * 7); const max = Math.max(6, r.top * (1 - Math.min(0.62, bend * 0.55))); r.speed += (max - r.speed) * Math.min(1, dt * (max < r.speed ? 3 : 1.1));
  const fx = Math.sin(r.face), fz = Math.cos(r.face), ahead = q => { const u = q.x - r.x, v = q.z - r.z, f = u * fx + v * fz; return f > -1 && f < 13 && Math.abs(u * fz - v * fx) < 1.7; };
  r.off += ((ahead(pos) || riders.some(o => ahead(o.v.root.position)) ? 2.3 : 0) - r.off) * Math.min(1, dt * 4); r.lean += (Math.max(-0.5, Math.min(0.5, -d * r.speed * 0.09)) - r.lean) * Math.min(1, dt * 6); // 前面有人就從左邊鑽過去
  const X = r.x + fz * r.off, Z = r.z - fx * r.off; seat(r.root, X, Z, r.face); r.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r.lean)); r.s.lamp.visible = true; if (r.flame) r.flame.scale.setScalar(rand(0.3, 1.25));
  const side = (x, z) => (SIGNAL.x - x) * Math.sin(SIGNAL.face) + (SIGNAL.z - z) * Math.cos(SIGNAL.face); if (SIGNAL.red && Math.hypot(SIGNAL.x - r.x, SIGNAL.z - r.z) < 6 && side(ox, oz) * side(r.x, r.z) <= 0 && !r.wrong.includes('闖紅燈')) r.wrong.push('闖紅燈');
}
function crash(r, v) { // 被漆彈打下車：車倒地滑行，人飛出去
  const p = r.root.position, s = r.s; r.down = 0.001; r.slide = {x: Math.sin(r.face), z: Math.cos(r.face), v: r.speed * 0.8}; r.vy = 4.2; r.go = r.slide.v * 0.75; if (r.flame) r.flame.visible = false; s.lamp.visible = false; scene.add(s.root); s.root.position.copy(p); s.root.rotation.set(0, r.face, 0);
  s.stars = new THREE.Group(); s.stars.position.y = 2.25; for (let i = 0; i < 3; i++) mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({color: '#ffe03a'}), Math.sin(i * 2.1) * 0.42, 0, Math.cos(i * 2.1) * 0.42, s.stars); s.stars.visible = false; s.root.add(s.stars); tone(260, 60, 0.45, 0.2, 'sawtooth'); setTimeout(() => tone(900, 240, 0.25, 0.08, 'square'), 90);
}
function stepCrash(r, dt) {
  const t = r.down += dt, p = r.root.position, w = r.slide, s = r.s, q = s.root.position, shift = (o, k) => { const x = o.x + w.x * k, z = o.z + w.z * k; if (inside(x, z, 0.6) || onHill(x, z) || offCampus(x, z)) return false; o.x = x; o.z = z; return true; };
  if (w.v > 0) { if (!shift(p, w.v * dt)) w.v = 0; w.v = Math.max(0, w.v - dt * 11); seat(r.root, p.x, p.z, r.face + Math.min(1.1, t * 1.3), 0.2); r.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.min(1.42, t * 5))); if (w.v > 2 && Math.random() < dt * 40) sparks.push({m: ball(0.05, '#ffd26a', p.x, p.y + 0.2, p.z), v: new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), life: 0.5}); }
  if (!r.up) { // 飛出去、躺著、轉星星，再爬起來
    if (r.vy !== null) { r.vy -= 12 * dt; q.y += r.vy * dt; shift(q, r.go * dt); s.root.rotation.x = Math.min(1.5, t * 3.4); const y = high(q.x, q.z) + 0.2; if (q.y <= y && r.vy < 0) { q.y = y; r.vy = null; s.root.rotation.x = 1.5; } s.parts.forEach((l, i) => l.rotation.x = Math.sin(t * 16 + i * 2) * 0.9); }
    else if (t > 3.2) { r.up = true; s.root.rotation.set(0, r.face, 0); q.y = high(q.x, q.z); s.stars.visible = true; s.path = reachable(q.x, q.z) ? route(q, randomSpot(q, 35, 75)) : []; }
  } else { s.stars.rotation.y += dt * 5; if (t > 5) s.stars.visible = false; const on = t > 5 && s.path.length; if (on) follow(s, 4.2, dt); swing(s, !!on, dt, 11); if (t < 5) s.parts[2].rotation.x = -2.6; } // 站起來摸頭，再跑掉
  if (t > 14 && unseen(p) && unseen(q) || t > 60) dropRacer(r);
}
function misfire(name) { // 打到好學生：當天第 1 次停用 1 分鐘，之後每次加倍
  if (ban > 0) return; today.hurt++; const m = 2 ** (today.hurt - 1); ban = 60 * m; hold('baton'); say(`打到好學生了，漆彈槍停用 ${m} 分鐘`); tone(420, 160, 0.5, 0.16, 'square');
}
function struck(p, s) { // 漆彈打到的人
  const near_ = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r && p.y > q.y - 0.1 && p.y < q.y + 2.15, c = racers.find(r => !r.down && r.root.visible && near_(r.root.position, 0.95));
  if (c) { splat(s.color, rand(-0.2, 0.2), rand(1, 1.4), rand(-0.2, 0.2), c.s.root); burst(c.root.position, s.color); today.racers++; score(); say(`擊落山道猴子：${c.wrong.join('、')}`); crash(c, s.v); return true; }
  const r = riders.find(r => r.v.type !== 'car' && near_(r.v.root.position, 0.7)); if (r) { splat(s.color, 0, 1.2, 0.2, r.s.root); burst(r.v.root.position, s.color); r.stun = 3; misfire(); return true; }
  const w = students.find(o => near_(o.root.position, 0.42) && !o.hunted && !monkeys.some(m => m.victim === o)); if (w) { splat(s.color, 0, 1.2, 0.2, w.root); burst(w.root.position, s.color); w.shock = 2.5; misfire(); return true; } // 猴子正在搶的學生不算
  return riders.some(r => r.v.type === 'car' && near_(r.v.root.position, 1.3));
}
function lead(start, o, p, speed) { // 算提前量：子彈飛到時他會在哪裡
  let t = 0, q = p; for (let i = 0; i < 4; i++) { let l = speed * t; q = {x: p.x, z: p.z}; for (const n of o.path) { const d = dist(n, q); if (d > l) { q = {x: q.x + (n.x - q.x) / d * l, z: q.z + (n.z - q.z) / d * l}; break; } l -= d; q = n; } t = Math.hypot(q.x - start.x, high(q.x, q.z) + 1.1 - start.y, q.z - start.z) / 50; }
  return new THREE.Vector3(q.x - start.x, high(q.x, q.z) + 1.1 + 1.5 * t * t - start.y, q.z - start.z).normalize();
}
function assist(start, dir, wide) { // 準心壓在行進中的機車上時自動加提前量，不分好壞
  let best = null, top = 0; for (const [o, p, v] of [...racers.filter(r => !r.down && r.root.visible).map(r => [r, r.root.position, r.speed]), ...riders.filter(r => r.v.type !== 'car' && !r.stun).map(r => [r, r.v.root.position, r.speed])]) {
    const d = new THREE.Vector3(p.x - start.x, p.y + 1.1 - start.y, p.z - start.z), l = d.length(); if (l > 60) continue; d.divideScalar(l); if (wide) d.y = dir.y; const c = d.dot(dir), need = wide ? 0.95 : Math.cos(Math.atan(1.1 / l) + 0.02); if (c > need && c > top) { top = c; best = lead(start, o, p, v); } } return best;
}

/* ---------- 工具列：指揮棒、漆彈槍 ---------- */
function hold(t) {
  if (t === 'gun' && ban > 0) { say(`漆彈槍停用中，還有 ${clock(ban)}`); return; }
  if (t !== 'gun' && aiming) aim(false); tool = t; batonHand.visible = t === 'baton'; gunHand.visible = t === 'gun'; for (const k of ['baton', 'gun']) $('t-' + k).setAttribute('aria-pressed', k === t); $('gun').hidden = t !== 'gun' || !!fishing;
}
const clock = s => { s = Math.ceil(s); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
let banText = ''; function stepBan(dt) { if (running && ban > 0) ban = Math.max(0, ban - dt); const t = ban > 0 ? clock(ban) : ''; if (t === banText) return; banText = t; $('t-gun').classList.toggle('off', !!t); $('t-gun-label').textContent = t || '漆彈槍'; }

function stepStudent(s, dt) {
  if (s.shock > 0) { s.shock -= dt; swing(s, false, dt); s.parts[2].rotation.x = s.parts[3].rotation.x = -2.7 + Math.sin(s.shock * 14) * 0.25; return; } // 舉手驚慌
  if (s.bike) { if (s.bike.state !== 'parked' || s.hunted) { if (s.bike.owner === s) s.bike.owner = null; s.bike = null; s.path = []; } else { if (follow(s, 2, dt)) { mount(s); return; } swing(s, true, dt, 6); return; } }
  if (!s.item && (s.again -= dt) < 0) give(s, pick(Object.keys(ITEMS)));
  if (s.rest > 0) { s.rest -= dt; swing(s, false, dt); return; }
  if (follow(s, s.speed, dt)) { s.rest = rand(1, 7); s.path = route(s.root.position, randomSpot(s.root.position, 15, 60)); }
  swing(s, true, dt, 6); s.parts[3].rotation.x *= 0.25;
}

/* ---------- 菩提樹下的午餐、鴿子、校狗 ---------- */
const lunchHour = () => hour >= 11 && hour < 13.5, diners = {live: [], group: null, on: null};
{ const G = new THREE.Group(); scene.add(G); let n = 0; const seat_ = (x, z, a, live) => { const p = person(); p.root.position.set(x, high(x, z) - 0.33, z); p.root.rotation.y = a; p.parts[0].rotation.x = p.parts[1].rotation.x = -1.5; p.parts[2].rotation.x = -0.9; p.parts[3].rotation.x = -1.1; if (live) { p.t = rand(0, 6); diners.live.push(p); } else G.add(p.root); };
  TABLES.forEach(([x, z, r], i) => { for (let k = 0; k < 4; k++) { if ((i * 3 + k * 5) % 7 === 0) continue; const a = r + k * Math.PI / 2; seat_(x + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95, a + Math.PI, n++ % 5 === 0); const y = high(x, z) + 0.77; box(0.26, 0.08, 0.19, pick(['#f3ead6', '#c8553d', '#3f6a4a', '#e9e6de']), x + Math.sin(a) * 0.32, y + 0.04, z + Math.cos(a) * 0.32, G).rotation.y = a; if (k % 2) tube(0.05, 0.04, 0.17, 7, pick(['#f7f4ea', '#8a5a3a', '#7fb0c9']), x + Math.sin(a + 0.6) * 0.34, y + 0.09, z + Math.cos(a + 0.6) * 0.34, G); } });
  for (const [x, z] of [[103, 252], [113, 252], [94, 249.6], [122, 249.6]]) for (const a of [0.8, 2.4, 4.7]) seat_(x + Math.sin(a) * 1.85, z + Math.cos(a) * 1.85, a, false); bake(G); diners.group = G; }
function stepDiners(dt) { const on = lunchHour() && Math.hypot(pos.x - 108, pos.z - 250) < 170; if (on !== diners.on) { diners.on = on; diners.group.visible = on; for (const p of diners.live) p.root.visible = on; } if (on) for (const p of diners.live) { p.t += dt; p.parts[3].rotation.x = -1.25 - Math.max(0, Math.sin(p.t * 1.3)) * 0.85; p.parts[2].rotation.x = -0.9 + Math.sin(p.t * 0.6) * 0.1; } }

const NB = 64, birds = [], ROOST = [{x: 108, z: 250, r: 15}, {x: 108, z: 166, r: 9}, {x: 108, z: 207, r: 13}, {x: 104, z: 312, r: 14}, {x: 77, z: 205, r: 9, thin: 1}, {x: 134, z: 215, r: 9, thin: 1}, {x: 108, z: 150, r: 7}];
const flock = (() => { const shape = parts => { const G = new THREE.Group(); parts(G); G.updateMatrixWorld(true); bake(G); return G.children.find(c => c.isMesh); }; const b = shape(g => { const m = ball(0.11, '#7d8792', 0, 0.17, 0, g); m.scale.set(0.8, 0.8, 1.45); const n = ball(0.06, '#4f7a6a', 0, 0.26, 0.12, g); n.scale.y = 1.4; ball(0.05, '#5c6673', 0, 0.35, 0.15, g); box(0.02, 0.02, 0.05, '#d9b28a', 0, 0.345, 0.21, g); box(0.09, 0.02, 0.15, '#474e58', 0, 0.17, -0.2, g); for (const x of [-0.035, 0.035]) box(0.015, 0.1, 0.015, '#c8553d', x, 0.05, 0.01, g); }), w = shape(g => { box(0.24, 0.015, 0.15, '#98a2ad', 0.13, 0, 0, g); box(0.09, 0.017, 0.12, '#3c434d', 0.28, 0, -0.02, g); });
  const B = new THREE.InstancedMesh(b.geometry, b.material, NB), W = new THREE.InstancedMesh(w.geometry, w.material, NB * 2); for (const m of [B, W]) { m.frustumCulled = false; m.castShadow = true; scene.add(m); } return {B, W}; })();
const landing = h => { for (let i = 0; i < 40; i++) { const a = rand(0, 6.3), d = Math.sqrt(Math.random()) * h.r, x = h.x + Math.sin(a) * d * (h.thin ? 0.12 : 1), z = h.z + Math.cos(a) * d * (h.thin ? 2.4 : 1); if (free(x, z, 0.3) && !onWall(x, z)) return {x, z}; } return {x: h.x, z: h.z}; };
const roostOf = i => lunchHour() ? (i < 46 ? 0 : 1 + i % 6) : i < 14 ? 0 : 1 + i % 6;
for (let i = 0; i < NB; i++) { const h = roostOf(i), p = landing(ROOST[h]); birds.push({i, home: h, x: p.x, z: p.z, y: high(p.x, p.z), a: rand(0, 6.3), t: rand(0, 4), peck: rand(0, 6), go: null, fly: null}); }
const takeOff = (b, home = b.home, far = false) => { b.home = home; let to = landing(ROOST[home]); for (let k = 0; k < 6 && dist(to, pos) < 9; k++) to = landing(ROOST[home]); b.go = null; b.fly = {x: b.x, y: b.y, z: b.z, to, t: 0, T: Math.max(rand(2.6, 4.2), Math.hypot(to.x - b.x, to.z - b.z) / 9) + (far ? rand(1, 4) : 0), h: rand(3.5, 5.5), s: rand(-6, 6)}; };
function coo() { tone(rand(300, 330), 250, 0.16, 0.035); setTimeout(() => tone(280, 330, 0.22, 0.035), 190); }
const FOLD = new THREE.Vector3(0.38, 1, 1.35), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), P4 = new THREE.Vector3(), S4 = new THREE.Vector3(1.25, 1.25, 1.25), W4 = new THREE.Matrix4();
function stepBirds(dt) {
  const dark = hour < 5.7 || hour > 18.4; flock.B.visible = flock.W.visible = !dark; if (dark) return; let flap = 0;
  for (const b of birds) { const want = roostOf(b.i), d = Math.hypot(b.x - pos.x, b.z - pos.z); let pitch = 0, wing = 1.35;
    if (b.fly) { const f = b.fly, k = Math.min(1, (f.t += dt) / f.T), e = k * k * (3 - 2 * k), y1 = high(f.to.x, f.to.z), dx = f.to.x - f.x, dz = f.to.z - f.z, l = Math.hypot(dx, dz) || 1, w = Math.sin(k * Math.PI) * f.s, x = f.x + dx * e - dz / l * w, z = f.z + dz * e + dx / l * w; if (k < 1) b.a = Math.atan2(x - b.x, z - b.z); b.x = x; b.z = z; b.y = f.y + (y1 - f.y) * e + Math.min(1, k * 5, (1 - k) * 4) * f.h; wing = Math.sin(performance.now() / 32 + b.i) * 0.9; pitch = k < 0.2 ? -0.5 : 0; if (k >= 1) { b.fly = null; b.y = y1; b.t = rand(0.3, 2); } }
    else { if (want !== b.home) { if (Math.random() < dt * 0.6) takeOff(b, want, true); } else if (d < (riding ? 6 : 2.6) || dogs.some(o => Math.hypot(o.root.position.x - b.x, o.root.position.z - b.z) < 1.5 && o.path.length)) { takeOff(b); flap++; }
      else if (b.go) { const dx = b.go.x - b.x, dz = b.go.z - b.z, l = Math.hypot(dx, dz), s = dt * 0.75; if (l <= s) b.go = null; else { b.a = Math.atan2(dx, dz); b.x += dx / l * s; b.z += dz / l * s; if (d < 60) b.y = high(b.x, b.z); pitch = Math.sin(performance.now() / 60 + b.i) * 0.07; } }
      else { b.peck += dt * 7; pitch = Math.sin(b.peck * 0.35 + b.i) > 0.1 ? Math.max(0, Math.sin(b.peck)) * 0.75 : 0; if ((b.t -= dt) < 0) { b.t = rand(1.5, 5); const a = rand(0, 6.3), r = rand(0.5, 2), x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, h = ROOST[b.home]; if (Math.hypot(x - h.x, z - h.z) < h.r * (h.thin ? 2.6 : 1.15) && !blocked(x, z)) b.go = {x, z}; if (d < 14 && Math.random() < 0.12) coo(); } } }
    E4.set(pitch, b.a, 0, 'YXZ'); Q4.setFromEuler(E4); M4.compose(P4.set(b.x, b.y, b.z), Q4, S4); flock.B.setMatrixAt(b.i, M4);
    for (const s of [0, 1]) { E4.set(0, s * Math.PI, b.fly ? wing : -1.35, 'YXZ'); W4.makeRotationFromEuler(E4); if (!b.fly) W4.scale(FOLD); W4.setPosition((s ? -1 : 1) * (b.fly ? 0.07 : 0.085), 0.215, b.fly ? 0 : -0.03); W4.premultiply(M4); flock.W.setMatrixAt(b.i * 2 + s, W4); } }
  flock.B.instanceMatrix.needsUpdate = flock.W.instanceMatrix.needsUpdate = true; if (flap) for (let i = 0; i < Math.min(4, flap); i++) setTimeout(() => tone(190, 90, 0.05, 0.05, 'triangle'), i * 60);
}
const DOGS = [{c: '#2b2624', m: '#2b2624', at: [[104, 247], [77, 190], [108, 172]]}, {c: '#b98148', m: '#e6cfa8', at: [[134, 200], [112, 246], [134, 250]]}, {c: '#e9e1d2', m: '#a8683a', at: [[104, 306], [100, 256], [118, 310]]}, {c: '#8a6a4a', m: '#2f2723', at: [[108, 158], [77, 120], [134, 120]]}];
const dogs = DOGS.map(({c, m, at}, i) => { const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); root.add(body); body.add(head, tail); const B = (w, h, d, col, x, y, z, g) => box(w, h, d, col, x, y, z, g);
  B(0.3, 0.3, 0.78, c, 0, 0.55, 0, body); B(0.32, 0.32, 0.26, i === 2 ? m : c, 0, 0.56, 0.24, body); B(0.24, 0.1, 0.6, m, 0, 0.42, 0, body); head.position.set(0, 0.76, 0.42); B(0.26, 0.24, 0.26, c, 0, 0.04, 0.05, head); B(0.14, 0.12, 0.2, m, 0, -0.02, 0.25, head); B(0.06, 0.05, 0.04, '#171313', 0, 0.02, 0.36, head); for (const x of [-0.1, 0.1]) { B(0.08, 0.15, 0.05, i === 2 ? m : c, x, 0.2, 0, head); B(0.035, 0.035, 0.02, '#171313', x * 0.65, 0.07, 0.185, head); } B(0.28, 0.06, 0.12, '#c22a2a', 0, 0.7, 0.36, body); tail.position.set(0, 0.66, -0.38); { const t = B(0.07, 0.38, 0.07, c, 0, 0.16, -0.08, tail); t.rotation.x = -0.5; }
  const legs = [[-0.1, 0.28], [0.1, 0.28], [-0.1, -0.3], [0.1, -0.3]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.44, z); body.add(p); B(0.09, 0.44, 0.09, c, 0, -0.22, 0, p); return p; }); bake(head); bake(tail); bake(body);
  const [x, z] = at[0]; root.position.set(x, high(x, z), z); root.rotation.y = rand(0, 6); scene.add(root); return {root, body, head, tail, legs, at, path: [], rest: rand(3, 20), pose: pick(['lie', 'sit', 'lie']), walk: 0, near: 0, bark: rand(4, 15), pal: 0}; });
function woof(d) { const v = 0.12 * Math.max(0, 1 - d / 35); if (v <= 0.01) return; tone(420, 190, 0.11, v, 'sawtooth'); setTimeout(() => tone(400, 170, 0.12, v, 'sawtooth'), 210); }
function stepDogs(dt) {
  const T = performance.now() / 1000; for (const o of dogs) { const p = o.root.position, d = dist(p, pos); if (d > 150 && o.rest > 0) { o.rest -= dt; continue; } let wag = 0.25, moving = false;
    if (d < 3.2 && !riding && o.pal <= 0 && (o.near += dt) > 1) { o.pal = rand(9, 16); o.near = 0; woof(d); } if (o.pal > 0) { o.pal -= dt; if (o.pal <= 0) { o.pal = 0; o.near = -25; o.rest = 0; } } // 靠近一下，牠會跟你走一段
    if (o.pal > 0) { wag = 0.8; o.pose = 'stand'; o.path = []; const dx = pos.x - p.x, dz = pos.z - p.z, a = Math.atan2(dx, dz); o.root.rotation.y += Math.atan2(Math.sin(a - o.root.rotation.y), Math.cos(a - o.root.rotation.y)) * Math.min(1, dt * 6); if (d > 2 && d < 25) { const s = Math.min(d - 1.8, 4.6 * dt), x = p.x + dx / d * s, z = p.z + dz / d * s; if (!blocked(x, z)) { p.set(x, high(x, z), z); moving = true; } } }
    else if (o.rest > 0) { o.rest -= dt; if ((o.bark -= dt) < 0) { o.bark = rand(18, 50); if (d < 35) woof(d); } if (o.rest <= 0) { const [x, z] = pick(o.at); o.path = route(p, randomSpot({x, z}, 0, 5)); o.pose = 'stand'; } }
    else if (follow(o, 1.7, dt)) { o.rest = rand(12, 45); o.pose = pick(['lie', 'sit', 'lie', 'stand']); } else moving = true;
    o.walk = moving ? o.walk + dt * 10 : 0; const s = Math.sin(o.walk) * 0.55, lie = o.pose === 'lie' && !moving, sit = o.pose === 'sit' && !moving; o.body.position.y = lie ? -0.3 : sit ? -0.15 : 0; o.body.rotation.x = sit ? -0.45 : 0; o.legs.forEach((l, i) => l.rotation.x = lie ? (i < 2 ? -1.5 : 1.4) : sit ? (i < 2 ? 0.45 : -1.05) : [s, -s, -s, s][i]); o.head.rotation.x = lie ? 0.15 : sit ? 0.4 : 0; o.head.rotation.y = lie ? 0 : Math.sin(T * 0.7 + o.at[0][0]) * 0.35; o.tail.rotation.z = Math.sin(T * (wag > 0.5 ? 16 : 5)) * wag; }
}
function startle() { for (const b of birds) if (!b.fly && Math.hypot(b.x - pos.x, b.z - pos.z) < 45) setTimeout(() => !b.fly && takeOff(b), rand(0, 250)); } // 槍聲

/* ---------- 清潔人員：每天固定時間來 ---------- */
function overnight() { // 猴子一整晚留下的東西，早上 7 點開始掃
  const night = [...zones.武嶺宿舍.wall, ...zones.翠亨宿舍.wall].flatMap(w => w.e.map(e => ({x: e.foot[0], z: e.foot[1]}))), hill = [...zones.翠亨道.at, ...zones.翠嶺道.at].filter(p => free(p.x, p.z, 1));
  for (let i = 0; i < 18; i++) { const p = pick(i % 2 || !hill.length ? night : hill); i % 3 ? drop(once('litter' + i % 3, litterShapes[i % 3]), p.x, p.z, 'litter') : drop(poopShape(), p.x, p.z, 'poop'); }
}
function cleaningTime() {
  for (const m of mess) m.today = true; // 只掃開工前就有的
  for (const {x, z} of [0, 1, 2, 3, 4].map(() => randomSpot(mess.length ? pick(mess) : pos, 4, 16))) {
    const c = makePerson({shirt: '#2f9c95', trousers: '#3d4a4a', cap: '#f4e3bd'}); c.root.position.set(x, high(x, z), z); c.path = []; c.exit = {x, z};
    box(0.05, 1.3, 0.05, '#b98b5a', 0, -0.5, 0.25, c.parts[3]); box(0.4, 0.2, 0.12, '#e2b84f', 0, -1.2, 0.25, c.parts[3]); cleaners.push(c);
  }
}
function stepCleaner(c, dt) {
  if (!c.job || !mess.includes(c.job)) {
    c.job = mess.filter(m => m.today && dist(m, c.root.position) < 260 && !cleaners.some(o => o !== c && o.job === m)).sort((a, b) => dist(a, c.root.position) - dist(b, c.root.position))[0];
    if (c.job) { c.path = [...route(c.root.position, c.job), c.job].map(({x, z}) => ({x, z})); c.out = false; } else if (!c.out) { c.out = true; c.path = route(c.root.position, c.exit); }
  }
  swing(c, true, dt, 11);
  if (follow(c, 8, dt)) {
    if (c.job) { scene.remove(c.job.root); mess.splice(mess.indexOf(c.job), 1); c.job = null; }
    else if (c.out) { scene.remove(c.root); cleaners.splice(cleaners.indexOf(c), 1); }
  }
}

/* ---------- 漆彈 ---------- */
const PAINT = ['#ff4fa0', '#33c5ff', '#ffe03a', '#7dff5a'];
const lookDir = () => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
function shoot() {
  if (!running || cool > 0 || tool !== 'gun' || fishing) return; cool = 0.35; bang(); startle();
  let start, dir;
  if (aiming) { dir = lookDir(); start = new THREE.Vector3(pos.x, pos.y + 1.68, pos.z).addScaledVector(dir, 0.6); dir = assist(start, dir, false) ?? dir; }
  else { // 第三人稱只會自動對準地面附近的猴子，高處要用瞄準
    start = new THREE.Vector3(pos.x, pos.y + 1.3, pos.z); dir = new THREE.Vector3(Math.sin(yaw), -0.03, Math.cos(yaw)); let best = 0.85;
    for (const m of monkeys) { const d = m.root.position.clone().sub(start); d.y += 0.6; if (m.root.position.y - high(m.root.position.x, m.root.position.z) > 2 || d.length() > 26) continue; d.normalize(); const a = d.x * Math.sin(yaw) + d.z * Math.cos(yaw); if (a > best) { best = a; dir = d; } }
    if (best === 0.85 && hour >= 18.5) dir = assist(start, dir, true) ?? dir;
    if (!riding) guard.root.rotation.y = Math.atan2(dir.x, dir.z);
  }
  const color = pick(PAINT); shots.push({m: ball(0.1, color, start.x, start.y, start.z), v: dir.clone().multiplyScalar(50), color, life: 1.6});
  for (const m of monkeys) { const d = dist(m.root.position, pos); if (d < 38) scare(m, 0.3 * (1 - d / 42)); } // 槍聲
}
function splat(color, x, y, z, parent = scene) { const s = ball(0.22, color, x, y, z, parent); s.scale.y = parent === scene ? 0.15 : 0.6; return s; }
function stepShot(s, dt) {
  const p = s.m.position; let end = (s.life -= dt) < 0;
  for (let i = 0; i < 5 && !end; i++) {
    s.v.y -= 3 * dt / 5; p.addScaledVector(s.v, dt / 5);
    const hit = monkeys.find(m => { const e = m.wall?.e, q = m.root.position; return Math.hypot(q.x + (e ? e.nx * 0.55 : 0) - p.x, q.y + (e ? 0.1 : 0.65) - p.y, q.z + (e ? e.nz * 0.55 : 0) - p.z) < 0.78; });
    if (hit) {
      splat(s.color, rand(-0.2, 0.2), rand(0.6, 0.9), rand(-0.3, 0.2), hit.root); burst(hit.root.position, s.color); cry(hit);
      if (!hit.hit) { hit.hit = true; today.monkeys++; score(); } say('打中猴子了'); scare(hit, 0.6); if (!hit.hurt) knock(hit, s.v); end = true;
    }
    else if (struck(p, s)) end = true;
    else if (p.y < high(p.x, p.z) + 0.1) { const q = splat(s.color, p.x, high(p.x, p.z) + 0.1, p.z); setTimeout(() => scene.remove(q), 9000); end = true; }
    else { const b = buildingAt(p.x, p.z, 0); if (b && p.y < b.top) end = true; }
  }
  if (end) { scene.remove(s.m); shots.splice(shots.indexOf(s), 1); }
}

/* ==================== 海堤釣魚 ==================== */
const SEA = -1.05; // 海面高度
// 名稱、公分範圍、常見程度、出現時段（省略是整天）、體色、肚子、體型（1 是一般，越大越長）
const FISH = [['花身雞魚', 12, 26, 9, null, '#9aa3a0', '#e6e4d6', 1], ['臭肚魚', 12, 28, 8, null, '#7d7a4e', '#b9b48a', 0.9], ['黑鯛', 18, 45, 5, null, '#4d5359', '#b9bdbd', 0.85], ['烏魚', 30, 58, 4, null, '#6f7f8c', '#e3e8ea', 1.3], ['虱目魚', 28, 60, 4, null, '#8fa3ad', '#f0f3f3', 1.3], ['石斑魚', 25, 62, 2, null, '#8a5a3a', '#d9b48a', 0.95], ['金鐘魚', 15, 34, 4, n => n, '#d9905a', '#f0d9b0', 0.8], ['白帶魚', 55, 115, 6, n => n, '#d7dee4', '#f4f7f8', 2.6], ['河豚', 12, 24, 3, null, '#8f8a55', '#f3f0de', 0.7]];
const JUNK = [['塑膠袋', '#e9eef0'], ['寶特瓶', '#8fd0d8'], ['拖鞋', '#3f7fbe']];
let fishing = null, pull = false, fishCam = null; const held = [];
function seaSpot() { // 面海、離海堤 7 公尺內；沙灘不算
  if (riding || aiming) return null; let best = null;
  for (const l of MAP.coast) for (let i = 1; i < l.length; i++) {
    const [a, b] = l[i - 1], [c, d] = l[i], u = c - a, v = d - b, L = Math.hypot(u, v); if (L < 0.1) continue; const t = Math.max(0, Math.min(1, ((pos.x - a) * u + (pos.z - b) * v) / (L * L))), x = a + u * t, z = b + v * t, D = Math.hypot(x - pos.x, z - pos.z); if (D > 7 || best && D >= best.D) continue;
    if (beaches.some(s => pip(s.poly, x, z) || toLine(s.poly, x, z, true) < 8)) continue; const s = pip(MAP.campus, x + v / L * 3, z - u / L * 3) ? -1 : 1, nx = v / L * s, nz = -u / L * s, at = k => [x + nx * k, z + nz * k];
    if ([7, 10, 13, 16].every(k => !pip(MAP.campus, ...at(k)) && !MAP.land.some(p => pip(p, ...at(k))))) best = {D, x: at(11.5)[0], z: at(11.5)[1]};
  } return best;
}
const rodPivot = new THREE.Group(); { tube(0.012, 0.035, 3.4, 5, '#2d3a44', 0, 1.7, 0, rodPivot); tube(0.04, 0.04, 0.5, 6, '#b5835a', 0, 0.1, 0, rodPivot); const r = tube(0.09, 0.09, 0.08, 10, '#d8f03c', 0, 0.42, 0.1, rodPivot); r.rotation.z = Math.PI / 2; } rodPivot.position.set(0.38, 1.12, 0.45); rodPivot.visible = false; guard.root.add(rodPivot);
const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)), new THREE.LineBasicMaterial({color: '#f4f2ea', transparent: true, opacity: 0.8})); line.frustumCulled = false; line.visible = false; scene.add(line);
const floatBob = new THREE.Group(); { ball(0.26, '#ff3b2a', 0, 0.12, 0, floatBob); ball(0.25, '#fff6e6', 0, 0, 0, floatBob); tube(0.035, 0.035, 0.6, 5, '#d8f03c', 0, 0.55, 0, floatBob); } floatBob.visible = false; scene.add(floatBob);
const ripple = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#e8fbff', transparent: true, depthWrite: false})); ripple.visible = false; scene.add(ripple);
function tone(f0, f1, len, vol = 0.12, type = 'sine') { if (!audio || !sound) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); }
function fishShape([, , , , , top, belly, k], cm) { // 依長度做出大小不同的魚
  const g = new THREE.Group(), L = Math.max(0.5, cm / 38), h = L * 0.36 / k, a = ball(0.5, top, 0, 0, 0, g); a.scale.set(h * 0.5, h, L); const b = ball(0.5, belly, 0, -h * 0.12, 0.01, g); b.scale.set(h * 0.46, h * 0.82, L * 0.96);
  const t = mesh(new THREE.ConeGeometry(h * 0.55, L * 0.3, 4), top, 0, 0, -L * 0.56, g); t.rotation.x = Math.PI / 2; t.scale.x = 0.25; const f = mesh(new THREE.ConeGeometry(L * 0.16, h * 0.5, 3), top, 0, h * 0.55, -L * 0.05, g); f.scale.x = 0.2; for (const s of [-1, 1]) ball(0.035 + h * 0.05, '#15151a', s * h * 0.2, h * 0.1, L * 0.36, g); return g;
}
function junkShape([n, c]) { const g = new THREE.Group(); if (n === '寶特瓶') { tube(0.12, 0.12, 0.4, 8, c, 0, 0, 0, g); tube(0.05, 0.1, 0.12, 8, c, 0, 0.25, 0, g); tube(0.055, 0.055, 0.05, 8, '#ffffff', 0, 0.33, 0, g); } else if (n === '拖鞋') { box(0.2, 0.06, 0.5, c, 0, 0, 0, g); box(0.22, 0.05, 0.1, '#f4f2ea', 0, 0.1, 0.08, g); } else { const b = ball(0.22, c, 0, 0, 0, g); b.scale.y = 1.3; tube(0.04, 0.12, 0.16, 6, c, 0, 0.32, 0, g); } return g; }
function fishUI() {
  const f = fishing, fight = f?.state === 'fight'; $('gun').hidden = !!f || tool !== 'gun'; $('tools').hidden = $('jump').hidden = !!f; $('ride').hidden = !!f; $('stick').hidden = !!f; $('fight').hidden = !fight; $('quit').hidden = !f; $('sea').hidden = !f && !seaAt;
  $('cast').textContent = !f ? '釣魚' : fight ? '按住捲線' : f.state === 'bite' ? '拉竿！' : '拉竿'; $('cast').className = f ? 'big' + (f.state === 'bite' ? ' now' : '') : '';
}
function startFishing() {
  const p = seaSpot(); if (!p || !running) return; aim(false); yaw = Math.atan2(p.x - pos.x, p.z - pos.z); pitch = 0.16; guard.root.rotation.y = yaw; pull = false;
  fishing = {state: 'cast', t: 0, x: p.x, z: p.z, from: {x: pos.x, z: pos.z}}; rodPivot.visible = line.visible = floatBob.visible = true; tone(900, 300, 0.35, 0.05, 'triangle'); fishUI();
}
function stopFishing(t) { if (!fishing) return; fishing = null; pull = false; rodPivot.visible = line.visible = floatBob.visible = ripple.visible = false; if (t) say(t); fishUI(); }
function recast() { const f = fishing; Object.assign(f, {state: 'cast', t: 0}); tone(900, 300, 0.35, 0.05, 'triangle'); fishUI(); }
function hook() { // 按下拉竿
  const f = fishing; if (!f) return startFishing(); if (f.state === 'wait') { say('還沒上鉤就拉竿，魚嚇跑了'); recast(); return; } if (f.state !== 'bite') return;
  const night = hour > 17.5 || hour < 6; if (Math.random() < 0.14) f.catch = {junk: pick(JUNK), power: 0.25}; else { const L = FISH.filter(q => !q[4] || q[4](night)); let r = Math.random() * L.reduce((a, q) => a + q[3], 0), q = L[0]; for (const c of L) if ((r -= c[3]) < 0) { q = c; break; } const k = Math.random() ** 1.7, cm = Math.round(q[1] + (q[2] - q[1]) * k); f.catch = {fish: q, cm, power: Math.min(1, 0.25 + k * 0.5 + q[2] / 260)}; }
  Object.assign(f, {state: 'fight', t: 0, got: 0.15, tense: 0.25, burst: 0}); say('上鉤了！按住捲線，線太緊就放開'); tone(300, 620, 0.2); fishUI();
}
function land_(c) { // 魚飛到手上
  const f = fishing, m = c.fish ? fishShape(c.fish, c.cm) : junkShape(c.junk); scene.add(m); held.push({m, t: 0, a: new THREE.Vector3(f.x, SEA, f.z)}); burst({x: f.x, y: SEA, z: f.z}, '#e8fbff'); tone(520, 1040, 0.3);
  if (c.junk) { today.junk++; say(`釣到${c.junk[0]}，順手帶走海洋垃圾`); } else if (c.fish[0] === '河豚') { today.fish++; say(`河豚 ${c.cm} 公分，有毒不能吃，放回海裡`); } else { today.fish++; if (c.cm > today.big) { say(`${c.fish[0]} ${c.cm} 公分${today.big ? '，今天最大條！' : '！'}`); } else say(`${c.fish[0]} ${c.cm} 公分！`); }
  if (c.fish && c.cm > today.big) { today.big = c.cm; today.bigName = c.fish[0]; } f.state = 'show'; f.t = 0; fishUI();
}
let seaAt = null;
function stepFishing(dt, look) {
  for (const h of [...held]) { h.t += dt; const k = Math.min(1, h.t / 0.7), s = Math.sin(guard.root.rotation.y), c = Math.cos(guard.root.rotation.y), to = new THREE.Vector3(pos.x + s * 0.3, pos.y + 2.55, pos.z + c * 0.3); h.m.position.lerpVectors(h.a, to, k); h.m.position.y += Math.sin(k * Math.PI) * 2.6; h.m.rotation.set(0, guard.root.rotation.y + Math.PI / 2, k < 1 ? h.t * 9 : Math.sin(h.t * 16) * 0.25 * Math.max(0, 2 - h.t)); if (h.t > 2.6) { scene.remove(h.m); held.splice(held.indexOf(h), 1); } }
  const f = fishing; if (!f) { if (look) { const s = running ? seaSpot() : null; if (!!s !== !!seaAt) { seaAt = s; fishUI(); } } return; }
  if (!running || riding || Math.hypot(pos.x - f.from.x, pos.z - f.from.z) > 1) { stopFishing(); return; }
  f.t += dt; let x = f.x, z = f.z, y = SEA + Math.sin(performance.now() / 420) * 0.05, bend = 0.75, wave = 0; $('law').hidden = true; near = null; marker.visible = false; sidearm.visible = false;
  guard.parts[2].rotation.x = -1; guard.parts[3].rotation.x = -1.15;
  if (f.state === 'cast') { const k = Math.min(1, f.t / 0.9), a = Math.max(0, (k - 0.35) / 0.65); bend = k < 0.35 ? 0.75 - k * 3.4 : -0.44 + a * 1.19; x = pos.x + (f.x - pos.x) * a; z = pos.z + (f.z - pos.z) * a; y = (pos.y + 2.6) * (1 - a) + SEA * a + Math.sin(a * Math.PI) * 3; if (k >= 1) { const rush = hour > 16.5 && hour < 19 || hour < 8; Object.assign(f, {state: 'wait', t: 0, end: rand(2.5, rush ? 6 : 9), nib: rand(1, 2.4)}); tone(240, 90, 0.18, 0.1); burst({x, y: SEA, z}, '#e8fbff'); fishUI(); } }
  else if (f.state === 'wait') { if (f.t > f.nib && f.t < f.nib + 0.25) { y -= 0.1; wave = 0.5; } if (f.t > f.nib + 1.4) f.nib = f.t + rand(0.3, 1.6); if (f.t > f.end) { f.state = 'bite'; f.t = 0; say('浮標沉了，快拉竿！'); tone(1200, 700, 0.12, 0.16); try { navigator.vibrate?.(120); } catch {} fishUI(); } }
  else if (f.state === 'bite') { y -= 0.62 + Math.sin(f.t * 30) * 0.06; wave = 1; bend = 0.95; if (f.t > 1.5) { say('太慢了，魚跑掉了'); recast(); } }
  else if (f.state === 'fight') { // 捲線：按住會拉近但線會變緊，放開會鬆
    const p = f.catch.power; if ((f.burst -= dt) < -rand(0.6, 1.6)) f.burst = rand(0.35, 0.8) * (0.6 + p); const kick = f.burst > 0 ? 1 : 0.35;
    f.tense += (pull ? 0.34 + p * 0.55 * kick : -0.75) * dt; f.got += (pull ? 0.42 - p * 0.24 : -0.05 - p * 0.09 * kick) * dt; f.tense = Math.max(0.05, f.tense); f.got = Math.max(0, f.got);
    const near_ = 1 - f.got * 0.28; x = pos.x + (f.x - pos.x) * near_ + Math.sin(f.t * 3.1) * p * 1.1 * near_; z = pos.z + (f.z - pos.z) * near_ + Math.cos(f.t * 2.6) * p * 1.1 * near_; y = SEA - 0.2; wave = 1; bend = 0.55 + f.tense * 0.35; $('got').style.width = f.got * 100 + '%'; $('tense').style.width = Math.min(1, f.tense) * 100 + '%'; $('tense').className = f.tense > 0.72 ? 'hot' : '';
    if (pull && (f.tick = (f.tick ?? 0) - dt) < 0) { f.tick = 0.09; tone(1500 + f.tense * 700, 1400, 0.03, 0.025, 'square'); }
    if (f.tense >= 1) { say(f.catch.junk ? '線斷了' : '線太緊，斷掉了，魚跑了'); tone(1800, 200, 0.15, 0.14, 'square'); recast(); } else if (f.got >= 1) land_(f.catch); else if (f.got <= 0 && f.t > 3) { say('放太鬆，魚脫鉤了'); recast(); }
  } else if (f.state === 'show') { bend = 0.35; x = pos.x + (f.x - pos.x) * 0.12; z = pos.z + (f.z - pos.z) * 0.12; y = pos.y + 1.9; if (f.t > 2.7) recast(); }
  floatBob.position.set(x, y, z); floatBob.visible = f.state !== 'show'; ripple.visible = wave > 0; if (wave) { const k = performance.now() / 700 % 1; ripple.position.set(x, SEA + 0.12, z); ripple.scale.setScalar(0.3 + k * 1.3); ripple.material.opacity = (1 - k) * 0.9 * wave; }
  rodPivot.rotation.x += (bend - rodPivot.rotation.x) * Math.min(1, dt * 12); guard.root.updateMatrixWorld(true); const tip = rodPivot.localToWorld(new THREE.Vector3(0, 3.4, 0)), a = line.geometry.attributes.position, sag = f.state === 'fight' ? (1 - Math.min(1, f.tense)) * 0.7 : 0.9; for (let i = 0; i < 12; i++) { const k = i / 11; a.setXYZ(i, tip.x + (x - tip.x) * k, tip.y + (y + 0.2 - tip.y) * k - Math.sin(k * Math.PI) * sag, tip.z + (z - tip.z) * k); } a.needsUpdate = true; line.visible = f.state !== 'show';
}

/* ==================== 介面 ==================== */
let msgTimer;
function say(t) { $('msg').textContent = t; $('msg').classList.add('on'); clearTimeout(msgTimer); msgTimer = setTimeout(() => $('msg').classList.remove('on'), 2400); }
function score() {
  $('nm').textContent = today.monkeys; $('nt').textContent = today.tickets; $('nw').textContent = today.tows; $('ny').textContent = yuan(today.money);
}
function endDay() { // 晚上 11 點下班，顯示當天紀錄
  stopFishing(); running = false; aim(false); hour = MAP.time.close; log.push({day, ...today});
  $('title').textContent = `第 ${day} 天下班`; const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  $('sum').innerHTML = row('打到猴子', `${today.monkeys} 隻`) + row('擊落山道猴子', `${today.racers} 人`) + (today.hurt ? row('誤打好學生', `${today.hurt} 次`) : '') + row('開單', `${today.tickets} 張`) + row('拖吊', `${today.tows} 台`) + row('抓錯', `${today.wrong} 台`) + row('幫學生搶回東西', `${today.returned} 樣`) + row('踩到大便', `${today.stepped} 次`) + row('釣到魚', `${today.fish} 條`) + (today.fish ? row('最大條', `${today.bigName} ${today.big} 公分`) : '') + (today.junk ? row('撈起海洋垃圾', `${today.junk} 件`) : '') + `<tr class="sum"><td>今天收入</td><td>${yuan(today.money)}</td></tr>`;
  $('past').textContent = log.length > 1 ? `累計 ${log.length} 天，共收入 ${yuan(log.reduce((a, b) => a + b.money, 0))}` : ''; $('end').hidden = false;
}
function newDay() { day++; ban = 0; for (const r of [...racers]) dropRacer(r); hour = MAP.time.open; today = blank(); morning(); overnight(); score(); $('end').hidden = true; running = true; say(`第 ${day} 天，早班開始`); }
function aim(on) { if (on && tool !== 'gun') { hold('gun'); if (tool !== 'gun') return; } if (on && riding) ride(false); aiming = on; $('aim').setAttribute('aria-pressed', on); $('cross').hidden = !on; gun.visible = on; guard.root.visible = !on; pitch = on ? 0 : 0.3; resize(); }
addEventListener('keydown', e => {
  if (!running || !$('intro').hidden || !$('atlas').hidden) return;
  keys[e.code] = 1; if (e.repeat && e.code !== 'Space') return;
  if (fishing || e.code === 'KeyG' && seaAt) { if (e.code === 'Space' || e.code === 'KeyG') { e.preventDefault(); if (!e.repeat) { pull = !!fishing; hook(); } } else if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyF', 'Escape'].includes(e.code)) stopFishing('收竿'); keys[e.code] = 0; return; }
  if (e.code === 'Space') { e.preventDefault(); jump(); } if (e.code === 'Digit1' || e.code === 'Numpad1') hold('baton'); if (e.code === 'Digit2' || e.code === 'Numpad2') hold('gun');
  if (e.code === 'KeyE' || e.code === 'KeyR') { if (tool === 'gun') say('拿著漆彈槍不能開單、拖吊'); else enforce(e.code === 'KeyE' ? 'ticket' : 'tow'); } if (e.code === 'KeyQ') aim(!aiming); if (e.code === 'KeyF') ride(!riding); if (e.code === 'KeyJ') shoot();
});
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'Space' || e.code === 'KeyG') pull = false; });
addEventListener('blur', () => { pull = false; for (const k in keys) keys[k] = 0; });
{
  const el = $('stick'), move = e => {
    const r = boxAt(el), [ex, ey] = screenAt(e), x = (ex - r.left - r.width / 2) / 46, y = (ey - r.top - r.height / 2) / 46, l = Math.max(1, Math.hypot(x, y));
    stick = {x: x / l, y: y / l}; $('knob').style.transform = `translate(${stick.x * 38}px,${stick.y * 38}px)`;
  }, stop = () => { stick = {x: 0, y: 0}; $('knob').style.transform = ''; };
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); move(e); });
  el.addEventListener('pointermove', e => el.hasPointerCapture(e.pointerId) && move(e));
  el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop);
  let look = null; const cv = $('c');
  addEventListener('contextmenu', e => e.preventDefault()); // 右鍵拖曳轉視角時不要跳出選單
  cv.addEventListener('pointerdown', e => { if (look) return; { const [x, y] = screenAt(e); look = {id: e.pointerId, x, y}; } cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (look?.id !== e.pointerId) return; const k = aiming ? 0.0035 : 0.006, [ex, ey] = screenAt(e);
    dragged = 1.6; yaw -= (ex - look.x) * k; pitch += (ey - look.y) * k * 0.8; pitch = aiming ? Math.min(0.9, Math.max(-1.3, pitch)) : Math.min(1.1, Math.max(0.08, pitch)); look.x = ex; look.y = ey;
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (look?.id === e.pointerId) look = null; });
  let press = null, mouse = false; addEventListener('pointerdown', e => mouse = e.pointerType === 'mouse', true); // 滑鼠：點左鍵發射，拖曳是轉視角
  cv.addEventListener('mousedown', e => { if (e.button === 0 && mouse) if (aiming) shoot(); else press = {x: e.clientX, y: e.clientY, t: performance.now()}; });
  addEventListener('mouseup', e => { if (e.button !== 0 || !press) return; if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && performance.now() - press.t < 350) shoot(); press = null; });
}

/* ==================== 主迴圈 ==================== */
const SKY = [[6, '#f6c9a4'], [8, '#b4dceb'], [15, '#a9d8ea'], [17, '#f7b27c'], [17.8, '#ef8a5f'], [18.4, '#8a5a78'], [19.2, '#2c3358'], [20.5, '#131c38'], [23, '#101730']].map(([h, c]) => [h, new THREE.Color(c)]);
function daylight() {
  let i = 1; while (i < SKY.length - 1 && SKY[i][0] < hour) i++;
  const [a, ca] = SKY[i - 1], [b, cb] = SKY[i]; scene.background.lerpColors(ca, cb, Math.min(1, Math.max(0, (hour - a) / (b - a)))); scene.fog.color.copy(scene.background);
  const n = Math.min(1, Math.max(0, (hour - 17.6) / 1.4)); // 0 白天，1 全黑
  sun.intensity = 2.6 - n * 2.1; sun.color.set('#ffe2b8').lerp(new THREE.Color('#9db4ff'), n); hemi.intensity = 2 - n * 1.15; hemi.color.set('#fff0dc').lerp(new THREE.Color('#93a6e0'), n);
  for (const k in facades) facades[k].emissiveIntensity = n * 0.9; glowMat.opacity = n * 0.3; bulbMat.color.set('#e8e4d8').lerp(new THREE.Color('#fff0b8'), n);
  torch.intensity = n * 14; torch.position.set(pos.x, pos.y + 2.1, pos.z); { const x = pos.x + Math.sin(yaw) * 9, z = pos.z + Math.cos(yaw) * 9; torch.target.position.set(x, aiming ? pos.y + 2.1 - Math.tan(pitch) * 9 : high(x, z) + 0.3, z); }
  sunDisc.visible = hour > 15.5 && hour < 19.2; sunDisc.position.set(pos.x - 400, pos.y + 34 + (17.5 - hour) * 24, pos.z - 10);
}
function sunOffset() { const k = Math.min(1, Math.max(0, (hour - 6) / 12.5)), a = Math.PI * (0.18 + k * 0.66); return new THREE.Vector3(Math.cos(a) * 65, 22 + Math.sin(a) * 45, 24); }
let place = '', tick = 0;
function step(dt) {
  pos.y -= air; if (air) { rise -= 18 * dt; air = Math.max(0, air + rise * dt); if (!air) rise = 0; }
  stepGate();
  if ((tick -= dt) < 0) { tick = 0.4; stream(); }
  cool -= dt; slow -= dt; stepBan(dt);
  if (running) {
    const before = hour; hour += dt / MAP.time.secondsPerHour;
    if (before < MAP.time.clean && hour >= MAP.time.clean) cleaningTime();
    if (before < MAP.time.night && hour >= MAP.time.night) nightfall();
    if (hour >= MAP.time.close) endDay();
    $('clock').textContent = `第 ${day} 天 ${String(hour | 0).padStart(2, '0')}:${String((hour % 1 * 6 | 0) * 10).padStart(2, '0')}${today.fish ? `　釣魚 ${today.fish}` : ''}`;
  }
  const ix = stick.x + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0), iy = -stick.y + (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0);
  const len = Math.hypot(ix, iy), moving = running && len > 0.12;
  if (riding) drive(running ? ix : 0, running ? iy : 0, dt);
  else if (moving) {
    const k = (slow > 0 ? 3 : aiming ? 4 : 8.5) * dt / Math.max(1, len), dx = (Math.sin(yaw) * iy - Math.cos(yaw) * ix) * k, dz = (Math.cos(yaw) * iy + Math.sin(yaw) * ix) * k, stuck = stop(pos.x, pos.z);
    if (stuck || !stop(pos.x + dx, pos.z)) pos.x += dx; if (stuck || !stop(pos.x, pos.z + dz)) pos.z += dz; pos.y = ground(pos.x, pos.z, pos.y);
    if (cool < 0) guard.root.rotation.y = Math.atan2(dx, dz);
    const p = !air && mess.find(m => m.kind === 'poop' && dist(m, pos) < 0.42 && Math.abs(m.root.position.y - pos.y) < 1.5);
    if (p) { scene.remove(p.root); mess.splice(mess.indexOf(p), 1); today.stepped++; slow = 4; say('踩到猴子大便了'); splat('#5a3b22', p.x, high(p.x, p.z) + 0.09, p.z); }
  }
  if (!riding) swing(guard, moving, dt, 11); if (air) [-0.9, 0.5, -0.5, -0.5].forEach((a, i) => guard.parts[i].rotation.x = a);
  if (tool === 'gun' && (!riding || cool > 0)) guard.parts[3].rotation.x = -1.4; guardHelmet.visible = riding;

  near = null; let best = 3.6; // 選最近、而且在視線前方的車
  if (tool === 'baton') for (const v of vehicles) {
    if (v.state !== 'parked' || Math.abs(v.root.position.y - pos.y) > 2.5) continue; const dx = v.slot.x - pos.x, dz = v.slot.z - pos.z, d = Math.hypot(dx, dz); if (d > (v.type === 'car' ? 4 : 2.8)) continue;
    const s = d - (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1); if (s < best) { best = s; near = v; }
  }
  sidearm.visible = !riding || cool > 0; $('jump').hidden = riding || !!fishing; $('ride').textContent = riding ? '下車' : dist(bike.position, pos) > 4 ? '叫機車' : '騎車'; beacon.material.color.set(riding && performance.now() % 700 < 350 ? '#ff3b2a' : '#3f8cff');
  $('law').hidden = !near; marker.visible = !!near; if (near) marker.position.set(near.slot.x, high(near.slot.x, near.slot.z) + (near.type === 'car' ? 2.2 : 1.85) + Math.sin(performance.now() / 200) * 0.08, near.slot.z);

  stepFishing(dt, tick > 0.38);
  for (const j of [...jobs]) stepJob(j, dt);
  for (const v of [...vehicles]) if (v.state === 'ticketed' && (v.left -= dt) < 0 && dist(v.slot, pos) > 15) { removeVehicle(v); keepViolations(); }
  herding(dt); for (const m of [...monkeys]) stepMonkey(m, dt);
  for (const s of [...students]) stepStudent(s, dt); traffic(dt); stepDiners(dt); stepBirds(dt); stepDogs(dt); stepRacers(dt);
  for (const c of [...cleaners]) stepCleaner(c, dt);
  for (const s of [...shots]) stepShot(s, dt);
  for (const s of [...sparks]) stepSpark(s, dt);
  for (const m of mixers) m.update(dt);

  if (tick > 0.38) {
  const b = buildingAt(pos.x, pos.z, 15), a = MAP.areas.find(a => a.name && pos.x > a.box[0] && pos.x < a.box[2] && pos.z > a.box[1] && pos.z < a.box[3] && pip(a.poly, pos.x, pos.z));
  const shop = MAP.places.find(p => dist(p, pos) < 12), part = b?.parts?.reduce((a, c) => dist(c, pos) < dist(a, pos) ? c : a), hall = MAP.buildings.find(b => b.arcade && pip(b.arcade.poly, pos.x, pos.z)), way = MAP.roads.find(r => r.name && toLine(r.points, pos.x, pos.z) < r.width / 2 + 1);
  const now = (hall && ({工學院: '理工長廊', 管理學院: '社管長廊'}[hall.name] ?? hall.name + '一樓門口')) || (a?.kind !== 'beach' && a?.name) || shop?.name || part?.name || b?.name || a?.name || way?.name || (MAP.coast.some(l => toLine(l, pos.x, pos.z) < 22) ? '海堤' : ''); if (now !== place) $('place').textContent = place = now; }
  pos.y += air;
}
function view() {
  if (aiming) {
    camera.position.set(pos.x, pos.y + 1.68, pos.z); camera.lookAt(camera.position.clone().add(lookDir())); sun.target.position.copy(pos);
  } else if (fishing) { // 從背後高處看著海面的浮標
    const s = Math.sin(yaw), c = Math.cos(yaw), L = Math.hypot(fishing.x - pos.x, fishing.z - pos.z), want = new THREE.Vector3(pos.x - s * 4.6 - c * 1.7, pos.y + 6.4, pos.z - c * 4.6 + s * 1.7); fishCam ??= camera.position.clone(); fishCam.lerp(want, 0.12); camera.position.copy(fishCam); camera.lookAt(pos.x + s * L * 0.42 - c * 0.5, pos.y + 0.4, pos.z + c * L * 0.42 + s * 0.5); sun.target.position.copy(pos);
  } else {
    fishCam = null; const far = riding ? 9.5 : 7.5; let D = far; const s = Math.sin(yaw) * Math.cos(pitch), c = Math.cos(yaw) * Math.cos(pitch);
    for (let d = 1; d <= far; d += 0.5) if (inside(pos.x - s * d, pos.z - c * d, 0.9) || terrace(pos.x, pos.z) !== null && terrace(pos.x - s * d, pos.z - c * d) === null && slope(pos.x - s * d, pos.z - c * d) > pos.y + 1.2 + Math.sin(pitch) * d) { D = Math.max(1.2, d - 0.5); break; }
    camera.position.set(pos.x - s * D, 0, pos.z - c * D); camera.position.y = Math.max(pos.y + 1.7 + Math.sin(pitch) * D, high(camera.position.x, camera.position.z) + 0.7); { const d = deckAt(camera.position.x, camera.position.z); if (d !== null) camera.position.y = pos.y < d - 1.5 ? Math.min(camera.position.y, d - 1.2) : Math.max(camera.position.y, d + 0.7); } camera.lookAt(pos.x, pos.y + 1.9, pos.z); sun.target.position.copy(pos);
  }
  motor(riding && running && $('atlas').hidden && $('intro').hidden);
  daylight(); sun.position.copy(sun.target.position).add(sunOffset());
  renderer.render(scene, camera);
}
let turned = false, VW = innerWidth, VH = innerHeight; // 直拿手機時整個畫面轉 90 度，VW、VH 是轉完以後的寬高
const screenAt = e => turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY], boxAt = el => { const r = el.getBoundingClientRect(); return turned ? {left: r.top, top: innerWidth - r.right, width: r.height, height: r.width} : r; };
function resize() {
  turned = matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth; [VW, VH] = turned ? [innerHeight, innerWidth] : [innerWidth, innerHeight]; const s = document.body; s.classList.toggle('turned', turned); s.classList.toggle('low', VH < 480); s.classList.toggle('tiny', VH < 340); Object.assign(s.style, turned ? {width: VW + 'px', height: VH + 'px', transform: `translateX(${VH}px) rotate(90deg)`} : {width: '', height: '', transform: ''});
  renderer.setSize(VW, VH, false); camera.aspect = VW / VH;
  camera.fov = aiming ? 46 : VW < VH ? 70 : 58; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
const sideways = () => { if (matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }; // 能鎖就鎖成橫向；不能鎖時靠上面的旋轉

/* ---------- 換模型（只有網站作者能在 map.json 填 model） ---------- */
function setModel(id, gltf) {
  const t = target(id); t.gltf = gltf; t.faces = 0;
  gltf?.scene.traverse(o => { if (o.isMesh) t.faces += Math.round((o.geometry.index ?? o.geometry.attributes.position).count / 3); });
  refresh(id);
}

/* ---------- 校園地圖 ---------- */
const spots = [...new Map([...MAP.buildings.filter(b => b.name).flatMap(b => b.parts ?? [b]).map(b => ({name: b.name, x: b.x, z: b.z})), ...MAP.areas.filter(a => a.name).map(a => ({name: a.name, x: (a.box[0] + a.box[2]) / 2, z: (a.box[1] + a.box[3]) / 2})), ...MAP.places.filter(p => ['restaurant', 'convenience', 'attraction'].includes(p.kind))].map(p => [p.name, p])).values()].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
$('dest').innerHTML = spots.map((p, i) => `<option value="${i}">${p.name}</option>`).join('');
function drawMap() {
  const c = $('plan'), W = c.clientWidth, H = W * (campusBox[3] - campusBox[1]) / (campusBox[2] - campusBox[0]), q = Math.min(3, devicePixelRatio), k = W / (campusBox[2] - campusBox[0]);
  c.style.height = H + 'px'; c.width = W * q; c.height = H * q; const g = c.getContext('2d'); g.scale(q, q);
  const X = x => (x - campusBox[0]) * k, Z = z => (z - campusBox[1]) * k, fill = (p, color) => { g.fillStyle = color; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.fill(); };
  g.fillStyle = '#2f8f98'; g.fillRect(0, 0, W, H); MAP.land.forEach(l => fill(l, '#5d8145')); fill(MAP.campus, '#a9c27c');
  for (const a of MAP.areas) fill(a.poly, a.kind === 'pitch' ? SPORT[a.sport] ?? AREA.pitch[0] : AREA[a.kind][0]);
  for (const r of MAP.roads) if (r.drive) { g.strokeStyle = '#fff6e6'; g.lineWidth = Math.max(1.4, r.width * k); g.beginPath(); r.points.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); }
  for (const b of MAP.buildings) fill(b.poly, '#a9523a');
  g.font = '500 11px "Noto Sans TC","PingFang TC",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; const used = [];
  for (const b of [...MAP.buildings].sort((a, b) => b.w * b.d - a.w * a.d).flatMap(b => b.parts ?? [b])) { const w = b.name.length * 11 / 2 + 3, x = Math.min(W - w, Math.max(w, X(b.x))), y = Z(b.z) + 4; if (!b.name || used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 13)) continue; used.push([x, y, w]); g.strokeStyle = '#fff6e6'; g.strokeText(b.name, x, y); g.fillStyle = '#3b1f2b'; g.fillText(b.name, x, y); }
  g.fillStyle = '#d8f03c'; g.strokeStyle = '#3b1f2b'; g.lineWidth = 3; g.beginPath(); g.arc(X(pos.x), Z(pos.z), 7, 0, 7); g.fill(); g.stroke();
}
function go(x, z) { // 移到離目標最近、站得住的地方
  for (const gap of [11, 6, 2.5]) for (let r = 0; r < 120; r += 1.5) for (let a = 0; a < 6.3; a += 0.4) { const p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (reachable(...p) && !blocked(...p) && !inside(...p, gap)) { landNow(); pos.set(p[0], high(...p), p[1]); if (r > 1) yaw = Math.atan2(x - p[0], z - p[1]); tick = 0; $('atlas').hidden = true; if (riding) { speed = 0; face = yaw; drive(0, 0, 0); } return; } }
}
/* ---------- 右上角小地圖（上方是北邊） ---------- */
const MINI = {k: 1.3, r: 75}, base = document.createElement('canvas');
{ const k = MINI.k, pad = 40, x0 = campusBox[0] - pad, z0 = campusBox[1] - pad; Object.assign(MINI, {x0, z0}); base.width = (campusBox[2] - campusBox[0] + pad * 2) * k; base.height = (campusBox[3] - campusBox[1] + pad * 2) * k; const g = base.getContext('2d'); g.scale(k, k); g.translate(-x0, -z0); g.lineJoin = g.lineCap = 'round';
  const path = p => { g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); }, fill = (p, c) => { path(p); g.closePath(); g.fillStyle = c; g.fill(); }, line = (p, w, c) => { path(p); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  g.fillStyle = '#2f8f98'; g.fillRect(x0, z0, base.width / k, base.height / k); MAP.land.forEach(l => fill(l, '#5d8145')); fill(MAP.campus, '#a9c27c'); for (const a of MAP.areas) fill(a.poly, a.kind === 'pitch' ? SPORT[a.sport] ?? AREA.pitch[0] : AREA[a.kind][0]);
  for (const r of MAP.roads) if (!r.drive) line(r.points, 2.2, '#e6d3ae'); for (const r of MAP.roads) if (r.drive) line(r.points, r.width + 1.6, '#8a7a72'); for (const r of MAP.roads) if (r.drive) line(r.points, r.width, '#fff6e6'); for (const b of MAP.buildings) { fill(b.poly, '#a9523a'); line([...b.poly, b.poly[0]], 0.8, '#6f3222'); }
  for (const p of LAND.patches) if (p.kind === 'stairs') { fill([p.a[0], p.a[1], p.b[1], p.b[0]], '#f0c24a'); } }
const miniNames = [...MAP.buildings.filter(b => b.name).flatMap(b => b.parts ?? [b]).map(b => ({name: b.name, x: b.x, z: b.z})), ...MAP.areas.filter(a => a.name && a.kind !== 'beach').map(a => ({name: a.name.replace(/機車停車場.*|停車場.*/, 'P'), x: (a.box[0] + a.box[2]) / 2, z: (a.box[1] + a.box[3]) / 2, small: 1})), ...['翠亨道', '翠嶺道', '理工一道', '理工二道'].flatMap(n => MAP.roads.filter(r => r.name === n).flatMap(r => r.points.filter((_, i) => i % 4 === 2).map(([x, z]) => ({name: n, x, z, small: 1}))))];
let miniAt = 0;
function drawMini() { // 每秒畫八次就夠
  const t = performance.now(); if (t - miniAt < 125) return; miniAt = t; const c = $('mini'), W = c.clientWidth, H = c.clientHeight, q = Math.min(2, devicePixelRatio); if (!W) return; if (c.width !== Math.round(W * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); } const g = c.getContext('2d'), s = W / 2 / MINI.r, X = x => W / 2 + (x - pos.x) * s, Z = z => H / 2 + (z - pos.z) * s; g.setTransform(q, 0, 0, q, 0, 0); g.fillStyle = '#2f8f98'; g.fillRect(0, 0, W, H);
  g.drawImage(base, X(MINI.x0), Z(MINI.z0), base.width / MINI.k * s, base.height / MINI.k * s);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.lineJoin = 'round'; const used = [[W / 2, H / 2, 12], [W - 12, 12, 9]]; for (const n of miniNames) { const f = n.small ? 9 : 11, w = n.name.length * f / 2, x = X(n.x), y = Z(n.z); if (x < w - 8 || x > W - w + 8 || y < 6 || y > H - 6 || used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 13)) continue; used.push([x, y, w]); g.font = `900 ${f}px "Noto Sans TC","PingFang TC",sans-serif`; g.strokeStyle = '#fff6e6'; g.strokeText(n.name, x, y); g.fillStyle = '#3b1f2b'; g.fillText(n.name, x, y); }
  if (!riding && dist(bike.position, pos) > 4) { const a = Math.min(W / 2 - 7, Math.abs((bike.position.x - pos.x) * s)) * Math.sign(bike.position.x - pos.x), b = Math.min(H / 2 - 7, Math.abs((bike.position.z - pos.z) * s)) * Math.sign(bike.position.z - pos.z); g.fillStyle = '#1f5fa8'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2 + a, H / 2 + b, 4, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI - yaw); g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 8); g.lineTo(0, 4); g.lineTo(-8, 8); g.closePath(); g.fillStyle = '#d8f03c'; g.strokeStyle = '#3b1f2b'; g.lineWidth = 2.5; g.stroke(); g.fill(); g.restore();
  g.fillStyle = '#3b1f2bd9'; g.beginPath(); g.arc(W - 12, 12, 8, 0, 7); g.fill(); g.fillStyle = '#fff6e6'; g.font = '900 10px "Noto Sans TC",sans-serif'; g.fillText('北', W - 12, 12.5);
}
$('help').onclick = () => { if (!running) return; stopFishing(); aim(false); $('go').textContent = '回到遊戲'; $('intro').hidden = false; $('intro').scrollTop = 0; };
addEventListener('keydown', e => { if (e.repeat || !running) return; const k = e.key.toLowerCase(); if (k === 'h') $('intro').hidden ? $('help').click() : $('intro').hidden = true; if (k === 'm' && $('intro').hidden) $('atlas').hidden ? $('map').click() : $('atlas').hidden = true; });
$('map').onclick = () => { stopFishing(); aim(false); $('atlas').hidden = false; drawMap(); { const c = $('plan'); $('atlas').scrollTop = c.offsetTop + c.clientHeight * (pos.z - campusBox[1]) / (campusBox[3] - campusBox[1]) - VH / 2; } };
$('plan').onclick = e => { const b = boxAt($('plan')), [ex, ey] = screenAt(e), k = (campusBox[2] - campusBox[0]) / b.width, x = campusBox[0] + (ex - b.left) * k, z = campusBox[1] + (ey - b.top) * k; if (!offCampus(x, z)) go(x, z); };
$('fly').onclick = () => { const p = spots[$('dest').value]; go(p.x, p.z); };
$('shut').onclick = () => $('atlas').hidden = true;

/* ---------- 開始 ---------- */
for (const s of slots) if (s.legal && Math.random() < (s.type === 'moto' ? 0.42 : 0.4)) park(s, s.type === 'car' ? !s.anyone || Math.random() < 0.3 : Math.random() < (s.anyone ? PERMIT.open : PERMIT.inside)); // 合法停放的車；開放停車場裡多半是沒有證的學生和訪客
stepRush(0, true);
stream();
for (let i = 0; i < 14; i++) addStudent();
overnight();
// 手機上第二根手指不會觸發 click，所以改成一按下就反應，才能邊推搖桿邊按
const tap = (id, f) => { const b = $(id); b.style.touchAction = 'none'; b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); f(); }); b.addEventListener('click', e => { if (e.detail === 0) f(); }); }; // detail 0 是用鍵盤按的
parkBike(); tap('ride', () => ride(!riding));
{ const c = $('cast'), up = () => pull = false; c.addEventListener('pointerdown', e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} if (!fishing) return; pull = true; hook(); }); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault()); let was = false; c.addEventListener('pointerdown', () => was = !!fishing, true); c.addEventListener('click', e => { if (e.detail === 0) { hook(); } else if (!was && !fishing) startFishing(); }); $('quit').onclick = () => stopFishing('收竿'); }
tap('fire', shoot); tap('jump', jump); tap('t-baton', () => hold('baton')); tap('t-gun', () => hold('gun')); tap('aim', () => running && aim(!aiming));
tap('ticket', () => enforce('ticket')); tap('tow', () => enforce('tow'));
$('snd').onclick = () => { sound = !sound; $('snd').setAttribute('aria-pressed', sound); };
$('go').onclick = () => { sideways(); $('intro').hidden = true; running = true; if (audio) return; try { audio ??= new AudioContext(); audio.resume(); } catch { audio = null; } };
$('again').onclick = newDay;
{ const h = window.claude?.hot?.data; if (h?.today) { today = {...blank(), ...h.today}; day = h.day; hour = h.hour; log = h.log ?? []; } } score();
window.claude?.hot?.snapshot?.(() => ({today, day, hour, log}));
$('go').disabled = false; $('go').textContent = '開始巡邏';
let last = performance.now();
renderer.setAnimationLoop(t => { const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; if ($('atlas').hidden && ($('intro').hidden || !running)) step(dt); view(); if (running) drawMini(); });

for (const id of [...MAP.buildings.map(b => b.id), ...Object.keys(kinds)]) if (target(id).model) // map.json 裡填了 model 的
  loader.loadAsync(target(id).model).then(g => setModel(id, g)).catch(e => { console.warn(e); say(`${target(id).name} 的模型載入失敗`); });

if (location.hostname === 'localhost') window.game = {THREE, seaSpot, hook, startFishing, stopFishing, fishing: () => fishing, setPull: v => pull = v, today: () => today, endDay, keyW: v => keys.KeyW = v, deckAt, ground, PIERS, LAND, bike, ride, drive, rider: () => ({riding, speed, face, yaw}), high, camera, knock, sparks, newDay, reachable, spots, blocked, go, MAP, inside, stream, onHill, riders, roadPath, nodeNear, checkpoint, keepRight, roadNet, buildingAt, rideIn, rideOut, mount, zones, noMonkey, herd: () => ({spell, troop, wary}), setTroop: v => troop = v, scare, mess, cleaners, students, aim, shoot, nearestRoad, step, view, renderer, pos, vehicles, monkeys, students, cleaners, mess, jobs, shots, slots, shoot, enforce, aim, cleaningTime,
  RUSH, racers, addRacers, SIGNAL, hold, jump, guard, camera, shots, misfire, state: () => ({tool, ban, air, aiming}), setBan: v => ban = v, scene, birds, dogs, mini: () => { miniAt = 0; drawMini(); }, view2: () => [turned, VW, VH, yaw, stick], stairs: () => LAND.patches.filter(p => p.kind === 'stairs'), look: (y, p) => { yaw = y; pitch = p ?? pitch; }, setHour: h => hour = h, stats: () => ({hour: +hour.toFixed(1), day, ...today, near: near && [near.type, near.why], calls: renderer.info.render.calls, tris: renderer.info.render.triangles})};

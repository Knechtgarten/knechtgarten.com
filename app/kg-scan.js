/* Gartenscan, 3D-Ansicht (Gaussian Splats mit Spark): gemeinsamer Baustein für «Gartenscan» und «Pläne». ES-Modul, braucht die importmap der Seite.
   Lage eines Scans: { a, b, c, laenge } = Hausecke unten, dieselbe Ecke oben, zweite Hausecke unten (rohe Scan-Koordinaten) und die Länge dazwischen in Metern.
   Daraus: a = Nullpunkt, a→b = senkrecht, a→c waagrecht = x-Achse und Massstab. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';
export { THREE, SparkRenderer, SplatMesh };

const V = p => new THREE.Vector3(...p);
export function lageMatrix(l){
  if(!l?.a || !l.b || !l.c || !(l.laenge > 0)) return null;
  const a = V(l.a), y = V(l.b).sub(a).normalize(), d = V(l.c).sub(a), x = d.clone().addScaledVector(y, -d.dot(y)), n = x.length();
  if(!(n > 1e-6) || !Number.isFinite(y.x)) return null; x.divideScalar(n); const z = new THREE.Vector3().crossVectors(x, y), s = l.laenge / n;
  const dreh = new THREE.Matrix4().makeBasis(x, y, z).transpose();
  return new THREE.Matrix4().makeScale(s, s, s).multiply(dreh).multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z));
}
export const ROH = () => new THREE.Matrix4().makeRotationX(Math.PI);   // ohne Ausrichtung: üblicher Splat steht auf dem Kopf
export function lageSetzen(mesh, m){ m.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.updateMatrixWorld(true); }
export async function splatLaden(bytes, name){ const m = new SplatMesh({ fileBytes: bytes, fileName: name }); await m.initialized; return m; }

export async function ansicht(wo, bytes, name, lage, beiKlick){
  const r = new THREE.WebGLRenderer({ antialias: false }); r.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); r.setClearColor('#EEF3F7'); r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .02, 2000), o = new OrbitControls(cam, r.domElement); o.enableDamping = true; o.dampingFactor = .12; o.zoomToCursor = true;
  const spark = new SparkRenderer({ renderer: r }); s.add(spark);
  let mesh; try { mesh = await splatLaden(bytes, name); } catch(e){ r.dispose(); throw e; } s.add(mesh); wo.append(r.domElement);
  const zeichen = new THREE.Group(); zeichen.renderOrder = 10; s.add(zeichen);
  let offen = true; const gr = () => { const w = wo.clientWidth, h = wo.clientHeight; if(!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }, ro = new ResizeObserver(gr); ro.observe(wo); gr();
  // Mitte und Grösse ohne Ausreisser (Himmel, ferne Bäume)
  function kern(){ const P = [[], [], []], n = Math.max(1, Math.floor(mesh.packedSplats?.numSplats / 20000) || 1); mesh.forEachSplat((i, c) => { if(i % n) return; P[0].push(c.x); P[1].push(c.y); P[2].push(c.z); }); P.forEach(l => l.sort((a, b) => a - b)); const q = t => new THREE.Vector3(...P.map(l => l[Math.floor((l.length - 1) * t)])); return { m: q(.5), r: q(.85).distanceTo(q(.15)) / 2 || 1 }; }
  const K = kern();
  function einpassen(){ const m = K.m.clone().applyMatrix4(mesh.matrixWorld), rad = K.r * mesh.scale.x; o.target.copy(m); cam.position.copy(m).add(new THREE.Vector3(.7, .55, 1).normalize().multiplyScalar(rad * 3)); cam.near = rad / 200; cam.far = rad * 200; cam.updateProjectionMatrix(); o.update(); }
  function setLage(l){ lageSetzen(mesh, lageMatrix(l) || ROH()); einpassen(); }
  setLage(lage);
  const ray = new THREE.Raycaster(); let ab = null;
  r.domElement.addEventListener('pointerdown', e => ab = e.isPrimary && !e.button ? [e.clientX, e.clientY] : null);
  r.domElement.addEventListener('pointerup', e => { if(!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 5) return; const p = treffer(e.clientX, e.clientY); beiKlick?.(p, p && mesh.worldToLocal(p.clone())); });
  function treffer(x, y){ const b = r.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); return ray.intersectObject(mesh)[0]?.point || null; }
  // Punkte und Linien (Weltkoordinaten); Kugeln bleiben am Bildschirm gleich gross
  function zeichne(punkte, linien, farbe = '#C2570C'){ zeichen.clear(); const m = new THREE.MeshBasicMaterial({ color: farbe, depthTest: false, transparent: true }); punkte.forEach(p => { const k = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m); k.position.copy(p); k.renderOrder = 11; zeichen.add(k); });
    linien.forEach(([a, b]) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: farbe, depthTest: false, transparent: true })); l.renderOrder = 11; zeichen.add(l); }); }
  const auf = p => { const v = p.clone().project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * wo.clientWidth, (1 - v.y) / 2 * wo.clientHeight]; };
  const A = { mesh, cam, o, setLage, einpassen, zeichne, auf, treffer, beiBild: null, zu(){ offen = false; ro.disconnect(); r.setAnimationLoop(null); o.dispose(); mesh.dispose?.(); r.dispose(); r.domElement.remove(); } };
  r.setAnimationLoop(() => { if(!offen) return; o.update(); zeichen.children.forEach(k => { if(k.isMesh) k.scale.setScalar(cam.position.distanceTo(k.position) * .006); }); r.render(s, cam); A.beiBild?.(); });
  return A;
}

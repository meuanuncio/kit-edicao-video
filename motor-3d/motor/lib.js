// Biblioteca do motor: utilidades de tempo, peças de cenário low-poly e bonecos.
// Tudo é função do tempo t (nada de relógio). Aleatoriedade sempre com semente.
import * as THREE from '/node_modules/three/build/three.module.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE };

// ---------- tempo e interpolação ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / (b - a));           // 0..1 entre a e b
export const easeInOut = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const easeOut = k => 1 - Math.pow(1 - k, 3);
export const easeIn = k => k * k * k;
export const backOut = (k, s = 1.70158) => { const c = s + 1; return 1 + c * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
// "pop": 0 -> passa do ponto -> assenta em 1
export const pop = (t, inicio, dur = 0.35) => t < inicio ? 0 : backOut(prog(t, inicio, inicio + dur), 2.4);

export function rng(semente) {             // mulberry32
  let a = semente >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Trajeto de câmera por quadros-chave: [{t, pos:[x,y,z], alvo:[x,y,z]}], suavizado entre chaves.
export function cameraPorChaves(chaves) {
  return t => {
    let i = 0;
    while (i < chaves.length - 1 && t >= chaves[i + 1].t) i++;
    const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
    const k = a === b ? 0 : easeInOut(prog(t, a.t, b.t));
    const p = a.pos.map((v, j) => lerp(v, b.pos[j], k));
    const al = a.alvo.map((v, j) => lerp(v, b.alvo[j], k));
    return { pos: p, alvo: al };
  };
}

// ---------- materiais ----------
const cacheMat = new Map();
export function mat(cor, extra = {}) {
  const chave = cor + JSON.stringify(extra);
  if (!cacheMat.has(chave)) cacheMat.set(chave, new THREE.MeshStandardMaterial({ color: cor, flatShading: true, roughness: 0.95, metalness: 0, ...extra }));
  return cacheMat.get(chave);
}
export function bola(raio, cor, seg = [10, 7]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(raio, seg[0], seg[1]), mat(cor));
  m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------- cenário ----------
export function ceuELuz(scene, { ceu = '#8fc8f0', horizonte = '#d9ecf5', nevoa = [30, 95] } = {}) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, ceu); gr.addColorStop(0.62, horizonte); gr.addColorStop(1, horizonte);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
  scene.fog = new THREE.Fog(horizonte, nevoa[0], nevoa[1]);
  scene.add(new THREE.HemisphereLight('#e8f4ff', '#5a7a3a', 1.25));
  const sol = new THREE.DirectionalLight('#fff3dd', 2.1);
  sol.position.set(6, 12, 8); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 });
  sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.02;
  scene.add(sol);
  return sol;
}

export function chao(scene, { tam = 220, cor1 = '#79ad52', cor2 = '#5f9440', semente = 7 } = {}) {
  const geo = new THREE.PlaneGeometry(tam, tam, 90, 90); geo.rotateX(-Math.PI / 2);
  const r = rng(semente), pos = geo.attributes.position, cores = [];
  const c1 = new THREE.Color(cor1), c2 = new THREE.Color(cor2), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x, z);
    pos.setY(i, d < 6 ? 0 : (r() - 0.5) * 0.25 + Math.max(0, d - 45) * 0.04);
    c.copy(c1).lerp(c2, r() * 0.8); cores.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  m.receiveShadow = true; scene.add(m); return m;
}

export function arvore(r, escala = 1) {
  const g = new THREE.Group();
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 6), mat('#7a5534'));
  tronco.position.y = 0.8; tronco.castShadow = true; g.add(tronco);
  const verdes = ['#4f8a35', '#5c9a3c', '#447a2d'];
  for (let i = 0; i < 3; i++) {
    const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + r() * 0.4, 0), mat(verdes[i % 3]));
    copa.position.set((r() - 0.5) * 0.9, 2.0 + r() * 0.6, (r() - 0.5) * 0.9);
    copa.rotation.set(r() * 3, r() * 3, r() * 3); copa.castShadow = true; g.add(copa);
  }
  g.scale.setScalar(escala); return g;
}

export function nuvem(r) {
  const g = new THREE.Group();
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + r() * 0.8, 0), mat('#ffffff', { roughness: 1, emissive: '#e9f1f7', emissiveIntensity: 0.35 }));
    b.position.set(i * 1.3 - n * 0.6, r() * 0.6, (r() - 0.5) * 1.2); b.rotation.set(r() * 3, r() * 3, 0);
    b.scale.y = 0.7; g.add(b);
  }
  return g;
}

export function cerca(scene, { de = [-25, -9], ate = [25, -9], vao = 2.5 } = {}) {
  const g = new THREE.Group();
  const a = new THREE.Vector3(de[0], 0, de[1]), b = new THREE.Vector3(ate[0], 0, ate[1]);
  const L = a.distanceTo(b), n = Math.floor(L / vao), dir = b.clone().sub(a).normalize();
  for (let i = 0; i <= n; i++) {
    const p = a.clone().addScaledVector(dir, i * vao);
    const poste = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), mat('#8a6340'));
    poste.position.set(p.x, 0.65, p.z); poste.castShadow = true; g.add(poste);
  }
  for (const h of [0.55, 1.05]) {
    const ripa = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, 0.05), mat('#9b7249'));
    const m = a.clone().add(b).multiplyScalar(0.5); ripa.position.set(m.x, h, m.z);
    ripa.rotation.y = -Math.atan2(dir.z, dir.x); g.add(ripa);
  }
  scene.add(g); return g;
}

// Capim em instâncias. Devolve {mesh, pontas:[{x,y,z,i}]} para pendurar coisas nas pontas.
export function capim(scene, { n = 9000, raio = 11, semente = 3, densoEm = null, alt = [0.08, 0.16], clareira = null } = {}) {
  const r = rng(semente);
  const geo = new THREE.ConeGeometry(0.014, 1, 3); geo.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cor = new THREE.Color();
  const verdes = ['#6fa84a', '#5d963d', '#82b856', '#4e8434', '#93c062'];
  const pontas = [];
  for (let i = 0; i < n; i++) {
    let x, z;
    if (densoEm && i < n * 0.1) { x = densoEm[0] + (r() - 0.5) * densoEm[2]; z = densoEm[1] + (r() - 0.5) * densoEm[2]; }
    else { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * raio; x = Math.cos(a) * d; z = Math.sin(a) * d; }
    const cls = !clareira ? [] : (Array.isArray(clareira[0]) ? clareira : [clareira]);   // uma [x, z, raio] ou lista delas
    if (cls.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) { x += 50; }
    const h = alt[0] + r() * alt[1];
    e.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, h, 1));
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, cor.set(verdes[Math.floor(r() * verdes.length)]));
    const topo = new THREE.Vector3(0, 1, 0).applyQuaternion(q).multiplyScalar(h).add(new THREE.Vector3(x, 0, z));
    pontas.push({ x: topo.x, y: topo.y, z: topo.z, i });
  }
  mesh.receiveShadow = true;
  scene.add(mesh); return { mesh, pontas };
}

// ---------- bonecos ----------
// Boi zebuíno (Nelore) low-poly. Frente para +X. Devolve grupo e articulações para animar.
export function boi({ corpo = '#ebe7df', cabeca = '#d3cdc2', perna = '#d9d4ca', escuro = '#34302d' } = {}) {
  const g = new THREE.Group();
  const R = 0.4, L = 1.35, CY = 1.12, SZ = 0.82;           // tronco = cápsula ao longo de X
  const pecas = (geo, cor) => { const m = new THREE.Mesh(geo, mat(cor)); m.castShadow = true; m.receiveShadow = true; return m; };
  const tronco = pecas(new THREE.CapsuleGeometry(R, L, 6, 12), corpo);
  tronco.rotation.z = Math.PI / 2; tronco.scale.set(1, 1, SZ); tronco.position.y = CY; g.add(tronco);
  const anca = bola(1, corpo); anca.scale.set(0.42, 0.36, 0.33); anca.position.set(-0.72, 1.3, 0); g.add(anca);
  const cupim = bola(1, cabeca, [10, 8]); cupim.scale.set(0.27, 0.32, 0.2); cupim.position.set(0.6, 1.52, 0); cupim.rotation.z = 0.35; g.add(cupim);
  const barbela = bola(1, corpo); barbela.scale.set(0.42, 0.3, 0.07); barbela.position.set(0.98, 0.84, 0); barbela.rotation.z = 0.3; g.add(barbela);
  const pPesc = new THREE.Group(); pPesc.position.set(0.78, 1.25, 0); g.add(pPesc);
  const pescoco = bola(1, corpo); pescoco.scale.set(0.4, 0.27, 0.24); pescoco.position.set(0.24, -0.02, 0); pescoco.rotation.z = -0.35; pPesc.add(pescoco);
  const pCab = new THREE.Group(); pCab.position.set(0.5, 0.02, 0); pPesc.add(pCab);
  const cab = new THREE.Group(); cab.rotation.z = -0.6; pCab.add(cab);
  const cranio = bola(1, cabeca); cranio.scale.set(0.17, 0.17, 0.15); cranio.position.set(0.04, 0, 0); cab.add(cranio);
  const face = pecas(new THREE.CylinderGeometry(0.085, 0.13, 0.42, 8), cabeca); face.rotation.z = -Math.PI / 2; face.position.set(0.26, -0.03, 0); face.scale.z = 0.85; cab.add(face);
  const focinho = bola(1, escuro); focinho.scale.set(0.08, 0.075, 0.09); focinho.position.set(0.48, -0.04, 0); cab.add(focinho);
  for (const s of [1, -1]) {
    const olho = bola(0.026, '#111111', [8, 6]); olho.position.set(0.12, 0.05, 0.122 * s); cab.add(olho);
    const orelha = bola(1, cabeca); orelha.scale.set(0.05, 0.17, 0.03); orelha.position.set(0.0, -0.03, 0.19 * s); orelha.rotation.x = 1.15 * s; cab.add(orelha);
    const chifre = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), mat('#cbbf9f')); chifre.position.set(0.0, 0.15, 0.08 * s); chifre.rotation.x = -0.35 * s; cab.add(chifre);
  }
  const pernas = [];
  for (const [x, z] of [[0.62, 0.2], [0.62, -0.2], [-0.66, 0.2], [-0.66, -0.2]]) {
    const p = new THREE.Group(); p.position.set(x, 0.92, z); g.add(p);
    const coxa = pecas(new THREE.CylinderGeometry(0.1, 0.06, 0.5, 7), perna); coxa.position.y = -0.22; p.add(coxa);
    const canela = pecas(new THREE.CylinderGeometry(0.05, 0.045, 0.42, 6), perna); canela.position.y = -0.62; p.add(canela);
    const casco = pecas(new THREE.CylinderGeometry(0.05, 0.065, 0.08, 7), escuro); casco.position.y = -0.88; p.add(casco);
    pernas.push(p);
  }
  const pRabo = new THREE.Group(); pRabo.position.set(-1.08, 1.4, 0); g.add(pRabo);
  const rabo = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.9, 5), mat(corpo)); rabo.position.y = -0.45; pRabo.add(rabo);
  const tufo = bola(1, escuro); tufo.scale.set(0.05, 0.13, 0.05); tufo.position.y = -0.95; pRabo.add(tufo);
  pRabo.rotation.z = -0.12;

  // Ponto na lateral do tronco (parte cilíndrica). u: -1..1 ao longo do corpo; a: ângulo a partir do topo (rad), positivo para +Z.
  function superficie(u, a) {
    const p = new THREE.Vector3(u * L / 2, CY + R * Math.cos(a), R * SZ * Math.sin(a));
    const n = new THREE.Vector3(0, Math.cos(a), Math.sin(a) / SZ).normalize();
    return { p, n };
  }
  // pastando 0..1 (cabeça baixa), barriga 0..1 (bezerro barrigudo), agito 0..1 (rabo e cabeça espantando mosca)
  function animar(t, { pastando = 1, barriga = 0, agito = 0 } = {}) {
    tronco.scale.y = (1 + Math.sin(t * 2.2) * 0.012) * (1 + 0.22 * barriga);
    tronco.scale.z = SZ * (1 + 0.32 * barriga);
    pPesc.rotation.z = lerp(0.05, -0.85, pastando);
    pCab.rotation.z = lerp(0.15, -0.45, pastando) + Math.sin(t * 1.3) * 0.05 * pastando;
    pCab.rotation.y = Math.sin(t * 0.7) * 0.08 + agito * Math.sin(t * 7.3) * 0.35;
    pRabo.rotation.x = Math.sin(t * (2.6 + 5 * agito)) * (0.35 + 0.5 * agito) + Math.sin(t * 5.1) * 0.1;
    pRabo.rotation.z = -0.12 - 0.5 * agito * (0.5 + 0.5 * Math.sin(t * 6.1));
  }
  return { g, superficie, animar, pCab, pPesc, pRabo, pernas, tronco };
}

// Boi mestiço (cruzamento industrial / meio-sangue). Cupim reduzido e barbela curta.
export function boiMestico({ corpo = '#7a3e20', cabeca = '#6a3418', perna = '#6a3418', escuro = '#1e120d' } = {}) {
  const B = boi({ corpo, cabeca, perna, escuro });
  // Ajusta o cupim para porte reduzido de mestiço
  B.g.children.forEach(c => {
    // Cupim fica em torno de Y ~ 1.52
    if (c.position && Math.abs(c.position.y - 1.52) < 0.1 && Math.abs(c.position.x - 0.6) < 0.15) {
      c.scale.set(0.14, 0.14, 0.12);
      c.position.y = 1.40;
    }
    // Barbela em Y ~ 0.84
    if (c.position && Math.abs(c.position.y - 0.84) < 0.1 && Math.abs(c.position.x - 0.98) < 0.15) {
      c.scale.set(0.24, 0.16, 0.05);
    }
  });
  return B;
}

// Manchas no tronco (boi malhado). evitar(u, a) = true para regiões que devem ficar lisas (ex.: área dos closes).
export function manchas(B, { cor = '#7b4a2a', n = 10, semente = 5, evitar = null } = {}) {
  const r = rng(semente), geo = new THREE.SphereGeometry(1, 12, 6);
  for (let i = 0; i < n; i++) {
    let u, a, k = 0;
    do { u = (r() - 0.5) * 1.9; a = (r() - 0.5) * 2 * Math.PI; k++; } while (evitar && evitar(u, a) && k < 80);
    const tam = 0.7 + r() * 0.7;
    for (let j = 0; j < 3; j++) {
      const { p, n: nor } = B.superficie(clamp(u + (r() - 0.5) * 0.22 * tam, -0.98, 0.98), a + (r() - 0.5) * 0.55 * tam);
      const m = new THREE.Mesh(geo, mat(cor));
      m.scale.set((0.1 + r() * 0.1) * tam, (0.08 + r() * 0.08) * tam, 0.022);
      m.position.copy(p).addScaledVector(nor, -0.004);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nor); m.rotateZ(r() * 3);
      m.castShadow = true; B.g.add(m);
    }
  }
}

// Mosca low-poly (geometria única com cor por vértice), comprimento ~2 unidades ao longo de Y.
export function geoMosca() {
  const partes = [], m = new THREE.Matrix4();
  const pinta = (geo, cor) => { const c = new THREE.Color(cor), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const limpa = geo => { geo = geo.toNonIndexed(); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(k)) geo.deleteAttribute(k); return geo; };
  const corpo = limpa(new THREE.SphereGeometry(1, 7, 5)); corpo.applyMatrix4(m.makeScale(0.45, 1, 0.42)); partes.push(pinta(corpo, '#1e1e1e'));
  const cab = limpa(new THREE.SphereGeometry(1, 6, 4)); cab.applyMatrix4(m.compose(new THREE.Vector3(0, 1.05, 0), new THREE.Quaternion(), new THREE.Vector3(0.4, 0.32, 0.36))); partes.push(pinta(cab, '#5a1d14'));
  for (const s of [1, -1]) {
    const asa = limpa(new THREE.SphereGeometry(1, 6, 3));
    asa.applyMatrix4(m.compose(new THREE.Vector3(0.55 * s, -0.25, 0.32), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.35 * s)), new THREE.Vector3(0.38, 0.95, 0.04)));
    partes.push(pinta(asa, '#c9d3d8'));
  }
  const geo = mergeGeometries(partes); geo.computeVertexNormals(); return geo;
}

// Cocho de madeira com sal mineral. Comprimento ao longo de Z.
export function cocho({ comp = 1.2 } = {}) {
  const g = new THREE.Group(), madeira = mat('#8d6239'), escura = mat('#6e4a2a');
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, comp), madeira); fundo.position.y = 0.3; g.add(fundo);
  for (const s of [1, -1]) {
    const lado = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, comp), madeira); lado.position.set(0.24 * s, 0.39, 0); g.add(lado);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.05), madeira); cab.position.set(0, 0.39, (comp / 2) * s); g.add(cab);
    for (const s2 of [1, -1]) { const pe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), escura); pe.position.set(0.18 * s, 0.16, (comp / 2 - 0.08) * s2); g.add(pe); }
  }
  const sal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, comp - 0.06, 6, 1, 12), mat('#e7dcc4'));
  const pos = sal.geometry.attributes.position, r = rng(9);
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) + (r() - 0.5) * 0.03);
  sal.geometry.computeVertexNormals(); sal.position.y = 0.36; g.add(sal);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Sachê (stand-up pouch) com rótulo na frente (+Z). Medidas em metros.
export function sache(texRotulo, { larg = 0.24, alt = 0.32, prof = 0.1, cor = '#141414' } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(larg, alt, prof, 8, 10, 4), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (larg / 2), y = pos.getY(i) / (alt / 2), z = pos.getZ(i);
    const bojo = (1 - x * x) * (1 - Math.pow(Math.max(0, y), 6));
    pos.setZ(i, z * (0.25 + 0.75 * bojo) * (y > 0.85 ? 0.2 : 1));
  }
  geo.computeVertexNormals();
  const corpo = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.35, metalness: 0.2 }));
  corpo.castShadow = true; g.add(corpo);
  const rot = new THREE.Mesh(new THREE.PlaneGeometry(larg * 0.86, larg * 0.86 * 1.12), new THREE.MeshStandardMaterial({ map: texRotulo, roughness: 0.5 }));
  rot.position.set(0, -alt * 0.06, prof * 0.5 + 0.003); g.add(rot);
  return g;
}

// Monte de esterco (algumas bolotas achatadas).
export function esterco(r) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat(i % 2 ? '#5a3d24' : '#4a3220'));
    b.scale.set(0.16 - i * 0.02, 0.05, 0.14 - i * 0.02); b.position.set((r() - 0.5) * 0.08, 0.03 + i * 0.03, (r() - 0.5) * 0.08);
    b.castShadow = true; g.add(b);
  }
  return g;
}

// Carrapato low-poly numa geometria só, com cor por vértice. Unidade: corpo de raio ~1 no plano XY, costas para +Z.
export function geoCarrapato({ corpo = '#6a5560', patas = '#2a1d1a', nPatas = 8 } = {}) {
  const partes = [];
  const pinta = (geo, cor) => { const c = new THREE.Color(cor), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const limpa = geo => { geo = geo.toNonIndexed(); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(k)) geo.deleteAttribute(k); return geo; };
  const m = new THREE.Matrix4();
  const corpoG = limpa(new THREE.SphereGeometry(1, 8, 6)); corpoG.applyMatrix4(m.makeScale(0.8, 1, 0.55)); partes.push(pinta(corpoG, corpo));
  const cab = limpa(new THREE.SphereGeometry(1, 6, 4)); cab.applyMatrix4(m.compose(new THREE.Vector3(0, 1.0, 0.05), new THREE.Quaternion(), new THREE.Vector3(0.28, 0.3, 0.22))); partes.push(pinta(cab, patas));
  for (let i = 0; i < nPatas; i++) {
    const lado = i < nPatas / 2 ? 1 : -1, k = i % (nPatas / 2);
    const p = limpa(new THREE.BoxGeometry(0.06, 0.9, 0.06)); p.translate(0, 0.45, 0);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, -lado * (1.0 + k * 0.35)));
    p.applyMatrix4(m.compose(new THREE.Vector3(0.55 * lado, 0.55 - k * 0.3, 0.05), q, new THREE.Vector3(1, 1, 1)));
    partes.push(pinta(p, patas));
  }
  const geo = mergeGeometries(partes); geo.computeVertexNormals(); return geo;
}
export const matCor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, flatShading: true });

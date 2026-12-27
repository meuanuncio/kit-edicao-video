// Kit "fazenda" do motor (v1, 27/11/2026): pessoas da fazenda, rebanho, cavalo, caminhonete, casa sede,
// galpão, caixa d'água, curral com brete e balança, cerca de arame, estrada de terra, morros, mata e poeira.
// Objetivo: sair do "um boi + um cocho" e montar cenas com contexto (vista ampla, várias pessoas, lote inteiro).
//
// ESCALA REAL EM METROS: pessoa ~1,75 m, boi ~1,55 m no cupim, cavalo ~1,6 m na cernelha, caminhonete 5,3 m.
// Orientação: PESSOAS olham para +Z. BOI, CAVALO e CAMINHONETE andam para +X (igual ao boi da lib).
// Tudo é função do tempo t; aleatoriedade sempre com semente (rng).
//
//   import { pessoa, PERFIS, rebanho, marcha, cavalo, caminhonete, casaSede, galpao, caixaDagua, curral,
//            cercaArame, estrada, morros, mata, poeira, sacoSal, ajustarSombra } from '/motor/fazenda.js';
import { THREE, mat, bola, rng, lerp, clamp, boi, boiMestico, manchas, arvore } from './lib.js';

const cil = (r1, r2, h, cor, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(cor)); m.castShadow = true; m.receiveShadow = true; return m; };
const caixa = (w, h, d, cor) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(cor)); m.castShadow = true; m.receiveShadow = true; return m; };
const sombra = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

// Sombra do sol cobrindo uma área maior (cenas amplas). Chame quando a câmera abrir o plano.
export function ajustarSombra(sol, centro = [0, 0], raio = 30) {
  const c = sol.shadow.camera;
  Object.assign(c, { left: -raio, right: raio, top: raio, bottom: -raio, near: 1, far: raio * 4 });
  c.updateProjectionMatrix();
  sol.position.set(centro[0] + raio * 0.5, raio * 1.2, centro[1] + raio * 0.65);
  sol.target.position.set(centro[0], 0, centro[1]); sol.target.updateMatrixWorld();
}

// ---------- texturas simples ----------
const cacheTex = new Map();
function texXadrez(c1, c2, linha = '#ffffff') {
  const k = c1 + c2 + linha; if (cacheTex.has(k)) return cacheTex.get(k);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  g.fillStyle = c1; g.fillRect(0, 0, 64, 64);
  g.globalAlpha = 0.55; g.fillStyle = c2; g.fillRect(0, 0, 64, 22); g.fillRect(0, 0, 22, 64);
  g.globalAlpha = 0.5; g.fillStyle = linha; g.fillRect(0, 30, 64, 3); g.fillRect(30, 0, 3, 64);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter; cacheTex.set(k, t); return t;
}
function matTex(tex, extra = {}) { return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, flatShading: true, ...extra }); }

// =====================================================================================================
// PESSOAS
// =====================================================================================================
// Perfis prontos (cores e acessórios). Use pessoa({...PERFIS.produtor, ...ajustes}).
export const PERFIS = {
  // dono: chapéu de aba larga, camisa xadrez de manga longa, jeans, cinto com fivela, botina, bigode
  produtor: { pele: '#c98f68', camisa: '#a83a2c', xadrez: '#5b1a14', calca: '#3c5577', bota: '#4a3020', chapeu: 'aba', corChapeu: '#d9c7a0', faixa: '#5a3a22', bigode: true, cabelo: '#2c2420', barriga: 0.45, fivela: true },
  // vaqueiro / funcionário: chapéu de couro, camisa de manga longa lisa, calça de brim, bota
  vaqueiro: { pele: '#9c6a45', camisa: '#6f8f6a', calca: '#5b4a38', bota: '#3a2618', chapeu: 'aba', corChapeu: '#7a5534', faixa: '#3a2618', cabelo: '#1e1915', barba: true, barriga: 0.1 },
  // ajudante: boné, camiseta de manga curta, calça jeans, bota de borracha
  ajudante: { pele: '#b77d55', camisa: '#e8b13a', manga: 'curta', calca: '#43597a', bota: '#262626', chapeu: 'bone', corChapeu: '#2f5f9a', cabelo: '#2a211b', barriga: 0 },
  // veterinário / agrônomo / consultor: camisa polo clara, colete, prancheta, chapéu de palha
  tecnico: { pele: '#e0b08a', camisa: '#eef1f2', calca: '#6b6455', bota: '#5a3e28', chapeu: 'palha', corChapeu: '#e6cf8f', faixa: '#2d5a3a', colete: '#3d6b4f', cabelo: '#4a3426', barriga: 0, oculos: true, acessorio: 'prancheta' },
  // produtora: chapéu, trança, camisa xadrez azul, jeans
  produtora: { pele: '#d59f78', camisa: '#2f6ea8', xadrez: '#173a5e', calca: '#3c5577', bota: '#5a3a22', chapeu: 'aba', corChapeu: '#c9a26a', faixa: '#7a2c2c', cabelo: '#3a2418', mulher: true, barriga: 0 },
  // mineração/indústria (01/12/2026): macacão escuro com faixas refletivas e capacete
  mineiro: { pele: '#a8724c', camisa: '#2c3138', calca: '#2c3138', bota: '#1f1f1f', chapeu: 'capacete', corChapeu: '#f2f2ee', refletivo: '#c6ff3a', cabelo: '#1e1915', barriga: 0.1 },
  // técnica de laboratório: jaleco branco com logo verde, camisa preta por baixo, cabelo preso
  laboratorista: { pele: '#e2b48e', camisa: '#f6f6f4', jaleco: '#f6f6f4', golaInterna: '#1b1b1b', logo: '#2e9d4f', calca: '#3c5577', bota: '#2a2a2a', cabelo: '#2b1d16', mulher: true, barriga: 0 },
};

// Pessoa low-poly ~1,75 m, frente para +Z. Devolve { raiz, corpo, cabeca, bracos[ D, E ], cotovelos, maos[ D, E ], pernas, joelhos, animar(t, estado) }.
// estado: { passo 0..1 (amplitude), fase (rad, use a distância andada * 4), fala 0..1, aceno 0..1, aponta 0..1, cintura 0..1,
//           carrega 0..1 (braços à frente, segurando algo), prancheta 0..1, olhar (rad, gira a cabeça), cabeca (rad, + olha p/ baixo),
//           sentado 0..1 (montado a cavalo) }
export function pessoa(o = {}) {
  const C = { pele: '#c98f68', camisa: '#888', calca: '#3c5577', bota: '#3a2618', chapeu: null, corChapeu: '#d9c7a0', faixa: '#5a3a22',
    cabelo: '#2a211b', manga: 'longa', xadrez: null, colete: null, barriga: 0, bigode: false, barba: false, mulher: false, oculos: false,
    fivela: false, acessorio: null, altura: 1.75, ...o };
  const raiz = new THREE.Group(), corpo = new THREE.Group(); raiz.add(corpo);
  const matCamisa = C.xadrez ? matTex(texXadrez(C.camisa, C.xadrez)) : mat(C.camisa);
  const L = C.mulher ? 0.95 : 1;                       // proporção feminina um pouco menor

  // pernas: quadril -> joelho -> bota
  const pernas = [], joelhos = [];
  for (const s of [-1, 1]) {
    const q = new THREE.Group(); q.position.set(s * 0.095 * L, 0.93, 0); corpo.add(q);
    const coxa = cil(0.078, 0.066, 0.46, C.calca, 8); coxa.position.y = -0.23; q.add(coxa);
    const j = new THREE.Group(); j.position.y = -0.46; q.add(j);
    const canela = cil(0.064, 0.056, 0.4, C.calca, 8); canela.position.y = -0.2; j.add(canela);
    const cano = cil(0.062, 0.06, 0.16, C.bota, 8); cano.position.y = -0.36; j.add(cano);
    const pe = caixa(0.105, 0.075, 0.25, C.bota); pe.position.set(0, -0.44, 0.05); j.add(pe);
    if (C.refletivo) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.035, 8, 1, true), mat(C.refletivo, { emissive: C.refletivo, emissiveIntensity: 0.35 })); f.position.y = -0.14; j.add(f); }
    pernas.push(q); joelhos.push(j);
  }
  // tronco
  const quadril = cil(0.165 * L, 0.17 * L, 0.14, C.calca, 12); quadril.position.y = 0.96; quadril.scale.z = 0.72; corpo.add(quadril);
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.205 * L, 0.17 * L, 0.5, 12), matCamisa); tronco.castShadow = true;
  tronco.position.y = 1.25; tronco.scale.z = 0.66; corpo.add(tronco);
  if (C.mulher) { const busto = bola(1, C.camisa, [12, 8]); busto.material = matCamisa; busto.scale.set(0.15, 0.07, 0.08); busto.position.set(0, 1.33, 0.075); corpo.add(busto); }
  if (C.barriga > 0.2) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), matCamisa); b.castShadow = true; b.scale.set(0.16, 0.15, 0.1 + 0.07 * C.barriga); b.position.set(0, 1.1, 0.045 + 0.03 * C.barriga); corpo.add(b); }
  const ombros = new THREE.Mesh(new THREE.SphereGeometry(0.21 * L, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), matCamisa);
  ombros.scale.set(1.08, 0.38, 0.68); ombros.position.y = 1.49; ombros.castShadow = true; corpo.add(ombros);
  const cinto = cil(0.172 * L, 0.172 * L, 0.04, '#3b2a1c', 12); cinto.scale.z = 0.73; cinto.position.y = 1.03; corpo.add(cinto);
  if (C.fivela) { const f = caixa(0.07, 0.05, 0.015, '#d8b24a'); f.position.set(0, 1.03, 0.127 + 0.02 * C.barriga); corpo.add(f); }
  if (C.colete) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.214 * L, 0.18 * L, 0.46, 12, 1, true, 0.55, Math.PI * 2 - 1.1), new THREE.MeshStandardMaterial({ color: C.colete, flatShading: true, roughness: 1, side: THREE.DoubleSide }));
    v.position.y = 1.26; v.scale.z = 0.7; v.castShadow = true; corpo.add(v);
    for (const s of [-1, 1]) { const bolso = caixa(0.07, 0.06, 0.01, C.colete); bolso.position.set(s * 0.1, 1.17, 0.13); corpo.add(bolso); }
  }
  // jaleco (laboratório) e faixas refletivas (mineração), 01/12/2026
  if (C.jaleco) {
    const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * L, 0.235 * L, 0.42, 12, 1, true, 0.35, Math.PI * 2 - 0.7), new THREE.MeshStandardMaterial({ color: C.jaleco, flatShading: true, roughness: 1, side: THREE.DoubleSide }));
    saia.position.y = 0.86; saia.scale.z = 0.72; saia.castShadow = true; corpo.add(saia);
    if (C.golaInterna) { const gola = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), mat(C.golaInterna)); gola.rotation.x = Math.PI; gola.position.set(0, 1.43, 0.12); gola.scale.z = 0.3; corpo.add(gola); }
  }
  if (C.logo) { const lg = caixa(0.07, 0.05, 0.01, C.logo); lg.position.set(-0.085, 1.36, 0.135); lg.castShadow = false; corpo.add(lg); }
  if (C.refletivo) {
    const mr = mat(C.refletivo, { emissive: C.refletivo, emissiveIntensity: 0.35 });
    for (const y of [1.18, 1.36]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * L, 0.2 * L, 0.035, 12, 1, true), mr); f.position.y = y; f.scale.set(y > 1.3 ? 1.03 : 0.98, 1, 0.7); corpo.add(f); }
  }
  // braços: ombro -> cotovelo -> mão
  const bracos = [], cotovelos = [], maos = [];
  for (const s of [-1, 1]) {                            // s = -1: braço DIREITO da pessoa (lado -X), +1: esquerdo
    const b = new THREE.Group(); b.position.set(s * 0.225 * L, 1.45, 0); corpo.add(b);
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.3, 8), matCamisa); sup.castShadow = true; sup.position.y = -0.15; b.add(sup);
    const c = new THREE.Group(); c.position.y = -0.3; b.add(c);
    const ante = C.manga === 'curta' ? cil(0.042, 0.036, 0.26, C.pele, 8) : new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.26, 8), matCamisa);
    ante.castShadow = true; ante.position.y = -0.13; c.add(ante);
    const mao = new THREE.Group(); mao.position.y = -0.28; c.add(mao);
    const m = bola(0.045, C.pele, [8, 6]); m.scale.set(0.8, 1.15, 0.65); mao.add(m);
    if (C.refletivo) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 8, 1, true), mat(C.refletivo, { emissive: C.refletivo, emissiveIntensity: 0.35 })); f.position.y = -0.06; c.add(f); }
    b.rotation.z = s * 0.06; bracos.push(b); cotovelos.push(c); maos.push(mao);
  }
  // pescoço e cabeça (rosto em +Z)
  const pesc = cil(0.052, 0.058, 0.1, C.pele, 8); pesc.position.y = 1.53; corpo.add(pesc);
  const cabeca = new THREE.Group(); cabeca.position.y = 1.56; corpo.add(cabeca);
  const cranio = bola(0.108, C.pele, [14, 10]); cranio.material = mat(C.pele, { emissive: C.pele, emissiveIntensity: 0.18 }); cranio.scale.set(0.9, 1.06, 0.98); cranio.position.y = 0.1; cabeca.add(cranio);
  const queixo = bola(0.07, C.pele, [10, 8]); queixo.material = cranio.material; queixo.scale.set(1, 0.8, 0.95); queixo.position.set(0, 0.04, 0.03); cabeca.add(queixo);
  for (const s of [-1, 1]) {
    const orelha = bola(0.025, C.pele, [6, 5]); orelha.scale.set(0.5, 1, 0.8); orelha.position.set(s * 0.098, 0.1, 0); cabeca.add(orelha);
    const olho = bola(0.014, '#1a1410', [8, 6]); olho.position.set(s * 0.037, 0.12, 0.094); cabeca.add(olho);
    const sob = caixa(0.04, 0.009, 0.01, C.cabelo); sob.position.set(s * 0.038, 0.148, 0.098); sob.castShadow = false; cabeca.add(sob);
  }
  const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 6), mat(C.pele)); nariz.rotation.x = Math.PI / 2 + 0.2; nariz.position.set(0, 0.098, 0.112); cabeca.add(nariz);
  const boca = caixa(0.042, 0.008, 0.01, '#5a2a22'); boca.position.set(0, 0.055, 0.1); boca.castShadow = false; cabeca.add(boca);
  if (C.bigode) { const bg = caixa(0.07, 0.016, 0.02, C.cabelo); bg.position.set(0, 0.072, 0.105); cabeca.add(bg); }
  if (C.barba) { const ba = bola(0.075, C.cabelo, [10, 8]); ba.scale.set(1, 0.7, 0.85); ba.position.set(0, 0.035, 0.035); cabeca.add(ba); boca.position.z = 0.108; }
  if (C.oculos) for (const s of [-1, 1]) { const lente = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 5, 12), mat('#222')); lente.position.set(s * 0.037, 0.12, 0.102); cabeca.add(lente); }
  // cabelo: calota atrás e em cima
  const cab = new THREE.Mesh(new THREE.SphereGeometry(0.113, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(C.cabelo));
  cab.scale.set(0.95, 1.06, 1.02); cab.position.set(0, 0.11, -0.008); cab.rotation.x = -0.35; cabeca.add(cab);
  if (C.mulher) {
    const tranca = new THREE.Group(); tranca.position.set(0, 0.06, -0.1); cabeca.add(tranca);
    for (let i = 0; i < 5; i++) { const g = bola(0.04 - i * 0.004, C.cabelo, [8, 6]); g.position.set(0, -0.06 * i, -0.012 * i); tranca.add(g); }
  }
  // chapéu
  if (C.chapeu === 'aba' || C.chapeu === 'palha') {
    const ch = new THREE.Group(); ch.position.y = 0.19; ch.rotation.x = -0.06; cabeca.add(ch);
    const aba = cil(C.chapeu === 'palha' ? 0.24 : 0.215, C.chapeu === 'palha' ? 0.24 : 0.215, 0.018, C.corChapeu, 16); aba.scale.z = 0.92; ch.add(aba);
    const copa = cil(0.098, 0.115, 0.12, C.corChapeu, 12); copa.position.y = 0.065; ch.add(copa);
    const amassado = caixa(0.04, 0.03, 0.16, C.corChapeu); amassado.position.y = 0.122; ch.add(amassado);
    const faixa = cil(0.116, 0.116, 0.028, C.faixa, 12); faixa.position.y = 0.022; ch.add(faixa);
  } else if (C.chapeu === 'capacete') {                  // capacete de obra/mineração (01/12/2026)
    const ch = new THREE.Group(); ch.position.y = 0.15; cabeca.add(ch);
    const copa = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.corChapeu, { roughness: 0.5 }));
    copa.scale.set(1, 0.92, 1.08); copa.castShadow = true; ch.add(copa);
    const aba = cil(0.15, 0.15, 0.014, C.corChapeu, 16); aba.scale.z = 1.12; aba.position.set(0, 0.0, 0.02); ch.add(aba);
    const crista = caixa(0.03, 0.03, 0.22, C.corChapeu); crista.position.y = 0.11; ch.add(crista);
  } else if (C.chapeu === 'bone') {
    const ch = new THREE.Group(); ch.position.y = 0.14; cabeca.add(ch);
    const copa = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.corChapeu)); copa.scale.y = 0.8; ch.add(copa);
    const pala = caixa(0.15, 0.012, 0.11, C.corChapeu); pala.position.set(0, 0.0, 0.14); pala.rotation.x = 0.12; ch.add(pala);
  }
  // acessório na mão esquerda
  let prancheta = null;
  if (C.acessorio === 'prancheta') {
    prancheta = new THREE.Group(); maos[1].add(prancheta); prancheta.position.set(-0.02, -0.02, 0.1); prancheta.rotation.set(-1.15, 0, 0.1);
    const tab = caixa(0.24, 0.32, 0.012, '#8a6a44'); prancheta.add(tab);
    const papel = caixa(0.21, 0.27, 0.004, '#f6f3ea'); papel.position.set(0, -0.015, 0.008); prancheta.add(papel);
    for (let i = 0; i < 6; i++) { const l = caixa(0.15, 0.008, 0.002, '#7d8fa6'); l.position.set(-0.01, 0.08 - i * 0.035, 0.011); l.castShadow = false; prancheta.add(l); }
    const clip = caixa(0.08, 0.03, 0.02, '#9aa0a6'); clip.position.set(0, 0.15, 0.01); prancheta.add(clip);
  }
  const escala = C.altura / 1.75 * L; raiz.scale.setScalar(escala);

  function animar(t, e = {}) {
    const { passo = 0, fase = 0, fala = 0, aceno = 0, aponta = 0, cintura = 0, carrega = 0, olhar = 0, cabeca: inc = 0, sentado = 0 } = e;
    const pr = e.prancheta ?? (prancheta ? 1 : 0);
    const resp = Math.sin(t * 2.1) * 0.006;
    // pernas
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, ph = fase + (i ? Math.PI : 0);
      pernas[i].rotation.x = lerp(Math.sin(ph) * 0.5 * passo, -1.35, sentado);
      pernas[i].rotation.z = lerp(0, (i ? 1 : -1) * 0.32, sentado);
      joelhos[i].rotation.x = lerp(Math.max(0, Math.sin(ph - 1.2)) * 0.75 * passo, 1.45, sentado);
    }
    corpo.position.y = Math.abs(Math.sin(fase)) * 0.03 * passo + resp - sentado * 0.0;
    corpo.rotation.x = 0.06 * passo;
    // braços: base balançando ao andar
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, ph = fase + (i ? 0 : Math.PI);
      let rx = Math.sin(ph) * 0.45 * passo, rz = s * 0.06, cx = -0.15 * passo, cz = 0;
      rx = lerp(rx, -0.9, carrega); cx = lerp(cx, -1.0, carrega); rz = lerp(rz, s * -0.12, carrega);
      if (i === 0) {                         // direito: aceno, aponta
        rz = lerp(rz, -2.5, aceno); cz = lerp(cz, -0.35 + Math.sin(t * 9) * 0.45, aceno); rx = lerp(rx, -0.25, aceno);
        rx = lerp(rx, -1.45, aponta); rz = lerp(rz, 0.18, aponta); cx = lerp(cx, -0.1, aponta);
      } else {                               // esquerdo: prancheta
        rx = lerp(rx, -0.55, pr); cx = lerp(cx, -1.25, pr); rz = lerp(rz, 0.05, pr);
      }
      rz = lerp(rz, s * 0.62, cintura); cz = lerp(cz, -s * 1.7, cintura); rx = lerp(rx, 0.15, cintura); cx = lerp(cx, 0, cintura);
      rx = lerp(rx, -0.55, sentado); cx = lerp(cx, -0.9, sentado);
      bracos[i].rotation.set(rx, 0, rz); cotovelos[i].rotation.set(cx, 0, cz);
    }
    cabeca.rotation.y = olhar + Math.sin(t * 0.6) * 0.04;
    cabeca.rotation.x = inc + fala * Math.sin(t * 5.5) * 0.06;
    boca.scale.y = 1 + fala * (2.5 + 2.5 * Math.sin(t * 17) * Math.sin(t * 6.3));
  }
  animar(0);
  return { raiz, corpo, cabeca, bracos, cotovelos, maos, pernas, joelhos, prancheta, animar };
}

// Saco de sal mineral (25 kg), com faixa da marca opcional (textura).
export function sacoSal({ cor = '#efe9da', faixa = '#ffd21f', tex = null } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(0.42, 0.62, 0.16, 4, 6, 2), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / 0.21, y = pos.getY(i) / 0.31; pos.setZ(i, pos.getZ(i) * (0.55 + 0.45 * (1 - x * x) * (1 - y * y * 0.6))); }
  geo.computeVertexNormals();
  const corpo = new THREE.Mesh(geo, mat(cor)); g.add(corpo);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.36, tex ? 0.36 : 0.12), tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }) : mat(faixa));
  f.position.set(0, 0.02, 0.085); g.add(f);
  return sombra(g);
}

// =====================================================================================================
// ANIMAIS
// =====================================================================================================
// Pelagens prontas para o rebanho.
export const PELAGENS = {
  nelore: { corpo: '#ebe7df', cabeca: '#d3cdc2', perna: '#d9d4ca', escuro: '#34302d' },
  neloreCinza: { corpo: '#c7c3bb', cabeca: '#a9a49b', perna: '#b8b3a9', escuro: '#2e2a27' },
  mestico: { corpo: '#783c1e', cabeca: '#632e14', perna: '#632e14', escuro: '#1c0f08', mestico: true },
  baio: { corpo: '#b9874f', cabeca: '#a0703e', perna: '#9a6a3a', escuro: '#2a1a10', mestico: true },
  preto: { corpo: '#2e2825', cabeca: '#262120', perna: '#262120', escuro: '#111', mestico: true },
  malhado: { corpo: '#ece6dc', cabeca: '#d8d0c4', perna: '#d9d2c6', escuro: '#2a2420', mestico: true, manchas: '#6e3f22' },
};

// Passada do boi/cavalo (4 pernas em diagonal). k 0..1 = intensidade, fase em rad (use distância * 3,5).
export function marcha(A, fase, k = 1) {
  const p = A.pernas; if (!p) return;
  const amp = 0.42 * k;
  p[0].rotation.z = Math.sin(fase) * amp; p[3].rotation.z = Math.sin(fase) * amp;
  p[1].rotation.z = Math.sin(fase + Math.PI) * amp; p[2].rotation.z = Math.sin(fase + Math.PI) * amp;
  A.g.position.y = (A.g.userData.y0 || 0) + Math.abs(Math.sin(fase)) * 0.035 * k;
}

// Rebanho: N bois espalhados numa área (retângulo [x0, z0, x1, z1] ou círculo {centro, raio}), pelagens misturadas.
// Devolve { bois: [{B, x, z, rot, fase, pasta}], animar(t, {pastando, agito}) }.
// evitar: lista [[x, z, raio]] de áreas livres (curral, cocho, câmera). bezerros: fração 0..1 de animais menores.
export function rebanho(scene, { n = 20, area = [-10, -10, 10, 10], centro = null, raio = 8, semente = 11,
  pelagens = ['nelore', 'nelore', 'neloreCinza', 'mestico', 'baio', 'preto', 'malhado'], evitar = [], bezerros = 0.15,
  escala = [0.9, 1.08], rumo = null, espaco = 2.2 } = {}) {
  const r = rng(semente), bois = [];
  let tent = 0;
  while (bois.length < n && tent < n * 60) {
    tent++;
    let x, z;
    if (centro) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * raio; x = centro[0] + Math.cos(a) * d; z = centro[1] + Math.sin(a) * d; }
    else { x = lerp(area[0], area[2], r()); z = lerp(area[1], area[3], r()); }
    if (evitar.some(e => Math.hypot(x - e[0], z - e[1]) < e[2])) continue;
    if (bois.some(b => Math.hypot(x - b.x, z - b.z) < espaco)) continue;
    const nome = pelagens[Math.floor(r() * pelagens.length)], P = PELAGENS[nome];
    const B = P.mestico ? boiMestico(P) : boi(P);
    if (P.manchas) manchas(B, { cor: P.manchas, n: 7, semente: Math.floor(r() * 999) });
    const bez = r() < bezerros, esc = bez ? 0.58 + r() * 0.08 : lerp(escala[0], escala[1], r());
    B.g.scale.setScalar(esc);
    const rot = rumo !== null ? rumo + (r() - 0.5) * 0.6 : r() * Math.PI * 2;
    B.g.position.set(x, 0, z); B.g.rotation.y = rot; B.g.userData.y0 = 0;
    scene.add(B.g);
    bois.push({ B, x, z, rot, fase: r() * 20, pasta: r() < 0.65 ? 1 : 0.15 + r() * 0.3, bezerro: bez, pelagem: nome });
  }
  function animar(t, { pastando = null, agito = 0 } = {}) {
    for (const b of bois) {
      const p = pastando === null ? b.pasta * (0.75 + 0.25 * Math.sin(t * 0.3 + b.fase)) : pastando;
      b.B.animar(t + b.fase, { pastando: p, agito });
    }
  }
  return { bois, animar };
}

// Cavalo low-poly (mesma lógica do boi: frente para +X, pernas em pivô). sela: true coloca sela e ponto `assento` para montar uma pessoa.
export function cavalo({ corpo = '#6b3f24', crina = '#1d1410', escuro = '#1d1410', mancha = null, sela = true } = {}) {
  const g = new THREE.Group();
  const tronco = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.0, 6, 12), mat(corpo)); tronco.rotation.z = Math.PI / 2; tronco.scale.set(1, 1.08, 0.82); tronco.position.y = 1.3; g.add(tronco);
  const anca = bola(1, corpo); anca.scale.set(0.38, 0.34, 0.3); anca.position.set(-0.5, 1.36, 0); g.add(anca);
  const peito = bola(1, corpo); peito.scale.set(0.32, 0.36, 0.28); peito.position.set(0.52, 1.3, 0); g.add(peito);
  // pescoço: cone que sai do peito subindo para a frente; cabeça longa apontando para baixo e para a frente
  const pPesc = new THREE.Group(); pPesc.position.set(0.6, 1.45, 0); g.add(pPesc);
  const gPesc = new THREE.CylinderGeometry(0.12, 0.21, 0.82, 8); gPesc.translate(0, 0.41, 0);
  const pesc = new THREE.Mesh(gPesc, mat(corpo)); pesc.rotation.z = -0.62; pesc.scale.z = 0.75; pPesc.add(pesc);
  const gCrina = new THREE.BoxGeometry(0.06, 0.8, 0.07); gCrina.translate(-0.14, 0.42, 0);
  const crinaM = new THREE.Mesh(gCrina, mat(crina)); crinaM.rotation.z = -0.62; pPesc.add(crinaM);
  const topo = [Math.sin(0.62) * 0.8, Math.cos(0.62) * 0.8];
  const pCab = new THREE.Group(); pCab.position.set(topo[0], topo[1], 0); pPesc.add(pCab);
  const eixo = -2.45, dx = -Math.sin(eixo), dy = Math.cos(eixo);          // direção da cabeça (para a frente e para baixo)
  const gCab = new THREE.CylinderGeometry(0.07, 0.115, 0.52, 8); gCab.translate(0, 0.26, 0);
  const cab = new THREE.Mesh(gCab, mat(corpo)); cab.rotation.z = eixo; cab.scale.z = 0.8; pCab.add(cab);
  const testa = bola(1, corpo); testa.scale.set(0.12, 0.12, 0.1); pCab.add(testa);
  const foc = bola(1, escuro); foc.scale.set(0.085, 0.07, 0.075); foc.position.set(dx * 0.52, dy * 0.52, 0); pCab.add(foc);
  for (const s of [1, -1]) {
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 5), mat(corpo)); o.position.set(-0.04, 0.11, 0.06 * s); o.rotation.x = s * -0.2; pCab.add(o);
    const olho = bola(0.022, '#111', [6, 5]); olho.position.set(dx * 0.12, dy * 0.12 + 0.02, 0.085 * s); pCab.add(olho);
  }
  if (mancha) { const m = bola(1, mancha); m.scale.set(0.045, 0.2, 0.03); m.position.set(dx * 0.22, dy * 0.22, 0); m.rotation.z = eixo; pCab.add(m); }
  // franja da crina na testa
  const franja = caixa(0.06, 0.1, 0.1, crina); franja.position.set(0.03, 0.06, 0); pCab.add(franja);
  const pernas = [];
  for (const [x, z] of [[0.55, 0.17], [0.55, -0.17], [-0.6, 0.17], [-0.6, -0.17]]) {
    const p = new THREE.Group(); p.position.set(x, 1.1, z); g.add(p);
    const coxa = cil(0.1, 0.06, 0.5, corpo, 7); coxa.position.y = -0.25; p.add(coxa);
    const canela = cil(0.045, 0.042, 0.45, corpo, 6); canela.position.y = -0.72; p.add(canela);
    const casco = cil(0.055, 0.07, 0.12, escuro, 7); casco.position.y = -1.04; p.add(casco);
    pernas.push(p);
  }
  const pRabo = new THREE.Group(); pRabo.position.set(-0.85, 1.5, 0); g.add(pRabo);
  const rabo = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.8, 6), mat(crina)); rabo.position.y = -0.38; rabo.rotation.z = Math.PI; pRabo.add(rabo);
  pRabo.rotation.z = -0.35;
  let assento = null;
  if (sela) {
    const manta = caixa(0.6, 0.03, 0.66, '#9a2f2a'); manta.position.set(0.05, 1.6, 0); g.add(manta);
    const sela = caixa(0.46, 0.08, 0.42, '#5a3520'); sela.position.set(0.05, 1.65, 0); g.add(sela);
    const cabeca = cil(0.04, 0.05, 0.12, '#5a3520', 6); cabeca.position.set(0.27, 1.73, 0); g.add(cabeca);
    for (const s2 of [1, -1]) { const e = caixa(0.1, 0.03, 0.08, '#8a8f94'); e.position.set(0.05, 1.0, 0.32 * s2); g.add(e); const c = caixa(0.02, 0.6, 0.02, '#4a2c18'); c.position.set(0.05, 1.32, 0.31 * s2); g.add(c); }
    assento = new THREE.Group(); assento.position.set(0.02, 1.7, 0); g.add(assento);
  }
  sombra(g);
  function animar(t, { pastando = 0, agito = 0 } = {}) {
    tronco.scale.y = 1 + Math.sin(t * 2.0) * 0.01;
    pPesc.rotation.z = lerp(0, -1.35, pastando) + Math.sin(t * 0.8) * 0.03;
    pCab.rotation.z = lerp(0, 0.5, pastando);
    pRabo.rotation.x = Math.sin(t * (2 + 5 * agito)) * (0.25 + 0.4 * agito);
  }
  return { g, pernas, pPesc, pCab, pRabo, assento, animar };
}
// Monta a pessoa no cavalo (pose sentada). Depois, a cada quadro: P.animar(t, {sentado: 1, ...}).
export function montar(P, C) {
  C.assento.add(P.raiz); P.raiz.position.set(0, -0.93 * P.raiz.scale.y + 0.02, 0); P.raiz.rotation.y = Math.PI / 2;
}

// =====================================================================================================
// MÁQUINAS E CONSTRUÇÕES
// =====================================================================================================
// Caminhonete cabine dupla (frente para +X, 5,3 m). animar(distancia) gira as rodas. Retorna pontos úteis: cacamba (Group).
export function caminhonete({ cor = '#e9e9e6', vidro = '#25313d', detalhe = '#2b2b2b', farol = '#fff7d6' } = {}) {
  const g = new THREE.Group(), carro = new THREE.Group(); g.add(carro);
  const pintura = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.35, metalness: 0.25, flatShading: true });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; carro.add(o); return o; };
  const vid = new THREE.MeshStandardMaterial({ color: vidro, roughness: 0.15, metalness: 0.5 });
  const pr = mat(detalhe);
  box(5.2, 0.55, 1.86, pintura, 0, 0.78, 0);                            // corpo baixo
  box(1.55, 0.36, 1.8, pintura, 1.85, 1.2, 0).rotation.z = -0.05;      // capô
  box(2.05, 0.72, 1.78, pintura, 0.25, 1.42, 0);                        // cabine
  const teto = box(1.9, 0.08, 1.7, pintura, 0.2, 1.82, 0);
  const para = box(0.08, 0.66, 1.66, vid, 1.27, 1.42, 0); para.rotation.z = -0.45;   // para-brisa
  for (const s of [1, -1]) {
    box(0.8, 0.42, 0.02, vid, 0.75, 1.5, 0.9 * s);                       // janelas
    box(0.8, 0.42, 0.02, vid, -0.15, 1.5, 0.9 * s);
    box(0.06, 0.5, 0.03, pr, 0.33, 1.5, 0.905 * s);                      // coluna
    box(0.18, 0.04, 0.04, pr, 0.55, 1.12, 0.94 * s);                     // maçaneta
    box(0.18, 0.04, 0.04, pr, -0.35, 1.12, 0.94 * s);
    box(0.1, 0.12, 0.14, pr, 1.18, 1.46, 1.02 * s);                      // retrovisor
    box(2.0, 0.3, 0.06, pintura, -1.75, 1.18, 0.9 * s);                  // lateral da caçamba
    box(0.24, 0.12, 0.04, mat(farol, { emissive: farol, emissiveIntensity: 0.4 }), 2.6, 1.12, 0.66 * s);   // faróis
    box(0.04, 0.16, 0.24, mat('#b52020'), -2.62, 1.15, 0.74 * s);        // lanternas
  }
  box(0.06, 0.3, 1.8, pintura, -2.72, 1.18, 0);                          // tampa traseira
  for (const s of [1, -1]) box(2.0, 0.04, 0.08, pr, -1.75, 1.35, 0.9 * s);   // borda preta da caçamba
  box(1.95, 0.04, 1.74, mat('#3a3a3a'), -1.72, 1.07, 0);                // assoalho da caçamba
  box(0.06, 0.3, 1.8, pintura, -0.75, 1.18, 0);
  box(0.05, 0.26, 1.2, pr, 2.62, 0.98, 0);                               // grade
  box(0.18, 0.18, 1.9, pr, 2.66, 0.62, 0);                               // para-choque
  box(0.16, 0.16, 1.9, pr, -2.66, 0.62, 0);
  box(5.0, 0.12, 1.5, pr, 0, 0.42, 0);                                   // chassi
  const cacamba = new THREE.Group(); cacamba.position.set(-1.72, 1.06, 0); carro.add(cacamba);
  const rodas = [];
  for (const [x, z] of [[1.65, 0.86], [1.65, -0.86], [-1.65, 0.86], [-1.65, -0.86]]) {
    const r = new THREE.Group(); r.position.set(x, 0.4, z); g.add(r);
    const pneu = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), mat('#1b1b1b')); pneu.rotation.x = Math.PI / 2; pneu.castShadow = true; r.add(pneu);
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.31, 8), mat('#a8adb2', { metalness: 0.5, roughness: 0.4 })); aro.rotation.x = Math.PI / 2; r.add(aro);
    const raio = caixa(0.36, 0.06, 0.32, '#7d8287'); r.add(raio);
    rodas.push(r);
    const arco = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 12, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: detalhe, side: THREE.DoubleSide, flatShading: true }));
    arco.rotation.x = Math.PI / 2; arco.position.set(x, 0.45, z * 1.04); g.add(arco);
  }
  function animar(dist = 0, t = 0, ligado = 0) {
    rodas.forEach(r => { r.rotation.z = -dist / 0.4; });
    carro.position.y = ligado * Math.sin(t * 31) * 0.006;
  }
  return { g, carro, rodas, cacamba, animar };
}

// Casa sede: paredes caiadas, barrado colorido, telhado de 4 águas de telha, varanda com colunas, janelas e porta. Frente +Z.
export function casaSede({ larg = 9, prof = 6.5, parede = '#f1ece1', barrado = '#3f7d5a', telha = '#b4532f', janela = '#2f6aa0', semente = 3 } = {}) {
  const g = new THREE.Group();
  const base = caixa(larg + 0.6, 0.3, prof + 2.6, '#c9bca5'); base.position.set(0, 0.15, 0.95); g.add(base);
  const paredes = caixa(larg, 2.9, prof, parede); paredes.position.y = 1.75; g.add(paredes);
  const bar = caixa(larg + 0.02, 0.8, prof + 0.02, barrado); bar.position.y = 0.7; g.add(bar);
  const tel = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1), mat(telha)); tel.rotation.y = Math.PI / 4;
  tel.scale.set((larg + 1.2) * 0.72, 2.0, (prof + 1.2) * 0.72); tel.position.y = 4.2; tel.castShadow = true; g.add(tel);
  // varanda
  const vz = prof / 2 + 1.1;
  const tv = caixa(larg + 0.4, 0.12, 2.5, telha); tv.position.set(0, 3.05, vz - 0.05); tv.rotation.x = 0.16; g.add(tv);
  for (let i = 0; i < 5; i++) { const c = cil(0.1, 0.1, 2.75, '#f6f2ea', 8); c.position.set(-larg / 2 + 0.25 + i * (larg - 0.5) / 4, 1.67, vz + 1.0); g.add(c); }
  const mureta = caixa(larg - 0.3, 0.55, 0.15, parede); mureta.position.set(0, 0.57, vz + 1.0); g.add(mureta);
  const degrau = caixa(1.6, 0.15, 0.5, '#b9ad96'); degrau.position.set(0, 0.07, vz + 1.45); g.add(degrau);
  mureta.scale.x = 1; // vão da escada: duas muretas
  g.remove(mureta);
  for (const s of [-1, 1]) { const m = caixa((larg - 2.1) / 2, 0.55, 0.15, parede); m.position.set(s * (larg / 4 + 0.45), 0.57, vz + 1.0); g.add(m); }
  // porta e janelas (frente +Z)
  const z = prof / 2 + 0.03;
  const porta = caixa(1.05, 2.1, 0.06, '#7b4b2a'); porta.position.set(0, 1.35, z); g.add(porta);
  for (const x of [-2.9, -1.5, 1.5, 2.9]) {
    const mold = caixa(1.0, 1.15, 0.05, '#f8f5ee'); mold.position.set(x, 1.85, z); g.add(mold);
    for (const s of [-1, 1]) { const f = caixa(0.44, 1.02, 0.08, janela); f.position.set(x + s * 0.23, 1.85, z + 0.02); f.rotation.y = s * 0.0; g.add(f); }
  }
  for (const s of [-1, 1]) for (const zz of [-1.5, 1.2]) {
    const j = caixa(0.08, 1.02, 0.9, janela); j.position.set(s * (larg / 2 + 0.03), 1.85, zz); g.add(j);
  }
  const chamine = caixa(0.6, 1.6, 0.6, '#9c4a32'); chamine.position.set(larg * 0.28, 4.7, -prof * 0.2); g.add(chamine);
  // vasos e banco na varanda
  const banco = caixa(1.4, 0.1, 0.4, '#8a6340'); banco.position.set(-2.6, 0.75, vz - 0.2); g.add(banco);
  for (const s of [-1, 1]) { const v = cil(0.22, 0.16, 0.4, '#a5532e', 8); v.position.set(s * 1.1, 0.5, vz + 1.4); g.add(v); const pl = bola(0.32, '#3d7f39'); pl.position.set(s * 1.1, 0.9, vz + 1.4); g.add(pl); }
  return sombra(g);
}

// Galpão aberto com telhado de zinco e pallets de sacos de sal.
export function galpao({ larg = 10, prof = 7, alt = 4.2, sacos = 18, corSaco = '#efe9da', faixa = '#ffd21f' } = {}) {
  const g = new THREE.Group();
  const piso = caixa(larg, 0.12, prof, '#a9a297'); piso.position.y = 0.06; g.add(piso);
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) { const p = cil(0.12, 0.12, alt, '#7d6b55', 6); p.position.set(sx * (larg / 2 - 0.2), alt / 2, sz * (prof / 2 - 0.2)); g.add(p); }
  for (const s of [-1, 1]) {
    const tl = caixa(larg + 0.8, 0.06, prof / 2 + 0.6, '#aeb6bc'); tl.material = mat('#aeb6bc', { metalness: 0.4, roughness: 0.5 });
    tl.position.set(0, alt + 0.45, s * (prof / 4 + 0.05)); tl.rotation.x = s * 0.26; g.add(tl);
  }
  const sacoG = sacoSal({ cor: corSaco, faixa });
  for (let i = 0; i < sacos; i++) {
    const s = sacoG.clone(); s.rotation.x = -Math.PI / 2; const col = i % 3, lin = Math.floor(i / 3) % 2, cam = Math.floor(i / 6);
    s.position.set(-larg / 2 + 1.5 + col * 0.45, 0.25 + cam * 0.17, -prof / 2 + 1.3 + lin * 0.65); g.add(s);
  }
  const pallet = caixa(1.5, 0.14, 1.4, '#a88456'); pallet.position.set(-larg / 2 + 1.95, 0.13, -prof / 2 + 1.6); g.add(pallet);
  return sombra(g);
}

// Caixa d'água em torre.
export function caixaDagua({ alt = 5 } = {}) {
  const g = new THREE.Group();
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = cil(0.08, 0.1, alt, '#8b8f93', 6); p.position.set(x * 0.8, alt / 2, z * 0.8); p.rotation.set(z * 0.05, 0, -x * 0.05); g.add(p); }
  const plat = caixa(2, 0.12, 2, '#6f7377'); plat.position.y = alt; g.add(plat);
  const tanque = cil(0.95, 0.95, 1.5, '#3e7fb8', 14); tanque.position.y = alt + 0.8; g.add(tanque);
  const tampa = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.35, 14), mat('#3e7fb8')); tampa.position.y = alt + 1.72; g.add(tampa);
  return sombra(g);
}

// Curral de madeira (retângulo com 4 réguas), porteira em pivô, brete (corredor) saindo pela frente (+X) e balança com visor.
// Devolve { g, porteira (Group, abra com rotation.y), balanca, visor: {setTexto(txt, cor)} , saidaBrete: [x,z] }.
export function curral({ larg = 12, prof = 9, alt = 1.7, cor = '#8a6644', porteiraEm = 'frente' } = {}) {
  const g = new THREE.Group();
  const madeira = mat(cor), escura = mat('#6b4c30');
  const tabua = (L, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.16, 0.05), madeira); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); };
  const poste = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, alt + 0.3, 6), escura); m.position.set(x, (alt + 0.3) / 2, z); m.castShadow = true; g.add(m); };
  const lado = (x0, z0, x1, z1, vao = null) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2.2), ry = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) poste(lerp(x0, x1, i / n), lerp(z0, z1, i / n));
    for (let i = 0; i < n; i++) {
      const xm = lerp(x0, x1, (i + 0.5) / n), zm = lerp(z0, z1, (i + 0.5) / n);
      if (vao && Math.hypot(xm - vao[0], zm - vao[1]) < 1.3) continue;
      for (let h = 0; h < 4; h++) tabua(L / n + 0.1, xm, 0.35 + h * (alt - 0.35) / 3.3, zm, ry);
    }
  };
  const X = larg / 2, Z = prof / 2;
  const vao = [X, -Z + prof * 0.7];   // abertura do brete na lateral +X
  const vaoP = [-X + larg * 0.35, Z]; // porteira na frente (+Z)
  lado(-X, -Z, X, -Z); lado(X, -Z, X, Z, vao); lado(X, Z, -X, Z, vaoP); lado(-X, Z, -X, -Z);
  // porteira (pivô na ponta esquerda do vão)
  const porteira = new THREE.Group(); porteira.position.set(vaoP[0] - 1.1, 0, vaoP[1]); g.add(porteira);
  for (let h = 0; h < 5; h++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.06), madeira); m.position.set(1.1, 0.3 + h * 0.3, 0); m.castShadow = true; porteira.add(m); }
  const diag = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.06), madeira); diag.position.set(1.1, 0.9, 0.02); diag.rotation.z = 0.5; porteira.add(diag);
  // brete: corredor estreito saindo de +X
  const bz = vao[1], bx0 = X, bx1 = X + 5.5;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 3; i++) poste(lerp(bx0, bx1, i / 3), bz + s * 0.5);
    for (let h = 0; h < 5; h++) tabua(bx1 - bx0, (bx0 + bx1) / 2, 0.3 + h * 0.3, bz + s * 0.5, 0);
  }
  // balança: plataforma no fim do brete + gaiola + visor num poste
  const balanca = new THREE.Group(); balanca.position.set(bx1 + 1.3, 0, bz); g.add(balanca);
  const plat = caixa(2.4, 0.14, 1.0, '#6f7479'); plat.position.y = 0.07; balanca.add(plat);
  for (const s of [-1, 1]) for (const x of [-1.15, 1.15]) { const p = cil(0.05, 0.05, 1.8, '#5d646b', 6); p.position.set(x, 0.95, s * 0.5); balanca.add(p); }
  for (const s of [-1, 1]) for (let h = 0; h < 4; h++) { const b = caixa(2.3, 0.05, 0.05, '#5d646b'); b.position.set(0, 0.45 + h * 0.4, s * 0.5); balanca.add(b); }
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const visorG = new THREE.Group(); visorG.position.set(0, 0, 1.6); balanca.add(visorG);
  const vp = cil(0.06, 0.06, 1.6, '#5d646b', 6); vp.position.y = 0.8; visorG.add(vp);
  const vcx = caixa(0.7, 0.42, 0.16, '#2a2d31'); vcx.position.y = 1.75; visorG.add(vcx);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshBasicMaterial({ map: tex })); tela.position.set(0, 1.75, 0.085); visorG.add(tela);
  let ultimo = null;
  const visor = { g: visorG, setTexto(txt, cor = '#62ff7a') { const k = txt + cor; if (k === ultimo) return; ultimo = k;
    cx.fillStyle = '#0d1410'; cx.fillRect(0, 0, 256, 128); cx.fillStyle = cor; cx.font = "bold 76px Consolas, 'DejaVu Sans Mono', monospace"; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, 128, 68); tex.needsUpdate = true; } };
  visor.setTexto('---');
  sombra(g);
  return { g, porteira, balanca, visor, entradaBrete: [bx0, bz], saidaBrete: [bx1 + 2.6, bz], centro: [0, 0] };
}

// Cerca de arame liso (postes de madeira + 4 fios). pontos: [[x, z], ...]; fechado liga o último ao primeiro.
export function cercaArame(scene, { pontos, fechado = false, vao = 3, alt = 1.35, porteira = null } = {}) {
  const g = new THREE.Group(), madeira = mat('#7d5d3e'), fio = mat('#c9ccd0', { metalness: 0.6, roughness: 0.4 });
  const pts = fechado ? [...pontos, pontos[0]] : pontos;
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, z0] = pts[k], [x1, z1] = pts[k + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / vao)), ry = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, alt + 0.1, 5), madeira); p.position.set(lerp(x0, x1, i / n), (alt + 0.1) / 2, lerp(z0, z1, i / n)); p.castShadow = true; g.add(p); }
    for (let h = 0; h < 4; h++) { const f = new THREE.Mesh(new THREE.BoxGeometry(L, 0.012, 0.012), fio); f.position.set((x0 + x1) / 2, 0.35 + h * 0.3, (z0 + z1) / 2); f.rotation.y = ry; g.add(f); }
  }
  scene.add(g); return g;
}

// Estrada de terra: faixa suave pelos pontos [[x, z], ...] (curva Catmull-Rom), um pouco acima do chão.
export function estrada(scene, { pontos, larg = 3.2, cor = '#b89463', borda = '#9c7c50', amostras = 120 } = {}) {
  const curva = new THREE.CatmullRomCurve3(pontos.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const mk = (w, c, y) => {
    const pos = [], idx = [];
    for (let i = 0; i <= amostras; i++) {
      const u = i / amostras, p = curva.getPointAt(u), tg = curva.getTangentAt(u), nx = -tg.z, nz = tg.x;
      pos.push(p.x + nx * w / 2, y, p.z + nz * w / 2, p.x - nx * w / 2, y, p.z - nz * w / 2);
      if (i < amostras) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); return m;
  };
  mk(larg + 0.8, borda, 0.03); mk(larg, cor, 0.045);
  return curva;      // curva.getPointAt(u) para andar com a caminhonete
}

// Morros ao fundo (anel de morros low-poly) e mata (fileira de árvores).
export function morros(scene, { n = 14, raio = 85, semente = 4, cores = ['#6f9f4c', '#5f9042', '#7aa957', '#86ad5f'], setor = [0, Math.PI * 2] } = {}) {
  const r = rng(semente), g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = lerp(setor[0], setor[1], (i + r() * 0.6) / n), d = raio + r() * 25;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat(cores[i % cores.length]));
    m.scale.set(18 + r() * 22, 7 + r() * 10, 14 + r() * 16); m.position.set(Math.cos(a) * d, -2, Math.sin(a) * d); m.rotation.y = r() * 3; m.receiveShadow = true; g.add(m);
  }
  scene.add(g); return g;
}
export function mata(scene, { de, ate, n = 20, profundidade = 4, semente = 8, escala = [1.2, 2.2] } = {}) {
  const r = rng(semente), g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const k = r(), a = arvore(r, lerp(escala[0], escala[1], r()));
    const dx = ate[0] - de[0], dz = ate[1] - de[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, o = (r() - 0.5) * profundidade;
    a.position.set(de[0] + dx * k + nx * o, 0, de[1] + dz * k + nz * o); g.add(a);
  }
  scene.add(g); return g;
}

// Poeira (instâncias). fontes: lista de funções t -> {x, z, k} (k 0..1 = quanto levanta). atualizar(t) a cada quadro.
export function poeira(scene, { n = 260, cor = '#d1b48a', vida = 2.2, semente = 21, altura = 1.6 } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: cor, transparent: true, opacity: 0.2, roughness: 1, depthWrite: false }), n);
  m.frustumCulled = false; scene.add(m);
  const r = rng(semente), d = []; for (let i = 0; i < n; i++) d.push({ o: r(), dx: (r() - 0.5) * 2, dz: (r() - 0.5) * 2, dy: 0.3 + r() * 0.7, s: 0.25 + r() * 0.35, f: Math.floor(r() * 1000) });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  function atualizar(t, fontes = []) {
    for (let i = 0; i < n; i++) {
      const p = d[i], F = fontes.length ? fontes[p.f % fontes.length] : null;
      const idade = ((t / vida + p.o) % 1), t0 = t - idade * vida, src = F ? F(t0) : null;
      if (!src || src.k <= 0.01) { m4.makeScale(0, 0, 0); m.setMatrixAt(i, m4); continue; }
      v.set(src.x + p.dx * (0.4 + idade * 1.6), 0.15 + p.dy * idade * altura, src.z + p.dz * (0.4 + idade * 1.6));
      const s = p.s * (0.25 + idade * 1.4) * src.k * (1 - idade * 0.7);
      q.setFromEuler(new THREE.Euler(p.dx * 3, p.dz * 3, 0)); m4.compose(v, q, sc.set(s, s * 0.7, s)); m.setMatrixAt(i, m4);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  return { mesh: m, atualizar };
}

// Cocho coberto de pasto (cocho longo com telhadinho), comprimento ao longo de Z.
export function cochoCoberto({ comp = 4 } = {}) {
  const g = new THREE.Group(), madeira = mat('#8d6239');
  const fundo = caixa(0.7, 0.08, comp, '#8d6239'); fundo.position.y = 0.45; g.add(fundo);
  for (const s of [1, -1]) { const l = caixa(0.06, 0.24, comp, '#8d6239'); l.position.set(0.33 * s, 0.57, 0); g.add(l); }
  for (const z of [-comp / 2 + 0.2, comp / 2 - 0.2]) for (const s of [1, -1]) { const p = cil(0.07, 0.07, 1.9, '#6e4a2a', 6); p.position.set(0.55 * s, 0.95, z); g.add(p); }
  const tel = caixa(1.7, 0.06, comp + 0.6, '#aeb6bc'); tel.material = mat('#aeb6bc', { metalness: 0.4, roughness: 0.5 }); tel.position.y = 1.92; tel.rotation.z = 0.12; g.add(tel);
  const sal = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, comp - 0.1, 4, 1, 16), mat('#e7dcc4'));
  const pos = sal.geometry.attributes.position, r = rng(5); for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) + (r() - 0.5) * 0.04);
  sal.geometry.computeVertexNormals(); sal.position.y = 0.53; g.add(sal);
  return { g: sombra(g), sal };
}

// =====================================================================================================
// FAZENDA PRONTA (layout padrão, para não montar do zero a cada vídeo)
// =====================================================================================================
// Monta: céu de vista ampla, chão grande, morros, mata ao fundo, casa sede, galpão, caixa d'água, curral com brete e
// balança, estrada de terra até o curral, pasto cercado (com vão de passagem para o curral), cocho coberto e capim.
// Coordenadas (metros): curral em (12,-14), porteira do curral em (10.2,-9.5), brete saindo para +X em z=-12.2,
// balança em (24.8,-12.2), vão da cerca do pasto em x 7..14 / z=-2, pasto x -4..40 / z -2..30, cocho em (22,16).
// Devolve tudo: { sol, casa, galpao, caixa, curral, estrada, cocho, pasto, L } (L = pontos de referência).
import { ceuELuz as _ceu, chao as _chao, nuvem as _nuvem, capim as _capim } from './lib.js';
export const LAYOUT = {
  curral: [12, -14], porteira: [10.2, -9.5], entradaBrete: [18, -12.2], balanca: [24.8, -12.2], saidaBrete: [27.4, -12.2],
  vaoPasto: [10.5, -2], pasto: [-4, -2, 40, 30], cocho: [22, 16], casa: [-24, -30], galpao: [-9, -36], caixa: [-15, -40],
  estacionar: [33.5, -4.8],
};
export function montarFazenda(scene, { semente = 3, capimN = 26000, ceu = '#75b5e8', horizonte = '#d4e7f2', cocho2 = true, seca = false } = {}) {
  const L = LAYOUT;
  const sol = _ceu(scene, { ceu, horizonte, nevoa: [60, 230] }); scene.add(sol.target);
  _chao(scene, seca ? { tam: 400, cor1: '#b7a467', cor2: '#9c8a52' } : { tam: 400, cor1: '#6aa344', cor2: '#528e32' });
  morros(scene, { raio: 120, n: 16, semente, ...(seca ? { cores: ['#a99a5e', '#9a8c55', '#b4a468', '#8f8450'] } : {}) });
  mata(scene, { de: [-70, -60], ate: [60, -62], n: 45, profundidade: 10, semente: semente + 5 });
  mata(scene, { de: [55, -40], ate: [60, 45], n: 18, profundidade: 8, semente: semente + 9 });
  const r = rng(semente);
  for (let i = 0; i < 9; i++) { const n = _nuvem(r); n.position.set(-90 + i * 22, 30 + r() * 10, -110 - r() * 30); n.scale.setScalar(3 + r() * 2); scene.add(n); }
  const casa = casaSede(); casa.position.set(L.casa[0], 0, L.casa[1]); casa.rotation.y = 0.35; scene.add(casa);
  const gp = galpao(); gp.position.set(L.galpao[0], 0, L.galpao[1]); scene.add(gp);
  const cx = caixaDagua(); cx.position.set(L.caixa[0], 0, L.caixa[1]); scene.add(cx);
  const C = curral(); C.g.position.set(L.curral[0], 0, L.curral[1]); scene.add(C.g);
  const rodo = estrada(scene, { pontos: [[-60, 25], [-35, 5], [-20, -18], [-5, -8], [10, -5.5], [24, -5], [36, -4.8]] });
  const P = L.pasto;
  cercaArame(scene, { pontos: [[14, P[1]], [P[2], P[1]], [P[2], P[3]], [P[0], P[3]], [P[0], P[1]], [7, P[1]]] });
  const CC = cochoCoberto({ comp: 4 }); CC.g.position.set(L.cocho[0], 0, L.cocho[1]); scene.add(CC.g);
  let CC2 = null;
  if (cocho2) { CC2 = cochoCoberto({ comp: 3 }); CC2.g.position.set(4, 0, 22); CC2.g.rotation.y = 0.4; scene.add(CC2.g); }
  const grama = _capim(scene, { n: capimN, raio: 36, semente: semente + 2, alt: [0.06, 0.12], clareira: [[12, -14, 9], [L.cocho[0], L.cocho[1], 2.6], [25, -12, 3.5]] });
  if (seca) secarPasto(grama, 1);
  return { sol, casa, galpao: gp, caixa: cx, curral: C, estrada: rodo, cocho: CC, cocho2: CC2, grama, L };
}

// Caminho em linha quebrada: pontos [[x, z], ...]. Devolve f(k 0..1) -> { x, z, rumo (rotation.y para quem anda em +X), dist }
// e f.comp (comprimento). Para pessoa (frente +Z) use rotation.y = rumo + Math.PI / 2.
export function caminho(pontos) {
  const seg = []; let tot = 0;
  for (let i = 0; i < pontos.length - 1; i++) { const [x0, z0] = pontos[i], [x1, z1] = pontos[i + 1], L = Math.hypot(x1 - x0, z1 - z0); seg.push({ x0, z0, x1, z1, L, a: tot }); tot += L; }
  const f = k => {
    const d = clamp(k) * tot; let s = seg[seg.length - 1];
    for (const sg of seg) if (d <= sg.a + sg.L) { s = sg; break; }
    const u = s.L ? (d - s.a) / s.L : 0;
    return { x: lerp(s.x0, s.x1, u), z: lerp(s.z0, s.z1, u), rumo: -Math.atan2(s.z1 - s.z0, s.x1 - s.x0), dist: d };
  };
  f.comp = tot; return f;
}
// Coloca um animal (boi/cavalo) ou pessoa no caminho e anima a passada. tipo: 'animal' | 'pessoa'.
export function andarNoCaminho(obj, cam, k, t, { tipo = 'animal', andando = null } = {}) {
  const p = cam(k), anda = andando ?? (k > 0.001 && k < 0.999);
  if (tipo === 'animal') { obj.g.position.x = p.x; obj.g.position.z = p.z; obj.g.rotation.y = p.rumo; marcha(obj, p.dist * 3.2, anda ? 1 : 0); }
  else { obj.raiz.position.x = p.x; obj.raiz.position.z = p.z; obj.raiz.rotation.y = p.rumo + Math.PI / 2; }
  return { ...p, anda };
}

// Chuva (riscos finos em instâncias, caindo em volta de um centro). atualizar(t, k 0..1 intensidade, [x, z] centro).
// Escureça a cena junto (véu na interface ou luz do sol) para a chuva ler como chuva.
export function chuva(scene, { n = 2600, raio = 22, alt = 16, semente = 41, cor = '#c9d6e2' } = {}) {
  const geo = new THREE.BoxGeometry(0.012, 0.5, 0.012);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.55, depthWrite: false }), n);
  m.frustumCulled = false; scene.add(m);
  const r = rng(semente), d = Array.from({ length: n }, () => ({ x: (r() - 0.5) * 2 * raio, z: (r() - 0.5) * 2 * raio, o: r(), v: 0.8 + r() * 0.4, lim: r() }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0.05)), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  function atualizar(t, k = 1, centro = [0, 0]) {
    for (let i = 0; i < n; i++) {
      const p = d[i];
      if (p.lim > k) { m4.makeScale(0, 0, 0); m.setMatrixAt(i, m4); continue; }
      const y = alt - ((t * 14 * p.v + p.o * alt) % alt);
      m4.compose(v.set(centro[0] + p.x + y * 0.06, y, centro[1] + p.z), q, s); m.setMatrixAt(i, m4);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  return { mesh: m, atualizar };
}

// Pulverizador costal com lança (para banho no brete). Prende na mão direita da pessoa: P.maos[0].
// Devolve { g, ponta } (ponta = Object3D na saída do jato; use ponta.getWorldPosition).
export function pulverizador(P) {
  const tanque = new THREE.Group(); P.corpo.add(tanque); tanque.position.set(0, 1.22, -0.2);
  const t = cil(0.13, 0.13, 0.42, '#e4e7ea', 10); t.scale.z = 0.7; tanque.add(t);
  const tampa = cil(0.06, 0.06, 0.05, '#d8432f', 8); tampa.position.y = 0.23; tanque.add(tampa);
  const lanca = new THREE.Group(); P.maos[0].add(lanca);
  const haste = cil(0.012, 0.012, 0.85, '#9aa0a6', 6); haste.position.y = -0.42; lanca.add(haste);
  const bico = cil(0.02, 0.012, 0.06, '#222', 6); bico.position.y = -0.87; lanca.add(bico);
  const ponta = new THREE.Object3D(); ponta.position.y = -0.9; lanca.add(ponta);
  return { g: lanca, ponta, tanque };
}

// =====================================================================================================
// LEITE, CRIA E TRANSPORTE (27/11/2026, noite)
// =====================================================================================================
// Vaca (frente +X): holandesa (branca com manchas pretas), girolando (preta malhada), gir, nelore (cria de corte). Úbere visível.
export function vaca({ raca = 'holandesa', semente = 3, ubere = true } = {}) {
  const P = raca === 'holandesa' ? { corpo: '#f4f2ee', cabeca: '#f0ede8', perna: '#ece9e3', escuro: '#222' }
    : raca === 'girolando' ? { corpo: '#2b2522', cabeca: '#2b2522', perna: '#3a3330', escuro: '#111' }
    : raca === 'gir' ? { corpo: '#a8542c', cabeca: '#8f4524', perna: '#8f4524', escuro: '#2a140a' }
    : PELAGENS.nelore;
  const B = raca === 'nelore' || raca === 'gir' ? boi(P) : boiMestico(P);
  if (raca === 'holandesa') manchas(B, { cor: '#151515', n: 9, semente });
  if (raca === 'girolando') manchas(B, { cor: '#f1ede6', n: 4, semente });
  if (ubere) {
    const u = bola(1, '#f1b9b0', [12, 8]); u.scale.set(0.2, 0.15, 0.17); u.position.set(-0.45, 0.72, 0); B.g.add(u);
    for (const [x, z] of [[-0.38, 0.07], [-0.38, -0.07], [-0.52, 0.07], [-0.52, -0.07]]) {
      const t = cil(0.018, 0.014, 0.08, '#e49c93', 6); t.position.set(x, 0.6, z); B.g.add(t);
    }
  }
  B.g.scale.setScalar(raca === 'holandesa' ? 1.04 : 0.98);
  return B;
}
// Bezerro (frente +X): corpo pequeno, cabeça proporcionalmente maior. pelagem: chave de PELAGENS ou 'holandesa'.
export function bezerro(pelagem = 'nelore', semente = 5) {
  const B = pelagem === 'holandesa' ? vaca({ raca: 'holandesa', semente, ubere: false })
    : (PELAGENS[pelagem].mestico ? boiMestico(PELAGENS[pelagem]) : boi(PELAGENS[pelagem]));
  if (PELAGENS[pelagem] && PELAGENS[pelagem].manchas) manchas(B, { cor: PELAGENS[pelagem].manchas, n: 5, semente });
  B.g.scale.setScalar(0.5); B.pCab.scale.setScalar(1.35); B.g.userData.bezerro = true;
  return B;
}
// Caminhão boiadeiro (frente +X, ~10 m): cabine, carroceria gaiola com ripas, rodas. animar(dist).
export function caminhaoBoiadeiro({ cor = '#c9c4b8', cabine = '#2f5f9a' } = {}) {
  const g = new THREE.Group(), pin = new THREE.MeshStandardMaterial({ color: cabine, roughness: 0.4, metalness: 0.2, flatShading: true });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(2.2, 2.0, 2.4), pin, 3.6, 2.0, 0);
  add(new THREE.BoxGeometry(0.06, 0.9, 2.1), new THREE.MeshStandardMaterial({ color: '#25313d', roughness: 0.15, metalness: 0.5 }), 4.72, 2.45, 0);
  add(new THREE.BoxGeometry(0.9, 0.9, 2.3), pin, 4.9, 1.4, 0);
  add(new THREE.BoxGeometry(9.4, 0.25, 2.2), mat('#2b2b2b'), -0.6, 0.95, 0);
  const ripa = mat(cor), ferro = mat('#6d6a64');
  add(new THREE.BoxGeometry(6.8, 0.12, 2.4), ferro, -1.8, 1.15, 0);
  for (const s of [1, -1]) for (let h = 0; h < 6; h++) add(new THREE.BoxGeometry(6.8, 0.14, 0.05), ripa, -1.8, 1.45 + h * 0.36, 1.2 * s);
  for (let i = 0; i <= 7; i++) for (const s of [1, -1]) add(new THREE.BoxGeometry(0.1, 2.3, 0.08), ferro, -5.2 + i * 0.97, 2.3, 1.2 * s);
  for (let h = 0; h < 6; h++) add(new THREE.BoxGeometry(0.05, 0.14, 2.4), ripa, -5.2, 1.45 + h * 0.36, 0);
  const rodas = [];
  for (const [x, z] of [[3.6, 1.05], [3.6, -1.05], [-2.6, 1.05], [-2.6, -1.05], [-3.8, 1.05], [-3.8, -1.05]]) {
    const r = new THREE.Group(); r.position.set(x, 0.55, z); g.add(r);
    const pn = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14), mat('#1b1b1b')); pn.rotation.x = Math.PI / 2; pn.castShadow = true; r.add(pn);
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.41, 8), mat('#a8adb2')); aro.rotation.x = Math.PI / 2; r.add(aro);
    r.add(caixa(0.5, 0.08, 0.42, '#7d8287')); rodas.push(r);
  }
  return { g, rodas, animar(dist = 0) { rodas.forEach(r => { r.rotation.z = -dist / 0.55; }); } };
}
// Rampa de desembarque (o caminhão encosta pela ponta +X).
export function embarcadouro() {
  const g = new THREE.Group();
  const rampa = caixa(3.2, 0.15, 1.6, '#8a6644'); rampa.position.set(0, 0.6, 0); rampa.rotation.z = 0.35; g.add(rampa);
  for (const s of [1, -1]) for (let h = 0; h < 4; h++) { const t = caixa(3.4, 0.14, 0.05, '#8a6644'); t.position.set(0, 0.95 + h * 0.32, 0.85 * s); t.rotation.z = 0.35; g.add(t); }
  return sombra(g);
}
// Tanque resfriador de leite (inox).
export function tanqueLeite() {
  const g = new THREE.Group(), inox = new THREE.MeshStandardMaterial({ color: '#d7dde2', metalness: 0.85, roughness: 0.25 });
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.2, 24), inox); corpo.rotation.z = Math.PI / 2; corpo.position.y = 1.15; g.add(corpo);
  for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), inox); p.position.set(x, 0.25, z); g.add(p); }
  const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), inox); tampa.position.set(0, 1.92, 0); g.add(tampa);
  const painel = caixa(0.3, 0.4, 0.12, '#3a3f45'); painel.position.set(1.2, 1.3, 0); g.add(painel);
  return sombra(g);
}
// Sala de ordenha simples: galpão aberto, divisórias, canzil, linha de leite e tanque ao lado. Vagas ao longo de X, vacas de lado (frente -Z).
export function salaOrdenha({ vagas = 4 } = {}) {
  const g = new THREE.Group();
  const gp = galpao({ larg: 9, prof: 6, alt: 3.6, sacos: 0 }); g.add(gp);
  for (let i = 0; i <= vagas; i++) { const b = caixa(0.06, 1.1, 2.4, '#9aa0a6'); b.position.set(-3.2 + i * 1.6, 0.65, 0.2); g.add(b); }
  const canzil = caixa(vagas * 1.6, 0.08, 0.08, '#9aa0a6'); canzil.position.set(-3.2 + vagas * 0.8, 1.2, -1.0); g.add(canzil);
  const linha = cil(0.04, 0.04, vagas * 1.6, '#cfd6dc', 8); linha.rotation.z = Math.PI / 2; linha.position.set(-3.2 + vagas * 0.8, 1.6, 1.5); g.add(linha);
  const T = tanqueLeite(); T.position.set(5.9, 0, -1.2); T.rotation.y = Math.PI / 2; g.add(T);
  return sombra(g);
}
// Casinha de bezerreiro (abrigo individual).
export function casinhaBezerro() {
  const g = new THREE.Group();
  for (const s of [1, -1]) { const l = caixa(1.6, 1.1, 0.05, '#e9e4d6'); l.position.set(0, 0.55, 0.6 * s); g.add(l); }
  const fundo = caixa(0.05, 1.1, 1.25, '#e9e4d6'); fundo.position.set(-0.8, 0.55, 0); g.add(fundo);
  const tel = caixa(1.8, 0.05, 1.5, '#2f6f4e'); tel.position.set(0, 1.15, 0); tel.rotation.z = 0.12; g.add(tel);
  const balde = cil(0.13, 0.1, 0.22, '#f0f0f0', 10); balde.position.set(0.9, 0.55, 0.45); g.add(balde);
  return sombra(g);
}
// Pasto seco: repinta o capim instanciado (k 0..1).
export function secarPasto(grama, k = 1, semente = 2) {
  const r = rng(semente), c = new THREE.Color(), secos = ['#c9b46a', '#b89c55', '#d6c47e', '#a8904c', '#bfa866'];
  for (let i = 0; i < grama.mesh.count; i++) { grama.mesh.getColorAt(i, c); c.lerp(new THREE.Color(secos[Math.floor(r() * secos.length)]), k); grama.mesh.setColorAt(i, c); }
  grama.mesh.instanceColor.needsUpdate = true;
}

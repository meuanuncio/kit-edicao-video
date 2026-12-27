// Exemplo mínimo: um boi no pasto, câmera em movimento e um título.
// Contrato do render.mjs: window.__duracao (segundos), window.__setT(t) e window.__pronto.
import { THREE, ceuELuz, chao, boi, arvore, rng, easeInOut, prog, lerp, pop } from '/motor/lib.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1080, 1920);
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 300);
ceuELuz(scene);
chao(scene);
const animal = boi();
scene.add(animal.g || animal.raiz || animal);
const r = rng(4);
for (let i = 0; i < 8; i++) { const a = arvore(r); a.position.set(-14 + i * 4, 0, -10 - r() * 6); scene.add(a); }

const titulo = document.createElement('div');
titulo.className = 'chip';
titulo.textContent = 'Seu título aqui';
titulo.style.cssText = 'position:absolute;left:50%;top:260px;transform-origin:center';
document.getElementById('paineis').appendChild(titulo);

window.__duracao = 4;
window.__setT = t => {
  const k = easeInOut(prog(t, 0, 4));
  camera.position.set(lerp(6, -4, k), lerp(3, 2, k), lerp(9, 7, k));
  camera.lookAt(0, 1, 0);
  titulo.style.transform = `translateX(-50%) scale(${pop(t, 0.5)})`;
  renderer.render(scene, camera);
};
document.fonts.ready.then(() => { window.__setT(0); window.__pronto = true; });

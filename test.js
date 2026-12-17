const assert = require('assert');
const L = require('./logic.js');
assert.equal(L.tipoCuerpo({ busto: 90, cintura: 66, cadera: 92 }), 'reloj de arena');
assert.equal(L.tipoCuerpo({ busto: 86, cintura: 70, cadera: 98 }), 'pera');
assert.equal(L.tipoCuerpo({ busto: 100, cintura: 75, cadera: 90 }), 'triangulo invertido');
assert.equal(L.tipoCuerpo({ busto: 90, cintura: 76, cadera: 92 }), 'rectangular');
assert.equal(L.tipoCuerpo({ busto: 95, cintura: 92, cadera: 96 }), 'ovalado');

const p = (id, tipo, color, corte = 'recto', clima = 'todo') => ({ id, tipo, color, corte, clima, ocasiones: ['casual'] });
const ropa = [p(1, 'arriba', 'blanco'), p(2, 'arriba', 'rojo'), p(3, 'abajo', 'negro'), p(4, 'abajo', 'verde'), p(5, 'abrigo', 'gris', 'recto', 'fresco'), p(6, 'zapatos', 'negro')];
const ctx = { ocasion: 'casual', clima: 'calor', cuerpo: 'pera', hoy: '2026-12-16' };
const r = L.sugerir(ropa, ctx, 3, () => 0);
assert.equal(r.length, 3);
assert(r.every(o => L.combinaColor(o.prendas)), 'no mezcla rojo con verde');
assert(r.every(o => !o.prendas.some(x => x.tipo === 'abrigo')), 'sin abrigo con calor');
assert(r[0].motivo.includes('Claro arriba'));
assert.equal(L.sugerir([], ctx).length, 0);
assert.equal(L.diasSin(1, { '2026-12-10': [1], '2026-12-20': [1] }, '2026-12-16'), 6);
assert.equal(L.maleta(ropa, 1, 'calor').filter(x => x.tipo === 'arriba').length, 1);

// cuadro rojo de 6x6 sobre fondo blanco de 10x10
const d = new Uint8ClampedArray(400).fill(255);
for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) d.set([200, 0, 0, 255], (y * 10 + x) * 4);
assert.deepEqual(L.quitarFondo(d, 10, 10), { x: 2, y: 2, w: 6, h: 6 });
assert.equal(d[3], 0);
assert.equal(L.quitarFondo(new Uint8ClampedArray(400).fill(255), 10, 10), null);
console.log('OK');
// fijar prendas, lavadora, lluvia, vetos y editor
const base = { ...ctx, ocasion: 'casual' };
assert(L.sugerir(ropa, { ...base, fijas: [2] }).every(o => o.prendas.some(x => x.id === 2)));
assert(L.sugerir(ropa, base).length && L.sugerir(ropa.map(x => ({ ...x, lavando: x.tipo === 'arriba' })), base).length === 0);
assert(L.sugerir(ropa.map(x => ({ ...x, delicada: x.id === 6 })), { ...base, plan: 'lluvia' }).every(o => !o.prendas.some(x => x.id === 6)));
const veto = L.clave(r[0].prendas);
assert(L.sugerir(ropa, { ...base, vetados: [veto] }).every(o => L.clave(o.prendas) !== veto));
const vest = p(9, 'vestido', 'negro');
assert.deepEqual(L.alternar([ropa[0], ropa[2], ropa[5]], vest).map(x => x.id), [6, 9]);
assert.deepEqual(L.alternar([vest], vest), []);
assert.deepEqual([[10, 10, 10], [250, 250, 250], [128, 128, 128], [190, 30, 40], [30, 45, 90], [120, 75, 45], [50, 130, 80], [240, 160, 180]].map(c => L.colorDe(...c)),
  ['negro', 'blanco', 'gris', 'rojo', 'azul', 'cafe', 'verde', 'rosado']);
const [camiseta, camisa, otra] = [91, 92, 93].map(id => p(id, 'arriba', 'blanco'));
const capas = L.alternar(L.alternar([ropa[2]], camiseta), camisa);
assert.deepEqual(capas.map(x => x.id), [ropa[2].id, 91, 92], 'camiseta debajo y camisa encima');
assert.deepEqual(L.alternar(capas, otra).map(x => x.id), [ropa[2].id, 91, 93], 'la tercera cambia la de encima');
assert.deepEqual(L.alternar(capas, vest).map(x => x.id), [vest.id], 'el vestido quita las capas');
console.log('OK funciones nuevas');
const m = { busto: 98, cintura: 72, cadera: 106 };
assert(L.ajuste('vestido', 'ajustado', .385, m) < L.ajuste('vestido', 'ajustado', .28, m), 'entalla la cintura');
assert(L.ajuste('vestido', 'ajustado', .49, m) > 1, 'abre en la cadera');
assert.equal(L.ajuste('vestido', 'ajustado', .8, m), L.ajuste('vestido', 'ajustado', .49, m), 'bajo la cadera cuelga');
assert.equal(L.ajuste('arriba', 'suelto', .385, m), 1);
assert(L.ajuste('abajo', 'ajustado', .375, m) < 1 && L.ajuste('abajo', 'ajustado', .95, m) >= .75);
console.log('OK ajuste');
const payaso = { ...p(20, 'vestido', 'estampado'), ocasiones: [] };
assert(L.sugerir([...ropa, payaso], base).every(o => !o.prendas.some(x => x.id === 20)), 'sin ocasion no se propone');
assert(L.maleta([payaso], 8, 'calor').length === 0);
assert(L.sugerir([...ropa, payaso], { ...base, fijas: [20] }).some(o => o.prendas.some(x => x.id === 20)), 'si ella la elige, si');
assert(!L.combinaColor([p(21, 'arriba', 'estampado'), p(22, 'abajo', 'estampado')]), 'no dos estampados');
console.log('OK disfraz y estampados');
const q = (id, tipo, ocasiones, comoda) => ({ ...p(id, tipo, 'negro'), ocasiones, comoda });
const ropero = [q(30, 'arriba', ['casual']), q(31, 'abajo', ['casual']), q(32, 'zapatos', ['casual'], false), q(33, 'zapatos', ['casual'], true), q(34, 'vestido', ['formal'])];
const hoyEs = ocasion => L.sugerir(ropero, { ...base, ocasion }, 3, () => 0);
assert(hoyEs('salir a caminar').every(o => o.prendas.some(x => x.id === 33) && !o.prendas.some(x => x.id === 32)), 'caminar: solo comodos');
assert(hoyEs('salida formal').every(o => o.prendas.some(x => x.id === 34)));
assert(hoyEs('cena familiar').length > 0 && hoyEs('salida con familia').length > 0);
assert(Object.keys(L.EVENTOS).every(e => Array.isArray(L.EVENTOS[e].usa)));
console.log('OK planes');
// feedback 1: rayas del recorte y tamano sobre el cuerpo
const lienzo = (w, h, rects) => { const d = new Uint8ClampedArray(w * h * 4); for (const [x0, y0, x1, y1] of rects) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d[(y * w + x) * 4 + 3] = 255; return d; };
const conRayas = lienzo(200, 200, [[0, 20, 3, 180], [197, 20, 200, 180], [70, 20, 130, 60], [70, 60, 92, 190], [108, 60, 130, 190]]);
const caja = L.limpiar(conRayas, 200, 200);
assert.deepEqual(caja, { x: 70, y: 20, w: 60, h: 170 }, 'las rayas no cuentan');
assert.equal(L.limpiar(lienzo(100, 50, [[5, 10, 40, 30], [60, 10, 95, 30]]), 100, 50).w, 90, 'un par se conserva');
assert.equal(L.medir(lienzo(60, 170, [[0, 0, 60, 40], [0, 40, 22, 170], [38, 40, 60, 170]]), 60, 170).tipo, 'abajo');
assert.equal(L.medir(lienzo(100, 120, [[0, 0, 100, 40], [18, 40, 82, 120]]), 100, 120).tipo, 'arriba');
assert.equal(L.medir(lienzo(100, 40, [[0, 5, 45, 35], [55, 5, 100, 35]]), 100, 40).tipo, 'zapatos');
const cuerpoM = { busto: 100, cintura: 82, cadera: 106 };
const tee = L.tallaje({ tipo: 'arriba', prop: 1.19, anchos: [1, 1, .7], escala: 1 }, cuerpoM, 155);
assert(tee.w > 44 && tee.w < 52, 'camiseta: ancho por el torso ' + tee.w);
assert(.165 * 155 + tee.h < .53 * 155, 'camiseta: termina en la cadera');
const jean = L.tallaje({ tipo: 'abajo', prop: 2.6, anchos: [.95, .9, .8], escala: 1 }, cuerpoM, 155);
assert(jean.w > 36 && jean.w < 44 && .39 * 155 + jean.h > .88 * 155, 'jeans: llega al tobillo');
console.log('OK tamanos');

{ // alinear: encuentra cuanto se corrio un dibujo
  const { alinear } = require('./logic.js');
  const w = 40, h = 40, dibujo = (ox, oy) => Uint8Array.from({ length: w * h }, (_, i) => {
    const x = i % w - ox, y = (i / w | 0) - oy; return (x * 37 + y * 91 + x * y * 13) & 255; });
  const m = alinear(dibujo(0, 0), dibujo(3, -2), w, h, { x: 10, y: 10, w: 20, h: 20 }, 6);
  assert.deepStrictEqual([m.dx, m.dy, m.error], [3, -2, 0]);
  console.log('OK alinear');
}

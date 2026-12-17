// Reglas puras de Percha (sin DOM): se prueban con `node test.js`.
const NEUTROS = ['negro', 'blanco', 'gris', 'beige', 'cafe', 'azul'];
const OSCUROS = ['negro', 'azul', 'cafe', 'gris'];

// Tipo de cuerpo a partir de medidas en cm (contorno).
function tipoCuerpo({ busto, cintura, cadera }) {
  if (cintura >= busto * 0.9 && cintura >= cadera * 0.9) return 'ovalado';
  if (cadera - busto >= 6) return 'pera';
  if (busto - cadera >= 6) return 'triangulo invertido';
  return cintura <= Math.min(busto, cadera) * 0.75 ? 'reloj de arena' : 'rectangular';
}

// Cuanto ensanchar o angostar una franja de la prenda a la altura `f` (0 = coronilla, 1 = pies)
// para que siga su contorno. Ajustado sigue todo, recto la mitad, suelto cae como en la foto.
function ajuste(tipo, corte, f, m) {
  const fuerza = { ajustado: 1, recto: 0.5, suelto: 0 }[corte] ?? 0.5;
  const puntos = [[.19, m.busto], [.28, m.busto], [.385, m.cintura], [.49, m.cadera], [.73, m.cadera * .8], [.95, m.cadera * .7]];
  // Arriba, abrigo y vestido no se cierran bajo la cadera: ahi la tela cuelga.
  const h = tipo === 'abajo' ? f : Math.min(f, .49);
  let j = puntos.findIndex(p => p[0] >= h);
  if (j < 0) j = puntos.length - 1;
  const [a, va] = puntos[Math.max(0, j - 1)], [b, vb] = puntos[j];
  const cuerpo = b === a ? vb : va + (vb - va) * Math.min(1, Math.max(0, (h - a) / (b - a)));
  const factor = cuerpo / (tipo === 'abajo' ? m.cadera : m.busto);
  return Math.min(1.3, Math.max(.75, 1 + (factor - 1) * fuerza));
}

// Convenciones comunes de asesoria de imagen, no leyes. Devuelve [puntos, motivo].
function favorece(o, cuerpo) {
  const arriba = o.find(p => p.tipo === 'arriba'), abajo = o.find(p => p.tipo === 'abajo'),
    vestido = o.find(p => p.tipo === 'vestido');
  const reglas = {
    'pera': [[arriba && !OSCUROS.includes(arriba.color) && abajo && OSCUROS.includes(abajo.color), 'Claro arriba y oscuro abajo para equilibrar la cadera'],
      [abajo?.corte === 'recto', 'Corte recto abajo, cae limpio sobre la cadera']],
    'triangulo invertido': [[arriba && OSCUROS.includes(arriba.color) && abajo && !OSCUROS.includes(abajo.color), 'Oscuro arriba y claro abajo para equilibrar los hombros'],
      [abajo?.corte === 'suelto', 'Volumen abajo para equilibrar los hombros']],
    'rectangular': [[(arriba || vestido)?.corte === 'ajustado', 'Ajustado para marcar la cintura'],
      [arriba?.corte === 'ajustado' && abajo?.corte === 'suelto', 'Ajustado arriba y amplio abajo crea curvas']],
    'reloj de arena': [[(vestido || arriba)?.corte === 'ajustado', 'Sigue la forma de tu cintura'],
      [abajo && abajo.corte !== 'suelto', 'Abajo sin exceso de volumen, respeta tus proporciones']],
    'ovalado': [[vestido && vestido.corte !== 'ajustado', 'Vestido que cae sin apretar la cintura'],
      [arriba?.corte === 'recto' && abajo?.corte === 'recto', 'Lineas rectas que alargan la figura']],
  };
  const ok = (reglas[cuerpo] || []).filter(r => r[0]);
  return [ok.length, ok[0]?.[1] || ''];
}

// Maximo un color vivo y maximo una prenda estampada por outfit.
const combinaColor = o => new Set(o.map(p => p.color).filter(c => !NEUTROS.includes(c))).size <= 1
  && o.filter(p => p.color === 'estampado').length <= 1;

function diasSin(id, dias, hoy) {
  const usos = Object.keys(dias).filter(f => f <= hoy && dias[f].includes(id)).sort();
  return usos.length ? Math.round((Date.parse(hoy) - Date.parse(usos.at(-1))) / 864e5) : 30;
}

const EXTRAS = ['zapatos', 'abrigo', 'bolso', 'cinturon', 'aretes', 'collar', 'accesorio'];
const PRINCIPALES = ['arriba', 'abajo', 'vestido'];
// Identifica una combinacion por sus piezas principales (para "no me gusta").
const clave = o => o.filter(p => PRINCIPALES.includes(p.tipo)).map(p => p.id).sort().join('+');

// Poner o quitar una prenda de un look: una por tipo, salvo arriba que admite dos capas
// (la primera va debajo, la segunda encima). Vestido y arriba/abajo se excluyen.
function alternar(look, p) {
  if (look.some(x => x.id === p.id)) return look.filter(x => x.id !== p.id);
  const encima = p.tipo === 'arriba' && look.filter(x => x.tipo === 'arriba')[1]; // una tercera cambia la de encima
  const choca = t => (t === p.tipo && t !== 'arriba') || (p.tipo === 'vestido' && (t === 'arriba' || t === 'abajo')) || (t === 'vestido' && (p.tipo === 'arriba' || p.tipo === 'abajo'));
  return [...look.filter(x => !choca(x.tipo) && x !== encima), p];
}

function colorDe(r, g, b) {
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, l = (max + min) / 2, d = max - min;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) h = max === r / 255 ? ((g - b) / 255 / d) % 6 : max === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4;
  h = (h * 60 + 360) % 360;
  if (l < 0.17) return 'negro';
  if (l > 0.82 && d < 0.12) return 'blanco';
  if (s < 0.14) return 'gris';
  if (h < 15 || h >= 345) return l > 0.65 ? 'rosado' : 'rojo';
  if (h < 45) return l < 0.4 ? 'cafe' : s < 0.5 && l > 0.55 ? 'beige' : 'naranja';
  if (h < 65) return s < 0.5 ? 'beige' : 'amarillo';
  if (h < 170) return 'verde';
  if (h < 200) return 'celeste';
  if (h < 255) return l > 0.6 ? 'celeste' : 'azul';
  return h < 290 ? 'morado' : 'rosado';
}

// Cada plan reutiliza las marcas de las prendas: no hay que volver a etiquetar nada.
const EVENTOS = {
  'casual': { usa: ['casual'] },
  'trabajo': { usa: ['trabajo'] },
  'salir': { usa: ['salir'] },
  'salir a caminar': { usa: ['casual'], caminar: true },
  'paseo con caminata': { usa: ['casual', 'salir'], caminar: true },
  'salida con familia': { usa: ['casual', 'salir'], comodo: true },
  'cena familiar': { usa: ['casual', 'salir'] },
  'salida formal': { usa: ['formal'] },
};

// ponytail: fuerza bruta arriba x abajo; con ~200 prendas sigue siendo instantaneo.
function sugerir(prendas, { ocasion, clima, cuerpo, dias = {}, hoy, fijas = [], plan = '', vetados = [] }, n = 3, azar = Math.random) {
  const evento = EVENTOS[ocasion] || { usa: [ocasion] };
  const comodidad = plan === 'comodo' || evento.comodo || evento.caminar;
  const elegidas = prendas.filter(p => fijas.includes(p.id));
  // Lo que ella elige entra siempre; lo demas respeta ocasion, clima, lavadora y lluvia.
  const sirve = prendas.filter(p => fijas.includes(p.id) || (p.ocasiones.some(x => evento.usa.includes(x)) && (p.clima === 'todo' || p.clima === clima)
    && !p.lavando && !(plan === 'lluvia' && p.delicada)));
  const de = t => { const f = elegidas.filter(p => p.tipo === t); if (f.length) return f;
    const lista = sirve.filter(p => p.tipo === t);
    // Para caminar, si tiene zapatos comodos solo se usan esos (nada de tacones).
    const comodos = lista.filter(p => p.comoda);
    return t === 'zapatos' && evento.caminar && comodos.length ? comodos : lista; };
  const bases = de('vestido').map(v => [v]);
  for (const a of de('arriba')) for (const b of de('abajo')) bases.push([a, b]);
  const nota = o => (comodidad ? o.filter(p => p.comoda).length * 60 : 0) + favorece(o, cuerpo)[0] * 40 + o.reduce((s, p) => s + diasSin(p.id, dias, hoy), 0) / o.length + azar() * 15;
  const obligadas = elegidas.filter(p => PRINCIPALES.includes(p.tipo));
  const orden = bases.filter(o => combinaColor(o) && !vetados.includes(clave(o)) && obligadas.every(f => o.includes(f))).map(o => [nota(o), o]).sort((a, b) => b[0] - a[0]).map(x => x[1]);

  const elegidos = [], vistas = new Set();
  for (const o of orden) if (elegidos.length < n && !o.some(p => vistas.has(p.id))) { elegidos.push(o); o.forEach(p => vistas.add(p.id)); }
  for (const o of orden) if (elegidos.length < n && !elegidos.includes(o)) elegidos.push(o);

  return elegidos.map(base => {
    const o = [...base];
    for (const t of EXTRAS) {
      const fija = elegidas.find(p => p.tipo === t);
      if (t === 'abrigo' && clima !== 'fresco' && !fija) continue;
      const extra = fija || de(t).filter(p => combinaColor([...o, p])).sort((a, b) => diasSin(b.id, dias, hoy) - diasSin(a.id, dias, hoy))[0];
      if (extra) o.push(extra);
    }
    return { prendas: o, motivo: favorece(o, cuerpo)[1] };
  });
}

function maleta(prendas, n, clima) {
  const cupo = { arriba: n, abajo: Math.ceil(n / 2), vestido: Math.floor(n / 4), zapatos: 2, abrigo: clima === 'fresco' ? 1 : 0, bolso: 1, cinturon: 1, aretes: 2, collar: 1, accesorio: 2 };
  return Object.entries(cupo).flatMap(([t, c]) => prendas
    .filter(p => p.tipo === t && p.ocasiones.length && (p.clima === 'todo' || p.clima === clima))
    .sort((a, b) => NEUTROS.includes(b.color) - NEUTROS.includes(a.color)).slice(0, c));
}

// Manchas opacas conectadas (indices de pixel), de mayor a menor.
function manchas(d, w, h) {
  const visto = new Uint8Array(w * h), lista = [];
  const opaco = i => d[i * 4 + 3] >= 20;
  for (let s = 0; s < w * h; s++) {
    if (visto[s] || !opaco(s)) continue;
    const m = [s], pila = [s]; visto[s] = 1;
    while (pila.length) {
      const i = pila.pop(), x = i % w;
      for (const j of [x > 0 && i - 1, x < w - 1 && i + 1, i >= w && i - w, i < w * (h - 1) && i + w]) {
        if (j !== false && !visto[j] && opaco(j)) { visto[j] = 1; m.push(j); pila.push(j); }
      }
    }
    lista.push(m);
  }
  return lista.sort((a, b) => b.length - a.length);
}

// Quita rayas y motas sueltas (restos de un recorte) y devuelve la caja de lo que queda.
// Se conservan las piezas grandes, asi un par de zapatos o de aretes sigue siendo un par.
function limpiar(d, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  const todas = manchas(d, w, h);
  for (const m of todas) {
    let a = w, b = -1, c = h, e = -1;
    for (const i of m) { const x = i % w, y = (i / w) | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); }
    const raya = Math.min(b - a, e - c) < Math.max(2, Math.min(w, h) * .025) && m !== todas[0];
    if (raya || m.length < todas[0].length * .08) { for (const i of m) d[i * 4 + 3] = 0; continue; }
    x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, c); y1 = Math.max(y1, e);
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Mide una prenda ya recortada: ancho del cuerpo de la tela a tres alturas y que parece ser.
function medir(d, w, h) {
  const tramos = f => {
    const y = Math.min(h - 1, Math.floor(h * f)), t = [];
    let largo = 0;
    for (let x = 0; x <= w; x++) {
      if (x < w && d[(y * w + x) * 4 + 3] >= 20) largo++;
      else if (largo) { t.push(largo); largo = 0; }
    }
    return t;
  };
  const anchos = [.2, .25, .7].map(f => Math.max(0, ...tramos(f)) / w || 1);
  const prop = h / w, centroVacio = f => d[(Math.floor(h * f) * w + (w >> 1)) * 4 + 3] < 20;
  const tipo = prop < .8 && manchas(d, w, h).length === 2 ? 'zapatos'
    : prop < .5 ? null
      : centroVacio(.75) && centroVacio(.9) ? 'abajo'
        : prop > 1.35 ? 'vestido' : 'arriba';
  return { anchos, tipo };
}

// Tamano de la prenda sobre el cuerpo, en cm. Se ajusta por la tela del torso o la cadera
// (no por la punta de las mangas) y el largo se acerca a donde cae de verdad.
function tallaje(p, m, H) {
  const [cadera, pecho, torso] = (p.anchos || [1, .7, .7]).map(a => Math.min(1, Math.max(.4, a)));
  const frente = c => c * .34;
  const w = {
    arriba: frente(m.busto) / torso, abrigo: frente(m.busto) * 1.15 / torso,
    vestido: frente(m.busto) * 1.08 / pecho, abajo: frente(m.cadera) * 1.06 / cadera, zapatos: H * .15,
  }[p.tipo];
  let alto = w * p.prop;
  const acercar = meta => Math.min(alto * 1.3, Math.max(alto * .72, meta));
  if ((p.tipo === 'arriba' || p.tipo === 'abrigo') && alto > H * .24 && alto < H * .5) alto = acercar(H * (p.tipo === 'abrigo' ? .37 : .32));
  if (p.tipo === 'abajo' && alto > H * .38) alto = acercar(H * .56);
  return { w: w * p.escala, h: alto * p.escala };
}

// Borra un fondo liso inundando desde los bordes. Modifica `d` (RGBA) y devuelve la caja
// de lo que quedo, o null si el resultado no es creible (se conserva la foto original).
function quitarFondo(d, w, h, tol = 38) {
  const borde = [];
  for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) borde.push(y * w, y * w + w - 1);
  const yaRecortada = borde.filter(i => d[i * 4 + 3] < 20).length > borde.length / 4;
  const fuera = new Uint8Array(w * h);
  if (!yaRecortada) {
    const med = [0, 1, 2].map(c => borde.map(i => d[i * 4 + c]).sort((a, b) => a - b)[borde.length >> 1]);
    const pila = [...borde];
    while (pila.length) {
      const i = pila.pop();
      if (fuera[i] || Math.hypot(d[i * 4] - med[0], d[i * 4 + 1] - med[1], d[i * 4 + 2] - med[2]) > tol) continue;
      fuera[i] = 1;
      const x = i % w;
      if (x > 0) pila.push(i - 1);
      if (x < w - 1) pila.push(i + 1);
      if (i >= w) pila.push(i - w);
      if (i < w * (h - 1)) pila.push(i + w);
    }
  }
  let quedan = 0;
  for (let i = 0; i < w * h; i++) if (!fuera[i] && d[i * 4 + 3] >= 20) quedan++;
  if (quedan < w * h * 0.05 || (!yaRecortada && quedan > w * h * 0.97)) return null;
  for (let i = 0; i < w * h; i++) if (fuera[i]) d[i * 4 + 3] = 0;
  return limpiar(d, w, h);
}

// Cuanto se corrio la cara: ia(i, j) se parece a base(i + dx, j + dy). Imagenes en grises, solo traslacion.
function alinear(ia, base, w, h, caja, max) {
  let mejor = { dx: 0, dy: 0, error: Infinity };
  for (let dy = -max; dy <= max; dy++) for (let dx = -max; dx <= max; dx++) {
    let suma = 0, n = 0;
    for (let j = Math.max(0, caja.y); j < Math.min(h, caja.y + caja.h); j++) for (let i = Math.max(0, caja.x); i < Math.min(w, caja.x + caja.w); i++) {
      const x = i + dx, y = j + dy;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      suma += Math.abs(ia[j * w + i] - base[y * w + x]); n++;
    }
    if (n && suma / n < mejor.error) mejor = { dx, dy, error: suma / n };
  }
  return mejor;
}

if (typeof module !== 'undefined') module.exports = { alinear, limpiar, medir, tallaje, EVENTOS, ajuste, clave, alternar, colorDe, tipoCuerpo, favorece, combinaColor, sugerir, maleta, quitarFondo, diasSin };

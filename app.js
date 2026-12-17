const TIPOS = [...PRINCIPALES, ...EXTRAS];
const NOMBRE = { cinturon: 'cinturón', cafe: 'café', comodo: 'día cómodo', lluvia: 'va a llover', '': 'normal' };
const PLANES = ['', 'comodo', 'lluvia'];
const COLORES = [...NEUTROS, 'rojo', 'rosado', 'naranja', 'amarillo', 'verde', 'celeste', 'morado', 'estampado'];
const CORTES = ['ajustado', 'recto', 'suelto'];
const CLIMAS = ['todo', 'calor', 'fresco'];
const OCASIONES = ['casual', 'trabajo', 'salir', 'formal'];
const PIEL = { clara: '#f1cdb0', media: '#d9a57e', morena: '#b07850', oscura: '#7a4f35' };
const PELO = { negro: '#231a18', castaño: '#5a3825', rubio: '#c99b55', rojizo: '#8e3b23' };

let prendas = [], dias = {}, perfil = null, pantalla = 'hoy', filtro = { ocasion: 'casual', clima: 'calor', plan: '' };
let looks = [], vetados = [], fijas = [], borrador = [], yo = null, real = null, llave = null;
const hoy = () => new Date().toLocaleDateString('sv');
const $ = s => document.querySelector(s);

// Crea elementos sin innerHTML: lo que viene de un respaldo nunca se interpreta como HTML.
function el(tag, attrs = {}, ...hijos) {
  const svg = ['svg', 'path', 'ellipse', 'image'].includes(tag);
  const n = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n[k] = v; else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...hijos.flat(Infinity).filter(h => h !== null && h !== false));
  return n;
}
const opciones = (lista, actual) => lista.map(v => el('option', { value: v, selected: v === actual }, NOMBRE[v] ?? v));
const foto = (p, extra = {}) => el('img', { src: p.foto, alt: `${p.tipo} ${p.color}`, ...extra });

// ---------- datos (IndexedDB, todo queda en el telefono) ----------
const pedir = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base;
const almacen = (nombre, modo = 'readonly') => base.transaction(nombre, modo).objectStore(nombre);
async function cargar() {
  const r = indexedDB.open('percha', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('prendas', { keyPath: 'id' }); r.result.createObjectStore('kv'); };
  base = await pedir(r);
  prendas = await pedir(almacen('prendas').getAll());
  perfil = await pedir(almacen('kv').get('perfil')) || null;
  dias = await pedir(almacen('kv').get('dias')) || {};
  looks = await pedir(almacen('kv').get('looks')) || [];
  vetados = await pedir(almacen('kv').get('vetados')) || [];
  yo = await pedir(almacen('kv').get('yo')) || null;
  real = await pedir(almacen('kv').get('real')) || null;
  llave = await pedir(almacen('kv').get('llave')) || null;
  for (const p of prendas.filter(p => !p.anchos)) {
    try {
      Object.assign(p, await remedir(p.foto));
      await pedir(almacen('prendas', 'readwrite').put(p));
    } catch { /* si una foto falla, se queda como estaba */ }
  }
}
const guardarKV = (k, v) => pedir(almacen('kv', 'readwrite').put(v, k)).catch(fallo);
const fallo = e => alert('No se pudo guardar: ' + (e?.message || e));

async function remedir(foto) {
  if (!foto.startsWith('data:image/png')) return { anchos: [1, 1, 1] };
  const img = new Image(); img.src = foto; await img.decode();
  const c = el('canvas', { width: img.width, height: img.height }), g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const datos = g.getImageData(0, 0, c.width, c.height), caja = limpiar(datos.data, c.width, c.height);
  if (!caja) return { anchos: [1, 1, 1] };
  g.putImageData(datos, 0, 0);
  const r = el('canvas', { width: caja.w, height: caja.h }), gr = r.getContext('2d');
  gr.drawImage(c, caja.x, caja.y, caja.w, caja.h, 0, 0, caja.w, caja.h);
  return { foto: r.toDataURL('image/png'), prop: caja.h / caja.w, anchos: medir(gr.getImageData(0, 0, caja.w, caja.h).data, caja.w, caja.h).anchos };
}

// ---------- avatar ----------
// Unidades en cm. Ancho visto de frente ≈ 0.34 del contorno.
function avatar(outfit = []) {
  const m = perfil || { estatura: 162, busto: 90, cintura: 72, cadera: 96, hombros: 38, piel: 'media', pelo: 'castaño' };
  const H = m.estatura, cx = 40, y = f => +(H * f).toFixed(1);
  const hom = m.hombros / 2, bus = m.busto * 0.17, cin = m.cintura * 0.17, cad = m.cadera * 0.17;
  const lado = s => { const x = v => cx + s * v; return [
    `C${x(3)} ${y(.155)} ${x(hom)} ${y(.155)} ${x(hom)} ${y(.19)}`,
    `C${x(hom)} ${y(.23)} ${x(bus)} ${y(.24)} ${x(bus)} ${y(.28)}`,
    `C${x(bus)} ${y(.32)} ${x(cin)} ${y(.34)} ${x(cin)} ${y(.385)}`,
    `C${x(cin)} ${y(.43)} ${x(cad)} ${y(.43)} ${x(cad)} ${y(.49)}`,
    `C${x(cad)} ${y(.58)} ${x(cad * .5)} ${y(.66)} ${x(cad * .48)} ${y(.73)}`,
    `C${x(cad * .62)} ${y(.8)} ${x(cad * .3)} ${y(.92)} ${x(cad * .28)} ${y(.96)}`,
    `L${x(cad * .34)} ${y(.99)} L${x(1)} ${y(.99)} L${x(1.5)} ${y(.75)} L${x(.4)} ${y(.53)}`]; };
  const cuerpo = `M${cx - 3} ${y(.12)} L${cx + 3} ${y(.12)} L${cx + 3} ${y(.155)} ${lado(1).join(' ')} L${cx} ${y(.52)} L${cx - .4} ${y(.53)} L${cx - 1.5} ${y(.75)} L${cx - 1} ${y(.99)} L${cx - cad * .34} ${y(.99)} L${cx - cad * .28} ${y(.96)} C${cx - cad * .3} ${y(.92)} ${cx - cad * .62} ${y(.8)} ${cx - cad * .48} ${y(.73)} C${cx - cad * .5} ${y(.66)} ${cx - cad} ${y(.58)} ${cx - cad} ${y(.49)} C${cx - cad} ${y(.43)} ${cx - cin} ${y(.43)} ${cx - cin} ${y(.385)} C${cx - cin} ${y(.34)} ${cx - bus} ${y(.32)} ${cx - bus} ${y(.28)} C${cx - bus} ${y(.24)} ${cx - hom} ${y(.23)} ${cx - hom} ${y(.19)} C${cx - hom} ${y(.155)} ${cx - 3} ${y(.155)} ${cx - 3} ${y(.155)} Z`;
  const brazo = s => el('path', { d: `M${cx + s * (hom - 1.5)} ${y(.2)} Q${cx + s * (hom + 4)} ${y(.34)} ${cx + s * (Math.max(cad, hom) + 3)} ${y(.52)}`, stroke: PIEL[m.piel], 'stroke-width': 5.5, 'stroke-linecap': 'round', fill: 'none' });
  // [ancho, borde superior]; el alto sale de la proporcion de la foto.
  const chico = { cinturon: [cin * 1.15, .372, cx], collar: [H * .075, .16, cx], aretes: [H * .11, .085, cx], bolso: [H * .14, .5, cx + Math.max(cad, hom) + 3] };
  const extras = outfit.filter(p => chico[p.tipo]).map(p => {
    const [ancho, alto, centro] = chico[p.tipo];
    // Tope de alto para que un accesorio alargado no tape la cara ni el cuerpo.
    const h = Math.min(ancho * p.prop, H * (p.tipo === 'bolso' ? .16 : .06)) * p.escala, w = h / p.prop;
    return el('image', { href: p.foto, x: centro - w / 2, y: y(alto) + (p.dy || 0), width: w, height: h });
  });
  // Borde superior de cada tipo, como fraccion de la estatura.
  const sitio = { vestido: .17, abajo: .39, arriba: .165, zapatos: .935, abrigo: .165 };
  const ropa = Object.keys(sitio).flatMap(t => outfit.filter(p => p.tipo === t)).flatMap(p => {
    let { w, h } = tallaje(p, m, H);
    const top = y(sitio[p.tipo]) + (p.dy || 0), tope = H + 2 - top;
    if (h > tope && p.tipo !== 'zapatos') h = tope;
    if (p.tipo === 'zapatos') return el('image', { href: p.foto, x: cx - w / 2, y: top, width: w, height: h, preserveAspectRatio: 'none' });
    // La prenda se corta en franjas y cada una toma el ancho de su cuerpo a esa altura.
    const N = 48;
    return Array.from({ length: N }, (_, i) => {
      const ancho = w * ajuste(p.tipo, p.corte, (top + (i + .5) * h / N) / H, m);
      const extra = i < N - 1 ? .15 : 0; // traslape para que no se vean rayas
      return el('svg', { x: cx - ancho / 2, y: top + i * h / N, width: ancho, height: h / N + extra, preserveAspectRatio: 'none',
        viewBox: `0 ${i * 100 / N} 100 ${100 / N + extra * 100 / h}` }, el('image', { href: p.foto, width: 100, height: 100, preserveAspectRatio: 'none' }));
    });
  });
  const marco = { viewBox: `0 -4 80 ${H + 9}`, role: 'img', 'aria-label': 'Avatar con el outfit' };
  // Su foto recortada va de la coronilla a los pies, asi que se escala a su estatura.
  if (yo) return el('svg', marco, el('image', { href: yo.foto, x: cx - H / yo.prop / 2, y: 0, width: H / yo.prop, height: H }), ropa, extras);
  return el('svg', marco,
    el('path', { d: `M${cx - 8} ${y(.19)} C${cx - 11} ${y(-.02)} ${cx + 11} ${y(-.02)} ${cx + 8} ${y(.19)} Z`, fill: PELO[m.pelo] }),
    brazo(-1), brazo(1), el('path', { d: cuerpo, fill: PIEL[m.piel] }),
    el('ellipse', { cx, cy: y(.072), rx: H * .037, ry: H * .058, fill: PIEL[m.piel] }),
    el('path', { d: `M${cx - 6.4} ${y(.06)} C${cx - 5} ${y(-.005)} ${cx + 5} ${y(-.005)} ${cx + 6.4} ${y(.06)} C${cx + 2} ${y(.028)} ${cx - 3} ${y(.035)} ${cx - 6.4} ${y(.06)} Z`, fill: PELO[m.pelo] }),
    ropa, extras);
}

// ---------- pantallas ----------
const editar = lista => { borrador = [...lista]; pantalla = 'editar'; pintar(); scrollTo(0, 0); };
const idsDe = lista => lista.map(p => p.id);
const porIds = ids => ids.map(id => prendas.find(p => p.id === id)).filter(Boolean); // respeta el orden de las capas
async function guardarLook(lista) {
  const ids = idsDe(lista), igual = l => [...l].sort().join();
  if (!looks.some(l => igual(l) === igual(ids))) { looks.unshift(ids); await guardarKV('looks', looks); }
}
// Con la IA activa no se pega la ropa encima de la foto: solo las prendas y la foto real.
const conIA = () => Boolean(real && llave);
const verOutfit = (lista, ...pie) => el('div', { class: 'outfit' },
  conIA() ? el('div', { class: 'mini' }, lista.map(p => foto(p)))
    : el('div', { class: 'vista' }, avatar(lista), el('div', { class: 'tira' }, lista.map(p => foto(p)))),
  lista.length > 0 && puesto(lista), ...pie);

function usar(lista) {
  const fecha = el('input', { type: 'date', value: hoy(), 'aria-label': 'Fecha' });
  return el('div', { class: 'fila' }, fecha, el('button', { class: 'si', onclick: async e => {
    if (!fecha.value) return;
    dias[fecha.value] = lista.map(p => p.id);
    await guardarKV('dias', dias);
    e.target.textContent = 'Guardado';
  } }, 'Me lo pongo'));
}

const PANTALLAS = {
  hoy() {
    const sel = (k, lista, texto) => el('label', {}, texto, el('select', { onchange: e => { filtro[k] = e.target.value; pintar(); } }, opciones(lista, filtro[k])));
    const res = sugerir(prendas, { ...filtro, cuerpo: perfil && tipoCuerpo(perfil), dias, hoy: hoy(), fijas, vetados });
    return [el('h1', {}, '¿Qué me pongo?'),
      el('div', { class: 'dos' }, sel('ocasion', Object.keys(EVENTOS), 'Plan'), sel('clima', CLIMAS.slice(1), 'Clima'), sel('plan', PLANES, 'Hoy es')),
      EVENTOS[filtro.ocasion].caminar && !prendas.some(p => p.tipo === 'zapatos' && p.comoda)
        && el('p', { class: 'nota' }, 'Para caminar, marca tus tenis como "Muy cómoda" y la app solo propone esos.'),
      fijas.length > 0 && el('div', { class: 'outfit' }, el('p', { class: 'nota' }, 'Combinando con lo que elegiste:'),
        el('div', { class: 'mini' }, porIds(fijas).map(p => foto(p))), el('button', { onclick: () => { fijas = []; pintar(); } }, 'Quitar')),
      !perfil && el('p', { class: 'nota' }, 'Pon tus medidas en la pestaña Cuerpo para que el avatar se parezca a ti.'),
      res.length ? el('button', { onclick: () => pintar() }, 'Dame otras ideas')
        : el('p', { class: 'nota' }, 'No hay combinaciones. Agrega en Clóset un vestido, o algo de arriba y algo de abajo, para esta ocasión y clima.'),
      el('button', { onclick: () => editar([]) }, 'Armar el mío'),
      res.map(o => verOutfit(o.prendas, o.motivo && el('p', { class: 'nota' }, o.motivo), usar(o.prendas),
        el('div', { class: 'fila' }, el('button', { onclick: () => editar(o.prendas) }, 'Cambiar'),
          el('button', { onclick: async e => { await guardarLook(o.prendas); e.target.textContent = 'Guardado'; } }, 'Me gusta'),
          el('button', { onclick: async () => { vetados.push(clave(o.prendas)); await guardarKV('vetados', vetados); pintar(); } }, 'No me gusta'))))];
  },
  editar() {
    return [el('h1', {}, 'Mi look'),
      verOutfit(borrador, borrador.length > 0 && usar(borrador)),
      el('div', { class: 'fila' }, el('button', { onclick: async e => { if (borrador.length) { await guardarLook(borrador); e.target.textContent = 'Guardado'; } } }, 'Guardar look'),
        el('button', { onclick: () => { pantalla = 'hoy'; pintar(); } }, 'Volver')),
      el('p', { class: 'nota' }, 'Toca una prenda para ponerla o quitarla. Para ponerte dos de arriba, toca primero la de abajo y después la de encima.'),
      TIPOS.map(t => {
        const lista = prendas.filter(p => p.tipo === t);
        return lista.length && [el('h2', {}, NOMBRE[t] ?? t),
          el('div', { class: 'cuadros' }, lista.map(p => el('button', { 'aria-pressed': String(borrador.some(x => x.id === p.id)),
            onclick: () => { const y = scrollY; borrador = alternar(borrador, p); pintar(); scrollTo(0, y); } }, foto(p))))];
      })];
  },
  closet() {
    const subir = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => agregar([...e.target.files]) });
    return [el('h1', {}, 'Mi clóset'),
      el('label', { class: 'btn si' }, 'Agregar fotos', subir),
      el('p', { class: 'nota' }, 'Para que el fondo salga bien: prenda extendida, sobre una superficie lisa de otro color y con buena luz.'),
      TIPOS.map(t => {
        const lista = prendas.filter(p => p.tipo === t);
        return lista.length && [el('h2', {}, `${NOMBRE[t] ?? t} (${lista.length})`),
          el('div', { class: 'cuadros' }, lista.map(p => el('button', { class: p.lavando && 'lavando', onclick: () => ficha(p) }, foto(p))))];
      }).filter(Boolean),
      el('h2', {}, 'Respaldo'),
      el('p', { class: 'nota' }, 'Las fotos viven solo en este teléfono. Guarda un respaldo de vez en cuando.'),
      el('div', { class: 'fila' }, el('button', { onclick: exportar }, 'Guardar respaldo'),
        el('label', { class: 'btn' }, 'Restaurar', el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => importar(e.target.files[0]) })))];
  },
  cuerpo() {
    const m = perfil || {};
    const num = (k, texto, min, max) => el('label', {}, texto, el('input', { name: k, type: 'number', inputmode: 'decimal', min, max, step: '0.5', value: m[k], required: true }));
    const sel = (k, obj, texto) => el('label', {}, texto, el('select', { name: k }, opciones(Object.keys(obj), m[k])));
    return [el('h1', {}, 'Mi cuerpo'),
      el('p', { class: 'nota' }, 'En centímetros, con cinta métrica. Hombros es el ancho en línea recta de un hombro al otro.'),
      el('form', { onsubmit: async e => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        for (const k of ['estatura', 'busto', 'cintura', 'cadera', 'hombros']) f[k] = +f[k];
        perfil = f; await guardarKV('perfil', perfil); pintar();
      } },
        el('div', { class: 'dos' }, num('estatura', 'Estatura', 130, 200), num('hombros', 'Hombros (ancho)', 28, 60),
          num('busto', 'Busto', 60, 160), num('cintura', 'Cintura', 45, 160), num('cadera', 'Cadera', 60, 170),
          sel('piel', PIEL, 'Piel'), sel('pelo', PELO, 'Cabello')),
        el('button', { class: 'si' }, 'Guardar medidas')),
      perfil && el('p', { class: 'nota' }, `Tipo de cuerpo estimado: ${tipoCuerpo(perfil)}. Los consejos son una guía, no una regla.`),
      !conIA() && [el('h2', {}, 'Mi foto'),
      el('p', { class: 'nota' }, 'De frente, de pies a cabeza, brazos un poco separados y ropa pegada. Para que salga sin fondo: en Fotos, mantén el dedo sobre tu figura, toca Compartir, Guardar imagen, y sube esa.'),
      el('div', { class: 'fila' }, el('label', { class: 'btn si' }, yo ? 'Cambiar foto' : 'Subir mi foto',
          el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => ponerFoto(e.target.files[0]) })),
        yo && el('button', { onclick: async () => { yo = null; await guardarKV('yo', yo); pintar(); } }, 'Volver a la silueta')),
      el('div', { class: 'vista' }, avatar())],
      seccionPuesto()];
  },
  agenda() {
    const fechas = Object.keys(dias).sort().reverse();
    const olvidadas = fechas.length ? prendas.filter(p => diasSin(p.id, dias, hoy()) >= 30).slice(0, 12) : [];
    return [el('h1', {}, 'Mis looks'),
      !looks.length && el('p', { class: 'nota' }, 'Toca "Me gusta" en un outfit para guardarlo aquí.'),
      looks.map((ids, i) => verOutfit(porIds(ids), el('div', { class: 'fila' }, el('button', { onclick: () => editar(porIds(ids)) }, 'Cambiar'),
        el('button', { onclick: async () => { looks.splice(i, 1); await guardarKV('looks', looks); pintar(); } }, 'Quitar')))),
      olvidadas.length > 0 && [el('h2', {}, 'Hace rato no usas'), el('p', { class: 'nota' }, 'Toca una para armar outfits con ella.'),
        el('div', { class: 'cuadros' }, olvidadas.map(p => el('button', { onclick: () => { fijas = [p.id]; pantalla = 'hoy'; pintar(); scrollTo(0, 0); } }, foto(p))))],
      el('h2', {}, 'Calendario'),
      !fechas.length && el('p', { class: 'nota' }, 'Aquí salen los outfits que marques con "Me lo pongo".'),
      fechas.map(f => el('div', { class: 'outfit' },
        el('h2', {}, new Date(f + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })),
        el('div', { class: 'mini' }, prendas.filter(p => dias[f].includes(p.id)).map(p => foto(p))),
        el('button', { onclick: async () => { delete dias[f]; await guardarKV('dias', dias); pintar(); } }, 'Quitar')))];
  },
  viaje() {
    const n = el('input', { type: 'number', inputmode: 'numeric', min: 1, max: 30, value: 4 });
    const c = el('select', {}, opciones(CLIMAS.slice(1), 'calor'));
    const out = el('div');
    return [el('h1', {}, 'Maleta'), el('div', { class: 'dos' }, el('label', {}, 'Días', n), el('label', {}, 'Clima', c)),
      el('button', { class: 'si', onclick: () => {
        const dur = Math.min(30, Math.max(1, +n.value || 1)), lista = maleta(prendas, dur, c.value);
        out.replaceChildren(el('p', { class: 'nota' }, `Además: ${dur + 1} mudas de ropa interior y medias, pijama y vestido de baño si hace falta.`),
          el('div', { class: 'cuadros' }, lista.map(p => el('button', {}, foto(p)))));
      } }, 'Armar lista'), out];
  },
};

function pintar() {
  $('main').replaceChildren(...PANTALLAS[pantalla]().flat(Infinity).filter(Boolean));
  $('nav').replaceChildren(...[['hoy', 'Hoy'], ['closet', 'Clóset'], ['cuerpo', 'Cuerpo'], ['agenda', 'Looks'], ['viaje', 'Maleta']]
    .map(([k, t]) => el('button', { 'aria-current': k === pantalla && 'page', onclick: () => { pantalla = k; pintar(); scrollTo(0, 0); } }, t)));
}

// ---------- alta y edicion de prendas ----------
async function ponerFoto(archivo) {
  try {
    const { foto, prop } = procesar(await leerImagen(archivo, 900), true);
    yo = { foto, prop }; await guardarKV('yo', yo); pintar();
  } catch { alert('No pude abrir esa foto.'); }
}
async function leerImagen(archivo, max = 600) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function procesar(origen, fondo) {
  const { width: w, height: h } = origen;
  const c = el('canvas', { width: w, height: h }), g = c.getContext('2d');
  g.drawImage(origen, 0, 0);
  const datos = g.getImageData(0, 0, w, h);
  const caja = fondo && quitarFondo(datos.data, w, h);
  // Color tipico: la mediana de lo que quedo (o del centro si no se quito el fondo).
  const rgb = [[], [], []];
  for (let i = 0; i < w * h; i += 7) {
    const x = i % w, y = (i / w) | 0;
    if (caja ? datos.data[i * 4 + 3] < 200 : x < w * .3 || x > w * .7 || y < h * .3 || y > h * .7) continue;
    for (let k = 0; k < 3; k++) rgb[k].push(datos.data[i * 4 + k]);
  }
  const color = colorDe(...rgb.map(a => a.sort((p, q) => p - q)[a.length >> 1] || 0));
  if (!caja) return { foto: origen.toDataURL('image/jpeg', 0.85), prop: h / w, color, anchos: [1, 1, 1] };
  g.putImageData(datos, 0, 0);
  const r = el('canvas', { width: caja.w, height: caja.h });
  r.getContext('2d').drawImage(c, caja.x, caja.y, caja.w, caja.h, 0, 0, caja.w, caja.h);
  return { foto: r.toDataURL('image/png'), prop: caja.h / caja.w, color, ...medir(r.getContext('2d').getImageData(0, 0, caja.w, caja.h).data, caja.w, caja.h) };
}

// Abre la ficha y se resuelve al cerrarla. `origen` solo existe en fotos nuevas.
function ficha(p, origen) {
  const f = $('#ficha'), d = $('dialog');
  const nueva = !!origen;
  const v = { tipo: 'arriba', color: 'negro', corte: 'recto', clima: 'todo', ocasiones: ['casual'], escala: 1, ...p };
  f.elements.tipo.replaceChildren(...opciones(TIPOS, v.tipo));
  f.elements.color.replaceChildren(...opciones(COLORES, v.color));
  f.elements.corte.replaceChildren(...opciones(CORTES, v.corte));
  f.elements.clima.replaceChildren(...opciones(CLIMAS, v.clima));
  $('#ocasiones').replaceChildren(...OCASIONES.map(o => el('label', {}, el('input', { type: 'checkbox', name: 'ocasion', value: o, checked: v.ocasiones.includes(o) }), o)));
  f.elements.escala.value = v.escala;
  f.elements.dy.value = v.dy || 0;
  for (const k of ['lavando', 'delicada', 'comoda']) f.elements[k].checked = !!v[k];
  f.elements.precio.value = v.precio || '';
  const usos = Object.keys(dias).filter(d => d <= hoy() && dias[d].includes(v.id)).length;
  $('#usos').textContent = nueva ? '' : `Usada ${usos} veces` + (v.precio && usos ? `, ₡${Math.round(v.precio / usos)} por uso` : '');
  $('#combinar').hidden = nueva;
  f.elements.fondo.checked = true;
  f.elements.fondo.closest('label').hidden = !nueva;
  $('#borrar').hidden = nueva;
  let img = v;
  // En fotos nuevas el color se propone solo; ella lo puede cambiar.
  let tocado = !nueva;
  f.elements.color.onchange = () => { tocado = true; };
  let tipoTocado = !nueva;
  f.elements.tipo.onchange = () => { tipoTocado = true; };
  const ver = () => {
    if (nueva) img = procesar(origen, f.elements.fondo.checked);
    if (nueva && !tocado) f.elements.color.value = img.color;
    if (nueva && !tipoTocado && img.tipo) f.elements.tipo.value = img.tipo;
    $('#previa').replaceChildren(el('img', { src: img.foto, alt: 'Vista previa' }));
  };
  f.elements.fondo.onchange = ver;
  ver();
  d.returnValue = 'cancelar';
  d.showModal();
  return new Promise(ok => d.onclose = async () => {
    try {
      if (d.returnValue === 'guardar' || d.returnValue === 'combinar') {
        const n = { id: v.id || crypto.randomUUID(), foto: img.foto, prop: img.prop, anchos: img.anchos, escala: +f.elements.escala.value,
          ocasiones: new FormData(f).getAll('ocasion') };
        for (const k of ['tipo', 'color', 'corte', 'clima']) n[k] = f.elements[k].value;
        for (const k of ['lavando', 'delicada', 'comoda']) n[k] = f.elements[k].checked;
        n.precio = +f.elements.precio.value || 0;
        n.dy = +f.elements.dy.value;
        await pedir(almacen('prendas', 'readwrite').put(n));
        prendas = [...prendas.filter(x => x.id !== n.id), n];
        if (d.returnValue === 'combinar') { fijas = [n.id]; pantalla = 'hoy'; }
      } else if (d.returnValue === 'borrar' && confirm('¿Borrar esta prenda?')) {
        await pedir(almacen('prendas', 'readwrite').delete(v.id));
        prendas = prendas.filter(x => x.id !== v.id);
      }
    } catch (e) { fallo(e); }
    pintar(); ok(d.returnValue);
  });
}

async function agregar(archivos) {
  for (const a of archivos) {
    let origen;
    try { origen = await leerImagen(a); } catch { alert('No pude abrir una de las fotos.'); continue; }
    if (await ficha({}, origen) === 'cancelar') break;
  }
}

// ---------- verme puesto (IA) ----------
// La IA cambia solo la ropa sobre su foto; la cara original se pega encima.
const IA = { url: 'https://gen.pollinations.ai/v1/images/edits', modelo: 'google/gemini-3.1-flash-lite-image' };
const EN_INGLES = { arriba: 'top', abajo: 'bottoms', vestido: 'dress', abrigo: 'jacket or coat worn on top', zapatos: 'shoes',
  bolso: 'handbag', cinturon: 'belt', aretes: 'earrings', collar: 'necklace', accesorio: 'accessory' };
const enCurso = new Map();

async function abrir(src) { const img = new Image(); img.src = src; await img.decode(); return img; }
function lienzo(w, h) { const c = el('canvas', { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })]; }

async function comoJpeg(src, max) {
  const img = await abrir(src), k = Math.min(1, max / Math.max(img.width, img.height));
  const [c, g] = lienzo(Math.round(img.width * k), Math.round(img.height * k));
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .85);
}

// El pedido pesa menos de 1 MB: asi Pollinations no guarda las fotos en un enlace.
async function armarPedido(lista, seed) {
  const encima = capa(lista);
  const prompt = 'Edit image 1, a photo of me. Change only my clothes: dress me in '
    + lista.map((p, i) => p === encima ? `over that top, as a second visible layer, the top from image ${i + 2} (open and unbuttoned if it has front buttons)`
      : `the ${EN_INGLES[p.tipo]} from image ${i + 2}`).join(', ')
    + '. Keep the real color, fabric, pattern and cut of each item, without hangers or clips. Everything else must stay exactly as in image 1: '
    + 'framing, pose, head position and size, face, hair, body shape, hands, feet, background and lighting. Do not slim or beautify me. Do not zoom, crop or move me.';
  for (const max of [768, 560, 400]) {
    const image = [real.foto, ...await Promise.all(lista.map(p => comoJpeg(p.foto, max)))].map(image_url => ({ image_url }));
    const body = JSON.stringify({ model: IA.modelo, prompt, image, size: '768x1024', response_format: 'b64_json', seed });
    if (body.length < 1e6) return body;
  }
  throw new Error('Son demasiadas prendas juntas. Quita alguna.');
}

async function pegarCara(src) {
  const ia = await abrir(src), mia = await abrir(real.foto);
  const [c, g] = lienzo(ia.width, ia.height);
  g.drawImage(ia, 0, 0);
  const W = c.width, H = c.height, { x, y, r } = real.ovalo;
  // Cuanto movio la IA la cabeza, buscado en pequeño y en grises.
  const w = 216, h = Math.round(w * H / W);
  const gris = img => {
    const [, k] = lienzo(w, h); k.drawImage(img, 0, 0, w, h);
    const d = k.getImageData(0, 0, w, h).data;
    return Uint8Array.from({ length: w * h }, (_, i) => (d[i * 4] + d[i * 4 + 1] * 2 + d[i * 4 + 2]) >> 2);
  };
  const rx = r * w, ry = rx * 1.35;
  const caja = { x: Math.round(x * w - rx * 1.3), y: Math.round(y * h - ry * 1.3), w: Math.round(rx * 2.6), h: Math.round(ry * 2.6) };
  const m = alinear(gris(ia), gris(mia), w, h, caja, 8);
  // ponytail: solo corrige desplazamiento; si la IA cambia el zoom, cae aqui y se rehace.
  if (m.error > 16) return { foto: src, ok: false };
  const dx = m.dx * W / w, dy = m.dy * H / h;
  const [parche, k] = lienzo(W, H);
  k.drawImage(mia, -dx, -dy, W, H);
  k.globalCompositeOperation = 'destination-in';
  k.translate(x * W - dx, y * H - dy);
  k.scale(1, 1.35);
  const borde = k.createRadialGradient(0, 0, r * W * .8, 0, 0, r * W * 1.15);
  borde.addColorStop(0, '#000'); borde.addColorStop(1, '#0000');
  k.fillStyle = borde; k.fillRect(-2 * W, -2 * H, 4 * W, 4 * H);
  g.drawImage(parche, 0, 0);
  return { foto: c.toDataURL('image/jpeg', .92), ok: true };
}

// El orden solo importa cuando hay dos de arriba, asi las fotos ya creadas siguen sirviendo.
const capa = lista => lista.filter(p => p.tipo === 'arriba')[1];
const clavePuesto = lista => `puesto:${real.v}:${idsDe(lista).sort().join()}${capa(lista) ? ':' + capa(lista).id : ''}`;
function crear(lista, clv, seed) {
  if (!enCurso.has(clv)) enCurso.set(clv, (async () => {
    const r = await fetch(IA.url, { method: 'POST', headers: { Authorization: 'Bearer ' + llave, 'Content-Type': 'application/json' }, body: await armarPedido(lista, seed) })
      .catch(e => { throw e instanceof TypeError ? new Error('No se pudo conectar. Revisa el internet.') : e; });
    if (r.status === 401) throw new Error('La llave no sirve o ya venció.');
    if (r.status === 402 || r.status === 403) throw new Error('Se acabó el saldo o el tope de la llave.');
    if (!r.ok) throw new Error('No se pudo crear la foto (error ' + r.status + ').');
    const res = await pegarCara('data:image/png;base64,' + (await r.json()).data[0].b64_json);
    if (res.ok) await guardarKV(clv, res.foto);
    return res;
  })().finally(() => enCurso.delete(clv)));
  return enCurso.get(clv);
}

function puesto(lista) {
  const caja = el('div', { class: 'puesto' });
  const poner = (...cosas) => caja.replaceChildren(...cosas.filter(Boolean));
  const generar = seed => {
    if (!real || !llave) { pantalla = 'cuerpo'; pintar(); return alert('Primero sube tu foto y pega la llave, en "Verme puesto".'); }
    mostrar(crear(lista, clavePuesto(lista), seed));
  };
  const rehacer = () => el('button', { onclick: () => generar(Math.floor(Math.random() * 1e9)) }, 'Rehacer');
  const verFoto = (src, ok) => poner(el('img', { src, alt: 'Tú con este outfit' }),
    !ok && el('p', { class: 'nota' }, 'La IA movió la foto y no pude poner tu cara real. Toca Rehacer.'), rehacer());
  const mostrar = async promesa => {
    poner(el('p', { class: 'nota' }, 'Creando tu foto. Tarda cerca de un minuto, no cierres la app.'));
    try { const r = await promesa; verFoto(r.foto, r.ok); }
    catch (e) { poner(el('p', { class: 'nota' }, e.message), el('button', { onclick: () => generar() }, 'Intentar otra vez')); }
  };
  poner(el('button', { class: 'si', onclick: () => generar() }, 'Vérmelo puesto'));
  if (real) {
    const clv = clavePuesto(lista);
    if (enCurso.has(clv)) mostrar(enCurso.get(clv));
    else pedir(almacen('kv').get(clv)).then(f => f && verFoto(f, true));
  }
  return caja;
}

async function ponerReal(archivo) {
  try {
    const origen = await leerImagen(archivo, 1600);
    const [c, g] = lienzo(768, 1024);
    g.fillStyle = '#d6d3cc'; g.fillRect(0, 0, 768, 1024);
    const k = Math.min(768 / origen.width, 1024 / origen.height), w = origen.width * k, h = origen.height * k;
    g.drawImage(origen, (768 - w) / 2, (1024 - h) / 2, w, h);
    real = { foto: c.toDataURL('image/jpeg', .85), ovalo: { x: .5, y: .12, r: .055 }, v: Date.now() };
    await pedir(almacen('kv', 'readwrite').delete(IDBKeyRange.bound('puesto:', 'puesto:￿')));
    await guardarKV('real', real); pintar();
  } catch { alert('No pude abrir esa foto.'); }
}

function marcarCara() {
  const o = real.ovalo;
  const ovalo = el('ellipse', { fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-dasharray': '10 6' });
  const mover = () => Object.entries({ cx: o.x * 768, cy: o.y * 1024, rx: o.r * 768, ry: o.r * 768 * 1.35 }).forEach(([k, v]) => ovalo.setAttribute(k, v));
  const guardar = () => guardarKV('real', real);
  const svg = el('svg', { viewBox: '0 0 768 1024', class: 'marcar', onclick: e => {
    const b = svg.getBoundingClientRect();
    o.x = (e.clientX - b.left) / b.width; o.y = (e.clientY - b.top) / b.height;
    mover(); guardar();
  } }, el('image', { href: real.foto, width: 768, height: 1024 }), ovalo);
  mover();
  return [el('p', { class: 'nota' }, 'Toca el centro de tu nariz y ajusta el óvalo hasta cubrir solo la cara, de la frente al mentón.'), svg,
    el('label', {}, 'Tamaño del óvalo', el('input', { type: 'range', min: .02, max: .2, step: .002, value: o.r,
      oninput: e => { o.r = +e.target.value; mover(); }, onchange: guardar }))];
}

function seccionPuesto() {
  const campo = el('input', { type: 'password', autocomplete: 'off', placeholder: 'sk_...' });
  const cambiarLlave = async v => { llave = v; await guardarKV('llave', v); pintar(); };
  return [el('h2', {}, 'Verme puesto (con IA)'),
    el('p', { class: 'nota' }, 'Sube una foto tuya de cuerpo entero, de frente, contra una pared lisa, con ropa pegada y corta.'),
    el('div', { class: 'fila' }, el('label', { class: 'btn si' }, real ? 'Cambiar foto' : 'Subir foto',
      el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => ponerReal(e.target.files[0]) }))),
    real && marcarCara(),
    llave ? el('div', { class: 'fila' }, el('p', { class: 'nota' }, 'Llave guardada en este teléfono.'), el('button', { onclick: () => cambiarLlave(null) }, 'Quitar llave'))
      : el('form', { onsubmit: e => { e.preventDefault(); const v = campo.value.trim(); v.startsWith('sk_') ? cambiarLlave(v) : alert('La llave empieza con sk_'); } },
        el('label', {}, 'Llave de Pollinations', campo), el('button', {}, 'Guardar llave'))];
}

// ---------- respaldo ----------
async function exportar() {
  const archivo = new File([JSON.stringify({ app: 'percha', prendas, perfil, dias, looks, vetados, yo, real })], `percha-respaldo-${hoy()}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [archivo] })) return navigator.share({ files: [archivo] }).catch(() => {});
  el('a', { href: URL.createObjectURL(archivo), download: archivo.name }).click();
}
async function importar(archivo) {
  try {
    const r = JSON.parse(await archivo.text());
    const valida = p => p.id && TIPOS.includes(p.tipo) && /^data:image\/(png|jpeg);base64,/.test(p.foto) && Array.isArray(p.ocasiones) && p.prop > 0 && p.escala > 0;
    if (r.app !== 'percha' || !Array.isArray(r.prendas) || !r.prendas.every(valida)) throw new Error('el archivo no es un respaldo de Percha');
    // Solo agrega y actualiza: nunca borra lo que ya esta en el telefono.
    for (const p of r.prendas) await pedir(almacen('prendas', 'readwrite').put(p));
    if (r.perfil) await guardarKV('perfil', r.perfil);
    if (r.yo && /^data:image\/(png|jpeg);base64,/.test(r.yo.foto) && r.yo.prop > 0) await guardarKV('yo', r.yo);
    if (r.real && /^data:image\/jpeg;base64,/.test(r.real.foto) && ['x', 'y', 'r'].every(k => Number.isFinite(r.real.ovalo?.[k]))) await guardarKV('real', r.real);
    await guardarKV('dias', { ...r.dias, ...dias });
    await guardarKV('looks', [...new Map([...looks, ...(r.looks || [])].map(l => [l.join(), l])).values()]);
    await guardarKV('vetados', [...new Set([...vetados, ...(r.vetados || [])])]);
    await cargar(); pintar(); alert('Respaldo restaurado.');
  } catch (e) { alert('No se pudo restaurar: ' + e.message); }
}

cargar().then(pintar, fallo);
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');

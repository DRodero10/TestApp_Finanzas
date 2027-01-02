'use strict';

/* =====================================================================
   Datos
   Todo se guarda en un único JSON. Las cantidades van en céntimos (enteros)
   para que las sumas no arrastren errores de decimales.
   ===================================================================== */

// Sube SCHEMA y añade un paso en migrate() cada vez que cambie la forma de los datos.
const SCHEMA = 9;
const APP_VERSION = '3.7';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Colores planos sobre los que se escribe en tinta oscura (gráficos e iconos). Cada categoría tiene el suyo fijo,
// aunque se reordenen o añadan otras.
const GRAY = '#C9C6D6', GREEN = '#7ADBA6', LILAC = '#C3B5FF';
const CAT_COLORS = {
  super: '#5FD08F', comida: '#FF9B73', alquiler: '#7FA8FF', piso: '#FFC64A', transporte: '#4FD0CF', coche: '#8CCBFA',
  seguro: '#BDA2FF', ocio: '#FF9ACB', ropa: '#BFD95B', suscrip: '#A9B4FF', salud: '#FF8C95',
};
// Color de cada pestaña (--accent en style.css); se usa para la barra del navegador.
const TAB_COLORS = { mes: '#3446D8', anio: '#7435C4', coche: '#0B7A5B', ahorros: '#B84A00', ajustes: '#3F4D68' };
const C_IN = '#3446D8';   // serie "Ingresos" en el gráfico anual
const C_OUT = '#F0762B';  // serie "Gastos" en el gráfico anual

/* --------- Iconos ---------
   Trazos propios en 24×24 (grosor 1.8, ver .i en style.css). Las categorías se buscan por su id; es solo
   presentación: no se guardan en los datos. */
const ICONS = {
  // categorías
  super: 'M3 4h2l2.3 11h10.2L20 7.5H6M9 19.5h.01M17 19.5h.01',
  comida: 'M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17.5 21V3c-2.2 1.3-3.3 4-3.3 7.5V14h3.3',
  alquiler: 'M4 11.5 12 4.5l8 7M6 10v10h12V10M10 20v-5h4v5',
  piso: 'M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  transporte: 'M6 4h12a1.5 1.5 0 0 1 1.5 1.5V17h-15V5.5A1.5 1.5 0 0 1 6 4zM4.5 11.5h15M7.5 17v2.5M16.5 17v2.5M8 14.3h.01M16 14.3h.01',
  coche: 'M4 17v-4.5l2-5A2 2 0 0 1 7.900 6h8.200A2 2 0 0 1 18 7.500l2 5V17H4zM4 12.500h16M6.500 17v2.500M17.500 17v2.500M7.500 14.800h.01M16.500 14.800h.01',
  seguro: 'M12 3 5 6v5c0 4.6 2.9 8.3 7 10 4.1-1.7 7-5.4 7-10V6zM9 12l2 2 4-4',
  ocio: 'M4 7h16v3.500a1.5 1.5 0 0 0 0 3V17H4v-3.500a1.5 1.5 0 0 0 0-3zM14.500 7v2M14.500 11v2M14.500 15v2',
  ropa: 'M9 4 4 6.500 5.500 11 7.500 10.500V20h9v-9.500l2 .5L20 6.500 15 4c-.4 1.4-1.6 2.200-3 2.200S9.400 5.400 9 4z',
  suscrip: 'M4 6.500h16V18H4zM8 21h8M10.500 9.500l4 2.800-4 2.800z',
  salud: 'M12 20s-7.500-4.500-7.500-10.200A4.200 4.200 0 0 1 12 7.200a4.200 4.200 0 0 1 7.500 2.600C19.500 15.500 12 20 12 20zM7.500 12h2.500l1.500-2.500 2 4.500 1.300-2h1.700',
  otros: 'M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10',
  nomina: 'M4 8h16v11H4zM9 8V5.500h6V8M4 12.500c5 2.500 11 2.500 16 0',
  extra: 'M11 4l1.7 5.300L18 11l-5.300 1.700L11 18l-1.700-5.300L4 11l5.300-1.700zM18.500 16v4M16.500 18h4',
  otros_i: 'M9 5c3 0 5 .9 5 2s-2 2-5 2-5-.9-5-2 2-2 5-2zM4 7v8c0 1.100 2 2 5 2M4 11c0 1.100 2 2 5 2M15 12c3 0 5 .9 5 2s-2 2-5 2-5-.9-5-2 2-2 5-2zM10 14v4c0 1.100 2 2 5 2s5-.9 5-2v-4',
  tag: 'M4 4h7.500L20 12.500 12.500 20 4 11.500zM8.500 8.500h.01',
  // cuentas aparte
  gasolina: 'M5 20V5.500A1.500 1.500 0 0 1 6.500 4h6A1.500 1.500 0 0 1 14 5.500V20M3.500 20h12M5 10h9M14 8h2.500l2.500 3v6a1.500 1.500 0 0 1-3 0v-3h-2',
  blablacar: 'M9 11a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400zM3.500 19.500c0-3 2.500-5 5.500-5s5.500 2 5.500 5M16 5.200a3 3 0 0 1 0 5.600M17.500 14.800c1.900.7 3 2.400 3 4.700',
  aportacion: 'M3 7h18v10H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 10v4M18 10v4',
  deposito: 'M12 4v10M8 10.500l4 4 4-4M5 16v3.500h14V16',
  retirada: 'M12 14.500v-10M8 8.500l4-4 4 4M5 16v3.500h14V16',
  ahorro: 'M4 7.500h13.500V6L6 5a2 2 0 0 0-2 2.500zm0 0V18a1.500 1.500 0 0 0 1.500 1.500H20v-12H4M16 13.500h.01',
  regalo: 'M4 9h16v3.500H4zM5.500 12.500V20h13v-7.500M12 9v11M12 9C9 9 7 8 7.500 6S11 4.500 12 9c1-4.500 4-5 4.500-3S15 9 12 9z',
  // interfaz
  rec: 'M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1',
  warn: 'M12 4 2.500 20h19zM12 10v4.500M12 17.500h.01',
  list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
  left: 'M14.500 5.500 8 12l6.500 6.500', right: 'M9.500 5.500 16 12l-6.500 6.500',
  x: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14',
  export: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8', import: 'M12 4v11M8 11l4 4 4-4M5 12v8h14v-8',
};
/** Icono decorativo por id; el que no exista sale como una etiqueta. */
function icon(id, color) {
  const d = Object.prototype.hasOwnProperty.call(ICONS, id) ? ICONS[id] : ICONS.tag;
  return `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${color ? ` style="color:${color}"` : ''}><path d="${d}"/></svg>`;
}

const CAR_KINDS = {
  gasolina:   { name: 'Gasolina',   icon: 'gasolina', sign: -1, help: 'Lo que echas al coche. Se resta de la hucha y no cuenta como gasto del mes.' },
  blablacar:  { name: 'BlaBlaCar',  icon: 'blablacar', sign: 1,  help: 'Lo que te pagan los pasajeros. Se suma a la hucha y no cuenta como ingreso del mes.' },
  aportacion: { name: 'Aportación', icon: 'aportacion', sign: 1,  help: 'Dinero tuyo que metes en la cuenta del coche. Se suma a la hucha.' },
};

const SAV_KINDS = {
  deposito: { name: 'Meter', icon: 'deposito', sign: 1,  help: 'Dinero que pasas a la cuenta de ahorros. Se suma al saldo.' },
  retirada: { name: 'Sacar', icon: 'retirada', sign: -1, help: 'Dinero que sacas de los ahorros, por ejemplo para comprar algo. Se resta del saldo y no cuenta en tus gastos del mes.' },
};
/**
 * De dónde sale el dinero que entra en una cuenta aparte (campo `src` del movimiento).
 * - Aportación a la hucha del coche: de la nómina (gasto de Transporte del mes) o de ahorros (se resta de ahorros).
 * - Dinero metido en ahorros: de la nómina (se resta de lo que te queda del mes) o de fuera (no cuenta en el mes).
 * - Suscripción (campo `src` de cada elemento de `recurring`): de la nómina (cada cobro es un gasto) o de ahorros
 *   (cada cobro es una retirada de la cuenta de ahorros).
 * Los movimientos y suscripciones antiguos no tienen `src` y conservan cómo se contaban antes.
 */
const SOURCES = {
  aportacion: {
    nomina:  { name: 'De la nómina', help: 'Cuenta como gasto de Transporte del mes.' },
    ahorros: { name: 'De ahorros', help: 'Se resta de tu cuenta de ahorros y no cuenta como gasto del mes.' },
  },
  deposito: {
    nomina: { name: 'De la nómina', help: 'Se resta de lo que te queda este mes.' },
    fuera:  { name: 'De otro sitio', help: 'No cuenta en el mes (p. ej. un regalo o los intereses del banco).' },
  },
  suscripcion: {
    nomina:  { name: 'De la nómina', help: 'Cuenta como gasto del mes en su categoría.' },
    ahorros: { name: 'De ahorros', help: 'Se resta de tu cuenta de ahorros y no cuenta como gasto del mes.' },
  },
};
const carSrc = m => m.src || 'nomina';
const savSrc = m => m.src || 'fuera';
const recSrc = r => r.src || 'nomina';

/** Las dos cuentas aparte (hucha del coche y ahorros) comparten formulario; esto dice cuál es cuál. */
const FUNDS = {
  car: { kinds: CAR_KINDS, store: () => S.car, movs: () => S.car.movements, title: 'Hucha del coche', placeholder: 'p. ej. Madrid – Valencia' },
  sav: { kinds: SAV_KINDS, store: () => S.savings, movs: () => savMovs(), title: 'Ahorros', placeholder: 'p. ej. Portátil nuevo' },
};

function defaults() {
  return {
    version: SCHEMA,
    categories: {
      gasto: [
        { id: 'super', name: 'Supermercado' },
        { id: 'comida', name: 'Comidas fuera' },
        { id: 'alquiler', name: 'Alquiler' },
        { id: 'piso', name: 'Gastos del piso', subs: [
          { id: 'luz', name: 'Luz' }, { id: 'agua', name: 'Agua' }, { id: 'internet', name: 'Internet' },
          { id: 'gas', name: 'Gas' }, { id: 'comunidad', name: 'Comunidad' }, { id: 'otros', name: 'Otros' }] },
        { id: 'transporte', name: 'Transporte' },
        { id: 'coche', name: 'Coche', subs: [
          { id: 'cuota', name: 'Cuota' }, { id: 'taller', name: 'Taller' }, { id: 'itv', name: 'ITV e impuestos' },
          { id: 'parking', name: 'Parking' }, { id: 'otros', name: 'Otros' }] },
        { id: 'seguro', name: 'Seguros', subs: [
          { id: 'coche', name: 'Coche' }, { id: 'hogar', name: 'Hogar' }, { id: 'salud', name: 'Salud' },
          { id: 'vida', name: 'Vida' }, { id: 'otros', name: 'Otros' }] },
        { id: 'ocio', name: 'Ocio' },
        { id: 'ropa', name: 'Ropa' },
        { id: 'suscrip', name: 'Suscripciones' },
        { id: 'salud', name: 'Salud' },
        { id: 'otros', name: 'Otros' },
      ],
      ingreso: [
        { id: 'nomina', name: 'Nómina' },
        { id: 'extra', name: 'Extras' },
        { id: 'otros_i', name: 'Otros' },
      ],
    },
    // {id, type:'gasto'|'ingreso', amount, category, sub?, date:'YYYY-MM-DD', note, created, back?}. En un gasto, `amount` es
    // lo que pagaste y `back` lo que otros te han devuelto de él: [{id, amount, date, note, created}].
    movements: [],
    car: { start: null, startDate: null, movements: [] }, // movements: {id, kind, amount, date, note, created}
    savings: { start: null, startDate: null, movements: [] }, // igual que car, con kind 'deposito' | 'retirada' y rec?
    // Suscripciones y gastos fijos: {id, name, amount, category, sub?, src?: 'nomina'|'ahorros', freq: 'mensual'|'anual',
    // start: fecha del primer cobro, n: cobros ya apuntados, created}. Cada cobro lleva `rec: id` y se apunta como un
    // gasto normal o, si se cobra de ahorros, como una retirada en `savings.movements`.
    recurring: [],
    budgets: {},                                     // {categoryId: céntimos al mes}
    // monthMode: 'calendario' (del 1 al último día) o 'nomina' (cada mes empieza el día que cobras la nómina).
    // payCutoff: una nómina cobrada a partir de este día cuenta para el mes siguiente.
    settings: { monthMode: 'calendario', payCutoff: 20 },
    // seen: huellas de los movimientos del banco ya revisados. last: lo que añadió la última importación, para deshacerla.
    bank: { seen: [], last: null },
    lastExport: null,
  };
}

/** Lleva datos de cualquier versión anterior a la actual sin perder nada. */
function migrate(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.movements)) return defaults();
  const base = defaults();
  for (const k of Object.keys(base)) if (d[k] === undefined || d[k] === null && k !== 'lastExport') d[k] = base[k];
  d.car = Object.assign(base.car, d.car);
  d.savings = Object.assign(base.savings, d.savings); // v3: cuenta de ahorros (empieza vacía)
  d.settings = Object.assign(base.settings, d.settings);
  // v4: quien ya usaba la app pasa a meses según nómina (lo pidió así); una instalación nueva empieza en calendario.
  if (d.version && d.version < 4 && d.movements.length) d.settings.monthMode = 'nomina';
  // v6: las suscripciones pueden cobrarse de ahorros (`src`). No hay nada que convertir: sin `src` es de la nómina.
  // v7: las suscripciones pueden llevar una foto propia (`img`). Tampoco hay nada que convertir.
  // v8: se recuerdan los movimientos del banco ya revisados (`bank.seen`); empieza vacío.
  // v9: un gasto puede llevar lo que otros te devolvieron de él (`back`). Nada que convertir.
  if (!d.version || d.version < 2) {
    // v2: nuevas categorías (Gastos del piso, Coche, Seguros) con tipos. Se toma la lista nueva y se conserva
    // al final cualquier categoría que no esté en ella; los movimientos no cambian.
    const known = new Set(base.categories.gasto.map(c => c.id));
    const old = Array.isArray(d.categories.gasto) ? d.categories.gasto : [];
    d.categories.gasto = base.categories.gasto.concat(old.filter(c => c && !known.has(c.id)));
  }
  d.version = SCHEMA;
  return sanitize(d, base);
}

/* --------- Validación ---------
   Todo lo que entra en la app (lo guardado y, sobre todo, una copia importada) pasa por aquí: solo se conservan
   campos con el formato esperado, así que un archivo manipulado no puede colar HTML ni código en la pantalla. */

/** Foto de una suscripción: solo un JPEG pequeño incrustado, como los que crea readPhoto(). */
const PHOTO_MAX = 40000;
const isPhoto = v => typeof v === 'string' && v.length <= PHOTO_MAX && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const SEEN_MAX = 5000;
const HASH_RE = /^[a-z0-9]{1,16}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MAX_AMOUNT = 1e11; // mil millones de euros, en céntimos
const cleanText = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max);
const cleanAmount = v => { const n = Math.round(Number(v)); return n > 0 && n <= MAX_AMOUNT ? n : null; };
const cleanDate = v => (typeof v === 'string' && DATE_RE.test(v) ? v : null);

function cleanCategories(list, fallback) {
  if (!Array.isArray(list)) return fallback;
  const seen = new Set(), out = [];
  for (const c of list) {
    if (!c || !ID_RE.test(c.id) || seen.has(c.id)) continue;
    seen.add(c.id);
    const cat = { id: c.id, name: cleanText(c.name, 40) || c.id };
    if (Array.isArray(c.subs)) cat.subs = c.subs.filter(x => x && ID_RE.test(x.id)).map(x => ({ id: x.id, name: cleanText(x.name, 40) || x.id }));
    out.push(cat);
  }
  return out.length ? out : fallback;
}

/** Movimiento con id, cantidad, fecha y nota válidos, más los campos de `extra` ({campo: valores permitidos}). */
function cleanEntry(m, extra) {
  if (!m || typeof m !== 'object' || !ID_RE.test(m.id)) return null;
  const amount = cleanAmount(m.amount), date = cleanDate(m.date);
  if (!amount || !date) return null;
  const out = { id: m.id, amount, date, note: cleanText(m.note, 80), created: Number(m.created) || 0 };
  for (const [k, allowed] of Object.entries(extra)) {
    if (m[k] === undefined) continue;
    if (!allowed.includes(m[k])) return null;
    out[k] = m[k];
  }
  return out;
}

function cleanFund(f, kinds, srcs) {
  const start = Number(f && f.start), startDate = cleanDate(f && f.startDate);
  const ok = f && f.start != null && Number.isInteger(start) && Math.abs(start) <= MAX_AMOUNT && startDate;
  return {
    start: ok ? start : null,
    startDate: ok ? startDate : null,
    movements: (Array.isArray(f && f.movements) ? f.movements : []).map(m => {
      const c = cleanEntry(m, { kind: kinds, src: srcs });
      // Las retiradas que son cobros de una suscripción conservan el vínculo (solo existen en ahorros).
      if (c && c.kind === 'retirada' && typeof m.rec === 'string' && ID_RE.test(m.rec)) c.rec = m.rec;
      return c;
    }).filter(Boolean),
  };
}

function cleanBank(b) {
  const strings = (list, re) => (Array.isArray(list) ? list : []).filter(x => typeof x === 'string' && re.test(x)).slice(-SEEN_MAX);
  const last = b && b.last, ids = strings(last && last.ids, ID_RE), date = cleanDate(last && last.date);
  return { seen: strings(b && b.seen, HASH_RE), last: ids.length && date ? { date, ids, seen: strings(last.seen, HASH_RE) } : null };
}

function sanitize(d, base) {
  const cats = {
    gasto: cleanCategories(d.categories && d.categories.gasto, base.categories.gasto),
    ingreso: cleanCategories(d.categories && d.categories.ingreso, base.categories.ingreso),
  };
  const ids = type => cats[type].map(c => c.id);
  const subs = cats.gasto.concat(cats.ingreso).flatMap(c => (c.subs || []).map(s => s.id));
  const movements = d.movements.map(m => {
    const c = cleanEntry(m, { type: ['gasto', 'ingreso'], category: ids('gasto').concat(ids('ingreso')), sub: subs });
    if (c && typeof m.rec === 'string' && ID_RE.test(m.rec)) c.rec = m.rec;
    if (c && c.type === 'gasto' && Array.isArray(m.back)) {
      let left = c.amount; // nunca se devuelve más de lo que se pagó
      const back = m.back.slice(0, 50).map(b => cleanEntry(b, {})).filter(b => b && b.amount <= left && (left -= b.amount, true));
      if (back.length) c.back = back;
    }
    return c;
  }).filter(m => m && m.type && m.category && ids(m.type).includes(m.category));
  const recurring = (Array.isArray(d.recurring) ? d.recurring : []).map(r => {
    const cat = r && cats.gasto.find(c => c.id === r.category);
    if (!cat || !ID_RE.test(r.id) || !['mensual', 'anual'].includes(r.freq)) return null;
    const amount = cleanAmount(r.amount), start = cleanDate(r.start), n = Number(r.n);
    if (!amount || !start) return null;
    const out = { id: r.id, name: cleanText(r.name, 40) || 'Suscripción', amount, category: cat.id, freq: r.freq, start,
      n: Number.isInteger(n) && n >= 0 && n < 10000 ? n : 0, created: Number(r.created) || 0 };
    if ((cat.subs || []).some(x => x.id === r.sub)) out.sub = r.sub;
    if (Object.keys(SOURCES.suscripcion).includes(r.src)) out.src = r.src;
    if (isPhoto(r.img)) out.img = r.img;
    return out;
  }).filter(Boolean);
  const budgets = {};
  for (const id of ids('gasto')) { const v = cleanAmount(d.budgets && d.budgets[id]); if (v) budgets[id] = v; }
  const cut = Number(d.settings && d.settings.payCutoff);
  return {
    version: SCHEMA,
    categories: cats,
    movements,
    car: cleanFund(d.car, Object.keys(CAR_KINDS), Object.keys(SOURCES.aportacion)),
    savings: cleanFund(d.savings, Object.keys(SAV_KINDS), Object.keys(SOURCES.deposito)),
    recurring,
    budgets,
    bank: cleanBank(d.bank),
    settings: {
      monthMode: d.settings && d.settings.monthMode === 'nomina' ? 'nomina' : 'calendario',
      payCutoff: Number.isInteger(cut) && cut >= 1 && cut <= 31 ? cut : defaults().settings.payCutoff,
    },
    lastExport: cleanDate(d.lastExport),
  };
}

const UNDO_KEY = 'finanzas-antes-de-importar';
const store = {
  /** Copia de los datos que había antes de la última importación, para poder deshacerla. */
  loadUndo() { try { return parseJson(localStorage.getItem(UNDO_KEY)); } catch (e) { return null; } },
  saveUndo(json) { try { localStorage.setItem(UNDO_KEY, JSON.stringify({ date: today(), json })); return true; } catch (e) { return false; } },
  clearUndo() { try { localStorage.removeItem(UNDO_KEY); } catch (e) { /* nada que borrar */ } },
  load() {
    try { return window.Android ? Android.load() : (localStorage.getItem('finanzas') || ''); } catch (e) { return ''; }
  },
  save(s) {
    try {
      if (window.Android) return Android.save(s);
      localStorage.setItem('finanzas', s);
      return true;
    } catch (e) { return false; }
  },
};

function parseJson(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }

/** Llama a una función de la app de Android si existe (en la PWA y en APK antiguas no está). */
function native(name, ...args) {
  try { if (window.Android && window.Android[name]) return window.Android[name](...args); } catch (e) { /* sin ella */ }
}

/** La ventanita que abre el widget (ver «Ventanita del widget»): esta misma página, sin las pestañas. */
const POP = native('popup') === true;

let S = migrate(parseJson(store.load()));

/**
 * En la APK, la app y la ventanita del widget comparten el archivo de datos. Si la otra ha guardado algo, se vuelve a leer
 * antes de seguir: guardar lo que había en memoria lo borraría. Devuelve si había cambios.
 */
function syncData() {
  if (native('dataChanged') !== true) return false;
  const d = parseJson(store.load());
  if (!d) return false;
  S = migrate(d);
  periodCache = null;
  return true;
}
window.onDataChanged = () => { if (syncData()) render(); };

function persist() {
  periodCache = null;
  const ok = store.save(JSON.stringify(S));
  if (!ok) toast('No se pudo guardar. Inténtalo de nuevo.');
  renderSide(); // algunos cambios (saldo inicial, presupuestos) no repintan la vista
  return ok;
}

/* =====================================================================
   Utilidades
   ===================================================================== */

const $ = (s, r = document) => r.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
/** Mes en curso: el periodo que contiene hoy (con meses según nómina, tras cobrar ya es el mes siguiente). */
const curMonth = () => periodOf(today());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EUR = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const eur = c => EUR.format(c / 100);
const eurSigned = c => (c > 0 ? '+' : c < 0 ? '−' : '') + EUR.format(Math.abs(c) / 100);
const sum = a => a.reduce((t, x) => t + x.amount, 0);
/** Lo que te ha costado de verdad un gasto: lo pagado menos lo que otros te han devuelto. */
const netCost = m => m.amount - sum(m.back || []);
const pct = (v, t) => t ? Math.round(v / t * 100) + '%' : '';

function parseAmount(s) {
  s = String(s || '').trim().replace(/[\s€]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const v = Number(s);
  return isFinite(v) ? Math.round(v * 100) : NaN;
}
const amountText = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';

function monthLabel(mk) { const [y, m] = mk.split('-').map(Number); return MESES[m - 1] + ' ' + y; }
function shiftMonth(mk, d) {
  let [y, m] = mk.split('-').map(Number);
  m += d;
  while (m < 1) { m += 12; y--; }
  while (m > 12) { m -= 12; y++; }
  return y + '-' + pad(m);
}
function shortDate(s) { const [, m, d] = s.split('-').map(Number); return d + ' ' + MES_C[m - 1]; }
function axisEur(c) {
  const e = c / 100, a = Math.abs(e);
  if (a >= 1000) return (e / 1000).toFixed(a >= 10000 ? 0 : 1).replace('.', ',').replace(',0', '') + 'k';
  return String(Math.round(e));
}
const byDateDesc = (a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0);

function catList(type) { return S.categories[type]; }
function catInfo(type, id) {
  const list = catList(type), i = list.findIndex(c => c.id === id);
  const name = i >= 0 ? list[i].name : 'Sin categoría';
  return { name, color: type !== 'gasto' ? GREEN : CAT_COLORS[id] || GRAY, icon: icon(id) };
}
/** Tipos dentro de una categoría (p. ej. Luz, Agua… en Gastos del piso); [] si no tiene. */
function subList(type, catId) {
  const c = catList(type).find(x => x.id === catId);
  return (c && c.subs) || [];
}
function subName(type, catId, subId) {
  const s = subList(type, catId).find(x => x.id === subId);
  return s ? s.name : '';
}

/* --------- Consultas (prefix = 'YYYY-MM' para un mes o 'YYYY' para un año) --------- */

/* --------- Periodos ---------
   Un "mes" puede ser natural (del 1 al último día) o ir de nómina a nómina: empieza el día que cobras la
   nómina que le corresponde y acaba el día antes de la siguiente. Si un mes no tiene nómina, empieza el día 1. */

let periodCache = null;
/** {'YYYY-MM': fecha de la primera nómina de ese mes}. Se recalcula cada vez que se guardan datos. */
function payStarts() {
  if (periodCache) return periodCache;
  const map = {}, cut = S.settings.payCutoff;
  for (const m of S.movements) {
    if (m.type !== 'ingreso' || m.category !== 'nomina') continue;
    const mk = Number(m.date.slice(8, 10)) >= cut ? shiftMonth(m.date.slice(0, 7), 1) : m.date.slice(0, 7);
    if (!map[mk] || m.date < map[mk]) map[mk] = m.date;
  }
  return (periodCache = map);
}
function periodStart(mk) {
  return (S.settings.monthMode === 'nomina' && payStarts()[mk]) || mk + '-01';
}
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
function dayBefore(d) {
  const x = new Date(d + 'T12:00:00');
  x.setDate(x.getDate() - 1);
  return ymd(x);
}
/** Fechas (incluidas) de un mes 'YYYY-MM' o de un año 'YYYY'. */
function periodRange(p) {
  if (p.length === 4) return { from: periodStart(p + '-01'), to: dayBefore(periodStart((Number(p) + 1) + '-01')) };
  return { from: periodStart(p), to: dayBefore(periodStart(shiftMonth(p, 1))) };
}
function inPeriod(p) {
  const r = periodRange(p);
  return m => m.date >= r.from && m.date <= r.to;
}
/** Mes al que pertenece una fecha. */
function periodOf(date) {
  const mk = date.slice(0, 7), r = periodRange(mk);
  if (date < r.from) return shiftMonth(mk, -1);
  if (date > r.to) return shiftMonth(mk, 1);
  return mk;
}
/** "28 oct – 27 nov" cuando el mes no es el natural; vacío si lo es. */
function periodSub(mk) {
  const r = periodRange(mk), natural = r.from === mk + '-01' && r.to === dayBefore(shiftMonth(mk, 1) + '-01');
  return natural ? '' : shortDate(r.from) + ' – ' + shortDate(r.to);
}

/* --------- Suscripciones y gastos fijos --------- */

const daysIn = (y, m) => new Date(y, m, 0).getDate();
/** Fecha del cobro número k (0 = el primero). El día se ajusta en meses más cortos (un 31 cae el 30 o el 28). */
function recDate(r, k) {
  const step = r.freq === 'anual' ? 12 : 1, day = Number(r.start.slice(8));
  const [y0, m0] = r.start.split('-').map(Number), t = m0 - 1 + k * step;
  const y = y0 + Math.floor(t / 12), m = (t % 12) + 1;
  return `${y}-${pad(m)}-${pad(Math.min(day, daysIn(y, m)))}`;
}
/**
 * Apunta cada cobro que ya ha llegado (hasta hoy, también los de días sin abrir la app): un gasto o, si se cobra de
 * ahorros, una retirada. Devuelve cuántos.
 */
function applyRecurring() {
  const now = today();
  let made = 0;
  for (const r of S.recurring) {
    for (let guard = 0; guard < 600; guard++) {
      const date = recDate(r, r.n);
      if (date > now) break;
      const charge = { id: uid(), amount: r.amount, date, note: r.name, created: Date.now(), rec: r.id };
      if (recSrc(r) === 'ahorros') S.savings.movements.push(Object.assign(charge, { kind: 'retirada' }));
      else S.movements.push(Object.assign(charge, { type: 'gasto', category: r.category }, r.sub ? { sub: r.sub } : {}));
      r.n++;
      made++;
    }
  }
  return made;
}
/** Cobros que aún no han llegado dentro de un mes (solo del mes en curso en adelante). */
function pendingCharges(mk) {
  const range = periodRange(mk), now = today(), out = [];
  for (const r of S.recurring) {
    for (let k = r.n; k < r.n + 400; k++) {
      const date = recDate(r, k);
      if (date > range.to) break;
      if (date > now && date >= range.from) out.push({ r, date });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
const recEvery = r => r.freq === 'anual'
  ? `cada año el ${shortDate(r.start)}`
  : `cada mes el día ${Number(r.start.slice(8))}`;

/**
 * Gastos del periodo, incluidas las aportaciones a la hucha del coche pagadas con la nómina (cuentan como Transporte).
 * Si te han devuelto una parte, `amount` es lo que te ha costado y `paid` lo que pagaste.
 */
function expenses(prefix) {
  const inP = inPeriod(prefix);
  const own = S.movements.filter(m => m.type === 'gasto' && inP(m)).map(m => (m.back ? Object.assign({}, m, { amount: netCost(m), paid: m.amount }) : m));
  const car = S.car.movements.filter(m => m.kind === 'aportacion' && carSrc(m) === 'nomina' && inP(m)).map(m => ({
    id: m.id, type: 'gasto', category: 'transporte', amount: m.amount, date: m.date, created: m.created,
    note: 'Aportación hucha coche' + (m.note ? ' · ' + m.note : ''), car: true,
  }));
  return own.concat(car);
}
function incomes(prefix) { const inP = inPeriod(prefix); return S.movements.filter(m => m.type === 'ingreso' && inP(m)); }
/** Dinero pasado de la nómina a ahorros en el periodo: no es gasto, pero se resta de lo que te queda. */
function toSavings(prefix) {
  const inP = inPeriod(prefix);
  return S.savings.movements.filter(m => m.kind === 'deposito' && savSrc(m) === 'nomina' && inP(m)).map(m => ({
    id: m.id, type: 'ahorro', amount: m.amount, date: m.date, created: m.created, note: m.note, sav: true,
  }));
}

function carMovs(prefix) { return S.car.movements.filter(inPeriod(prefix)); }
function carStats(prefix) {
  const ms = carMovs(prefix), g = k => sum(ms.filter(m => m.kind === k));
  const gas = g('gasolina'), bla = g('blablacar');
  const apo = ms.filter(m => m.kind === 'aportacion'), apoSav = sum(apo.filter(m => carSrc(m) === 'ahorros'));
  return { gas, bla, apo: sum(apo), apoNom: sum(apo) - apoSav, apoSav, net: gas - bla };
}
/** Movimientos de ahorros, más las aportaciones a la hucha del coche pagadas con ahorros (como retiradas). */
function savMovs() {
  return S.savings.movements.concat(S.car.movements.filter(m => m.kind === 'aportacion' && carSrc(m) === 'ahorros').map(m => ({
    id: m.id, kind: 'retirada', amount: m.amount, date: m.date, created: m.created, note: m.note, carLink: true,
  })));
}
/** Saldo = saldo inicial + movimientos desde la fecha del saldo inicial (hasta `upTo`, si se indica). */
function fundBalance(fund, upTo) {
  const f = FUNDS[fund], acc = f.store();
  if (acc.start == null) return null;
  return acc.start + f.movs()
    .filter(m => m.date >= acc.startDate && (!upTo || m.date <= upTo))
    .reduce((t, m) => t + f.kinds[m.kind].sign * m.amount, 0);
}
const carBalance = () => fundBalance('car');
function savStats(prefix) {
  const ms = savMovs().filter(inPeriod(prefix)), g = k => sum(ms.filter(m => m.kind === k));
  const dep = g('deposito'), ret = g('retirada');
  return { dep, ret, net: dep - ret };
}

/* =====================================================================
   Gráficos (SVG)
   ===================================================================== */

function niceTicks(min, max) {
  const raw = (max - min) / 3, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(s => s >= raw);
  const ticks = [];
  for (let v = Math.floor(min / step) * step; v <= Math.ceil(max / step) * step + step / 2; v += step) ticks.push(Math.round(v));
  return ticks;
}

/** Barra con las esquinas redondeadas solo en el extremo del dato. */
function barPath(x, w, y0, y1) {
  const h = Math.abs(y1 - y0);
  if (h < 0.5) return '';
  const r = Math.min(4, w / 2, h);
  if (y1 < y0) return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`;
  return `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 - r}V${y0}Z`;
}

/**
 * Barras verticales (agrupadas si hay varias series). Al tocar un mes se muestra su detalle.
 * series: [{name, color, values[]}], tip(i) devuelve el texto del detalle.
 * active: índice del mes destacado; los demás salen atenuados.
 */
function barChart({ labels, series, tip, height = 160, active }) {
  const W = 340, H = height, padL = 30, padB = 18, padT = 8;
  const all = series.flatMap(s => s.values);
  let min = Math.min(0, ...all), max = Math.max(0, ...all);
  if (max === min) max = 10000;
  const ticks = niceTicks(min, max);
  min = ticks[0]; max = ticks[ticks.length - 1];
  const y = v => padT + (max - v) / (max - min) * (H - padT - padB);
  const n = labels.length, slot = (W - padL) / n, groupW = slot * 0.66, gap = 2;
  const bw = (groupW - gap * (series.length - 1)) / series.length;
  let out = '';
  for (const t of ticks) {
    out += `<line class="${t === 0 ? 'zero' : 'grid'}" x1="${padL}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/>`;
    out += `<text class="ax y" x="${padL - 5}" y="${y(t) + 3}">${axisEur(t)}</text>`;
  }
  labels.forEach((lab, i) => {
    const gx = padL + i * slot;
    series.forEach((s, k) => {
      const x = gx + (slot - groupW) / 2 + k * (bw + gap);
      const dim = active != null && i !== active ? ' dim' : '';
      out += `<path class="col${dim}" d="${barPath(x, bw, y(0), y(s.values[i]))}" style="fill:${s.color};transform-origin:0 ${y(0)}px;--d:${i * 25}ms"/>`;
    });
    out += `<text class="ax x" x="${gx + slot / 2}" y="${H - 4}">${lab}</text>`;
    out += `<rect class="hit" data-act="tip" data-tip="${esc(tip(i))}" x="${gx}" y="0" width="${slot}" height="${H - padB}"/>`;
  });
  const legend = series.length > 1
    ? `<div class="chart-legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
  return `${legend}<svg class="chart" viewBox="0 0 ${W} ${H}">${out}</svg>`;
}

/** Anillo de gastos: cada tramo mide lo que pesa su categoría, con un hueco fino entre ellos. */
function donut(items, total) {
  const C = 70, R = 59, W = 17, pad = 1 / R; // medio hueco entre tramos, en radianes
  const p = a => (C + R * Math.cos(a)).toFixed(2) + ',' + (C + R * Math.sin(a)).toFixed(2);
  // Las categorías muy pequeñas reciben un tramo mínimo para que se vean; las demás se reparten el resto.
  const min = Math.min(2 * pad + .03, 2 * Math.PI / items.length), raw = items.map(it => it.value / total * 2 * Math.PI);
  const small = raw.filter(v => v <= min), rest = raw.reduce((t, v) => t + (v > min ? v : 0), 0);
  let a = -Math.PI / 2;
  const segs = items.map((it, i) => {
    const ang = raw[i] <= min ? min : raw[i] * (2 * Math.PI - small.length * min) / rest;
    const mid = a + ang / 2, half = Math.max(.001, ang / 2 - pad);
    const d = items.length === 1
      ? `M${C - R},${C}A${R},${R} 0 1 1 ${C + R},${C}A${R},${R} 0 1 1 ${C - R},${C}`
      : `M${p(mid - half)}A${R},${R} 0 ${half * 2 > Math.PI ? 1 : 0} 1 ${p(mid + half)}`;
    a += ang;
    const dim = ui.filterCat && ui.filterCat !== it.id ? ' class="dim"' : '';
    return `<path${dim} d="${d}" stroke="${it.color}" stroke-width="${W}" data-act="filter" data-id="${esc(it.id)}"/>`;
  }).join('');
  const amount = axisEurFull(total) + ' €';
  // La máscara solo sirve para "dibujar" el donut al entrar en la vista; sin animación lo deja entero.
  return `<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="${amount} gastado">
    <mask id="donut-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="140" height="140"><circle class="draw" cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#fff" stroke-width="${W + 8}" pathLength="100" transform="rotate(-90 ${C} ${C})"/></mask>
    <g mask="url(#donut-mask)">${segs}</g>
    <text class="dc-l" x="${C}" y="${C - 10}">gastado</text>
    <text class="dc-v" x="${C}" y="${C + 12}" style="font-size:${Math.min(22, 165 / amount.length).toFixed(1)}px">${amount}</text></svg>`;
}

/** Letra que se encoge si el texto no cabe en su casilla (ver .year en style.css). */
const fitText = (tag, text, em) => `<${tag} style="--w:${(text.length * em).toFixed(2)}">${esc(text)}</${tag}>`;

/** Anillo pequeño de progreso de un presupuesto, con el porcentaje en el centro. */
function ring(spent, budget, color) {
  const p = Math.round(spent / budget * 100), fill = Math.min(100, spent / budget * 100);
  return `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${p}% gastado">
    <circle class="track" cx="32" cy="32" r="28"/>
    ${fill > 0 ? `<circle class="fill" cx="32" cy="32" r="28" pathLength="100" stroke="${color}" stroke-dasharray="100 100" stroke-dashoffset="${100 - fill}" transform="rotate(-90 32 32)"/>` : ''}
    <text x="32" y="37" style="font-size:${p > 999 ? 12 : 15}px">${p}%</text></svg>`;
}

/* Figuras planas de las cabeceras de las cuentas aparte. */
const ART = {
  coche: '<circle cx="42" cy="58" r="42" fill="#5FD08F"/><circle cx="42" cy="58" r="24" fill="#FFC64A"/><circle cx="42" cy="58" r="8" fill="#231B3A"/><path d="M92 16h54v54a54 54 0 0 1-54-54z" fill="#8CCBFA"/><path d="M92 78h16v22H92zM111 78h16v22h-16zM130 78h16v22h-16z" fill="#fff"/>',
  ahorros: '<path d="M0 74h34v26H0z" fill="#FF9ACB"/><path d="M38 52h34v48H38z" fill="#FFC64A"/><path d="M76 28h34v72H76z" fill="#8CCBFA"/><path d="M114 0a34 34 0 0 1 34 34v66h-34z" fill="#5FD08F"/>',
};
const art = tab => `<svg class="art" viewBox="0 0 148 100" aria-hidden="true">${ART[tab]}</svg>`;

/** Los doce meses del año como casillas: verde si se ahorró, coral si se gastó de más. */
const yearTiles = rows => `<div class="year">${rows.map(r => {
  const none = r.future || (!r.I && !r.E);
  return `<button data-act="gomonth" data-mk="${r.mk}" class="${none ? 'none' : r.A < 0 ? 'minus' : 'plus'}"${r.future ? ' disabled' : ''}
    aria-label="${MESES[r.i]}: ${none ? 'sin datos' : eurSigned(r.A)}"><span>${MES_C[r.i]}</span>${fitText('b', none ? '–' : axisEurFull(r.A), .64)}</button>`;
}).join('')}</div>`;

/* =====================================================================
   Vistas
   ===================================================================== */

const ui = {
  tab: 'mes',
  month: curMonth(),
  year: Number(today().slice(0, 4)),
  carMonth: curMonth(),
  savMonth: curMonth(),
  yearCat: 'super',
  filterCat: null,
  form: null,
};

const periodNav = (label, sub) => `<div class="period"><button data-act="prev" aria-label="Anterior">${icon('left')}</button>
  <div class="pt"><h1>${label}</h1>${sub ? `<div class="psub">${sub}</div>` : ''}</div><button data-act="next" aria-label="Siguiente">${icon('right')}</button></div>`;
/** Cantidad ya formateada con los decimales en pequeño. Solo recibe textos de los formateadores de euros. */
const smallDec = s => s.replace(/,\d\d\s€$|\s€$/, m => `<small>${m}</small>`);
/** Ancho aproximado (en em) de una cantidad, para que la letra se ajuste al hueco (ver .fit en style.css). */
function fitW(s) {
  const cut = s.search(/,\d\d\s€$|\s€$/), w = t => [...t].reduce((a, c) => a + (/\d|−|\+|-|€/.test(c) ? .64 : .32), 0);
  return (w(s.slice(0, cut)) + w(s.slice(cut)) * .6 + .1).toFixed(2);
}
const amountHTML = (s, cls) => `<div class="${cls} fit" style="--w:${fitW(s)}">${smallDec(s)}</div>`;
/** Cifra protagonista: `data-count` permite contar hasta ella al entrar o al guardar. */
const heroAmount = c => `<div class="big fit ${c < 0 ? 'neg' : ''}" style="--w:${fitW(eur(c))}" data-count="${c}">${smallDec(eur(c))}</div>`;
const stat = (label, value, cls = '') => `<div class="stat ${cls}"><div class="l">${label}</div>${amountHTML(value, 'v')}</div>`;
const empty = (t, ic = 'list', help = '') => `<div class="empty"><span>${icon(ic)}</span><p>${t}</p>${help ? `<p class="hint">${help}</p>` : ''}</div>`;
/** Cuadrado redondeado con el tono de la categoría y su icono (un svg de icon()). */
const ico = (svg, color, cls = '') => `<span class="ico ${cls}" style="--c:${color}" aria-hidden="true">${svg}</span>`;
/** Marca de una suscripción: su foto, el logo que corresponde a su nombre o, si no hay, el icono de su categoría. */
function recMark({ name, img, category }, cls = '') {
  if (img) return `<span class="ico photo ${cls}" aria-hidden="true"><img src="${esc(img)}" alt=""></span>`;
  const logo = logoFor(name);
  if (logo) return `<span class="ico logo${logo.k ? ' dark' : ''} ${cls}" style="--c:${logo.c}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${logo.d}"/></svg></span>`;
  const info = catInfo('gasto', category);
  return ico(info.icon, info.color, cls);
}
/** Marca de un cobro ya apuntado. Si su suscripción ya no existe, vale el nombre que se guardó en la nota. */
const chargeMark = m => recMark(S.recurring.find(r => r.id === m.rec) || { name: m.note, category: m.category || 'suscrip' });
/** Píldora con los dos totales de una cabecera. */
const flows = (tI, tE) => `<div class="flows">${flow('Ingresos', tI, 'in', 'up')}${flow('Gastos', tE, 'out', 'down')}</div>`;
function flow(label, cents, cls, arrow) {
  return `<div class="flow ${cls}"><div class="l">${icon(arrow)}${label}</div>${amountHTML(eur(cents), 'v')}</div>`;
}

/** Fila de un movimiento: icono, nombre, detalle, cantidad y una segunda línea opcional. `tag` es 'button' si se puede editar. */
function row(tag, attrs, mark, name, detail, amount, positive, more) {
  return `<${tag} class="row"${attrs}>${mark}
    <span class="rt"><span class="rn">${name}</span>${detail ? `<span class="rs">${detail}</span>` : ''}${more ? `<span class="rs back">${more}</span>` : ''}</span>
    <span class="ra ${positive ? 'pos' : ''}">${amount}</span></${tag}>`;
}
const act = (name, id) => ` data-act="${name}" data-id="${esc(id)}"`;
const repeats = label => `<span class="rep">${icon('rec')}<span class="sr">Suscripción. </span></span>${label}`;

function rowMov(m) {
  if (m.sav) return row('button', act('editsav', m.id), ico(icon('ahorro'), LILAC), 'Pasado a ahorros', esc(m.note), '−' + eur(m.amount));
  const inc = m.type === 'ingreso';
  const info = catInfo(m.type, m.category), sub = m.sub ? subName(m.type, m.category, m.sub) : '';
  const name = (inc ? 'Ingreso · ' : '') + info.name + (sub ? ' · ' + sub : '');
  return row('button', act(m.car ? 'editcar' : 'edit', m.id), m.rec ? chargeMark(m) : ico(info.icon, info.color), esc(name),
    m.rec ? repeats(esc(m.note)) : esc(m.note), (inc ? '+' : '−') + eur(m.amount), inc,
    m.paid ? `Pagaste ${eur(m.paid)}, te dieron ${eur(m.paid - m.amount)}` : '');
}

function rowCar(m) {
  const k = CAR_KINDS[m.kind];
  const from = m.kind === 'aportacion' ? ' · ' + SOURCES.aportacion[carSrc(m)].name.toLowerCase() : '';
  return row('button', act('editcar', m.id), ico(icon(k.icon), m.kind === 'gasolina' ? CAT_COLORS.comida : GREEN),
    k.name + from, esc(m.note), (k.sign > 0 ? '+' : '−') + eur(m.amount), k.sign > 0);
}

function rowSav(m) {
  const k = SAV_KINDS[m.kind];
  const name = m.carLink ? 'Pasado a la hucha del coche' : m.rec ? 'Suscripción' : k.sign < 0 ? 'Sacado de ahorros'
    : savSrc(m) === 'nomina' ? 'Metido desde la nómina' : 'Metido en ahorros';
  const id = m.carLink ? 'coche' : k.sign < 0 ? 'retirada' : savSrc(m) === 'nomina' ? 'nomina' : 'regalo';
  return row('button', act(m.carLink ? 'editcar' : 'editsav', m.id), m.rec ? chargeMark(m) : ico(icon(id), k.sign > 0 ? GREEN : LILAC), name,
    m.rec ? repeats(esc(m.note)) : esc(m.note), (k.sign > 0 ? '+' : '−') + eur(m.amount), k.sign > 0);
}

const dayLabel = d => (d === today() ? 'Hoy' : d === dayBefore(today()) ? 'Ayer' : shortDate(d));
/** Movimientos ya ordenados, en una tarjeta por día. `value(m)` es lo que suma o resta cada uno al neto del día. */
function dayList(list, rowFn, value) {
  const days = [];
  for (const m of list) {
    let d = days[days.length - 1];
    if (!d || d.date !== m.date) days.push(d = { date: m.date, items: [], net: 0 });
    d.items.push(m);
    d.net += value(m);
  }
  return days.map(d => `<div class="day"><h3><span>${dayLabel(d.date)}</span><span class="net">${eurSigned(d.net)}</span></h3>
    <div class="card list">${d.items.map(rowFn).join('')}</div></div>`).join('');
}

function pendingCard(mk, left) {
  if (mk < curMonth()) return '';
  const pend = pendingCharges(mk);
  if (!pend.length) return '';
  // Los que se cobran de ahorros no restan de lo que te queda del mes.
  const fromPay = pend.filter(p => recSrc(p.r) === 'nomina'), total = fromPay.reduce((t, p) => t + p.r.amount, 0);
  return `<section class="card"><h2>Cobros fijos pendientes <button class="link" data-act="gorecs">Gestionar</button></h2>
    <div class="list">${pend.map(p => {
      return row('div', '', recMark(p.r), esc(p.r.name),
        repeats(shortDate(p.date) + (recSrc(p.r) === 'ahorros' ? ' · de ahorros' : '')), eur(p.r.amount));
    }).join('')}</div>
    ${fromPay.length ? `<div class="sep"></div>
    <div class="kv"><span>Te quedará después de estos cobros</span><span class="${left - total < 0 ? 'neg-text' : ''}">${eur(left - total)}</span></div>` : ''}
  </section>`;
}

const validCat = type => (category, sub) => {
  const c = catList(type).find(x => x.id === category), subs = c ? subList(type, category) : [];
  return !!c && (!subs.length || subs.some(s => s.id === sub));
};
/** Adivina la categoría de un texto por lo ya apuntado o por comercios conocidos (ver makeGuess en rapido.js). */
const guesser = type => makeGuess(S.movements, type, validCat(type));

/**
 * Gastos que más se repiten en los últimos tres meses (sin contar suscripciones ni notas de ahorro, que son traspasos):
 * uno de cada, para copiarlo.
 */
function frequent() {
  const from = daysAgo(92), groups = new Map();
  for (const m of S.movements) {
    if (m.type !== 'gasto' || m.rec || m.date < from || !validCat('gasto')(m.category, m.sub) || /\bahorros?\b/.test(plain(m.note))) continue;
    const key = [m.category, m.sub || '', plain(m.note)].join('|'), g = groups.get(key) || { m, n: 0 };
    g.n++;
    if (m.date >= g.m.date) g.m = m;
    groups.set(key, g);
  }
  return [...groups.values()].filter(g => g.n > 1).sort((a, b) => b.n - a.n || b.m.date.localeCompare(a.m.date)).slice(0, 6).map(g => g.m);
}

const quickInput = () => `<div class="q-in"><input id="q" enterkeyhint="done" autocomplete="off" maxlength="120" placeholder="12,50 mercadona" aria-label="Cantidad y en qué">
      <button data-act="quick">Apuntar</button></div>`;
const quickChips = often => (often.length ? `<div class="chips">${often.map(m => `<button class="chip" data-act="again" data-id="${esc(m.id)}">${ico(icon(m.category), catInfo('gasto', m.category).color, 'xs')}<span>${
  esc(m.note || (m.sub ? subName('gasto', m.category, m.sub) : catInfo('gasto', m.category).name))}</span></button>`).join('')}</div>` : '');

/** Tarjeta para apuntar escribiendo una frase, repetir un gasto habitual o traer los movimientos del banco. */
function quickCard() {
  const last = ui.quickId && S.movements.find(m => m.id === ui.quickId), often = frequent();
  return `<section class="card quick"><h2>Apuntar rápido <button class="link" data-act="bank">Importar del banco</button></h2>
    ${quickInput()}
    ${last ? `<p class="q-last"><span>${eur(netCost(last))} en ${esc(catInfo('gasto', last.category).name)}${last.date === today() ? '' : ' · ' + shortDate(last.date)}</span>
      <button class="link" data-act="edit" data-id="${esc(last.id)}">Cambiar</button></p>` : ''}
    ${quickChips(often)}
  </section>`;
}

/* ---------- Ventanita del widget (solo APK) ----------
   QuickActivity abre esta misma página con fondo transparente: solo se ve la tarjeta «Apuntar rápido» y, si hace falta, la
   hoja de siempre. Al guardar lo confirma y se cierra sola. */

const pop = { done: null, direct: false };
let popTimer;

/** Pinta la tarjeta o, si se acaba de guardar algo, la confirmación. `enter` la anima. */
function renderPop(enter) {
  const box = $('#pop'), often = frequent(), n = ui.pays = pendingPays().length, d = pop.done;
  clearTimeout(popTimer);
  box.className = '';
  box.innerHTML = d ? `<section class="card pop-done" role="status"><svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="26"/><path d="M15 27l8 8 15-17"/></svg>
      <h2>${esc(d.title)}</h2>${d.sub ? `<p>${esc(d.sub)}</p>` : ''}
      ${d.act ? `<button class="link" data-act="${d.act}" data-id="${esc(d.id)}">Cambiar</button>` : ''}</section>`
    : `<section class="card quick" role="dialog" aria-label="Apuntar rápido"><h2>Apuntar rápido <button class="x" data-act="popclose" aria-label="Cerrar">${icon('x')}</button></h2>
      ${quickInput()}${quickChips(often)}
      <div class="pop-foot">${n ? `<button class="pop-pays" data-act="pays"><b>${n}</b>${n > 1 ? 'pagos' : 'pago'} por apuntar</button>` : ''}<button class="link" data-act="openapp">Abrir la app</button></div></section>`;
  if (enter) { void box.offsetWidth; box.className = 'in'; }
  if (d) popTimer = setTimeout(popClose, 2600);
  else if (enter) { $('#q').focus({ preventScroll: true }); native('showKeyboard'); }
}

function popDone(title, sub, act, id) {
  pop.done = { title, sub, act, id };
  pop.direct = false;
  if (document.activeElement) document.activeElement.blur();
  renderPop('in');
}

/** Tras guardar un movimiento en la ventanita. Si no se pudo, persist() ya ha avisado y se deja todo como estaba. */
function popSaved(ok, m, act, name) {
  if (!ok) return popReload();
  pop.direct = false;
  if (ui.form) closeSheet();
  const mk = curMonth(), left = sum(incomes(mk)) - sum(expenses(mk)) - sum(toSavings(mk));
  popDone(`${eur(netCost(m))} · ${name}`, left > 0 ? `Te quedan ${eur(left)} este mes` : '', act, m.id);
}
function popReload() {
  const d = parseJson(store.load());
  if (d) { S = migrate(d); periodCache = null; }
}

function popClose() {
  clearTimeout(popTimer);
  if (document.activeElement) document.activeElement.blur();
  document.body.classList.add('pop-out');
  setTimeout(() => native('exit'), reducedMotion() ? 0 : 170);
}
/** Se ha tocado otra vez el widget con la ventanita aún abierta. */
window.onPopOpen = () => {
  document.body.classList.remove('pop-out');
  if (ui.form) return;
  pop.done = null;
  renderPop('in');
};

/** Tarjeta de los pagos que la app de Android ha detectado y faltan por apuntar. */
function paysCard() {
  const n = ui.pays = pendingPays().length;
  return n ? `<section class="card pays"><h2>Tienes ${n} ${n > 1 ? 'pagos' : 'pago'} por apuntar</h2><button class="primary" data-act="pays">Revisar</button></section>` : '';
}

/** La app de Android tiene permiso para leer los avisos, pero el móvil la ha cerrado y no lo está haciendo. */
const deaf = () => native('listening') === false;
function deafCard() {
  ui.deaf = deaf();
  return ui.deaf ? `<div class="note install"><b>No estoy leyendo tus avisos de pago</b><p>El móvil ha cerrado Finanzas y los pagos nuevos no se detectan.</p>
    <button class="primary" data-act="alerts">Ver cómo arreglarlo</button></div>` : '';
}

/** Primer uso de la APK: sus datos son aparte de los del navegador, así que se explica cómo traerlos. */
function importNote() {
  if (!window.Android || S.movements.length || S.car.movements.length || S.savings.movements.length) return '';
  return `<div class="note install"><b>¿Ya usabas Finanzas en el navegador?</b>
    <ol><li>Allí, entra en Ajustes y pulsa «Exportar copia»</li><li>Aquí, pulsa «Importar copia» y elige ese archivo</li></ol>
    <button class="primary" data-act="import">Importar copia</button></div>`;
}

function viewMonth() {
  const mk = ui.month, exp = expenses(mk), inc = incomes(mk), sav = toSavings(mk);
  const tE = sum(exp), tI = sum(inc), tS = sum(sav), left = tI - tE - tS;
  const byCat = {};
  exp.forEach(m => { byCat[m.category] = (byCat[m.category] || 0) + m.amount; });
  const cats = Object.entries(byCat).filter(c => c[1] > 0).sort((a, b) => b[1] - a[1])
    .map(([id, value]) => Object.assign({ id, value }, catInfo('gasto', id)));
  if (ui.filterCat && !byCat[ui.filterCat]) ui.filterCat = null;

  const budgets = catList('gasto').filter(c => S.budgets[c.id] > 0).map(c => {
    const spent = byCat[c.id] || 0, b = S.budgets[c.id], over = spent > b, info = catInfo('gasto', c.id);
    return `<div class="bud">${ring(spent, b, over ? 'var(--bad)' : info.color)}
      <div class="bud-t"><h3>${esc(c.name)}</h3>
        <div class="bud-sub ${over ? 'bad' : ''}">${over ? icon('warn') + 'Te has pasado ' + eur(spent - b) : 'Te quedan ' + eur(b - spent)}</div></div>
      <div class="bud-n"><b>${eur(spent)}</b><span>de ${eur(b)}</span></div></div>`;
  }).join('');

  let list = exp.concat(inc, sav).sort(byDateDesc);
  if (ui.filterCat) list = list.filter(m => m.type === 'gasto' && m.category === ui.filterCat);

  // Desglose por tipo cuando se filtra una categoría que los tiene (Luz, Agua… o Cuota, Taller…).
  let breakdown = '';
  if (ui.filterCat && subList('gasto', ui.filterCat).length) {
    const bySub = {};
    list.forEach(m => { const k = subName('gasto', m.category, m.sub) || 'Sin tipo'; bySub[k] = (bySub[k] || 0) + m.amount; });
    breakdown = '<div class="card">' + Object.entries(bySub).sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${eur(v)}</span></div>`).join('') + '</div>';
  }

  const any = exp.length || inc.length || sav.length;
  const phrase = !any ? 'Aún no has apuntado nada'
    : left < 0 ? (tE > tI ? 'Has gastado más de lo que ha entrado' : 'Has apartado más de lo que ha entrado')
    : tI > 0 && left >= tI * .2 ? 'Vas muy bien este mes' : left > 0 ? 'Te queda algo de margen' : 'Vas justo este mes';

  return `<div class="cols">
  ${periodNav(monthLabel(mk), periodSub(mk))}
  <header class="hero month">
    <div class="main"><div class="lbl">Te queda</div>${heroAmount(left)}<p class="sub">${phrase}</p></div>
  </header>
  ${flows(tI, tE)}
  ${deafCard()}
  ${paysCard()}
  ${quickCard()}
  ${importNote()}
  ${needsInstall() ? `<div class="note install"><b>Instálala en tu iPhone</b> para que no se borren los datos:
    <ol><li>Pulsa el botón Compartir de Safari</li><li>Elige «Añadir a pantalla de inicio»</li><li>Abre Finanzas desde el icono nuevo</li></ol></div>` : ''}
  ${isAndroidWeb ? `<div class="note install"><b>Instálala en tu móvil</b> para usarla como una app:
    <ol><li>Abre el menú ⋮ de Chrome</li><li>Elige «Instalar app» o «Añadir a pantalla de inicio»</li><li>Abre Finanzas desde el icono nuevo</li></ol></div>` : ''}
  ${pendingCard(mk, left)}
  ${tS ? `<p class="note">Has pasado ${eur(tS)} a ahorros este mes. Ya está restado de lo que te queda y sumado a tu cuenta de ahorros.</p>` : ''}
  <aside class="aside">
    <section class="card"><h2>Gastos por categoría</h2>
      ${cats.length ? `${donut(cats, tE)}<div class="legend">${cats.map(c => `
        <button class="leg ${ui.filterCat === c.id ? 'on' : ''}" data-act="filter" data-id="${esc(c.id)}" aria-pressed="${ui.filterCat === c.id}">
          ${ico(c.icon, c.color, 'sm')}<span>${esc(c.name)}</span><span class="lv">${eur(c.value)}</span><span class="lp">${pct(c.value, tE)}</span>
        </button>`).join('')}</div><p class="hint">Toca una categoría para ver solo sus movimientos.</p>`
        : empty('Aún no hay gastos este mes.', 'super', 'Cuando apuntes uno, aquí verás en qué se va.')}
    </section>
    ${budgets ? `<section class="card"><h2>Presupuestos</h2>${budgets}</section>` : ''}
  </aside>
  <section class="movs"><h2>Movimientos${ui.filterCat ? ' · ' + esc(catInfo('gasto', ui.filterCat).name)
    + ` <button class="link" data-act="filter" data-id="${esc(ui.filterCat)}">Ver todos</button>` : ''}</h2>
    ${breakdown}${list.length ? dayList(list, rowMov, m => (m.type === 'ingreso' ? m.amount : -m.amount))
      : `<div class="card">${empty('Pulsa + para apuntar tu primer movimiento.')}</div>`}
  </section>
  </div>`;
}

function viewYear() {
  const y = ui.year, now = curMonth();
  const rows = MES_C.map((_, i) => {
    const mk = `${y}-${pad(i + 1)}`, I = sum(incomes(mk)), E = sum(expenses(mk));
    return { mk, i, I, E, A: I - E, future: mk > now };
  });
  let acc = 0;
  rows.forEach(r => { if (!r.future) acc += r.A; r.acc = acc; });
  const tI = rows.reduce((t, r) => t + r.I, 0), tE = rows.reduce((t, r) => t + r.E, 0);
  const labels = MES_C.map(m => m[0].toUpperCase());
  const active = rows.findIndex(r => r.mk === now), mark = active < 0 ? undefined : active;

  const cat = ui.yearCat, ci = catInfo('gasto', cat);
  const catVals = rows.map(r => sum(expenses(r.mk).filter(m => m.category === cat)));
  const pastMonths = rows.filter(r => !r.future && (r.I || r.E)).length;
  const catAvg = pastMonths ? Math.round(catVals.reduce((a, b) => a + b, 0) / pastMonths) : 0;

  return `<div class="cols">
  ${periodNav(String(y))}
  <header class="hero"><div class="main"><div class="lbl">Ahorrado</div>${heroAmount(tI - tE)}</div>${yearTiles(rows)}</header>
  ${flows(tI, tE)}
  <section class="card"><h2>Ingresos y gastos por mes</h2>
    ${barChart({
      labels, series: [{ name: 'Ingresos', color: C_IN, values: rows.map(r => r.I) }, { name: 'Gastos', color: C_OUT, values: rows.map(r => r.E) }],
      active: mark, tip: i => `${MESES[i]}\nIngresos ${eur(rows[i].I)}\nGastos ${eur(rows[i].E)}\nAhorro ${eurSigned(rows[i].A)}`,
    })}
  </section>
  <aside class="aside">
    <section class="card"><h2>Ahorro de cada mes</h2>
      ${barChart({
        labels, series: [{ name: 'Ahorro', color: TAB_COLORS.anio, values: rows.map(r => r.A) }], height: 140, active: mark,
        tip: i => `${MESES[i]}\nAhorro ${eurSigned(rows[i].A)}\nAcumulado ${eurSigned(rows[i].acc)}`,
      })}
      <p class="hint">Por debajo de 0, ese mes gastaste más de lo que ingresaste.</p>
    </section>
    <section class="card"><h2>Comparar una categoría</h2>
      <div class="chips">${catList('gasto').map(c => `<button class="chip ${c.id === cat ? 'on' : ''}" data-act="ycat" data-id="${esc(c.id)}">${catChip('gasto', c)}</button>`).join('')}</div>
      ${barChart({
        labels, series: [{ name: ci.name, color: ci.color, values: catVals }], height: 130, active: mark,
        tip: i => `${MESES[i]}\n${ci.name}: ${eur(catVals[i])}`,
      })}
      <p class="hint">Media: ${eur(catAvg)} al mes · Total del año: ${eur(catVals.reduce((a, b) => a + b, 0))}</p>
    </section>
  </aside>
  <section class="card summary"><h2>Resumen mes a mes</h2>
    <table class="table"><thead><tr><th>Mes</th><th>Ingresos</th><th>Gastos</th><th>Ahorro</th><th>Acumul.</th></tr></thead><tbody>
    ${rows.map(r => r.future ? `<tr class="future"><td>${MES_C[r.i]}</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>`
      : `<tr class="go" data-act="gomonth" data-mk="${r.mk}"><td>${MES_C[r.i]}</td><td>${axisEurFull(r.I)}</td><td>${axisEurFull(r.E)}</td>
        <td class="${r.A < 0 ? 'neg' : r.A > 0 ? 'pos' : ''}">${axisEurFull(r.A)}</td><td>${axisEurFull(r.acc)}</td></tr>`).join('')}
    </tbody><tfoot><tr><td>Total</td><td>${axisEurFull(tI)}</td><td>${axisEurFull(tE)}</td><td class="${tI - tE < 0 ? 'neg' : 'pos'}">${axisEurFull(tI - tE)}</td><td></td></tr></tfoot></table>
    <p class="hint">Cifras en euros. Toca un mes para abrirlo.</p>
  </section>
  </div>`;
}
/** Euros sin decimales para la tabla, que tiene poco ancho. */
function axisEurFull(c) { return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(c / 100)); }

/** Primer paso de una cuenta aparte: pedir el saldo actual. */
function setupView(tab, title, ic, question, prefix, help) {
  return `<div class="cols one">
  <h1 class="title">${title}</h1>
  <section class="card setup">${ico(icon(ic), 'var(--soft)', 'lg')}<h2>Primer paso</h2>
    <p>${question}</p>
    <input id="${prefix}-start" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" aria-label="Saldo actual">
    <label class="field"><span>A fecha de</span><input id="${prefix}-date" type="date" value="${today()}"></label>
    <button class="primary" data-act="${prefix}setup">Empezar</button>
  </section>
  <p class="hint">${help}</p>
  </div>`;
}
const fundButtons = (kinds, action, suffix = '') => `<div class="fund-btns">${Object.entries(kinds).map(([k, v]) =>
  `<button data-act="${action}" data-kind="${k}">${ico(icon(v.icon), 'var(--soft)')}<span>${v.name}${suffix}</span></button>`).join('')}</div>`;

function viewCar() {
  if (S.car.start == null) {
    return setupView('coche', 'Hucha del coche', 'coche',
      '¿Cuánto dinero hay ahora mismo en la cuenta que usas para el coche? A partir de ahí la app lleva el saldo sola.', 'car',
      'Gasolina resta, BlaBlaCar suma y ninguno cuenta en tus gastos del mes. Solo cuando metes dinero tuyo (aportación) cuenta como gasto de Transporte.');
  }
  const bal = carBalance(), mk = ui.carMonth, st = carStats(mk), y = mk.slice(0, 4);
  const yearly = MES_C.map((_, i) => carStats(`${y}-${pad(i + 1)}`)), ys = carStats(y);
  const list = carMovs(mk).sort(byDateDesc);
  return `<div class="cols">
    <header class="hero fund">${art('coche')}<div class="main"><div class="lbl">Saldo de la hucha del coche</div>
      ${heroAmount(bal)}
      <p class="sub">${bal < 0 ? 'Falta dinero en la cuenta: añade una aportación' : 'Debería coincidir con lo que tienes en esa cuenta'}</p></div></header>
    ${fundButtons(CAR_KINDS, 'addcar')}
    <section class="month-sum">${periodNav(monthLabel(mk), periodSub(mk))}
      <div class="stats">${stat('Gasolina', eur(st.gas))}${stat('BlaBlaCar', eur(st.bla))}${st.net > 0 ? stat('Te costó', eur(st.net), 'neg') : stat('Te sobró', eur(-st.net || 0), 'hl')}</div>
    </section>
    ${st.apoNom ? `<p class="note">Este mes metiste ${eur(st.apoNom)} de tu nómina. Aparece como gasto de Transporte en tu resumen del mes.</p>` : ''}
    ${st.apoSav ? `<p class="note">Este mes pasaste ${eur(st.apoSav)} desde tus ahorros. Se ha restado de tu cuenta de ahorros.</p>` : ''}
    <aside class="aside"><section class="card"><h2>Coste neto por mes · ${y}</h2>
      ${barChart({
        labels: MES_C.map(m => m[0].toUpperCase()), series: [{ name: 'Coste neto', color: '#0E9A73', values: yearly.map(s => s.net) }], height: 140, active: Number(mk.slice(5)) - 1,
        tip: i => `${MESES[i]}\nGasolina ${eur(yearly[i].gas)}\nBlaBlaCar ${eur(yearly[i].bla)}\n${yearly[i].net > 0 ? 'Te costó ' + eur(yearly[i].net) : 'Te sobró ' + eur(-yearly[i].net)}`,
      })}
      <p class="hint">Gasolina menos BlaBlaCar. Por debajo de 0, BlaBlaCar pagó toda la gasolina y sobró.</p>
      <div class="sep"></div>
      <div class="kv"><span>Gasolina en ${y}</span><span>${eur(ys.gas)}</span></div>
      <div class="kv"><span>BlaBlaCar en ${y}</span><span>${eur(ys.bla)}</span></div>
      <div class="kv"><span>Dinero tuyo aportado en ${y}</span><span>${eur(ys.apo)}</span></div>
    </section></aside>
    <section class="movs"><h2>Movimientos de la hucha</h2>
      ${list.length ? dayList(list, rowCar, m => CAR_KINDS[m.kind].sign * m.amount)
        : `<div class="card">${empty('Nada apuntado este mes.', 'gasolina', 'Usa los botones de arriba para apuntar algo.')}</div>`}
    </section>
  </div>`;
}

function viewSavings() {
  if (S.savings.start == null) {
    return setupView('ahorros', 'Ahorros', 'ahorro',
      '¿Cuánto tienes ahora mismo en tu cuenta de ahorros? A partir de ahí la app lleva el saldo sola.', 'sav',
      'Después podrás meter dinero o sacarlo (por ejemplo, si compras algo con los ahorros). Lo que pases desde la nómina se resta de lo que te queda del mes.');
  }
  const bal = fundBalance('sav'), mk = ui.savMonth, st = savStats(mk), y = mk.slice(0, 4), now = today();
  const startMonth = periodOf(S.savings.startDate), nowMonth = curMonth();
  // Saldo a final de cada mes del año (solo desde que empezó la cuenta y hasta hoy).
  const ends = MES_C.map((_, i) => {
    const m = `${y}-${pad(i + 1)}`;
    if (m < startMonth || m > nowMonth) return null;
    return fundBalance('sav', m === nowMonth ? now : periodRange(m).to);
  });
  const ys = savStats(y), list = savMovs().filter(inPeriod(mk)).sort(byDateDesc);
  return `<div class="cols">
    <header class="hero fund">${art('ahorros')}<div class="main"><div class="lbl">Saldo de tu cuenta de ahorros</div>
      ${heroAmount(bal)}
      <p class="sub">Debería coincidir con lo que tienes en esa cuenta</p></div></header>
    ${fundButtons(SAV_KINDS, 'addsav', ' dinero')}
    <section class="month-sum">${periodNav(monthLabel(mk), periodSub(mk))}
      <div class="stats">${stat('Metido', eur(st.dep))}${stat('Sacado', eur(st.ret))}${stat('Variación', eurSigned(st.net), st.net < 0 ? 'neg' : 'hl')}</div>
    </section>
    <aside class="aside"><section class="card"><h2>Saldo a final de mes · ${y}</h2>
      ${barChart({
        labels: MES_C.map(m => m[0].toUpperCase()), series: [{ name: 'Saldo', color: '#E8762B', values: ends.map(v => v || 0) }], height: 140, active: Number(mk.slice(5)) - 1,
        tip: i => ends[i] == null ? `${MESES[i]}
Sin datos` : `${MESES[i]}
Saldo ${eur(ends[i])}
Metido ${eur(savStats(`${y}-${pad(i + 1)}`).dep)} · Sacado ${eur(savStats(`${y}-${pad(i + 1)}`).ret)}`,
      })}
      <div class="sep"></div>
      <div class="kv"><span>Metido en ${y}</span><span>${eur(ys.dep)}</span></div>
      <div class="kv"><span>Sacado en ${y}</span><span>${eur(ys.ret)}</span></div>
      <div class="kv"><span>Variación en ${y}</span><span>${eurSigned(ys.net)}</span></div>
    </section></aside>
    <section class="movs"><h2>Movimientos de ahorros</h2>
      ${list.length ? dayList(list, rowSav, m => SAV_KINDS[m.kind].sign * m.amount)
        : `<div class="card">${empty('Nada apuntado este mes.', 'ahorro', 'Usa los botones de arriba para meter o sacar dinero.')}</div>`}
    </section>
  </div>`;
}

function recCard() {
  const list = S.recurring.slice().sort((a, b) => recDate(a, a.n).localeCompare(recDate(b, b.n)));
  const total = (freq, savOnly) => sum(S.recurring.filter(r => r.freq === freq && (!savOnly || recSrc(r) === 'ahorros')));
  const monthly = total('mensual'), yearly = total('anual'), monthlySav = total('mensual', true), yearlySav = total('anual', true);
  const fromSav = c => c ? `<div class="kv of"><span>de ello, sale de ahorros</span><span>${eur(c)}</span></div>` : '';
  return `<section class="group" id="recs"><h2>Suscripciones y gastos fijos</h2><div class="card">
    <p class="kind-help">Se apuntan solos el día que toca, con la cantidad que indiques: como gasto o, si se cobran de ahorros, como dinero sacado de esa cuenta.</p>
    ${list.length ? `<div class="list">${list.map(r => {
        return row('button', act('editrec', r.id), recMark(r), esc(r.name),
          `${recEvery(r)} · próximo ${shortDate(recDate(r, r.n))}${recSrc(r) === 'ahorros' ? ' · de ahorros' : ''}`, eur(r.amount));
      }).join('')}</div>
      <div class="sep"></div>
      ${monthly ? `<div class="kv"><span>Total al mes</span><span>${eur(monthly)}</span></div>${fromSav(monthlySav)}` : ''}
      ${yearly ? `<div class="kv"><span>Total anual (pagos una vez al año)</span><span>${eur(yearly)}</span></div>${fromSav(yearlySav)}` : ''}` : ''}
    <button class="secondary" data-act="addrec">${icon('plus')}Añadir suscripción o gasto fijo</button>
  </div></section>`;
}

/** Saldo inicial y su fecha de una cuenta aparte, en Ajustes. */
const startGroup = (title, key, acc) => `<section class="group"><h2>${title}</h2><div class="card">
  <label class="field"><span>Saldo inicial</span><input data-${key}start inputmode="decimal" enterkeyhint="done" value="${amountText(acc.start)}"></label>
  <label class="field"><span>A fecha de</span><input data-${key}startdate type="date" value="${esc(acc.startDate)}"></label>
  <p class="hint">Usa esto si el saldo de la app no cuadra con el del banco.</p>
</div></section>`;

function viewSettings() {
  const undo = store.loadUndo();
  return `<div class="cols one">
  <h1 class="title">Ajustes</h1>
  <div class="settings">
  ${recCard()}
  <section class="group"><h2>Presupuesto mensual por categoría</h2><div class="card">
    ${catList('gasto').map(c => `<label class="set-row">${ico(icon(c.id), catInfo('gasto', c.id).color, 'sm')}<span>${esc(c.name)}</span>
      <input data-budget="${esc(c.id)}" inputmode="decimal" enterkeyhint="done" placeholder="Sin límite" value="${amountText(S.budgets[c.id])}"><em>€</em></label>`).join('')}
    <p class="hint">Déjalo vacío si no quieres límite. Se guarda al salir del campo.</p>
  </div></section>
  ${S.car.start != null ? startGroup('Hucha del coche', 'car', S.car) : ''}
  ${S.savings.start != null ? startGroup('Ahorros', 'sav', S.savings) : ''}
  <section class="group"><h2>Cómo se cuentan los meses</h2><div class="card">
    <div class="seg">${[['calendario', 'Calendario'], ['nomina', 'Según nómina']].map(([v, l]) =>
      `<button data-act="monthmode" data-v="${v}" class="${S.settings.monthMode === v ? 'on' : ''}" aria-pressed="${S.settings.monthMode === v}">${l}</button>`).join('')}</div>
    ${S.settings.monthMode === 'nomina' ? `<p class="kind-help">Cada mes empieza el día que cobras la nómina y termina el día antes de la siguiente.
      Si te pagan tarde, el mes se alarga solo. Solo cuentan los ingresos de la categoría Nómina.</p>
      <label class="set-row plain"><span>Una nómina cobrada a partir del día</span><input data-cutoff inputmode="numeric" enterkeyhint="done" value="${esc(S.settings.payCutoff)}"><em></em></label>
      <p class="hint">…cuenta para el mes siguiente. Ejemplo: cobrada el ${S.settings.payCutoff} de octubre, es la de noviembre.</p>`
    : '<p class="hint">Cada mes va del día 1 al último, como en el banco.</p>'}
  </div></section>
  ${window.Android && window.Android.openAlerts ? `<section class="group"><h2>Widget y avisos de pago</h2><div class="card">
    <p class="kind-help">Pon el widget en la pantalla de inicio y elige de qué apps detectar los pagos para apuntarlos.</p>
    <button class="primary" data-act="alerts">Configurar</button>
  </div></section>` : ''}
  <section class="group"><h2>Movimientos del banco</h2><div class="card">
    <p class="kind-help">Descarga los movimientos en la web o la app de tu banco (Excel o CSV) y ábrelos aquí. Se leen en este dispositivo y no se envían a ningún sitio.</p>
    <div class="actions"><button data-act="bank">${icon('import')}Importar movimientos</button></div>
    ${S.bank.last ? `<button class="danger" data-act="bankundo">Quitar los últimos movimientos importados</button>
      <p class="hint">Quita solo lo que se añadió el ${esc(shortDate(S.bank.last.date))}.</p>` : ''}
  </div></section>
  <section class="group"><h2>Copia de seguridad</h2><div class="card">
    <p class="kind-help">Guarda un archivo con todos tus datos (en Drive, descargas…). Te sirve si cambias de móvil o reinstalas la app.</p>
    <div class="actions"><button data-act="export">${icon('export')}Exportar copia</button><button data-act="import">${icon('import')}Importar copia</button></div>
    <p class="hint">${S.lastExport ? 'Última copia: ' + S.lastExport.split('-').reverse().join('/') : 'Aún no has hecho ninguna copia.'}</p>
    ${undo ? `<button class="danger" data-act="undoimport">Deshacer la última importación</button>
      <p class="hint">Recupera los datos que tenías antes de importar el ${esc(shortDate(undo.date))}.</p>` : ''}
  </div></section>
  <section class="group"><h2>Empezar de cero</h2><div class="card">
    <p class="kind-help">Borra todo lo que has apuntado y deja la app como recién instalada.</p>
    <button class="danger" data-act="openreset">Borrar todos los datos</button>
  </div></section>
  </div>
  <p class="about">Finanzas ${APP_VERSION} · ${S.movements.length + S.car.movements.length + S.savings.movements.length} movimientos · ${S.recurring.length} suscripciones · tus datos se guardan solo en este dispositivo</p>
  </div>`;
}

/**
 * Columna lateral de los ordenadores (en móvil y tableta no se ve): lo que hay en las cuentas aparte y los próximos
 * cobros. La navegación y el botón de añadir son #tabs y #fab, colocados encima con CSS.
 */
function renderSide() {
  const side = $('#side');
  if (!side) return;
  const accounts = [['coche', 'Hucha del coche', fundBalance('car')], ['ahorros', 'Ahorros', fundBalance('sav')]].filter(a => a[2] != null);
  // En el mes en curso los cobros pendientes ya salen en el centro.
  const pend = ui.tab === 'mes' && ui.month === curMonth() ? [] : pendingCharges(curMonth()).slice(0, 4);
  const total = accounts.reduce((t, a) => t + a[2], 0);
  side.innerHTML = `<div class="brand"><svg viewBox="0 0 512 512" aria-hidden="true"><path fill="#3446D8" d="M0 0h336v336H0z"/><path fill="#FFC64A" d="M360 0h152v196H360z"/><path fill="#FF9ACB" d="M360 220h152v116H360z"/><path fill="#FF9B73" d="M0 360h196v152H0z"/><path fill="#5FD08F" d="M220 360h292v152H220z"/></svg>Finanzas</div><div class="side-scroll">
    ${accounts.length ? `<section><h2>En tus cuentas</h2>${amountHTML(eur(total), 'total')}
      ${accounts.map(([tab, name, bal]) => `<button class="acct ${tab}" data-act="tab" data-tab="${tab}">
        ${icon(tab === 'coche' ? 'coche' : 'ahorro')}<span>${name}</span><b class="${bal < 0 ? 'neg-text' : ''}">${eur(bal)}</b></button>`).join('')}</section>` : ''}
    ${pend.length ? `<section><h2>Próximos cobros</h2>${pend.map(p => `<div class="next">${recMark(p.r, 'xs')}
      <span><b>${esc(p.r.name)}</b><small>${shortDate(p.date)}</small></span><span>${eur(p.r.amount)}</span></div>`).join('')}</section>` : ''}
  </div>`;
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let enterTimer;

/**
 * Pinta la pestaña actual. `enter` ('tab', 'next' o 'prev') activa las animaciones de entrada; solo se pasa al abrir
 * la app y al cambiar de pestaña o de periodo, nunca al filtrar, editar o volver a la app.
 */
function render(enter) {
  if (POP) return renderPop(enter);
  const views = { mes: viewMonth, anio: viewYear, coche: viewCar, ahorros: viewSavings, ajustes: viewSettings };
  const view = $('#view');
  stopCount();
  clearTimeout(enterTimer);
  view.className = '';
  document.body.dataset.tab = ui.tab;
  $('meta[name="theme-color"]').content = TAB_COLORS[ui.tab];
  view.innerHTML = views[ui.tab]();
  native('setBars', getComputedStyle(document.body).getPropertyValue('--bg').trim());
  renderSide();
  const tabs = [...document.querySelectorAll('#tabs button')];
  tabs.forEach(b => {
    b.classList.toggle('on', b.dataset.tab === ui.tab);
    if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $('#tabs').style.setProperty('--i', tabs.findIndex(b => b.dataset.tab === ui.tab));
  $('#fab').classList.toggle('off', ui.tab !== 'mes' && ui.tab !== 'anio'); // en pantallas anchas se ve siempre
  hideTip();
  if (!enter || reducedMotion()) return;
  void view.offsetWidth; // reinicia la animación si ya estaba puesta
  view.className = 'enter enter-' + enter;
  enterTimer = setTimeout(() => { view.className = ''; }, 1100);
  if ($('#view [data-count]')) countTo($('#view [data-count]'), 0);
}

let counting = null;
function stopCount() {
  if (!counting) return;
  cancelAnimationFrame(counting.frame);
  clearTimeout(counting.timer);
  counting.done();
  counting = null;
}
/** Cuenta en ~600 ms desde `from` (céntimos) hasta el valor de `el`. El temporizador asegura el valor final. */
function countTo(el, from) {
  stopCount();
  const to = Number(el.dataset.count);
  if (from === to || reducedMotion()) return;
  const show = k => {
    const c = k < 1 ? Math.round(from + (to - from) * k) : to;
    el.style.setProperty('--w', fitW(eur(c)));
    el.innerHTML = smallDec(eur(c));
  };
  const job = counting = { done: () => show(1) };
  let t0;
  const step = t => {
    if (t0 === undefined) t0 = t;
    const p = Math.min(1, (t - t0) / 600);
    show(p < 1 ? 1 - Math.pow(1 - p, 3) : 1);
    if (p < 1) job.frame = requestAnimationFrame(step);
  };
  show(0);
  job.frame = requestAnimationFrame(step);
  job.timer = setTimeout(stopCount, 800);
}

/** Repinta tras guardar un movimiento: la cifra cuenta desde la anterior. */
function renderSaved() {
  const hero = $('#view [data-count]'), before = hero && Number(hero.dataset.count);
  render();
  const now = $('#view [data-count]');
  if (now && hero) countTo(now, before);
}

/* =====================================================================
   Formularios (hoja inferior)
   ===================================================================== */

function openMovForm(id) {
  const m = id && S.movements.find(x => x.id === id);
  const month = ui.tab === 'mes' ? ui.month : curMonth();
  ui.form = m
    ? { kind: 'mov', id: m.id, created: m.created, type: m.type, amount: amountText(m.amount), category: m.category, sub: m.sub || null, date: m.date, note: m.note || '', back: (m.back || []).slice() }
    : { kind: 'mov', type: 'gasto', amount: '', category: null, sub: null, date: month === curMonth() ? today() : periodRange(month).from, note: '', auto: true };
  renderSheet(!m);
}

/** Formulario de un gasto nuevo con datos ya puestos; se guarda al pulsar Añadir. */
function openDraft({ amount = '', note = '', category = null, sub = null, date = today() }) {
  ui.form = { kind: 'mov', type: 'gasto', amount, category, sub: sub || null, date, note, auto: !category };
  if (!category) autoCategory();
  renderSheet(!amount);
}
/** Mientras no se elija una categoría a mano, la pone según la nota. Devuelve si ha cambiado. */
function autoCategory() {
  const f = ui.form, g = guesser(f.type)(f.note), before = f.category;
  f.category = g ? g.category : null;
  f.sub = (g && g.sub) || null;
  return before !== f.category;
}

/** Apunta la frase de la tarjeta. Si falta la cantidad o no se sabe la categoría, abre el formulario con lo que haya. */
function saveQuick() {
  const text = $('#q').value;
  if (!text.trim()) return $('#q').focus();
  const q = parseQuick(text), amount = parseAmount(q.amount), date = daysAgo(q.daysAgo), g = guesser('gasto')(q.note);
  $('#q').blur();
  if (S.car.start != null && /\b(gasolina|gasoil|diesel|repostar)\b/.test(plain(q.note))) {
    openFundForm('car', null, 'gasolina');
    Object.assign(ui.form, { amount: q.amount, date, note: plain(q.note) === 'gasolina' ? '' : q.note });
    return renderSheet();
  }
  if (!(amount > 0 && amount <= MAX_AMOUNT) || !g) return openDraft({ amount: q.amount, note: q.note, date });
  const m = Object.assign({ id: uid(), type: 'gasto', category: g.category, amount, date, note: q.note, created: Date.now() }, g.sub ? { sub: g.sub } : {});
  S.movements.push(m);
  ui.quickId = m.id;
  const ok = persist();
  if (POP) return popSaved(ok, m, 'edit', catInfo('gasto', m.category).name);
  renderSaved();
  toast('Apuntado en ' + catInfo('gasto', m.category).name + (periodOf(date) === ui.month ? '' : ' (' + monthLabel(periodOf(date)) + ')'));
}

/**
 * Enlaces con los que otros (el acceso directo del icono, un widget, una automatización) abren la app para apuntar:
 * #nuevo, #banco, #apuntar=texto y #pagos=lista (los que detecta la app de Android). Va tras la almohadilla para que no llegue al servidor. Un enlace puede venir de
 * cualquier sitio: solo rellena el formulario, nunca guarda.
 */
function openLink() {
  const link = location.hash.match(/^#(nuevo|banco|apuntar=(.*)|pagos=(.*))$/s);
  if (!link) return false;
  history.replaceState(null, '', location.pathname + location.search);
  if (splash) splash.remove();
  if (link[1] === 'banco') openBank();
  else if (link[1] === 'nuevo') openDraft({});
  else if (link[3] !== undefined) {
    let list = null;
    try { list = parseJson(decodeURIComponent(link[3])); } catch (e) { /* enlace mal formado */ }
    // En la ventanita, si no se estaba usando ya, la hoja de pagos es lo único que hay.
    if (POP && !ui.form && !$('#pop').innerHTML) pop.direct = true;
    openPayments(list);
    if (pop.direct && !ui.form) { pop.direct = false; renderPop('in'); }
  }
  else {
    let text = '';
    try { text = decodeURIComponent(link[2]); } catch (e) { text = link[2]; }
    const q = parseQuick(cleanText(text, 300));
    openDraft({ amount: q.amount, note: q.note, date: daysAgo(q.daysAgo) });
  }
  return true;
}

/* ---------- Importar del banco ---------- */

/** Cuentas de las que puede venir un movimiento. La del coche y la de ahorros solo están si se han creado. */
const ACCOUNTS = { normal: 'Normal', coche: 'Coche', ahorros: 'Ahorros' };
const accounts = () => ['normal', S.car.start != null && 'coche', S.savings.start != null && 'ahorros'].filter(Boolean);

/** Pagos detectados por la app de Android que faltan por apuntar, los más antiguos primero. */
function pendingPays() {
  const list = parseJson(native('pendingPayments'));
  return (Array.isArray(list) ? list : []).filter(p => Array.isArray(p) && Number.isInteger(Number(p[0]))).sort((a, b) => a[0] - b[0]);
}
/** Dice a la app de Android qué pagos (por su hora) ya están resueltos. */
function paymentsDone(times) {
  if (!times.length) return;
  native('paymentsDone', times.join(','));
  window.onPaymentsChanged();
}

/** La app de Android avisa al volver a ella o al llegar un pago: se actualiza la tarjeta sin perder lo escrito. */
window.onPaymentsChanged = () => {
  if (ui.form || ui.tab !== 'mes' || pop.done || pendingPays().length === ui.pays && (POP || deaf() === ui.deaf)) return;
  const q = $('#q'), focused = q && document.activeElement === q, y = scrollY;
  const text = q && q.value, from = q && q.selectionStart, to = q && q.selectionEnd;
  render();
  const now = $('#q');
  if (q && now) {
    now.value = text;
    if (focused) { now.focus({ preventScroll: true }); now.setSelectionRange(from, to); }
  }
  scrollTo(0, y);
};

/**
 * Abre la hoja de revisión con pagos [[hora en ms, céntimos, comercio, cuenta?], …], de un enlace #pagos= o de la app de
 * Android. Con céntimos negativos es dinero recibido (un Bizum). La hora identifica el pago: si se vuelve a enviar uno ya revisado, no se ofrece otra vez.
 */
function openPayments(list) {
  const sent = (Array.isArray(list) ? list : []).slice(0, 100);
  const rows = sent.map(p => {
    const t = Array.isArray(p) ? Number(p[0]) : NaN, given = Number(p && p[1]) < 0, cents = cleanAmount(p && Math.abs(p[1]));
    if (!cents || !(t > 1e12 && t <= Date.now() + 6e4)) return null;
    const acc = accounts().includes(p[3]) ? p[3] : 'normal';
    return { date: ymd(new Date(t)), amount: given ? cents : -cents, text: cleanText(p[2], 80).trim() || (given ? 'Dinero recibido' : 'Pago con tarjeta'), key: 'pago|' + t, acc };
  }).filter(Boolean);
  const all = bankRows(rows), offered = new Set(all.map(r => r.key));
  // Lo que no se va a ofrecer (ya revisado o no válido) deja de estar pendiente.
  paymentsDone(sent.map(p => (Array.isArray(p) ? Number(p[0]) : NaN)).filter(t => Number.isInteger(t) && !offered.has('pago|' + t)));
  if (!rows.length) return toast('Ese enlace no trae ningún pago');
  // Si ya se estaban revisando otros pagos, estos se suman a ellos.
  const open = ui.form && ui.form.pays ? ui.form.rows : [];
  const fresh = all.filter(r => !open.some(o => o.hash === r.hash));
  ui.form = { kind: 'bank', pays: true, rows: open.concat(fresh), old: rows.length - all.length };
  renderSheet();
}

function openBank() { ui.form = { kind: 'bank', rows: null, acc: 'normal' }; renderSheet(); }

function pickBank() {
  const inp = document.createElement('input'), form = ui.form;
  inp.type = 'file'; // sin filtro de tipo, como en importBackup()
  inp.className = 'hidden';
  inp.onchange = () => {
    const file = inp.files && inp.files[0];
    inp.remove();
    if (!file) return;
    if (file.size > 10e6) return toast('Ese archivo es demasiado grande');
    readBankFile(file).then(rows => {
      if (ui.form !== form) return;
      if (!rows.length) return toast('No encuentro movimientos en ese archivo');
      form.rows = bankRows(rows.slice(0, 3000).map(r => Object.assign(r, { acc: form.acc })));
      form.old = Math.min(rows.length, 3000) - form.rows.length;
      renderSheet();
    }, e => toast(e.message === 'xls' ? 'Es un Excel antiguo (.xls): ábrelo y guárdalo como .xlsx o CSV'
      : e.message === 'pdf' ? 'Es un PDF: descárgalo en Excel o CSV' : 'No se pudo leer ese archivo'));
  };
  document.body.appendChild(inp);
  inp.click();
}

const dayNumber = d => Date.parse(d + 'T00:00:00Z') / 864e5;
/**
 * Lo que ya entra (+) o sale (−) de cada cuenta, para emparejarlo con el banco. Un traspaso está en las dos cuentas, así
 * que verlo en los dos archivos no lo apunta dos veces.
 */
function accountPool(acc) {
  // El próximo cobro de las suscripciones, que se apuntará solo.
  const next = fromSavings => S.recurring.filter(r => (recSrc(r) === 'ahorros') === fromSavings).map(r => ({ date: recDate(r, r.n), amount: -r.amount }));
  const signed = (list, kinds) => list.map(m => ({ date: m.date, amount: kinds[m.kind].sign * m.amount }));
  if (acc === 'coche') return signed(S.car.movements, CAR_KINDS);
  if (acc === 'ahorros') return signed(savMovs(), SAV_KINDS).concat(next(true));
  // De los ahorros, sin los cobros de suscripciones ni lo que entra de otro sitio: no pasan por la cuenta normal.
  const transfers = S.savings.movements.filter(m => !m.rec && !(m.kind === 'deposito' && savSrc(m) === 'fuera'));
  return S.movements.map(m => ({ date: m.date, amount: m.type === 'ingreso' ? m.amount : -m.amount }))
    .concat(S.movements.flatMap(m => m.back || []).map(b => ({ date: b.date, amount: b.amount })))
    .concat(signed(transfers, SAV_KINDS).map(p => ({ date: p.date, amount: -p.amount })))
    .concat(next(false))
    .concat(S.car.movements.filter(m => m.src !== 'ahorros').map(m => ({ date: m.date, amount: m.kind === 'blablacar' ? m.amount : -m.amount })));
}

/**
 * Gastos de los que un dinero recibido puede ser la parte de otra persona: los ya apuntados y los de la misma hoja (que se
 * apuntan a la vez), de dos meses antes a una semana después y con bastante por devolver.
 */
function sharedWith(r, rows) {
  const day = dayNumber(r.date), near = d => { const n = day - dayNumber(d); return n >= -7 && n <= 60; };
  const name = m => m.note || (m.sub && subName('gasto', m.category, m.sub)) || catInfo('gasto', m.category).name;
  return S.movements.filter(m => m.type === 'gasto' && near(m.date) && netCost(m) >= r.amount)
    .map(m => ({ v: 'back|m|' + m.id, name: name(m), date: m.date, amount: m.amount }))
    .concat(rows.filter(o => o.acc === 'normal' && !o.dup && -o.amount >= r.amount && near(o.date))
      .map(o => ({ v: 'back|r|' + o.hash, name: o.note, date: o.date, amount: -o.amount })))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40);
}
/** Propone el gasto de la última semana del que lo recibido es la parte justa entre 2 (antes que entre 3, 4…) si solo hay uno. */
function shareGuess(r, rows) {
  const near = sharedWith(r, rows).filter(s => Math.abs(dayNumber(r.date) - dayNumber(s.date)) <= 7);
  for (let n = 2; n <= 6; n++) {
    const hits = near.filter(s => Math.abs(s.amount / n - r.amount) < 1);
    if (hits.length) return hits.length === 1 ? hits[0].v : '';
  }
  return '';
}

/** Destino propuesto para un movimiento según su cuenta; '' si no está claro. */
function bankGuess(r, guess, rows) {
  const out = r.amount < 0, text = plain(r.text);
  if (r.acc === 'ahorros') return out ? 'sav|retirada|' : /\b(interes|intereses|remunera)/.test(text) ? 'sav|deposito|fuera' : '';
  if (r.acc === 'coche') {
    if (!out) return /\bbla ?bla/.test(text) ? 'car|blablacar|' : '';
    const g = guess.gasto(r.note);
    return g && !['coche', 'transporte'].includes(g.category) ? '' : 'car|gasolina|';
  }
  const type = out ? 'gasto' : 'ingreso', share = out ? '' : shareGuess(r, rows), g = guess[type](r.note);
  return share || (g ? [type, g.category, g.sub || ''].join('|') : '');
}

/** Prepara lo leído del banco: quita lo ya revisado, detecta lo ya apuntado a mano y propone destino. */
function bankRows(rows) {
  const seen = new Set(S.bank.seen), times = {}, guess = { gasto: guesser('gasto'), ingreso: guesser('ingreso') };
  const list = rows.map(r => {
    const acc = r.acc || 'normal';
    // Dos cafés iguales el mismo día son dos movimientos: se numeran. La cuenta solo entra en la huella si no es la
    // normal, para que sigan valiendo las ya guardadas.
    const base = (acc === 'normal' ? '' : acc + '|') + (r.key || `${r.date}|${r.amount}|${plain(r.text)}`), n = times[base] = (times[base] || 0) + 1;
    return Object.assign({ hash: bankHash(base + '|' + n), note: cleanConcept(r.text), v: '', dup: false }, r, { acc });
  }).filter(r => !seen.has(r.hash) && r.date <= today());
  // Se empareja uno a uno por cuenta, cantidad y fecha cercana.
  const byAmount = new Map();
  for (const acc of new Set(list.map(r => r.acc))) for (const p of accountPool(acc)) {
    const key = acc + p.amount;
    byAmount.set(key, (byAmount.get(key) || []).concat(p));
  }
  // Los pagos del móvil traen su fecha exacta; con más margen, el café de ayer taparía el de hoy.
  for (let gap = 0; gap <= (rows[0] && rows[0].key ? 0 : 4); gap++) for (const r of list) {
    const hit = !r.dup && (byAmount.get(r.acc + r.amount) || []).find(p => !p.used && Math.abs(dayNumber(p.date) - dayNumber(r.date)) === gap);
    if (hit) { hit.used = r.dup = true; r.v = '-'; }
  }
  for (const r of list) if (!r.dup) r.v = bankGuess(r, guess, list);
  return list.sort((a, b) => b.date.localeCompare(a.date));
}
const bankKey = r => plain(r.note).replace(/\b\d+\b/g, '').trim() + (r.amount < 0 ? '-' : '+');

/** Destinos posibles de un movimiento del banco según su cuenta, como opciones de un <select>. */
function bankOptions(r) {
  const out = r.amount < 0, type = out ? 'gasto' : 'ingreso', opt = (v, l) => `<option value="${esc(v)}"${v === r.v ? ' selected' : ''}>${esc(l)}</option>`;
  const cats = () => catList(type).map(c => {
    const subs = subList(type, c.id);
    return subs.length ? `<optgroup label="${esc(c.name)}">${subs.map(s => opt(`${type}|${c.id}|${s.id}`, `${c.name} · ${s.name}`)).join('')}</optgroup>` : opt(`${type}|${c.id}|`, (out ? '' : 'Ingreso · ') + c.name);
  }).join('');
  const sav = S.savings.start != null, car = S.car.start != null;
  let list;
  if (r.acc === 'coche') list = out ? opt('car|gasolina|', 'Gasolina (hucha del coche)') + cats()
    : opt('car|blablacar|', 'BlaBlaCar') + opt('car|aportacion|nomina', 'Aportación de la nómina') + (sav ? opt('car|aportacion|ahorros', 'Aportación de ahorros') : '');
  else if (r.acc === 'ahorros') list = out ? opt('sav|retirada|', 'Sacar de ahorros') + (car ? opt('car|aportacion|ahorros', 'Aportación a la hucha del coche') : '')
    : opt('sav|deposito|nomina', 'Meter: de la nómina') + opt('sav|deposito|fuera', 'Meter: de otro sitio');
  else {
    const shared = out ? [] : sharedWith(r, ui.form.rows);
    list = (shared.length ? `<optgroup label="Restarlo de un gasto">${shared.map(s => opt(s.v, `Su parte de ${s.name} · ${eur(s.amount)} · ${shortDate(s.date)}`)).join('')}</optgroup>` : '') + cats() + (out
    ? (sav ? opt('sav|deposito|', 'Pasado a ahorros') : '') + (car ? opt('car|gasolina|', 'Gasolina (hucha del coche)') + opt('car|aportacion|', 'Aportación a la hucha del coche') : '')
    : (car ? opt('car|blablacar|', 'BlaBlaCar (hucha del coche)') : '') + (sav ? opt('sav|retirada|', 'Sacado de ahorros') : ''));
  }
  return opt('', 'Elige…') + opt('-', 'No apuntar') + list;
}
const bankReady = () => ui.form.rows.filter(r => r.v && r.v !== '-').length;
const bankLabel = () => { const n = bankReady(); return n ? `Apuntar ${n} ${n > 1 ? 'movimientos' : 'movimiento'}` : 'Guardar'; };

function renderBank() {
  const f = ui.form, several = accounts().length > 1;
  if (!f.rows) return showSheet('bank', 'Importar del banco', `${several ? `<h4>¿De qué cuenta son?</h4><div class="seg">${accounts().map(a =>
      `<button data-act="bankacc" data-v="${a}" class="${f.acc === a ? 'on' : ''}" aria-pressed="${f.acc === a}">${ACCOUNTS[a]}</button>`).join('')}</div>` : ''}<ol class="steps"><li>Entra en la web o la app de tu banco y descarga los movimientos de tu cuenta en <b>Excel</b> o <b>CSV</b>.</li>
      <li>Elige aquí ese archivo.</li><li>Revisa las categorías y pulsa Apuntar.</li></ol>
    <p class="note">El archivo se lee en este dispositivo y no se envía a ningún sitio. Puedes importar cuando quieras: lo que ya revisaste no vuelve a salir.</p>`,
  '<button class="primary" data-act="bankfile">Elegir archivo</button>');
  if (!f.rows.length) return showSheet('bank', f.pays ? 'Pagos del móvil' : 'Importar del banco', empty('No hay nada nuevo.', 'list', f.pays ? 'Ya habías revisado esos pagos.' : 'Ya habías revisado todos los movimientos de ese archivo.'), '<button class="primary" data-act="close">Cerrar</button>');
  const mixed = f.pays && new Set(f.rows.map(r => r.acc)).size > 1;
  const part = (title, help, test) => {
    const rows = f.rows.map((r, i) => [r, i]).filter(([r]) => test(r));
    return rows.length ? `<h4>${title} (${rows.length})</h4>${help ? `<p class="kind-help">${help}</p>` : ''}<div class="list">${rows.map(([r, i]) => `
      <label class="bank-row"><span class="rt"><span class="rn">${esc(r.note)}</span><span class="rs">${shortDate(r.date)}${mixed ? ' · ' + ACCOUNTS[r.acc] : ''}</span></span>
        <span class="ra ${r.amount > 0 ? 'pos' : ''}">${eurSigned(r.amount)}</span><select data-bank="${i}"${r.v ? '' : ' class="todo"'}>${bankOptions(r)}</select></label>`).join('')}</div>` : '';
  };
  // En la PWA los pagos solo vuelven si se reenvían; la APK los guarda hasta que se resuelven.
  const again = f.pays && !(window.Android && window.Android.paymentsDone) ? 'Lo que dejes sin elegir no se apunta.' : 'Lo que dejes sin elegir no se apunta y volverá a salir la próxima vez.';
  showSheet('bank', f.pays ? 'Pagos por apuntar' : 'Revisa los movimientos', (several && !f.pays ? `<p class="kind-help">Cuenta: <b>${ACCOUNTS[f.acc]}</b></p>` : '')
    + part('Elige la categoría', 'Al elegir una, se pone también en los demás del mismo sitio. ' + again, r => !r.v)
    + part('Categoría propuesta', '', r => r.v && !r.dup) + part('Parece que ya están apuntados', 'Coinciden en cantidad y fecha con algo que ya tienes o con un gasto fijo que está al caer. Si no es el mismo, elige su categoría.', r => r.dup)
    + (f.old ? `<p class="hint">${f.old} ${f.old > 1 ? 'movimientos ya revisados no se muestran' : 'movimiento ya revisado no se muestra'}.</p>` : ''),
  `<button class="primary" data-act="banksave">${bankLabel()}</button>`);
}

function chooseBank(el) {
  const rows = ui.form.rows, r = rows[el.dataset.bank], key = bankKey(r);
  r.v = el.value;
  for (const [i, o] of rows.entries()) if (o !== r && !o.v && r.v && !r.v.startsWith('back|') && o.acc === r.acc && bankKey(o) === key) o.v = r.v;
  document.querySelectorAll('[data-bank]').forEach(s => { s.value = rows[s.dataset.bank].v; s.classList.toggle('todo', !s.value); });
  $('[data-act="banksave"]').textContent = bankLabel();
}

function saveBank() {
  const rows = ui.form.rows.filter(r => r.v), n = bankReady(), now = Date.now();
  if (!rows.length) return toast('Elige la categoría de alguno');
  // Lo que pagan otros se resta de su gasto, que puede ser uno de esta misma hoja. Se comprueba antes de tocar nada.
  const isBack = r => r.v.startsWith('back|'), left = new Map();
  for (const r of rows.filter(isBack)) {
    const [, from, id] = r.v.split('|'), row = from === 'r' && ui.form.rows.find(o => o.hash === id), m = from === 'm' && S.movements.find(x => x.id === id);
    if (row ? !row.v.startsWith('gasto|') : !m) return toast(row ? `Pon la categoría de «${row.note}» para restarle lo que te han dado` : 'Ese gasto ya no está: elige otro');
    if (!left.has(r.v)) left.set(r.v, row ? -row.amount : netCost(m));
    left.set(r.v, left.get(r.v) - r.amount);
    if (left.get(r.v) < 0) return toast(`Te dan más de lo que costó «${row ? row.note : m.note || catInfo('gasto', m.category).name}»`);
  }
  const ids = [], made = new Map();
  rows.sort((a, b) => isBack(a) - isBack(b)).forEach((r, i) => {
    S.bank.seen.push(r.hash);
    if (r.v === '-') return;
    // El tercer campo es el subtipo de una categoría o, en las cuentas aparte, de dónde sale el dinero.
    const [to, kind, extra] = r.v.split('|'), m = { id: uid() + '-' + i.toString(36), amount: Math.abs(r.amount), date: r.date, note: r.note, created: now + i };
    ids.push(m.id);
    if (to === 'back') {
      const cost = kind === 'r' ? made.get(extra) : S.movements.find(x => x.id === extra);
      cost.back = (cost.back || []).concat(m);
      return;
    }
    made.set(r.hash, m);
    if (to === 'sav') S.savings.movements.push(Object.assign(m, { kind }, kind === 'deposito' ? { src: extra || 'nomina' } : {}));
    else if (to === 'car') S.car.movements.push(Object.assign(m, { kind }, kind === 'aportacion' ? { src: extra || 'nomina' } : {}));
    else S.movements.push(Object.assign(m, { type: to, category: kind }, extra ? { sub: extra } : {}));
  });
  S.bank.seen = S.bank.seen.slice(-SEEN_MAX);
  if (n) S.bank.last = { date: today(), ids, seen: rows.map(r => r.hash) };
  const saved = persist(), pays = ui.form.pays;
  pop.direct = false;
  closeSheet();
  // Los pagos con destino (también «No apuntar») dejan de estar pendientes, solo si se han podido guardar.
  if (pays && saved) paymentsDone(rows.map(r => r.key.slice(5)));
  if (POP) return saved ? popDone(n ? `${n} ${n > 1 ? 'pagos apuntados' : 'pago apuntado'}` : 'Guardado') : popReload();
  render();
  toast(n ? `${n} ${n > 1 ? 'movimientos apuntados' : 'movimiento apuntado'}` : 'Guardado');
}

/** Quita solo lo que añadió la última importación del banco; lo apuntado después se conserva. */
function undoBank() {
  const last = S.bank.last;
  if (!last || !confirm(`Se quitarán los movimientos que añadiste de golpe el ${shortDate(last.date)}. ¿Continuar?`)) return;
  const ids = new Set(last.ids), seen = new Set(last.seen), keep = m => !ids.has(m.id);
  for (const box of [S, S.savings, S.car]) box.movements = box.movements.filter(keep);
  for (const m of S.movements) if (m.back) { m.back = m.back.filter(keep); if (!m.back.length) delete m.back; }
  S.bank = { seen: S.bank.seen.filter(h => !seen.has(h)), last: null };
  persist();
  render();
  toast('Movimientos quitados');
}

function openRecForm(id) {
  const r = id && S.recurring.find(x => x.id === id);
  ui.form = r
    ? { kind: 'rec', id: r.id, created: r.created, amount: amountText(r.amount), note: r.name, category: r.category, sub: r.sub || null, src: recSrc(r), freq: r.freq, date: recDate(r, r.n), img: r.img }
    : { kind: 'rec', amount: '', note: '', category: 'suscrip', sub: null, src: 'nomina', freq: 'mensual', date: today() };
  renderSheet(!r);
}

/** Formulario de una cuenta aparte: fund = 'car' (hucha del coche) o 'sav' (ahorros). */
function openFundForm(fund, id, kind) {
  const m = id && FUNDS[fund].store().movements.find(x => x.id === id);
  const month = fund === 'car' ? ui.carMonth : ui.savMonth;
  ui.form = m
    ? { kind: fund, id: m.id, created: m.created, fk: m.kind, src: !SOURCES[m.kind] ? 'nomina' : fund === 'car' ? carSrc(m) : savSrc(m), amount: amountText(m.amount), date: m.date, note: m.note || '' }
    : { kind: fund, fk: kind || Object.keys(FUNDS[fund].kinds)[0], src: 'nomina', amount: '', date: month === curMonth() ? today() : periodRange(month).from, note: '' };
  renderSheet(!m);
}

function readForm() {
  const f = ui.form;
  if (!f) return;
  f.amount = $('#f-amount').value;
  f.date = $('#f-date').value;
  f.note = $('#f-note').value;
  if ($('#b-amount')) { f.backAmount = $('#b-amount').value; f.backNote = $('#b-note').value; }
}

const formMark = () => recMark({ name: ui.form.note, img: ui.form.img, category: ui.form.category }, 'lg');

/** Deja elegir una imagen y la guarda en el formulario, recortada y reducida para que ocupe pocos KB. */
function pickPhoto() {
  const inp = document.createElement('input'), form = ui.form;
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.className = 'hidden';
  inp.onchange = () => {
    const file = inp.files && inp.files[0];
    inp.remove();
    if (!file) return;
    readPhoto(file).then(img => {
      if (ui.form !== form) return; // se cerró el formulario mientras tanto
      readForm();
      form.img = img;
      renderSheet();
    }, () => toast('No se pudo abrir esa imagen'));
  };
  document.body.appendChild(inp);
  inp.click();
}
/** JPEG cuadrado de 128px. Se recorta por el centro; las imágenes muy alargadas (logos) se ven enteras sobre blanco. */
async function readPhoto(file) {
  const url = URL.createObjectURL(file), im = new Image();
  try {
    im.src = url;
    await im.decode();
    const N = 128, w = im.naturalWidth || N, h = im.naturalHeight || N, long = Math.max(w, h), short = Math.min(w, h);
    const k = N / (long / short > 1.8 ? long : short), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = N;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, N, N);
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, (N - w * k) / 2, (N - h * k) / 2, w * k, h * k);
    const img = [.85, .6, .35].map(q => c.toDataURL('image/jpeg', q)).find(isPhoto);
    if (!img) throw new Error('imagen no válida');
    return img;
  } finally { URL.revokeObjectURL(url); }
}

const catChip = (type, c) => `${ico(icon(c.id), catInfo(type, c.id).color, 'xs')}<span>${esc(c.name)}</span>`;

/** Parte del formulario de un gasto con lo que otros te han devuelto de él. Los campos solo salen si se piden. */
function backFields(f) {
  const list = f.back || [], paid = parseAmount(f.amount);
  return `<div class="backs">${list.length ? `<p class="sub-label">Te han devuelto</p>
    <div class="list">${list.map(b => `<div class="back-row"><span>${esc(b.note || 'Sin nombre')}<small>${shortDate(b.date)}</small></span><b>+${eur(b.amount)}</b>
      <button class="x" data-act="bdel" data-id="${esc(b.id)}" aria-label="Quitar ${esc(eur(b.amount))}">${icon('x')}</button></div>`).join('')}</div>
    ${paid >= sum(list) ? `<div class="kv"><span>Te ha costado</span><span>${eur(paid - sum(list))}</span></div>` : ''}` : ''}
    ${f.backOpen ? `<div class="back-new"><label class="field"><span>¿Cuánto te han dado?</span><input id="b-amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" value="${esc(f.backAmount || '')}"></label>
      <label class="field"><span>¿Quién? (opcional)</span><input id="b-note" enterkeyhint="done" autocomplete="off" maxlength="80" placeholder="p. ej. Ana" value="${esc(f.backNote || '')}"></label></div>`
    : `<button class="secondary" data-act="bopen">${list.length ? 'Añadir a otra persona' : 'Alguien me ha pagado su parte'}</button>`}</div>`;
}

/** Control segmentado «de dónde sale el dinero» (ver SOURCES). */
const sourceSeg = (key, src) => `<div class="seg">${Object.entries(SOURCES[key]).map(([k, v]) =>
  `<button data-act="fsrc" data-v="${k}" class="${src === k ? 'on' : ''}">${v.name}</button>`).join('')}</div>`;

/**
 * Pinta la hoja en tres zonas: cabecera y pie siempre a la vista, y en medio lo que se desplaza.
 * `kind` es el tipo de formulario (`ui.form.kind`).
 */
function showSheet(kind, title, body, foot) {
  const sheet = $('#sheet'), panel = $('#panel'), old = $('#panel .sh-body'), scroll = old ? old.scrollTop : 0;
  const opening = sheet.classList.contains('hidden') || sheet.classList.contains('closing');
  // Al tocar una opción el panel se repinta: se cierra el teclado para que se vea el formulario entero.
  // Quien va con el teclado físico (foco visible) se queda en la misma opción.
  const focused = panel.contains(document.activeElement) ? document.activeElement : null;
  const keep = focused && focused.matches('button:focus-visible') ? selectorOf(focused) : '';
  if (focused) focused.blur();
  if (opening) opener = document.activeElement && document.activeElement !== document.body ? selectorOf(document.activeElement) : '';
  panel.dataset.kind = kind;
  panel.setAttribute('aria-label', title);
  panel.innerHTML = `<div class="sh-head"><h3>${title}</h3><button class="x" data-act="close" aria-label="Cerrar">${icon('x')}</button></div>
    <div class="sh-body">${body}</div>
    <div class="sh-foot">${foot}</div>`;
  clearTimeout(sheetTimer);
  clearTimeout(popTimer);
  pop.done = null;
  document.body.classList.remove('pop-out');
  lockScroll();
  sheet.classList.remove('hidden', 'closing');
  fitViewport();
  $('#panel .sh-body').scrollTop = opening ? 0 : scroll; // al tocar un chip se repinta sin moverse
  const target = keep ? $(keep, panel) : opening ? panel : null;
  if (target) target.focus({ preventScroll: true });
}

/** Selector para volver a encontrar un botón después de repintar. */
let opener = '';
function selectorOf(el) {
  if (el.id) return '#' + CSS.escape(el.id);
  if (!el.dataset.act) return '';
  return `${el.closest('#side') ? '#side ' : ''}[data-act="${el.dataset.act}"]` + ['id', 'kind', 'v']
    .map(k => (el.dataset[k] ? `[data-${k}="${CSS.escape(el.dataset[k])}"]` : '')).join('');
}

function renderSheet(focus) {
  const f = ui.form;
  if (f.kind === 'bank') return renderBank();
  let body;
  if (f.kind === 'mov') {
    const types = [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['ahorro', 'A ahorros']];
    body = `<div class="seg">${types.map(([t, l]) => `<button data-act="ftype" data-v="${t}" class="${f.type === t ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${f.type === 'ahorro' ? `<p class="kind-help">Dinero que pasas de la nómina a tu cuenta de ahorros. Se resta de lo que te queda este mes y se suma solo a Ahorros.</p>
      <input id="f-amount" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" value="${esc(f.amount)}">` : `
      <input id="f-amount" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" value="${esc(f.amount)}">
      <div class="chips">${catList(f.type).map(c => `<button class="chip ${f.category === c.id ? 'on' : ''}" data-act="fcat" data-id="${esc(c.id)}">${catChip(f.type, c)}</button>`).join('')}</div>
      ${subList(f.type, f.category).length ? `<p class="sub-label">¿De qué es?</p>
        <div class="chips sub">${subList(f.type, f.category).map(s => `<button class="chip ${f.sub === s.id ? 'on' : ''}" data-act="fsub" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join('')}</div>` : ''}
      ${f.type === 'gasto' && (f.category === 'transporte' || f.category === 'coche') ? '<p class="note">¿Es gasolina? Apúntala en la pestaña Coche para que salga de la hucha y no de tus gastos.</p>' : ''}`}`;
  } else if (f.kind === 'rec') {
    body = `<input id="f-amount" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" value="${esc(f.amount)}">
      <div class="seg">${[['mensual', 'Cada mes'], ['anual', 'Cada año']].map(([v, l]) => `<button data-act="ffreq" data-v="${v}" class="${f.freq === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="sub-label">¿De dónde se cobra?</p>
      ${sourceSeg('suscripcion', f.src)}
      <p class="kind-help">${SOURCES.suscripcion[f.src].help}${f.id ? ' Si lo cambias, vale para los próximos cobros; los ya apuntados no se mueven.' : ''}</p>
      <p class="sub-label">Categoría</p>
      <div class="chips">${catList('gasto').map(c => `<button class="chip ${f.category === c.id ? 'on' : ''}" data-act="fcat" data-id="${esc(c.id)}">${catChip('gasto', c)}</button>`).join('')}</div>
      ${subList('gasto', f.category).length ? `<p class="sub-label">¿De qué es?</p>
        <div class="chips sub">${subList('gasto', f.category).map(s => `<button class="chip ${f.sub === s.id ? 'on' : ''}" data-act="fsub" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join('')}</div>` : ''}`;
  } else {
    const kinds = FUNDS[f.kind].kinds;
    body = `<div class="seg">${Object.entries(kinds).map(([k, v]) => `<button data-act="fkind" data-v="${k}" class="${f.fk === k ? 'on' : ''}">${icon(v.icon)}${v.name}</button>`).join('')}</div>
      <p class="kind-help">${kinds[f.fk].help}</p>
      ${SOURCES[f.fk] ? `<p class="sub-label">¿De dónde sale el dinero?</p>
        ${sourceSeg(f.fk, f.src)}
        <p class="kind-help">${SOURCES[f.fk][f.src].help}</p>` : ''}
      <input id="f-amount" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" value="${esc(f.amount)}">`;
  }
  const isRec = f.kind === 'rec';
  const title = f.kind === 'mov' ? (f.id ? 'Editar movimiento' : 'Nuevo movimiento')
    : isRec ? (f.id ? 'Editar suscripción' : 'Nueva suscripción') : (f.id ? 'Editar · ' : '') + FUNDS[f.kind].title;
  const dateLabel = isRec ? (f.id ? 'Próximo cobro' : 'Primer cobro') : 'Fecha';
  const noteLabel = isRec ? 'Nombre' : 'Nota (opcional)';
  const notePh = isRec ? 'p. ej. Netflix, gimnasio, alquiler' : f.kind === 'mov' ? 'p. ej. compra semanal' : FUNDS[f.kind].placeholder;
  const mark = !isRec ? '' : `<div class="mark"><span id="f-mark">${formMark()}</span><div>
      <button class="secondary" data-act="fphoto">${f.img ? 'Cambiar foto' : 'Poner una foto'}</button>
      ${f.img ? '<button class="link" data-act="fnophoto">Quitar foto</button>' : '<p class="hint">Si es un servicio conocido, como Spotify o Netflix, el logo sale solo.</p>'}</div></div>`;
  showSheet(f.kind, title, `${body}
    <label class="field"><span>${noteLabel}</span><input id="f-note" enterkeyhint="done" autocomplete="off" maxlength="${isRec ? 40 : 80}" placeholder="${notePh}" value="${esc(f.note)}"></label>
    ${mark}
    <label class="field"><span>${dateLabel}</span><input id="f-date" type="date" value="${esc(f.date)}"></label>
    ${f.kind === 'mov' && f.type === 'gasto' ? backFields(f) : ''}
    ${isRec ? `<p class="hint">Se repite ${f.freq === 'anual' ? 'cada año ese mismo día' : 'cada mes ese mismo día'}. Si eliges una fecha pasada, también se apuntan los cobros desde entonces.</p>` : ''}`,
  `${f.id ? '<button class="danger" data-act="fdelete">Eliminar</button>' : ''}
    <button class="primary" data-act="fsave">${f.id ? 'Guardar cambios' : 'Añadir'}</button>`);
  if (focus) setTimeout(() => ui.form && $('#f-amount') && $('#f-amount').focus({ preventScroll: true }), 60);
}

/** Hoja para borrar todos los datos. Hay que escribir BORRAR porque no se puede deshacer. */
function openReset() {
  ui.form = { kind: 'reset' };
  showSheet('reset', 'Borrar todos los datos', `
    <p class="kind-help">Se borrarán de este dispositivo los movimientos, la hucha del coche, los ahorros, las suscripciones, los presupuestos y los ajustes. <b>No se puede deshacer.</b></p>
    <p class="kind-help">Si crees que podrías necesitarlos, exporta antes una copia. Las copias que ya hayas exportado no se borran.</p>
    <button class="secondary" data-act="export" style="margin-bottom:14px">Exportar copia</button>
    <label class="field"><span>Escribe BORRAR para confirmar</span><input id="reset-word" enterkeyhint="done" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>`,
  '<button class="primary bad" data-act="resetall">Borrar todo</button>');
}

function resetAll() {
  if ($('#reset-word').value.trim().toUpperCase() !== 'BORRAR') return toast('Escribe BORRAR para confirmar');
  const clean = defaults();
  if (!store.save(JSON.stringify(clean))) return toast('No se pudieron borrar los datos. Inténtalo de nuevo.');
  store.clearUndo(); // la copia previa a una importación también contiene datos
  S = clean;
  periodCache = null;
  closeSheet();
  Object.assign(ui, { tab: 'mes', month: curMonth(), year: Number(today().slice(0, 4)), carMonth: curMonth(), savMonth: curMonth(),
    yearCat: 'super', filterCat: null });
  render('tab');
  scrollTo(0, 0);
  toast('Datos borrados');
}

let sheetTimer;
function closeSheet() {
  ui.form = null; // inmediato: la hoja baja después y puede reabrirse mientras tanto
  const sheet = $('#sheet');
  if (document.activeElement) document.activeElement.blur();
  unlockScroll();
  window.onPaymentsChanged(); // lo que llegó con la hoja abierta
  clearTimeout(sheetTimer);
  // El foco vuelve a donde estaba (después de repintar, si se ha guardado algo).
  const back = opener;
  if (back) setTimeout(() => { const el = !ui.form && $(back); if (el) el.focus({ preventScroll: true }); });
  if (POP && pop.direct) return popClose(); // se abrió solo para revisar pagos: detrás no hay nada
  if (POP) renderPop();
  if (reducedMotion()) return sheet.classList.add('hidden');
  sheet.classList.add('closing');
  sheetTimer = setTimeout(() => { sheet.classList.add('hidden'); sheet.classList.remove('closing'); }, 230);
}

function upsert(arr, item) {
  const i = arr.findIndex(x => x.id === item.id);
  if (i >= 0) arr[i] = item; else arr.push(item);
}

function saveForm() {
  readForm();
  const f = ui.form, amount = parseAmount(f.amount);
  if (!(amount > 0)) return toast('Escribe una cantidad válida');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return toast('Elige una fecha');
  const base = { id: f.id || uid(), amount, date: f.date, note: f.note.trim(), created: f.created || Date.now() };
  if (f.kind === 'rec') return saveRec(f, amount);
  const back = (f.back || []).slice();
  if (f.kind === 'mov' && f.type !== 'gasto' && back.length) return toast('Quita antes lo que te han devuelto de este gasto');
  if (f.kind === 'mov' && f.type === 'gasto') {
    if (f.backOpen && (f.backAmount || '').trim()) {
      const given = parseAmount(f.backAmount);
      if (!(given > 0)) return toast('Escribe cuánto te han dado');
      back.push({ id: uid(), amount: given, date: f.id ? today() : f.date, note: (f.backNote || '').trim(), created: Date.now() });
    }
    if (sum(back) > amount) return toast('Te han devuelto más de lo que pagaste');
    if (back.length) base.back = back;
  }
  if (f.kind === 'mov' && f.type === 'ahorro') {
    if (S.savings.start == null) return toast('Primero crea tu cuenta en la pestaña Ahorros');
    // Si era un gasto o ingreso ya guardado, pasa a ahorros: se quita de los movimientos para no contarlo dos veces.
    if (f.id) S.movements = S.movements.filter(m => m.id !== f.id);
    upsert(S.savings.movements, Object.assign(base, { kind: 'deposito', src: 'nomina' }));
  } else if (f.kind === 'mov') {
    if (!f.category) autoCategory();
    if (!f.category) return toast('Elige una categoría');
    const subs = subList(f.type, f.category);
    if (subs.length && !subs.some(s => s.id === f.sub)) return toast('Elige de qué es el gasto (' + subs.map(s => s.name).slice(0, 3).join(', ') + '…)');
    // Un cobro de suscripción editado sigue vinculado a ella mientras sea un gasto.
    const old = f.id && S.movements.find(m => m.id === f.id);
    upsert(S.movements, Object.assign(base, { type: f.type, category: f.category }, subs.length ? { sub: f.sub } : {},
      old && old.rec && f.type === 'gasto' ? { rec: old.rec } : {}));
  } else {
    if (SOURCES[f.fk] && !SOURCES[f.fk][f.src]) f.src = Object.keys(SOURCES[f.fk])[0];
    if (f.fk === 'aportacion' && f.src === 'ahorros' && S.savings.start == null) return toast('Primero crea tu cuenta en la pestaña Ahorros');
    // Un cobro de suscripción pagado con ahorros sigue vinculado a ella mientras sea una retirada.
    const arr = FUNDS[f.kind].store().movements, old = f.id && arr.find(m => m.id === f.id);
    upsert(arr, Object.assign(base, { kind: f.fk }, SOURCES[f.fk] ? { src: f.src } : {},
      old && old.rec && f.fk === 'retirada' ? { rec: old.rec } : {}));
  }
  const ok = persist();
  if (POP) {
    const [act, name] = f.kind === 'car' ? ['editcar', CAR_KINDS[f.fk].name] : f.kind === 'sav' ? ['editsav', SAV_KINDS[f.fk].name]
      : f.type === 'ahorro' ? ['editsav', 'Ahorros'] : ['edit', catInfo(f.type, f.category).name];
    return popSaved(ok, base, act, name);
  }
  const shown = ui.tab === 'coche' ? ui.carMonth : ui.tab === 'ahorros' ? ui.savMonth : ui.month;
  closeSheet();
  renderSaved();
  const saved = periodOf(f.date);
  toast(saved === shown || ui.tab === 'anio' ? 'Guardado' : 'Guardado en ' + monthLabel(saved));
}

function saveRec(f, amount) {
  const name = f.note.trim();
  if (!name) return toast('Ponle un nombre (p. ej. Netflix)');
  if (!f.category) return toast('Elige una categoría');
  const subs = subList('gasto', f.category);
  if (subs.length && !subs.some(s => s.id === f.sub)) return toast('Elige de qué es el gasto');
  if (f.src === 'ahorros' && S.savings.start == null) return toast('Primero crea tu cuenta en la pestaña Ahorros');
  // Cambiar de dónde se cobra no toca el calendario: vale para los cobros siguientes.
  // Si no cambian la fecha ni la frecuencia se mantiene el calendario; si cambian, empieza de nuevo en la fecha elegida.
  const old = f.id && S.recurring.find(r => r.id === f.id);
  const same = old && old.freq === f.freq && recDate(old, old.n) === f.date;
  const r = Object.assign({ id: f.id || uid(), name, amount, category: f.category, src: f.src, freq: f.freq,
    start: same ? old.start : f.date, n: same ? old.n : 0, created: f.created || Date.now() }, subs.length ? { sub: f.sub } : {}, f.img ? { img: f.img } : {});
  upsert(S.recurring, r);
  const made = applyRecurring();
  persist();
  closeSheet();
  render();
  toast(made ? `Guardada · ${made} ${made > 1 ? 'cobros apuntados' : 'cobro apuntado'}${f.src === 'ahorros' ? ' en Ahorros' : ''}` : 'Guardada · próximo cobro el ' + shortDate(recDate(r, r.n)));
}

function deleteForm() {
  const f = ui.form;
  if (f.kind === 'rec') {
    if (!confirm('¿Eliminar esta suscripción? Los cobros ya apuntados se quedan; solo deja de apuntar los siguientes.')) return;
    S.recurring = S.recurring.filter(r => r.id !== f.id);
    persist();
    closeSheet();
    render();
    return toast('Suscripción eliminada');
  }
  if (!confirm(f.back && f.back.length ? '¿Eliminar este gasto y lo que te devolvieron de él?' : '¿Eliminar este movimiento?')) return;
  const arr = f.kind === 'mov' ? S.movements : FUNDS[f.kind].store().movements;
  const i = arr.findIndex(x => x.id === f.id);
  if (i >= 0) arr.splice(i, 1);
  persist();
  closeSheet();
  render();
  toast('Eliminado');
}

/* =====================================================================
   Copias de seguridad
   ===================================================================== */

function exportBackup() {
  const name = `finanzas-copia-${today()}.json`, json = JSON.stringify(S, null, 1);
  if (window.Android) return Android.exportBackup(json, name);
  const file = new File([json], name, { type: 'application/json' });
  // iPhone: hoja de compartir (Guardar en Archivos, WhatsApp, correo…). En Android y ordenador, descarga directa.
  if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
    return navigator.share({ files: [file], title: name })
      .then(() => window.onExportDone(true))
      .catch(err => { if (err && err.name !== 'AbortError') window.onExportDone(false); });
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.className = 'hidden';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  window.onExportDone(true);
}

window.onExportDone = ok => {
  if (ok) { S.lastExport = today(); persist(); render(); }
  // En la APK el usuario elige dónde se guarda.
  toast(ok ? (window.Android || isIOS ? 'Copia guardada' : 'Copia guardada en Descargas') : 'No se pudo guardar la copia');
};

function importBackup() {
  if (window.Android) return Android.importBackup();
  // Sin filtro de tipo: algunos móviles no dejan elegir un .json si se filtra. El contenido se valida al importar.
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.className = 'hidden';
  inp.onchange = () => {
    const file = inp.files && inp.files[0];
    inp.remove();
    if (!file) return;
    if (file.size > 20e6) return toast('Ese archivo es demasiado grande para ser una copia');
    file.text().then(window.onImportData, () => toast('No se pudo leer el archivo'));
  };
  document.body.appendChild(inp);
  inp.click();
}

window.onImportData = text => {
  const d = parseJson(text);
  if (!d || !Array.isArray(d.movements)) return toast('Ese archivo no es una copia de Finanzas');
  const n = d.movements.length + (d.car && d.car.movements ? d.car.movements.length : 0)
    + (d.savings && d.savings.movements ? d.savings.movements.length : 0);
  if (!confirm(`Se sustituirán tus datos actuales por los de la copia (${n} movimientos). ¿Continuar?`)) return;
  store.saveUndo(JSON.stringify(S));
  S = migrate(d);
  // Se cuenta antes de apuntar los cobros pendientes, que si no taparían los movimientos descartados.
  const kept = S.movements.length + S.car.movements.length + S.savings.movements.length;
  applyRecurring();
  persist();
  render();
  toast(kept < n ? `Copia restaurada (${n - kept} movimientos no válidos descartados)` : 'Copia restaurada');
};

/* =====================================================================
   Eventos
   ===================================================================== */

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2200);
}

let tipTarget = null, tipHover = false;
function showTip(el, x, y) {
  hideTip();
  tipTarget = el;
  el.classList.add('on');
  const t = $('#tip');
  t.textContent = el.dataset.tip;
  t.classList.remove('hidden');
  const w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
  t.style.top = (y - h - 16 < 8 ? y + 16 : y - h - 16) + 'px';
}
function hideTip() {
  $('#tip').classList.add('hidden');
  if (tipTarget) tipTarget.classList.remove('on');
  tipTarget = null;
}

const ACTIONS = {
  tab: el => { const changed = ui.tab !== el.dataset.tab; ui.tab = el.dataset.tab; render(changed && 'tab'); scrollTo(0, 0); },
  prev: () => movePeriod(-1),
  next: () => movePeriod(1),
  filter: el => { ui.filterCat = ui.filterCat === el.dataset.id ? null : el.dataset.id; render(); },
  ycat: el => { ui.yearCat = el.dataset.id; render(); },
  gomonth: el => { ui.month = el.dataset.mk; ui.tab = 'mes'; ui.filterCat = null; render('tab'); scrollTo(0, 0); },
  add: () => openMovForm(null),
  edit: el => openMovForm(el.dataset.id),
  addcar: el => openFundForm('car', null, el.dataset.kind),
  editcar: el => openFundForm('car', el.dataset.id),
  addsav: el => openFundForm('sav', null, el.dataset.kind),
  editsav: el => openFundForm('sav', el.dataset.id),
  ftype: el => { readForm(); ui.form.type = el.dataset.v; ui.form.category = null; ui.form.auto = true; renderSheet(); },
  fcat: el => { readForm(); ui.form.auto = false; if (ui.form.category !== el.dataset.id) ui.form.sub = null; ui.form.category = el.dataset.id; renderSheet(); },
  fsub: el => { readForm(); ui.form.sub = el.dataset.id; renderSheet(); },
  fkind: el => { readForm(); ui.form.fk = el.dataset.v; if (SOURCES[ui.form.fk] && !SOURCES[ui.form.fk][ui.form.src]) ui.form.src = 'nomina'; renderSheet(); },
  fsrc: el => { readForm(); ui.form.src = el.dataset.v; renderSheet(); },
  bopen: () => { readForm(); ui.form.backOpen = true; renderSheet(); $('#b-amount').focus(); },
  bdel: el => { readForm(); ui.form.back = ui.form.back.filter(b => b.id !== el.dataset.id); renderSheet(); },
  fsave: saveForm,
  fdelete: deleteForm,
  close: closeSheet,
  // Con ratón el detalle ya está a la vista al hacer clic: el clic lo deja fijado en vez de quitarlo.
  tip: (el, e) => {
    if (tipTarget === el && !tipHover) return hideTip();
    showTip(el, e.clientX, e.clientY);
    tipHover = false;
  },
  carsetup: () => {
    const v = parseAmount($('#car-start').value), d = $('#car-date').value;
    if (!(v >= 0)) return toast('Escribe el saldo actual (puede ser 0)');
    if (!d) return toast('Elige una fecha');
    S.car.start = v;
    S.car.startDate = d;
    persist();
    render();
    toast('Hucha creada');
  },
  savsetup: () => {
    const v = parseAmount($('#sav-start').value), d = $('#sav-date').value;
    if (!(v >= 0)) return toast('Escribe lo que tienes ahorrado (puede ser 0)');
    if (!d) return toast('Elige una fecha');
    S.savings.start = v;
    S.savings.startDate = d;
    persist();
    render();
    toast('Cuenta de ahorros creada');
  },
  monthmode: el => {
    S.settings.monthMode = el.dataset.v;
    persist();
    ui.month = ui.carMonth = ui.savMonth = curMonth();
    render();
    toast(el.dataset.v === 'nomina' ? 'Meses según nómina' : 'Meses de calendario');
  },
  export: exportBackup,
  import: importBackup,
  openreset: openReset,
  resetall: resetAll,
  undoimport: () => {
    const undo = store.loadUndo(), d = undo && parseJson(undo.json);
    if (!d) return toast('No hay nada que deshacer');
    if (!confirm('¿Volver a los datos que tenías antes de importar? Se perderá lo que hayas apuntado desde entonces.')) return;
    S = migrate(d);
    applyRecurring();
    persist();
    store.clearUndo();
    render();
    toast('Importación deshecha');
  },
  addrec: () => openRecForm(null),
  editrec: el => openRecForm(el.dataset.id),
  ffreq: el => { readForm(); ui.form.freq = el.dataset.v; renderSheet(); },
  fphoto: pickPhoto,
  fnophoto: () => { readForm(); delete ui.form.img; renderSheet(); },
  quick: saveQuick,
  again: el => { const m = S.movements.find(x => x.id === el.dataset.id); if (m) openDraft({ note: m.note, category: m.category, sub: m.sub }); },
  bank: openBank,
  bankacc: el => { ui.form.acc = el.dataset.v; renderSheet(); },
  pays: () => openPayments(pendingPays().slice(0, 60)),
  alerts: () => native('openAlerts'),
  bankfile: pickBank,
  banksave: saveBank,
  bankundo: undoBank,
  popclose: (el, e) => { if (el.id !== 'pop' || e.target === el) popClose(); },
  openapp: () => native('openApp'),
  gorecs: () => { ui.tab = 'ajustes'; render('tab'); const c = $('#recs'); if (c) c.scrollIntoView(); },
};

function movePeriod(d) {
  if (ui.tab === 'mes') { ui.month = shiftMonth(ui.month, d); ui.filterCat = null; }
  else if (ui.tab === 'anio') ui.year += d;
  else if (ui.tab === 'coche') ui.carMonth = shiftMonth(ui.carMonth, d);
  else if (ui.tab === 'ahorros') ui.savMonth = shiftMonth(ui.savMonth, d);
  render(d > 0 ? 'next' : 'prev');
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.dataset.act !== 'tip') hideTip();
  if (el && ACTIONS[el.dataset.act]) ACTIONS[el.dataset.act](el, e);
});

// Al escribir el nombre de una suscripción aparece su logo; al escribir la nota de un gasto, se marca su categoría.
document.addEventListener('input', e => {
  if (e.target.id !== 'f-note' || !ui.form) return;
  ui.form.note = e.target.value;
  if (ui.form.kind === 'mov' && ui.form.auto && ui.form.type !== 'ahorro') {
    // Sin repintar, que cerraría el teclado: solo se marca la categoría.
    if (autoCategory()) document.querySelectorAll('#panel [data-act="fcat"]').forEach(b => b.classList.toggle('on', b.dataset.id === ui.form.category));
  }
  if (ui.form.kind !== 'rec') return;
  $('#f-mark').innerHTML = formMark();
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.bank) return chooseBank(el);
  if (el.dataset.budget) {
    const id = el.dataset.budget;
    if (el.value.trim() === '') delete S.budgets[id];
    else {
      const v = parseAmount(el.value);
      if (!(v > 0)) return toast('Cantidad no válida');
      S.budgets[id] = v;
      el.value = amountText(v);
    }
    persist();
    toast('Presupuesto guardado');
  } else if (el.hasAttribute('data-carstart')) {
    const v = parseAmount(el.value);
    if (!(v >= 0)) return toast('Cantidad no válida');
    S.car.start = v;
    persist();
    toast('Saldo inicial guardado');
  } else if (el.hasAttribute('data-carstartdate') && el.value) {
    S.car.startDate = el.value;
    persist();
    toast('Fecha guardada');
  } else if (el.hasAttribute('data-cutoff')) {
    const v = Number(el.value);
    if (!(v >= 1 && v <= 31 && Number.isInteger(v))) return toast('Pon un día del 1 al 31');
    S.settings.payCutoff = v;
    persist();
    ui.month = ui.carMonth = ui.savMonth = curMonth();
    render();
    toast('Guardado');
  } else if (el.hasAttribute('data-savstart')) {
    const v = parseAmount(el.value);
    if (!(v >= 0)) return toast('Cantidad no válida');
    S.savings.start = v;
    persist();
    toast('Saldo inicial guardado');
  } else if (el.hasAttribute('data-savstartdate') && el.value) {
    S.savings.startDate = el.value;
    persist();
    toast('Fecha guardada');
  }
});

document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest('[data-act="tip"]');
  if (el && el !== tipTarget) { showTip(el, e.clientX, e.clientY); tipHover = true; }
  else if (!el && tipHover) hideTip();
});
addEventListener('resize', hideTip);

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return tipTarget ? hideTip() : ui.form ? closeSheet() : POP && popClose();
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  e.preventDefault();
  if (e.target.id === 'q') return saveQuick();
  if (!ui.form) return e.target.blur(); // Ajustes y primer uso: «hecho» cierra el teclado (y guarda el campo)
  if (ui.form.kind === 'reset') return resetAll();
  saveForm();
  // Si falta elegir algo (la categoría, p. ej.), se cierra el teclado para que se vea.
  if (ui.form && parseAmount($('#f-amount').value) > 0) e.target.blur();
});

/* =====================================================================
   Teclado y zona visible
   En Android el teclado encoge la ventana (interactive-widget en index.html); en iPhone solo cambia
   window.visualViewport. La hoja se coloca siempre en la parte visible (--vvt y --vvh, ver style.css) y, con el
   teclado abierto, body.kb compacta los formularios y esconde la barra de pestañas y el botón +.
   ===================================================================== */

const vv = window.visualViewport;
const tallest = {}; // altura visible máxima que se ha visto con cada ancho de pantalla
const isField = el => !!el && el.matches('input:not([type=file]), textarea');

function visibleArea() {
  // Con el zoom de pellizcar (iPhone lo permite) la zona visible no dice nada del teclado.
  return vv && !(vv.scale > 1.01) ? { top: vv.offsetTop, height: vv.height } : { top: 0, height: innerHeight };
}
function fitViewport() {
  const a = visibleArea(), root = document.documentElement;
  if (vv) {
    root.style.setProperty('--vvt', a.top + 'px');
    root.style.setProperty('--vvh', a.height + 'px');
  }
  tallest[innerWidth] = Math.max(tallest[innerWidth] || 0, a.height);
  document.body.classList.toggle('kb', isField(document.activeElement) && tallest[innerWidth] - a.height > 130);
}
/** Desplaza lo justo para que el campo enfocado (con su etiqueta) se vea entero. */
function revealField() {
  const el = document.activeElement;
  if (!isField(el)) return;
  const r = (el.closest('.field, .set-row') || el).getBoundingClientRect(), box = el.closest('.sh-body');
  if (!box && !document.body.classList.contains('kb')) return;
  const a = visibleArea(), b = box ? box.getBoundingClientRect() : { top: a.top, bottom: a.top + a.height };
  const up = r.top - b.top - 8, down = r.bottom - b.bottom + 8;
  const by = up < 0 ? up : down > 0 ? Math.min(down, up) : 0;
  if (box) box.scrollTop += by; // en la hoja solo se mueve su zona central, nunca la página de detrás
  else if (by) scrollBy(0, by);
}
function onViewport() { fitViewport(); revealField(); }
if (vv) {
  vv.addEventListener('resize', onViewport);
  vv.addEventListener('scroll', fitViewport);
}
addEventListener('resize', onViewport);
// Solo al enfocar un campo. Al perder el foco no se toca nada: cambiar el diseño en mitad de una pulsación movería el
// botón y el toque se perdería. Cuando el teclado se cierra llega el evento resize.
document.addEventListener('focusin', e => { if (isField(e.target)) onViewport(); });

/** La página de detrás no se desplaza mientras la hoja está abierta; al cerrar queda donde estaba. */
let lockedY = null;
function lockScroll() {
  if (lockedY != null) return;
  lockedY = scrollY;
  document.body.style.top = -lockedY + 'px';
  document.body.classList.add('sheet-open');
}
function unlockScroll() {
  if (lockedY == null) return;
  document.body.classList.remove('sheet-open');
  document.body.style.top = '';
  scrollTo(0, lockedY);
  lockedY = null;
}

/** Botón atrás de Android: cierra lo que haya abierto antes de salir. */
window.handleBack = () => {
  if (tipTarget) return hideTip();
  if (ui.form) return closeSheet();
  if (POP) return popClose();
  if (ui.tab !== 'mes') { ui.tab = 'mes'; return render('tab'); }
  if (window.Android) Android.exit();
};

/* =====================================================================
   Versión web (iPhone)
   ===================================================================== */

const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
/** En Safari sin instalar, iOS puede borrar los datos tras unos días sin uso; instalada no. */
function needsInstall() { return !window.Android && isIOS && !isStandalone; }
const isAndroidWeb = !window.Android && /Android/.test(navigator.userAgent) && !isStandalone;

if (!window.Android && /^https?:$/.test(location.protocol)) {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

// Cobros de suscripciones que hayan llegado desde la última vez (también al volver a la app otro día).
if (applyRecurring()) persist();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const fresh = syncData();
  if (!ui.form && applyRecurring()) { persist(); render(); } else if (fresh) render();
});

fitViewport();

/* Pantalla de carga (#splash en index.html, animada solo con CSS). Debajo se pinta ya el estado final y la entrada
   se anima cuando la pantalla empieza a irse; si ese aviso no llegara, no falta nada. */
const splash = $('#splash');
if (POP) {
  splash.remove();
  document.body.classList.add('pop');
  $('#pop').style.setProperty('--pt', Math.round(innerHeight * .15) + 'px');
  // La página se carga invisible; ready() la enseña y entonces entra la tarjeta (o la hoja, si trae pagos).
  if (!/^#pagos=/.test(location.hash)) renderPop('in');
  native('ready');
} else if (splash && !reducedMotion() && getComputedStyle(splash).display !== 'none') {
  render();
  const first = ui.month;
  const onLeave = e => {
    if (e.animationName !== 'splash-out') return;
    splash.removeEventListener('animationstart', onLeave);
    if (ui.tab === 'mes' && ui.month === first && !ui.filterCat && !ui.form) render('tab');
  };
  splash.addEventListener('animationstart', onLeave);
} else render('tab');
openLink();
addEventListener('hashchange', openLink);

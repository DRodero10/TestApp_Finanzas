'use strict';

/* =====================================================================
   Datos
   Todo se guarda en un único JSON. Las cantidades van en céntimos (enteros)
   para que las sumas no arrastren errores de decimales.
   ===================================================================== */

// Sube SCHEMA y añade un paso en migrate() cada vez que cambie la forma de los datos.
const SCHEMA = 6;
const APP_VERSION = '2.2';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Paleta categórica (tema claro). Cada categoría tiene su color fijo, aunque se reordenen o añadan otras.
const PALETTE = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];
const GRAY = '#8a8390';
const CAT_COLORS = {
  super: '#2a78d6', comida: '#eb6834', alquiler: '#eda100', piso: '#6fa8ea', transporte: '#1baf7a', coche: '#5cc4a0',
  seguro: '#f0a07c', ocio: '#e87ba4', ropa: '#008300', suscrip: '#4a3aa7', salud: '#e34948',
};
// Emoji de cada categoría. Es solo presentación: no se guarda en los datos.
const CAT_ICONS = {
  super: '🛒', comida: '🍔', alquiler: '🏠', piso: '💡', transporte: '🚌', coche: '🚗', seguro: '🛡️', ocio: '🎉', ropa: '👕',
  suscrip: '📺', salud: '💊', otros: '📦', nomina: '💼', extra: '✨', otros_i: '💰',
};
const catIcon = id => (Object.prototype.hasOwnProperty.call(CAT_ICONS, id) ? CAT_ICONS[id] : '🏷️');
// Color intenso de cada pestaña (el mismo que --accent en style.css); se usa para la barra del navegador.
const TAB_COLORS = { mes: '#C4265E', anio: '#6741D9', coche: '#0B7A5B', ahorros: '#B84A00', ajustes: '#1D67B0' };
const C_IN = '#2a78d6';   // serie "Ingresos" en el gráfico anual
const C_OUT = '#eb6834';  // serie "Gastos" en el gráfico anual

const CAR_KINDS = {
  gasolina:   { name: 'Gasolina',   icon: '⛽', sign: -1, help: 'Lo que echas al coche. Se resta de la hucha y no cuenta como gasto del mes.' },
  blablacar:  { name: 'BlaBlaCar',  icon: '🚗', sign: 1,  help: 'Lo que te pagan los pasajeros. Se suma a la hucha y no cuenta como ingreso del mes.' },
  aportacion: { name: 'Aportación', icon: '💶', sign: 1,  help: 'Dinero tuyo que metes en la cuenta del coche. Se suma a la hucha.' },
};

const SAV_KINDS = {
  deposito: { name: 'Meter', icon: '➕', sign: 1,  help: 'Dinero que pasas a la cuenta de ahorros. Se suma al saldo.' },
  retirada: { name: 'Sacar', icon: '➖', sign: -1, help: 'Dinero que sacas de los ahorros, por ejemplo para comprar algo. Se resta del saldo y no cuenta en tus gastos del mes.' },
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
    movements: [],                                   // {id, type:'gasto'|'ingreso', amount, category, sub?, date:'YYYY-MM-DD', note, created}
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

let S = migrate(parseJson(store.load()));

function persist() {
  periodCache = null;
  if (!store.save(JSON.stringify(S))) toast('No se pudo guardar. Inténtalo de nuevo.');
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
  if (type !== 'gasto') return { name, color: 'var(--pos)', icon: catIcon(id) };
  return { name, color: CAT_COLORS[id] || GRAY, icon: catIcon(id) };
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

/** Gastos del periodo, incluidas las aportaciones a la hucha del coche pagadas con la nómina (cuentan como Transporte). */
function expenses(prefix) {
  const inP = inPeriod(prefix);
  const own = S.movements.filter(m => m.type === 'gasto' && inP(m));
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
 * active: índice del mes destacado (en --accent); los demás salen en un tono pálido.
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
      const color = active == null ? s.color : i === active ? 'var(--accent)' : 'var(--soft)';
      out += `<path class="col" d="${barPath(x, bw, y(0), y(s.values[i]))}" style="fill:${color};transform-origin:0 ${y(0)}px;--d:${i * 25}ms"/>`;
    });
    out += `<text class="ax x" x="${gx + slot / 2}" y="${H - 4}">${lab}</text>`;
    out += `<rect class="hit" data-act="tip" data-tip="${esc(tip(i))}" x="${gx}" y="0" width="${slot}" height="${H - padB}"/>`;
  });
  const legend = series.length > 1
    ? `<div class="chart-legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
  return `${legend}<svg class="chart" viewBox="0 0 ${W} ${H}">${out}</svg>`;
}

function arcPath(c, R, r, a0, a1) {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p = (rad, a) => (c + rad * Math.cos(a)).toFixed(2) + ',' + (c + rad * Math.sin(a)).toFixed(2);
  return `M${p(R, a0)}A${R},${R} 0 ${large} 1 ${p(R, a1)}L${p(r, a1)}A${r},${r} 0 ${large} 0 ${p(r, a0)}Z`;
}

function donut(items, total) {
  const C = 70, R = 66, r = 42;
  let a = -Math.PI / 2;
  const segs = items.map(it => {
    const ang = it.value / total * 2 * Math.PI;
    const d = items.length === 1
      ? `M${C - R},${C}A${R},${R} 0 1 1 ${C + R},${C}A${R},${R} 0 1 1 ${C - R},${C}ZM${C - r},${C}A${r},${r} 0 1 0 ${C + r},${C}A${r},${r} 0 1 0 ${C - r},${C}Z`
      : arcPath(C, R, r, a, a + ang);
    a += ang;
    const dim = ui.filterCat && ui.filterCat !== it.id ? ' class="dim"' : '';
    return `<path${dim} d="${d}" fill="${it.color}" fill-rule="evenodd" stroke="var(--card)" stroke-width="${items.length === 1 ? 0 : 3}" stroke-linejoin="round" data-act="filter" data-id="${esc(it.id)}"/>`;
  }).join('');
  // La máscara solo sirve para "dibujar" el donut al entrar en la vista; sin animación lo deja entero.
  return `<svg class="donut" viewBox="0 0 140 140">
    <mask id="donut-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="140" height="140"><circle class="draw" cx="${C}" cy="${C}" r="${(R + r) / 2}" fill="none" stroke="#fff" stroke-width="${R - r + 6}" pathLength="100" transform="rotate(-90 ${C} ${C})"/></mask>
    <g mask="url(#donut-mask)">${segs}</g>
    <text class="dc-v" x="${C}" y="${C + 3}">${axisEurFull(total)} €</text>
    <text class="dc-l" x="${C}" y="${C + 17}">gastado</text></svg>`;
}

/** Anillo de progreso de un presupuesto, con el porcentaje en el centro. */
function ring(spent, budget, color) {
  const p = Math.round(spent / budget * 100), fill = Math.min(100, spent / budget * 100);
  return `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${p}% gastado">
    <circle class="track" cx="32" cy="32" r="27"/>
    ${fill > 0 ? `<circle class="fill" cx="32" cy="32" r="27" pathLength="100" stroke="${color}" stroke-dasharray="100 100" stroke-dashoffset="${100 - fill}" transform="rotate(-90 32 32)"/>` : ''}
    <text x="32" y="36.5">${p}%</text></svg>`;
}

/* =====================================================================
   Dibujos
   ===================================================================== */

/** La hucha. mood: 'feliz' | 'tranquila' | 'preocupada' | 'dormida'. Las animaciones van por CSS. */
function piggy(mood) {
  const eye = x => `<g class="eye"><circle cx="${x}" cy="59" r="5.4" fill="#2B1B3D"/><circle cx="${x + 1.8}" cy="57" r="1.9" fill="#fff"/></g>`;
  const eyes = mood === 'dormida'
    ? '<path d="M41 59q6 5.5 12 0M77 59q6 5.5 12 0" class="line"/>'
    : eye(47) + eye(83);
  const mouth = { feliz: 'M55 93q10 11 20 0', tranquila: 'M59 95q6 4 12 0', preocupada: 'M58 98q7-6 14 0', dormida: 'M61 95q4 2.5 8 0' }[mood];
  const extra = mood === 'preocupada'
    ? `<path d="M40 49q7-1 12-6M90 49q-7-1-12-6" class="line"/>
       <path class="sweat" d="M106 36c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="#9fdcff" stroke="#fff" stroke-width="1.5"/>`
    : mood === 'dormida' ? '<g class="zzz" fill="currentColor"><text x="99" y="32" font-size="13">z</text><text x="108" y="21" font-size="16">z</text><text x="119" y="9" font-size="19">z</text></g>' : '';
  return `<svg class="piggy ${mood}" viewBox="0 0 130 116" aria-hidden="true">
    <g class="pig">
      <path d="M108 76c9 3 17-2 15-8s-11-4-8 2 9 5 13 1" fill="none" stroke="#F4769C" stroke-width="4" stroke-linecap="round"/>
      <rect x="35" y="94" width="19" height="19" rx="8" fill="#F4769C"/><rect x="76" y="94" width="19" height="19" rx="8" fill="#F4769C"/>
      <path d="M26 52C19 38 19 19 27 17s22 8 28 16z" fill="#FFB3C8"/><path d="M104 52c7-14 7-33-1-35s-22 8-28 16z" fill="#FFB3C8"/>
      <path d="M29 42c-3-9-3-17 1-18s11 4 15 9z" fill="#F4769C"/><path d="M101 42c3-9 3-17-1-18s-11 4-15 9z" fill="#F4769C"/>
      <ellipse cx="65" cy="67" rx="47" ry="40" fill="#FFB3C8"/>
      <ellipse cx="45" cy="40" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-28 45 40)"/>
      <rect x="51" y="31" width="28" height="6" rx="3" fill="#8E2B52"/>
      <ellipse cx="32" cy="74" rx="7.5" ry="5" fill="#FF6F98" opacity=".6"/><ellipse cx="98" cy="74" rx="7.5" ry="5" fill="#FF6F98" opacity=".6"/>
      ${eyes}
      <ellipse cx="65" cy="76" rx="18" ry="12.5" fill="#FF8FAF"/>
      <ellipse cx="58.5" cy="76" rx="3" ry="4.4" fill="#8E2B52"/><ellipse cx="71.5" cy="76" rx="3" ry="4.4" fill="#8E2B52"/>
      <path d="${mouth}" class="line"/>
      ${extra}
    </g>
    <g class="coin"><circle cx="65" cy="25" r="11" fill="#FFCB3D" stroke="#C98800" stroke-width="2"/><text x="65" y="29.5">€</text></g>
  </svg>`;
}

/** El coche de la pestaña Coche, de frente y a juego con la hucha. */
function carArt() {
  return `<svg class="carart" viewBox="0 0 130 100" aria-hidden="true">
    <rect x="20" y="74" width="20" height="22" rx="8" fill="#2B1B3D"/><rect x="90" y="74" width="20" height="22" rx="8" fill="#2B1B3D"/>
    <path d="M27 46l9-27c2-6 7-9 13-9h32c6 0 11 3 13 9l9 27z" fill="#8EE8C8"/>
    <path d="M36 44l7-21c1-3 3-4 6-4h32c3 0 5 1 6 4l7 21z" fill="#fff"/>
    <path d="M49 25l-6 16M58 25l-3 8" stroke="#C5F0DF" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="17" cy="45" rx="9" ry="6" fill="#8EE8C8"/><ellipse cx="113" cy="45" rx="9" ry="6" fill="#8EE8C8"/>
    <rect x="14" y="40" width="102" height="45" rx="20" fill="#8EE8C8"/>
    <g class="eye"><circle cx="35" cy="59" r="9" fill="#fff"/><circle cx="36" cy="60" r="5" fill="#2B1B3D"/><circle cx="38" cy="58" r="1.8" fill="#fff"/></g>
    <g class="eye"><circle cx="95" cy="59" r="9" fill="#fff"/><circle cx="94" cy="60" r="5" fill="#2B1B3D"/><circle cx="96" cy="58" r="1.8" fill="#fff"/></g>
    <ellipse cx="33" cy="73" rx="6" ry="3.5" fill="#FF8FAF" opacity=".75"/><ellipse cx="97" cy="73" rx="6" ry="3.5" fill="#FF8FAF" opacity=".75"/>
    <path d="M54 65q11 13 22 0z" fill="#2B1B3D"/>
  </svg>`;
}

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

const periodNav = (label, sub) => `<div class="period"><button data-act="prev" aria-label="Anterior">‹</button>
  <div class="pt"><h1>${label}</h1>${sub ? `<div class="psub">${sub}</div>` : ''}</div><button data-act="next" aria-label="Siguiente">›</button></div>`;
/** Cantidad ya formateada con los decimales en pequeño. Solo recibe textos de los formateadores de euros. */
const smallDec = s => s.replace(/,\d\d\s€$|\s€$/, m => `<small>${m}</small>`);
/** Ancho aproximado (en em) de una cantidad, para que la letra se ajuste al hueco (ver .fit en style.css). */
function fitW(s) {
  const cut = s.search(/,\d\d\s€$|\s€$/), w = t => [...t].reduce((a, c) => a + (/\d|−|\+|-|€/.test(c) ? .64 : .32), 0);
  return (w(s.slice(0, cut)) + w(s.slice(cut)) * .6 + .1).toFixed(2);
}
const amountHTML = (s, cls) => `<div class="${cls} fit" style="--w:${fitW(s)}">${smallDec(s)}</div>`;
/** Cifra protagonista: `data-count` permite contar hasta ella al entrar o al guardar. */
const heroAmount = c => `<div class="big fit" style="--w:${fitW(eur(c))}" data-count="${c}">${smallDec(eur(c))}</div>`;
const stat = (label, value, cls = '') => `<div class="stat ${cls}"><div class="l">${label}</div>${amountHTML(value, 'v')}</div>`;
const empty = (t, icon = '🌱', help = '') => `<div class="empty"><span aria-hidden="true">${icon}</span><p>${t}</p>${help ? `<p class="hint">${help}</p>` : ''}</div>`;
/** Círculo con el color (en pálido) y el emoji. */
const ico = (icon, color, cls = '') => `<span class="ico ${cls}" style="--c:${color}" aria-hidden="true">${icon}</span>`;

function rowMov(m) {
  if (m.sav) {
    return `<button class="row" data-act="editsav" data-id="${esc(m.id)}">
      ${ico('🐷', 'var(--accent)')}
      <div class="rt"><div class="rn">Pasado a ahorros</div>
        <div class="rs">${shortDate(m.date)}${m.note ? ' · ' + esc(m.note) : ''}</div></div>
      <div class="ra">−${eur(m.amount)}</div></button>`;
  }
  const inc = m.type === 'ingreso';
  const info = catInfo(m.type, m.category), sub = m.sub ? subName(m.type, m.category, m.sub) : '';
  const name = (inc ? 'Ingreso · ' : '') + info.name + (sub ? ' · ' + sub : '');
  return `<button class="row" data-act="${m.car ? 'editcar' : 'edit'}" data-id="${esc(m.id)}">
    ${ico(info.icon, info.color)}
    <div class="rt"><div class="rn">${esc(name)}</div>
      <div class="rs">${m.rec ? '🔁 ' : ''}${shortDate(m.date)}${m.note ? ' · ' + esc(m.note) : ''}</div></div>
    <div class="ra ${inc ? 'pos' : ''}">${inc ? '+' : '−'}${eur(m.amount)}</div></button>`;
}

function rowCar(m) {
  const k = CAR_KINDS[m.kind];
  const from = m.kind === 'aportacion' ? ' · ' + SOURCES.aportacion[carSrc(m)].name.toLowerCase() : '';
  return `<button class="row" data-act="editcar" data-id="${esc(m.id)}">
    ${ico(k.icon, m.kind === 'gasolina' ? PALETTE[1] : 'var(--pos)')}
    <div class="rt"><div class="rn">${k.name}${from}</div>
      <div class="rs">${shortDate(m.date)}${m.note ? ' · ' + esc(m.note) : ''}</div></div>
    <div class="ra ${k.sign > 0 ? 'pos' : ''}">${k.sign > 0 ? '+' : '−'}${eur(m.amount)}</div></button>`;
}

function rowSav(m) {
  const k = SAV_KINDS[m.kind];
  const name = m.carLink ? 'Pasado a la hucha del coche' : m.rec ? 'Suscripción' : k.sign < 0 ? 'Sacado de ahorros'
    : savSrc(m) === 'nomina' ? 'Metido desde la nómina' : 'Metido en ahorros';
  // Un cobro de suscripción lleva el icono de su categoría mientras la suscripción exista.
  const r = m.rec && S.recurring.find(x => x.id === m.rec);
  const icon = m.carLink ? '🚗' : m.rec ? (r ? catIcon(r.category) : '🔁') : k.sign < 0 ? '💸' : savSrc(m) === 'nomina' ? '💼' : '🎁';
  return `<button class="row" data-act="${m.carLink ? 'editcar' : 'editsav'}" data-id="${esc(m.id)}">
    ${ico(icon, k.sign > 0 ? 'var(--pos)' : 'var(--accent)')}
    <div class="rt"><div class="rn">${name}</div>
      <div class="rs">${m.rec ? '🔁 ' : ''}${shortDate(m.date)}${m.note ? ' · ' + esc(m.note) : ''}</div></div>
    <div class="ra ${k.sign > 0 ? 'pos' : ''}">${k.sign > 0 ? '+' : '−'}${eur(m.amount)}</div></button>`;
}

function pendingCard(mk, left) {
  if (mk < curMonth()) return '';
  const pend = pendingCharges(mk);
  if (!pend.length) return '';
  // Los que se cobran de ahorros no restan de lo que te queda del mes.
  const fromPay = pend.filter(p => recSrc(p.r) === 'nomina'), total = fromPay.reduce((t, p) => t + p.r.amount, 0);
  return `<section class="card"><h2>Cobros fijos pendientes <button class="link" data-act="gorecs">Gestionar</button></h2>
    <div class="list">${pend.map(p => `<div class="row static">${ico(catInfo('gasto', p.r.category).icon, catInfo('gasto', p.r.category).color)}
      <div class="rt"><div class="rn">${esc(p.r.name)}</div><div class="rs">🔁 ${shortDate(p.date)}${recSrc(p.r) === 'ahorros' ? ' · de ahorros' : ''}</div></div><div class="ra">${eur(p.r.amount)}</div></div>`).join('')}</div>
    ${fromPay.length ? `<div class="sep"></div>
    <div class="kv"><span>Te quedará después de estos cobros</span><span class="${left - total < 0 ? 'neg-text' : ''}">${eur(left - total)}</span></div>` : ''}
  </section>`;
}

function viewMonth() {
  const mk = ui.month, exp = expenses(mk), inc = incomes(mk), sav = toSavings(mk);
  const tE = sum(exp), tI = sum(inc), tS = sum(sav), left = tI - tE - tS;
  const byCat = {};
  exp.forEach(m => { byCat[m.category] = (byCat[m.category] || 0) + m.amount; });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1])
    .map(([id, value]) => Object.assign({ id, value }, catInfo('gasto', id)));
  if (ui.filterCat && !byCat[ui.filterCat]) ui.filterCat = null;

  const budgets = catList('gasto').filter(c => S.budgets[c.id] > 0).map(c => {
    const spent = byCat[c.id] || 0, b = S.budgets[c.id], over = spent > b, info = catInfo('gasto', c.id);
    return `<section class="card bud"><div class="bud-t"><h3>${ico(info.icon, info.color, 'sm')}<span>${esc(c.name)}</span></h3>
        ${amountHTML(eur(spent), 'bud-v')}<div class="bud-of">de ${eur(b)}</div>
        <div class="bud-sub ${over ? 'bad' : ''}">${over ? '⚠ Te has pasado ' + eur(spent - b) : 'Te quedan ' + eur(b - spent)}</div></div>
      ${ring(spent, b, over ? 'var(--bad)' : info.color)}</section>`;
  }).join('');

  let list = exp.concat(inc, sav).sort(byDateDesc);
  if (ui.filterCat) list = list.filter(m => m.type === 'gasto' && m.category === ui.filterCat);

  // Desglose por tipo cuando se filtra una categoría que los tiene (Luz, Agua… o Cuota, Taller…).
  let breakdown = '';
  if (ui.filterCat && subList('gasto', ui.filterCat).length) {
    const bySub = {};
    list.forEach(m => { const k = subName('gasto', m.category, m.sub) || 'Sin tipo'; bySub[k] = (bySub[k] || 0) + m.amount; });
    breakdown = Object.entries(bySub).sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${eur(v)}</span></div>`).join('')
      + '<div class="sep"></div>';
  }

  // La hucha refleja cómo va el mes.
  const mood = !(exp.length || inc.length || sav.length) ? 'dormida' : left < 0 ? 'preocupada'
    : tI > 0 && left >= tI * .2 ? 'feliz' : 'tranquila';
  const phrase = mood === 'dormida' ? 'Aún no has apuntado nada'
    : mood === 'preocupada' ? (tE > tI ? 'Has gastado más de lo que ha entrado' : 'Has apartado más de lo que ha entrado')
    : mood === 'feliz' ? 'Vas muy bien este mes' : left > 0 ? 'Te queda algo de margen' : 'Vas justo este mes';

  return `${needsInstall() ? `<div class="note install"><b>Instálala en tu iPhone</b> para que no se borren los datos:
    <ol><li>Pulsa el botón Compartir de Safari</li><li>Elige «Añadir a pantalla de inicio»</li><li>Abre Finanzas desde el icono nuevo</li></ol></div>` : ''}
  ${isAndroidWeb ? `<div class="note install"><b>Instálala en tu móvil</b> para usarla como una app:
    <ol><li>Abre el menú ⋮ de Chrome</li><li>Elige «Instalar app» o «Añadir a pantalla de inicio»</li><li>Abre Finanzas desde el icono nuevo</li></ol></div>` : ''}
  ${periodNav(monthLabel(mk), periodSub(mk))}
  <div class="hero month ${eur(left).length > 8 ? 'wide' : ''}">
    <div class="lbl">Te queda</div>${heroAmount(left)}<p class="sub">${phrase}</p>${piggy(mood)}
  </div>
  <div class="stats two">${flow('Ingresos', tI, 'in', 'M12 19V5M6 11l6-6 6 6')}${flow('Gastos', tE, 'out', 'M12 5v14M6 13l6 6 6-6')}</div>
  ${pendingCard(mk, left)}
  ${tS ? `<p class="note">Has pasado ${eur(tS)} a ahorros este mes. Ya está restado de lo que te queda y sumado a tu cuenta de ahorros.</p>` : ''}
  <section class="card"><h2>Gastos por categoría</h2>
    ${cats.length ? `${donut(cats, tE)}<div class="legend">${cats.map(c => `
      <button class="leg ${ui.filterCat === c.id ? 'on' : ''}" data-act="filter" data-id="${esc(c.id)}">
        ${ico(c.icon, c.color, 'ring-c')}<span>${esc(c.name)}</span><span class="lv">${eur(c.value)}</span><span class="lp">${pct(c.value, tE)}</span>
      </button>`).join('')}</div><p class="hint">Toca una categoría para ver solo sus movimientos.</p>`
      : empty('Aún no hay gastos este mes.', '🛒', 'Cuando apuntes uno, aquí verás en qué se va.')}
  </section>
  ${budgets ? `<h2 class="sec">Presupuestos</h2>${budgets}` : ''}
  <section class="card"><h2>Movimientos${ui.filterCat ? ' · ' + esc(catInfo('gasto', ui.filterCat).name)
    + ` <button class="link" data-act="filter" data-id="${esc(ui.filterCat)}">Ver todos</button>` : ''}</h2>
    ${breakdown}${list.length ? `<div class="list">${list.map(rowMov).join('')}</div>` : empty('Pulsa + para apuntar tu primer movimiento.', '📝')}
  </section>`;
}

/** Tarjeta de Ingresos o Gastos del mes, con su flecha. */
function flow(label, cents, cls, arrow) {
  return `<div class="stat flow ${cls}"><div class="l"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${arrow}"/></svg>${label}</div>${amountHTML(eur(cents), 'v')}</div>`;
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

  const cat = ui.yearCat, ci = catInfo('gasto', cat);
  const catVals = rows.map(r => sum(expenses(r.mk).filter(m => m.category === cat)));
  const pastMonths = rows.filter(r => !r.future && (r.I || r.E)).length;
  const catAvg = pastMonths ? Math.round(catVals.reduce((a, b) => a + b, 0) / pastMonths) : 0;

  return `${periodNav(String(y))}
  <div class="stats">${stat('Ingresos', axisEurFull(tI) + ' €')}${stat('Gastos', axisEurFull(tE) + ' €')}${stat('Ahorrado', axisEurFull(tI - tE) + ' €', tI - tE < 0 ? 'neg' : 'hl')}</div>
  <section class="card"><h2>Ingresos y gastos por mes</h2>
    ${barChart({
      labels, series: [{ name: 'Ingresos', color: C_IN, values: rows.map(r => r.I) }, { name: 'Gastos', color: C_OUT, values: rows.map(r => r.E) }],
      tip: i => `${MESES[i]}\nIngresos ${eur(rows[i].I)}\nGastos ${eur(rows[i].E)}\nAhorro ${eurSigned(rows[i].A)}`,
    })}
  </section>
  <section class="card"><h2>Ahorro de cada mes</h2>
    ${barChart({
      labels, series: [{ name: 'Ahorro', color: '#6741D9', values: rows.map(r => r.A) }], height: 140,
      tip: i => `${MESES[i]}\nAhorro ${eurSigned(rows[i].A)}\nAcumulado ${eurSigned(rows[i].acc)}`,
    })}
    <p class="hint">Por debajo de 0, ese mes gastaste más de lo que ingresaste.</p>
  </section>
  <section class="card"><h2>Comparar una categoría</h2>
    <div class="chips">${catList('gasto').map(c => `<button class="chip ${c.id === cat ? 'on' : ''}" data-act="ycat" data-id="${esc(c.id)}">${catIcon(c.id)} ${esc(c.name)}</button>`).join('')}</div>
    ${barChart({
      labels, series: [{ name: ci.name, color: ci.color, values: catVals }], height: 130,
      tip: i => `${MESES[i]}\n${ci.name}: ${eur(catVals[i])}`,
    })}
    <p class="hint">Media: ${eur(catAvg)} al mes · Total del año: ${eur(catVals.reduce((a, b) => a + b, 0))}</p>
  </section>
  <section class="card"><h2>Resumen mes a mes</h2>
    <table class="table"><thead><tr><th>Mes</th><th>Ingresos</th><th>Gastos</th><th>Ahorro</th><th>Acumul.</th></tr></thead><tbody>
    ${rows.map(r => r.future ? `<tr class="future"><td>${MES_C[r.i]}</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>`
      : `<tr class="go" data-act="gomonth" data-mk="${r.mk}"><td>${MES_C[r.i]}</td><td>${axisEurFull(r.I)}</td><td>${axisEurFull(r.E)}</td>
        <td class="${r.A < 0 ? 'neg' : r.A > 0 ? 'pos' : ''}">${axisEurFull(r.A)}</td><td>${axisEurFull(r.acc)}</td></tr>`).join('')}
    </tbody><tfoot><tr><td>Total</td><td>${axisEurFull(tI)}</td><td>${axisEurFull(tE)}</td><td class="${tI - tE < 0 ? 'neg' : 'pos'}">${axisEurFull(tI - tE)}</td><td></td></tr></tfoot></table>
    <p class="hint">Cifras en euros. Toca un mes para abrirlo.</p>
  </section>`;
}
/** Euros sin decimales para la tabla, que tiene poco ancho. */
function axisEurFull(c) { return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(c / 100)); }

function viewCar() {
  if (S.car.start == null) {
    return `<h1 class="title">Hucha del coche</h1>
    <section class="card setup">${carArt()}<h2>Primer paso</h2>
      <p style="margin:0 0 14px;color:var(--text-2)">¿Cuánto dinero hay ahora mismo en la cuenta que usas para el coche? A partir de ahí la app lleva el saldo sola.</p>
      <input id="car-start" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off">
      <label class="field"><span>A fecha de</span><input id="car-date" type="date" value="${today()}"></label>
      <button class="primary" data-act="carsetup">Empezar</button>
    </section>
    <p class="hint">Gasolina resta, BlaBlaCar suma y ninguno cuenta en tus gastos del mes. Solo cuando metes dinero tuyo (aportación) cuenta como gasto de Transporte.</p>`;
  }
  const bal = carBalance(), mk = ui.carMonth, st = carStats(mk), y = mk.slice(0, 4);
  const yearly = MES_C.map((_, i) => carStats(`${y}-${pad(i + 1)}`)), ys = carStats(y);
  const list = carMovs(mk).sort(byDateDesc);
  return `<div class="hero fund">${carArt()}<div class="lbl">Saldo de la hucha del coche</div>
      ${heroAmount(bal)}
      <div class="sub">${bal < 0 ? 'Falta dinero en la cuenta: añade una aportación' : 'Debería coincidir con lo que tienes en esa cuenta'}</div></div>
    <div class="car-btns">${Object.entries(CAR_KINDS).map(([k, v]) => `<button data-act="addcar" data-kind="${k}"><span aria-hidden="true">${v.icon}</span>${v.name}</button>`).join('')}</div>
    ${periodNav(monthLabel(mk), periodSub(mk))}
    <div class="stats">${stat('Gasolina', eur(st.gas))}${stat('BlaBlaCar', eur(st.bla))}${st.net > 0 ? stat('Te costó', eur(st.net), 'neg') : stat('Te sobró', eur(-st.net || 0), 'hl')}</div>
    ${st.apoNom ? `<p class="note">Este mes metiste ${eur(st.apoNom)} de tu nómina. Aparece como gasto de Transporte en tu resumen del mes.</p>` : ''}
    ${st.apoSav ? `<p class="note">Este mes pasaste ${eur(st.apoSav)} desde tus ahorros. Se ha restado de tu cuenta de ahorros.</p>` : ''}
    <section class="card"><h2>Coste neto por mes · ${y}</h2>
      ${barChart({
        labels: MES_C.map(m => m[0].toUpperCase()), series: [{ name: 'Coste neto', color: PALETTE[2], values: yearly.map(s => s.net) }], height: 140, active: Number(mk.slice(5)) - 1,
        tip: i => `${MESES[i]}\nGasolina ${eur(yearly[i].gas)}\nBlaBlaCar ${eur(yearly[i].bla)}\n${yearly[i].net > 0 ? 'Te costó ' + eur(yearly[i].net) : 'Te sobró ' + eur(-yearly[i].net)}`,
      })}
      <p class="hint">Gasolina menos BlaBlaCar. Por debajo de 0, BlaBlaCar pagó toda la gasolina y sobró.</p>
      <div class="kv" style="margin-top:8px"><span>Gasolina en ${y}</span><span>${eur(ys.gas)}</span></div>
      <div class="kv"><span>BlaBlaCar en ${y}</span><span>${eur(ys.bla)}</span></div>
      <div class="kv"><span>Dinero tuyo aportado en ${y}</span><span>${eur(ys.apo)}</span></div>
    </section>
    <section class="card"><h2>Movimientos de la hucha</h2>
      ${list.length ? `<div class="list">${list.map(rowCar).join('')}</div>` : empty('Nada apuntado este mes.', '⛽', 'Usa los botones de arriba para apuntar algo.')}
    </section>`;
}

function viewSavings() {
  if (S.savings.start == null) {
    return `<h1 class="title">Ahorros</h1>
    <section class="card setup">${piggy('feliz')}<h2>Primer paso</h2>
      <p style="margin:0 0 14px;color:var(--text-2)">¿Cuánto tienes ahora mismo en tu cuenta de ahorros? A partir de ahí la app lleva el saldo sola.</p>
      <input id="sav-start" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off">
      <label class="field"><span>A fecha de</span><input id="sav-date" type="date" value="${today()}"></label>
      <button class="primary" data-act="savsetup">Empezar</button>
    </section>
    <p class="hint">Después podrás meter dinero o sacarlo (por ejemplo, si compras algo con los ahorros). Lo que pases desde la nómina se resta de lo que te queda del mes.</p>`;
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
  return `<div class="hero fund">${piggy(bal < 0 ? 'preocupada' : 'feliz')}<div class="lbl">Saldo de tu cuenta de ahorros</div>
      ${heroAmount(bal)}
      <div class="sub">Debería coincidir con lo que tienes en esa cuenta</div></div>
    <div class="car-btns two">${Object.entries(SAV_KINDS).map(([k, v]) => `<button data-act="addsav" data-kind="${k}"><span aria-hidden="true">${v.icon}</span>${v.name} dinero</button>`).join('')}</div>
    ${periodNav(monthLabel(mk), periodSub(mk))}
    <div class="stats">${stat('Metido', eur(st.dep))}${stat('Sacado', eur(st.ret))}${stat('Variación', eurSigned(st.net), st.net < 0 ? 'neg' : 'hl')}</div>
    <section class="card"><h2>Saldo a final de mes · ${y}</h2>
      ${barChart({
        labels: MES_C.map(m => m[0].toUpperCase()), series: [{ name: 'Saldo', color: PALETTE[0], values: ends.map(v => v || 0) }], height: 140, active: Number(mk.slice(5)) - 1,
        tip: i => ends[i] == null ? `${MESES[i]}
Sin datos` : `${MESES[i]}
Saldo ${eur(ends[i])}
Metido ${eur(savStats(`${y}-${pad(i + 1)}`).dep)} · Sacado ${eur(savStats(`${y}-${pad(i + 1)}`).ret)}`,
      })}
      <div class="kv" style="margin-top:8px"><span>Metido en ${y}</span><span>${eur(ys.dep)}</span></div>
      <div class="kv"><span>Sacado en ${y}</span><span>${eur(ys.ret)}</span></div>
      <div class="kv"><span>Variación en ${y}</span><span>${eurSigned(ys.net)}</span></div>
    </section>
    <section class="card"><h2>Movimientos de ahorros</h2>
      ${list.length ? `<div class="list">${list.map(rowSav).join('')}</div>` : empty('Nada apuntado este mes.', '🐷', 'Usa los botones de arriba para meter o sacar dinero.')}
    </section>`;
}

function recCard() {
  const list = S.recurring.slice().sort((a, b) => recDate(a, a.n).localeCompare(recDate(b, b.n)));
  const total = (freq, savOnly) => sum(S.recurring.filter(r => r.freq === freq && (!savOnly || recSrc(r) === 'ahorros')));
  const monthly = total('mensual'), yearly = total('anual'), monthlySav = total('mensual', true), yearlySav = total('anual', true);
  const fromSav = c => c ? `<div class="kv of"><span>de ello, sale de ahorros</span><span>${eur(c)}</span></div>` : '';
  return `<section class="card" id="recs"><h2>Suscripciones y gastos fijos</h2>
    <p class="kind-help">Se apuntan solos el día que toca, con la cantidad que indiques: como gasto o, si se cobran de ahorros, como dinero sacado de esa cuenta.</p>
    ${list.length ? `<div class="list">${list.map(r => `<button class="row" data-act="editrec" data-id="${esc(r.id)}">
        ${ico(catInfo('gasto', r.category).icon, catInfo('gasto', r.category).color)}
        <div class="rt"><div class="rn">${esc(r.name)}</div>
          <div class="rs">${recEvery(r)} · próximo ${shortDate(recDate(r, r.n))}${recSrc(r) === 'ahorros' ? ' · de ahorros' : ''}</div></div>
        <div class="ra">${eur(r.amount)}</div></button>`).join('')}</div>
      <div class="sep"></div>
      ${monthly ? `<div class="kv"><span>Total al mes</span><span>${eur(monthly)}</span></div>${fromSav(monthlySav)}` : ''}
      ${yearly ? `<div class="kv"><span>Total anual (pagos una vez al año)</span><span>${eur(yearly)}</span></div>${fromSav(yearlySav)}` : ''}` : ''}
    <button class="secondary" data-act="addrec" style="margin-top:10px">+ Añadir suscripción o gasto fijo</button>
  </section>`;
}

function viewSettings() {
  const undo = store.loadUndo();
  return `<h1 class="title">Ajustes</h1>
  ${recCard()}
  <section class="card"><h2>Presupuesto mensual por categoría</h2>
    ${catList('gasto').map(c => `<label class="set-row">${ico(catIcon(c.id), catInfo('gasto', c.id).color, 'sm')}<span>${esc(c.name)}</span>
      <input data-budget="${esc(c.id)}" inputmode="decimal" enterkeyhint="done" placeholder="Sin límite" value="${amountText(S.budgets[c.id])}"><em>€</em></label>`).join('')}
    <p class="hint">Déjalo vacío si no quieres límite. Se guarda al salir del campo.</p>
  </section>
  ${S.car.start != null ? `<section class="card"><h2>Hucha del coche</h2>
    <label class="field"><span>Saldo inicial</span><input data-carstart inputmode="decimal" enterkeyhint="done" value="${amountText(S.car.start)}"></label>
    <label class="field"><span>A fecha de</span><input data-carstartdate type="date" value="${esc(S.car.startDate)}"></label>
    <p class="hint" style="margin:0">Usa esto si el saldo de la app no cuadra con el del banco.</p>
  </section>` : ''}
  ${S.savings.start != null ? `<section class="card"><h2>Ahorros</h2>
    <label class="field"><span>Saldo inicial</span><input data-savstart inputmode="decimal" enterkeyhint="done" value="${amountText(S.savings.start)}"></label>
    <label class="field"><span>A fecha de</span><input data-savstartdate type="date" value="${esc(S.savings.startDate)}"></label>
    <p class="hint" style="margin:0">Usa esto si el saldo de la app no cuadra con el del banco.</p>
  </section>` : ''}
  <section class="card"><h2>Cómo se cuentan los meses</h2>
    <div class="seg">${[['calendario', 'Calendario'], ['nomina', 'Según nómina']].map(([v, l]) =>
      `<button data-act="monthmode" data-v="${v}" class="${S.settings.monthMode === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${S.settings.monthMode === 'nomina' ? `<p class="kind-help">Cada mes empieza el día que cobras la nómina y termina el día antes de la siguiente.
      Si te pagan tarde, el mes se alarga solo. Solo cuentan los ingresos de la categoría Nómina.</p>
      <label class="set-row plain"><span>Una nómina cobrada a partir del día</span><input data-cutoff inputmode="numeric" enterkeyhint="done" value="${esc(S.settings.payCutoff)}"><em></em></label>
      <p class="hint" style="margin-top:4px">…cuenta para el mes siguiente. Ejemplo: cobrada el ${S.settings.payCutoff} de octubre, es la de noviembre.</p>`
    : '<p class="kind-help" style="margin:0">Cada mes va del día 1 al último, como en el banco.</p>'}
  </section>
  <section class="card"><h2>Copia de seguridad</h2>
    <p style="margin:0 0 12px;color:var(--text-2);font-size:14px">Guarda un archivo con todos tus datos (en Drive, descargas…). Te sirve si cambias de móvil o reinstalas la app.</p>
    <div class="btns"><button class="primary" data-act="export">Exportar copia</button><button class="secondary" data-act="import">Importar copia</button></div>
    <p class="hint">${S.lastExport ? 'Última copia: ' + S.lastExport.split('-').reverse().join('/') : 'Aún no has hecho ninguna copia.'}</p>
    ${undo ? `<button class="danger" data-act="undoimport">Deshacer la última importación</button>
      <p class="hint" style="margin-top:0">Recupera los datos que tenías antes de importar el ${esc(shortDate(undo.date))}.</p>` : ''}
  </section>
  <section class="card"><h2>Empezar de cero</h2>
    <p style="margin:0;color:var(--text-2);font-size:14px">Borra todo lo que has apuntado y deja la app como recién instalada.</p>
    <button class="danger" data-act="openreset">Borrar todos los datos</button>
  </section>
  <p class="about">Finanzas ${APP_VERSION} · ${S.movements.length + S.car.movements.length + S.savings.movements.length} movimientos · ${S.recurring.length} suscripciones · tus datos se guardan solo en este móvil</p>`;
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let enterTimer;

/**
 * Pinta la pestaña actual. `enter` ('tab', 'next' o 'prev') activa las animaciones de entrada; solo se pasa al abrir
 * la app y al cambiar de pestaña o de periodo, nunca al filtrar, editar o volver a la app.
 */
function render(enter) {
  const views = { mes: viewMonth, anio: viewYear, coche: viewCar, ahorros: viewSavings, ajustes: viewSettings };
  const view = $('#view');
  stopCount();
  clearTimeout(enterTimer);
  view.className = '';
  document.body.dataset.tab = ui.tab;
  $('meta[name="theme-color"]').content = TAB_COLORS[ui.tab];
  view.innerHTML = views[ui.tab]();
  const tabs = [...document.querySelectorAll('#tabs button')];
  tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
  $('#tabs').style.setProperty('--i', tabs.findIndex(b => b.dataset.tab === ui.tab));
  $('#fab').classList.toggle('hidden', ui.tab !== 'mes' && ui.tab !== 'anio');
  hideTip();
  if (!enter || reducedMotion()) return;
  void view.offsetWidth; // reinicia la animación si ya estaba puesta
  view.className = 'enter enter-' + enter;
  enterTimer = setTimeout(() => { view.className = ''; }, 1100);
  const hero = $('#view [data-count]');
  if (hero) countTo(hero, 0);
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
  const show = c => { el.style.setProperty('--w', fitW(eur(c))); el.innerHTML = smallDec(eur(c)); };
  const job = counting = { done: () => show(to) };
  let t0;
  const step = t => {
    if (t0 === undefined) t0 = t;
    const p = Math.min(1, (t - t0) / 600);
    show(p < 1 ? Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))) : to);
    if (p < 1) job.frame = requestAnimationFrame(step);
  };
  show(from);
  job.frame = requestAnimationFrame(step);
  job.timer = setTimeout(stopCount, 800);
}

/** Repinta tras guardar un movimiento: la cifra cuenta desde la anterior y cae una moneda en la hucha. */
function renderSaved() {
  const hero = $('#view [data-count]'), before = hero && Number(hero.dataset.count);
  render();
  const now = $('#view [data-count]'), pig = $('#view .hero .piggy');
  if (now && hero) countTo(now, before);
  if (pig && !reducedMotion()) pig.classList.add('drop');
}

/* =====================================================================
   Formularios (hoja inferior)
   ===================================================================== */

function openMovForm(id) {
  const m = id && S.movements.find(x => x.id === id);
  const month = ui.tab === 'mes' ? ui.month : curMonth();
  ui.form = m
    ? { kind: 'mov', id: m.id, created: m.created, type: m.type, amount: amountText(m.amount), category: m.category, sub: m.sub || null, date: m.date, note: m.note || '' }
    : { kind: 'mov', type: 'gasto', amount: '', category: null, sub: null, date: month === curMonth() ? today() : periodRange(month).from, note: '' };
  renderSheet(!m);
}

function openRecForm(id) {
  const r = id && S.recurring.find(x => x.id === id);
  ui.form = r
    ? { kind: 'rec', id: r.id, created: r.created, amount: amountText(r.amount), note: r.name, category: r.category, sub: r.sub || null, src: recSrc(r), freq: r.freq, date: recDate(r, r.n) }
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
  if (panel.contains(document.activeElement)) document.activeElement.blur();
  panel.dataset.kind = kind;
  panel.innerHTML = `<div class="sh-head"><h3>${title}</h3><button class="x" data-act="close" aria-label="Cerrar">✕</button></div>
    <div class="sh-body">${body}</div>
    <div class="sh-foot">${foot}</div>`;
  clearTimeout(sheetTimer);
  lockScroll();
  sheet.classList.remove('hidden', 'closing');
  fitViewport();
  $('#panel .sh-body').scrollTop = opening ? 0 : scroll; // al tocar un chip se repinta sin moverse
}

function renderSheet(focus) {
  const f = ui.form;
  let body;
  if (f.kind === 'mov') {
    const types = [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['ahorro', 'A ahorros']];
    body = `<div class="seg">${types.map(([t, l]) => `<button data-act="ftype" data-v="${t}" class="${f.type === t ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${f.type === 'ahorro' ? `<p class="kind-help">Dinero que pasas de la nómina a tu cuenta de ahorros. Se resta de lo que te queda este mes y se suma solo a Ahorros.</p>
      <input id="f-amount" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" value="${esc(f.amount)}">` : `
      <input id="f-amount" class="amount" inputmode="decimal" enterkeyhint="done" placeholder="0,00 €" autocomplete="off" value="${esc(f.amount)}">
      <div class="chips">${catList(f.type).map(c => `<button class="chip ${f.category === c.id ? 'on' : ''}" data-act="fcat" data-id="${esc(c.id)}">${catIcon(c.id)} ${esc(c.name)}</button>`).join('')}</div>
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
      <div class="chips">${catList('gasto').map(c => `<button class="chip ${f.category === c.id ? 'on' : ''}" data-act="fcat" data-id="${esc(c.id)}">${catIcon(c.id)} ${esc(c.name)}</button>`).join('')}</div>
      ${subList('gasto', f.category).length ? `<p class="sub-label">¿De qué es?</p>
        <div class="chips sub">${subList('gasto', f.category).map(s => `<button class="chip ${f.sub === s.id ? 'on' : ''}" data-act="fsub" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join('')}</div>` : ''}`;
  } else {
    const kinds = FUNDS[f.kind].kinds;
    body = `<div class="seg">${Object.entries(kinds).map(([k, v]) => `<button data-act="fkind" data-v="${k}" class="${f.fk === k ? 'on' : ''}">${v.icon} ${v.name}</button>`).join('')}</div>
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
  showSheet(f.kind, title, `${body}
    <label class="field"><span>${noteLabel}</span><input id="f-note" enterkeyhint="done" autocomplete="off" maxlength="${isRec ? 40 : 80}" placeholder="${notePh}" value="${esc(f.note)}"></label>
    <label class="field"><span>${dateLabel}</span><input id="f-date" type="date" value="${esc(f.date)}"></label>
    ${isRec ? `<p class="hint">Se repite ${f.freq === 'anual' ? 'cada año ese mismo día' : 'cada mes ese mismo día'}. Si eliges una fecha pasada, también se apuntan los cobros desde entonces.</p>` : ''}`,
  `${f.id ? '<button class="danger" data-act="fdelete">Eliminar</button>' : ''}
    <button class="primary" data-act="fsave">${f.id ? 'Guardar cambios' : 'Añadir'}</button>`);
  if (focus) setTimeout(() => ui.form && $('#f-amount') && $('#f-amount').focus({ preventScroll: true }), 60);
}

/** Hoja para borrar todos los datos. Hay que escribir BORRAR porque no se puede deshacer. */
function openReset() {
  ui.form = { kind: 'reset' };
  showSheet('reset', 'Borrar todos los datos', `
    <p class="kind-help">Se borrarán de este móvil los movimientos, la hucha del coche, los ahorros, las suscripciones, los presupuestos y los ajustes. <b>No se puede deshacer.</b></p>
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
  clearTimeout(sheetTimer);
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
  if (f.kind === 'mov' && f.type === 'ahorro') {
    if (S.savings.start == null) return toast('Primero crea tu cuenta en la pestaña Ahorros');
    // Si era un gasto o ingreso ya guardado, pasa a ahorros: se quita de los movimientos para no contarlo dos veces.
    if (f.id) S.movements = S.movements.filter(m => m.id !== f.id);
    upsert(S.savings.movements, Object.assign(base, { kind: 'deposito', src: 'nomina' }));
  } else if (f.kind === 'mov') {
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
  persist();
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
    start: same ? old.start : f.date, n: same ? old.n : 0, created: f.created || Date.now() }, subs.length ? { sub: f.sub } : {});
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
  if (!confirm('¿Eliminar este movimiento?')) return;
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
  toast(ok ? (isIOS ? 'Copia guardada' : 'Copia guardada en Descargas') : 'No se pudo guardar la copia');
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
  if (!window.Android) store.saveUndo(JSON.stringify(S));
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

let tipTarget = null;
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
  ftype: el => { readForm(); ui.form.type = el.dataset.v; ui.form.category = null; renderSheet(); },
  fcat: el => { readForm(); if (ui.form.category !== el.dataset.id) ui.form.sub = null; ui.form.category = el.dataset.id; renderSheet(); },
  fsub: el => { readForm(); ui.form.sub = el.dataset.id; renderSheet(); },
  fkind: el => { readForm(); ui.form.fk = el.dataset.v; if (SOURCES[ui.form.fk] && !SOURCES[ui.form.fk][ui.form.src]) ui.form.src = 'nomina'; renderSheet(); },
  fsrc: el => { readForm(); ui.form.src = el.dataset.v; renderSheet(); },
  fsave: saveForm,
  fdelete: deleteForm,
  close: closeSheet,
  tip: (el, e) => (tipTarget === el ? hideTip() : showTip(el, e.clientX, e.clientY)),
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

document.addEventListener('change', e => {
  const el = e.target;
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

document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  e.preventDefault();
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
  if (document.visibilityState === 'visible' && !ui.form && applyRecurring()) { persist(); render(); }
});

fitViewport();

/* Pantalla de carga (#splash en index.html, animada solo con CSS). Debajo se pinta ya el estado final y la entrada
   se anima cuando la pantalla empieza a irse; si ese aviso no llegara, no falta nada. */
const splash = $('#splash');
if (splash && !reducedMotion() && getComputedStyle(splash).display !== 'none') {
  render();
  const first = ui.month;
  const onLeave = e => {
    if (e.animationName !== 'splash-out') return;
    splash.removeEventListener('animationstart', onLeave);
    if (ui.tab === 'mes' && ui.month === first && !ui.filterCat && !ui.form) render('tab');
  };
  splash.addEventListener('animationstart', onLeave);
} else render('tab');

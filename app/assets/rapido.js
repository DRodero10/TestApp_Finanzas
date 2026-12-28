'use strict';

/* Apuntar más rápido: entender una frase («12,50 mercadona»), adivinar la categoría y leer el archivo de movimientos
   de un banco. Aquí no se toca la pantalla ni se guarda nada, y nada sale del dispositivo. */

/** Texto en minúsculas, sin tildes ni signos, para comparar. */
const plain = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/* Comercios y palabras habituales → categoría (o categoría/tipo). Lo que el usuario ya haya apuntado manda sobre esto. */
const KEYWORDS = {
  super: 'mercadona lidl aldi carrefour dia alcampo eroski consum hipercor supercor ahorramas froiz gadis bonpreu caprabo masymas coviran spar supermercado super fruteria carniceria panaderia pescaderia|bon preu|el corte ingles supermercado',
  comida: 'restaurante bar cafe cafeteria cerveceria burger mcdonalds mcdonald kfc telepizza dominos starbucks vips goiko glovo pizzeria kebab sushi taberna cena almuerzo desayuno menu tapas|just eat|uber eats|burger king|five guys|foster s|100 montaditos|comida fuera',
  alquiler: 'alquiler',
  'piso/luz': 'luz iberdrola endesa holaluz electricidad curenergia|octopus energy|total energies',
  'piso/gas': 'naturgy nedgia|gas natural',
  'piso/agua': 'aguas canal acuaes emasesa hidrogea|aigues de',
  'piso/internet': 'internet fibra movistar vodafone orange yoigo digi pepephone jazztel lowi masmovil simyo o2 finetwork',
  'piso/comunidad': 'comunidad|comunidad propietarios',
  transporte: 'renfe metro emt tmb taxi uber cabify bolt alsa avanza ouigo iryo ryanair vueling iberia autobus bus tren cercanias bicimad|tarjeta transporte',
  'coche/taller': 'taller norauto midas feuvert neumaticos',
  'coche/itv': 'itv|impuesto circulacion',
  'coche/parking': 'parking aparcamiento telpark saba empark elparking easypark',
  'seguro/otros': 'mapfre axa allianz generali|linea directa|mutua madrilena',
  'seguro/salud': 'sanitas adeslas asisa dkv',
  ocio: 'cine cinesa yelmo kinepolis teatro concierto ticketmaster entradas steam nintendo playstation discoteca museo booking airbnb hotel fnac',
  ropa: 'zara primark mango bershka stradivarius decathlon lefties shein zalando springfield cortefiel nike adidas pullandbear zapatos ropa|pull bear|h m|massimo dutti',
  suscrip: 'netflix spotify hbo disney dazn icloud patreon chatgpt openai claude crunchyroll audible|amazon prime|prime video|youtube premium|apple com bill|google one',
  salud: 'farmacia dentista clinica gimnasio gym optica fisioterapia hospital medico basicfit|basic fit',
};
const INCOME_WORDS = { nomina: 'nomina salario sueldo' };
const wordIndex = map => Object.entries(map).flatMap(([to, s]) => {
  const [one, ...phrases] = s.split('|');
  return one.split(' ').concat(phrases).map(w => ({ w, to }));
}).sort((a, b) => b.w.length - a.w.length);
const WORDS = { gasto: wordIndex(KEYWORDS), ingreso: wordIndex(INCOME_WORDS) };
/** Primeras palabras que no dicen de quién es el pago: con ellas solo vale el texto idéntico. */
const VAGUE = new Set('bizum transferencia transf traspaso recibo ingreso compra pago cargo adeudo abono para por'.split(' '));

/**
 * Prepara la memoria con los movimientos ya apuntados y devuelve guess(texto) → {category, sub} o null.
 * Manda lo apuntado más recientemente con el mismo texto, luego con el mismo comercio y, por último, KEYWORDS.
 * valid(category, sub) dice si esa categoría existe (y si el tipo es obligatorio).
 */
function makeGuess(movements, type, valid) {
  const exact = new Map(), first = new Map();
  for (const m of movements.filter(x => x.type === type && x.note).sort((a, b) => (b.created || 0) - (a.created || 0))) {
    const key = plain(m.note), word = key.split(' ')[0], to = { category: m.category, sub: m.sub };
    if (!key || !valid(to.category, to.sub)) continue;
    if (!exact.has(key)) exact.set(key, to);
    if (word.length > 3 && !VAGUE.has(word) && !/\d/.test(word) && !first.has(word)) first.set(word, to);
  }
  return text => {
    const key = plain(text);
    if (!key) return null;
    const known = exact.get(key) || first.get(key.split(' ')[0]);
    if (known) return known;
    const hit = WORDS[type].find(k => ` ${key} `.includes(` ${k.w} `));
    if (!hit) return null;
    const [category, sub] = hit.to.split('/');
    return valid(category, sub) ? { category, sub } : null;
  };
}

/**
 * Entiende «12,50 mercadona», «café 1,40 ayer» o el aviso de un banco («Pago de 12,50 € en MERCADONA con tu tarjeta»).
 * Devuelve {amount: texto para el campo de cantidad, note, daysAgo}.
 */
function parseQuick(text) {
  let t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const nums = [...t.matchAll(/(€\s?)?(?<![\d*.,/:x-])(\d{1,3}(?:\.\d{3})+|\d{1,9})(?:[.,](\d{1,2}))?(?![\d/:]|[.,]\d)(\s?(?:€|eur(?:os?)?(?![a-z])))?/gi)]
    .map(m => ({ m, score: (m[1] || m[4] ? 2 : 0) + (m[3] ? 1 : 0) })).sort((a, b) => b.score - a.score || a.m.index - b.m.index);
  const best = nums[0] && nums[0].m;
  const amount = best ? best[2].replace(/\./g, '') + (best[3] ? ',' + best[3].padEnd(2, '0') : '') : '';
  const notice = /\b(pago|compra|cargo|pagado|gastado|tarjeta)\b/i.test(t) && t.match(/.*\ben ([^.,;]+?)(?= con | el | a las | desde | por | tarj| \*|[.,;]|$)/i);
  if (best) t = t.slice(0, best.index) + ' ' + t.slice(best.index + best[0].length);
  let daysAgo = 0;
  t = t.replace(/(^|\s)(hoy|ayer|anteayer)(?=\s|$)/i, (_, a, w) => { daysAgo = { hoy: 0, ayer: 1, anteayer: 2 }[w.toLowerCase()]; return a; });
  let note = notice && !/^\d/.test(notice[1]) ? notice[1]
    : t.replace(/\s+/g, ' ').trim().replace(/^(?:(?:he|gastado|pagado|gasto|gast[eé]|pagu[eé]|en|de|del|por|el|la)\s+)+/i, '').replace(/(?:\s+(?:en|de|por|a))+$/i, '');
  note = note.replace(/^[\s.,:;-]+|[\s,:;-]+$/g, '').slice(0, 80);
  return { amount, note: note && note[0].toUpperCase() + (note === note.toUpperCase() && note.length > 3 ? note.slice(1).toLowerCase() : note.slice(1)), daysAgo };
}

/* ---------- Archivo del banco ---------- */

/** Concepto del banco sin la paja: «COMPRA TARJ. 5540XXXXXXXX1234 MERCADONA VALENCIA» → «Mercadona valencia». */
function cleanConcept(text) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim();
  let s = raw.replace(/\b(?:tarj(?:eta)?\.?\s*)?(?:n[ºo.]*\s*)?[*xX\d]*[*xX]{2,}[*xX\d]*\b/g, ' ').replace(/\*+\s?\d{4}\b/g, ' ')
    .replace(/\b\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\b/g, ' ').replace(/\b\d{5,}\b/g, ' ')
    .replace(/^\W*(?:(?:compra|pago|cargo|recibo|adeudo|operaci[oó]n)\b\W*(?:(?:con|en|de|del|por|tarj(?:eta)?|comercio|tpv|contactless|m[oó]vil|internet|online|el)\b\W*)*)+/i, '')
    .replace(/\s+/g, ' ').replace(/^[\s.,:;/-]+|[\s.,:;/-]+$/g, '');
  if (plain(s).length < 2) s = raw;
  if (s === s.toUpperCase()) s = s[0] ? s[0] + s.slice(1).toLowerCase() : s;
  return s.slice(0, 80);
}

/** Cantidad de una celda, en céntimos y con signo, escrita a la española o a la inglesa. NaN si no lo es. */
function cellAmount(v) {
  if (typeof v === 'number') return Math.round(v * 100);
  let s = String(v == null ? '' : v).replace(/[\s\u00a0€]|EUR/gi, '').replace(/[−–]/g, '-');
  if (!/^[-+(]?[\d.,]*\d[\d.,]*[-+)]?$/.test(s)) return NaN;
  const neg = /^[-(]|-$/.test(s);
  s = s.replace(/[-+()]/g, '');
  const dec = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')), tail = s.length - dec - 1;
  const both = s.includes(',') && s.includes('.'), many = s.split(/[.,]/).length > 2;
  const isDec = dec >= 0 && (both || (!many && tail !== 3));
  const n = isDec ? Number(s.slice(0, dec).replace(/[.,]/g, '') + '.' + s.slice(dec + 1)) : Number(s.replace(/[.,]/g, ''));
  return isFinite(n) ? Math.round(n * 100) * (neg ? -1 : 1) : NaN;
}

/** Fecha de una celda como 'YYYY-MM-DD' (dd/mm/aaaa, aaaa-mm-dd o número de serie de Excel), o null. */
function cellDate(v) {
  let y, m, d;
  if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(v)) {
    if (!(v > 30000 && v < 80000)) return null;
    return new Date(Math.floor(v) * 864e5 - 25569 * 864e5).toISOString().slice(0, 10);
  }
  const s = String(v || '').trim();
  let r = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\D|$)/);
  if (r) [, y, m, d] = r;
  else if ((r = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?:\D|$)/))) [, d, m, y] = r;
  else return null;
  y = Number(y) + (y.length === 2 ? 2000 : 0);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === Number(d) && y > 1999 && y < 2100 ? t.toISOString().slice(0, 10) : null;
}

function parseCsv(text) {
  const head = text.split(/\r?\n/).slice(0, 30).join('\n').replace(/"[^"]*"/g, '');
  const sep = [';', '\t', ','].map(c => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const UNZIP_MAX = 40e6;
/** Descomprime un archivo de un ZIP. El límite evita que un archivo tramposo llene la memoria. */
async function unzip(bytes, entry) {
  const view = new DataView(bytes.buffer, bytes.byteOffset), at = entry.offset;
  const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
  const data = bytes.subarray(start, start + entry.size);
  if (entry.method === 0) return new TextDecoder().decode(data);
  if (entry.method !== 8) throw new Error('zip');
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const dec = new TextDecoder();
  let out = '', total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out + dec.decode();
    total += value.length;
    if (total > UNZIP_MAX) { reader.cancel(); throw new Error('grande'); }
    out += dec.decode(value, { stream: true });
  }
}
function zipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset), files = {};
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('zip');
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0 && view.getUint32(at, true) === 0x02014b50; n--) {
    const len = view.getUint16(at + 28, true), name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + len));
    files[name] = { method: view.getUint16(at + 10, true), size: view.getUint32(at + 20, true), offset: view.getUint32(at + 42, true) };
    at += 46 + len + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}
/** Primera hoja de un .xlsx como filas de celdas. */
async function parseXlsx(bytes) {
  const files = zipEntries(bytes), xml = async name => new DOMParser().parseFromString(await unzip(bytes, files[name]), 'application/xml');
  const sheet = Object.keys(files).filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[0];
  if (!sheet) throw new Error('zip');
  const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)], text = node => all(node, 't').map(t => t.textContent).join('');
  const shared = files['xl/sharedStrings.xml'] ? all(await xml('xl/sharedStrings.xml'), 'si').map(text) : [];
  return all(await xml(sheet), 'row').map(r => {
    const out = [];
    all(r, 'c').forEach((c, i) => {
      const letters = (c.getAttribute('r') || '').match(/^[A-Z]{1,3}/), type = c.getAttribute('t');
      const col = letters ? [...letters[0]].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : i;
      const v = all(c, 'v')[0], raw = v ? v.textContent : '';
      out[col] = type === 's' ? shared[Number(raw)] || '' : type === 'inlineStr' ? text(c) : type || raw === '' ? raw : Number(raw);
    });
    return Array.from(out, x => (x === undefined ? '' : x));
  });
}

const COLS = {
  date: [/^fecha (de )?(la )?operacion|^f operacion|^booking date|^fecha contable/, /^fecha$|^date$/, /^fecha de (inicio|finalizacion)|^(started|completed) date/, /^fecha|^f valor|date$/],
  text: [/^concepto$|^descripcion$|^description$|^partner name$|^beneficiario/, /concepto|descripcion|description|comercio|detalle|movimiento|payee|beneficiario/, /observaciones|referencia|reference/],
  amount: [/^importe|^amount|^cantidad/, /importe|amount|cantidad|^euros?$/],
  out: [/^cargos?$|^debe$|^gastos?$|^debit|^retiradas?$/], in: [/^abonos?$|^haber$|^ingresos?$|^credit|^depositos?$/],
  state: [/^state$|^estado$/], currency: [/^divisa$|^currency$|^moneda$/],
};

/**
 * Convierte las filas de un extracto en [{date, amount (céntimos con signo), text}]. Busca la fila de títulos; si no la
 * reconoce, deduce las columnas por su contenido. Devuelve [] si no hay nada que se parezca a unos movimientos.
 */
function readRows(rows) {
  const find = (head, res) => { for (const re of res) { const i = head.findIndex(h => re.test(h)); if (i >= 0) return i; } return -1; };
  let col = null, from = 0;
  for (let i = 0; i < Math.min(rows.length, 60) && !col; i++) {
    const head = rows[i].map(plain), c = {};
    for (const k in COLS) c[k] = find(head, COLS[k]);
    if (c.date >= 0 && (c.amount >= 0 || c.out >= 0) && head.filter(Boolean).length > 2) { col = c; from = i + 1; }
  }
  if (!col) {
    const data = rows.filter(r => r.some(cellDate)), width = Math.max(0, ...data.map(r => r.length)), share = f => {
      for (let i = 0; i < width; i++) if (data.filter(r => f(r[i])).length > data.length * .8) return i;
      return -1;
    };
    const date = share(cellDate), isNum = v => v !== '' && v != null && !cellDate(v) && !isNaN(cellAmount(v));
    const amount = share(isNum);
    let text = -1, best = 0;
    for (let i = 0; i < width; i++) {
      const len = i === date || i === amount ? 0 : data.reduce((t, r) => t + plain(r[i]).replace(/[\d ]/g, '').length, 0);
      if (len > best) { best = len; text = i; }
    }
    if (date < 0 || amount < 0 || text < 0) return [];
    col = { date, amount, text, out: -1, in: -1, state: -1, currency: -1 };
  }
  const out = [];
  for (const r of rows.slice(from)) {
    const date = cellDate(r[col.date]);
    let amount = col.amount >= 0 ? cellAmount(r[col.amount]) : NaN;
    if (isNaN(amount) && col.out >= 0) {
      const o = cellAmount(r[col.out]), n = col.in >= 0 ? cellAmount(r[col.in]) : NaN;
      amount = o ? -Math.abs(o) : n ? Math.abs(n) : NaN;
    }
    if (!date || !amount || Math.abs(amount) > 1e11) continue;
    if (col.state >= 0 && /revert|devuel|pend|declin|rechaz/.test(plain(r[col.state]))) continue;
    if (col.currency >= 0 && plain(r[col.currency]) && plain(r[col.currency]) !== 'eur') continue;
    const main = col.text >= 0 ? String(r[col.text] || '').trim() : '';
    const other = main || r.filter((v, i) => i !== col.date && typeof v === 'string' && /[a-z]{3}/i.test(v)).join(' ');
    out.push({ date, amount, text: other.replace(/\s+/g, ' ').trim().slice(0, 200) || 'Movimiento del banco' });
  }
  return out;
}

/** Lee el archivo de movimientos de un banco (CSV, .xlsx o el «Excel» en HTML que dan algunos). */
async function readBankFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return readRows(await parseXlsx(bytes));
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error('xls');
  if (bytes[0] === 0x25 && bytes[1] === 0x50) throw new Error('pdf');
  let text;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder('utf-16le').decode(bytes);
  else try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) { text = new TextDecoder('windows-1252').decode(bytes); }
  if (/<table/i.test(text)) {
    const doc = new DOMParser().parseFromString(text, 'text/html'); // documento inerte: no ejecuta ni carga nada
    return readRows([...doc.querySelectorAll('tr')].map(tr => [...tr.children].map(td => td.textContent.trim())));
  }
  return readRows(parseCsv(text));
}

/** Huella de un movimiento del banco: para no volver a ofrecerlo sin guardar su texto. */
function bankHash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

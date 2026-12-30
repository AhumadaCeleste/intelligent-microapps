/**
 * Intelligent Microapps · registro de visitas y contactos del sitio.
 * Se pega en una planilla de Google: Extensiones > Apps Script.
 * Guarda las visitas sin datos personales y los contactos que la gente deja en el formulario.
 * La clave del tablero se guarda en Configuración del proyecto > Propiedades de la secuencia de comandos,
 * con el nombre CLAVE_ADMIN (usá 12 caracteres o más). Nunca va en el sitio.
 *
 * Protección:
 * - La clave viaja dentro del pedido (POST), nunca en la dirección.
 * - Después de 10 claves incorrectas en 15 minutos, el tablero no acepta más intentos por 15 minutos.
 * - El formulario tiene un campo trampa contra robots y un tope de contactos por hora.
 * - Los textos se recortan y no se pueden tomar como fórmulas.
 */
const HOJA_VISITAS = 'Visitas';
const HOJA_CONTACTOS = 'Contactos';
const COL_VISITAS = ['Fecha', 'Visita', 'Evento', 'Detalle', 'Página', 'Origen', 'Dispositivo'];
const COL_CONTACTOS = ['Fecha', 'Nombre', 'Empresa', 'Rubro', 'Tarea', 'Contacto'];
const MAX_CONTACTOS_HORA = 20;     // contactos por hora, entre todas las personas
const MAX_VISITAS_10MIN = 1500;    // eventos de visita cada 10 minutos
const MAX_FALLOS_CLAVE = 10;       // claves incorrectas antes de bloquear el tablero
const BLOQUEO_SEG = 15 * 60;       // duración del bloqueo

function hoja_(nombre, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.appendRow(cols); h.setFrozenRows(1); }
  return h;
}
// Corta textos largos y evita que un texto se tome como fórmula.
function limpio_(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || 200);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return s;
}
// Cuenta pedidos en una ventana de tiempo. Devuelve false si se pasó del tope.
function cupo_(clave, max, seg) {
  const c = CacheService.getScriptCache(), k = 'cupo_' + clave;
  const n = Number(c.get(k) || 0);
  if (n >= max) return false;
  c.put(k, String(n + 1), seg);
  return true;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function huella_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8));
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ ok: false }); }
  if (d.evento === 'admin') return json_(tablero_(d));
  if (d.web) return json_({ ok: true });                       // campo trampa: lo completan solo los robots
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return json_({ ok: false });
  try {
    if (d.evento === 'contacto') {
      if (!cupo_('contactos', MAX_CONTACTOS_HORA, 3600)) return json_({ ok: false });
      if (!String(d.nombre || '').trim() || !String(d.tarea || '').trim()) return json_({ ok: false });
      hoja_(HOJA_CONTACTOS, COL_CONTACTOS).appendRow([new Date(), limpio_(d.nombre, 80), limpio_(d.empresa, 80), limpio_(d.rubro, 60), limpio_(d.tarea, 600), limpio_(d.contacto, 120)]);
    } else {
      if (!cupo_('visitas', MAX_VISITAS_10MIN, 600)) return json_({ ok: false });
      hoja_(HOJA_VISITAS, COL_VISITAS).appendRow([new Date(), limpio_(d.visita, 20), limpio_(d.evento, 30), limpio_(d.detalle, 80), limpio_(d.pagina, 60), limpio_(d.origen, 80), limpio_(d.dispositivo, 20)]);
    }
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}

// El tablero pide los datos con la clave. No se pueden pedir por la dirección.
function tablero_(d) {
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE_ADMIN');
  if (!clave) return { error: 'Falta definir CLAVE_ADMIN en las propiedades del proyecto.' };
  const c = CacheService.getScriptCache();
  const fallos = Number(c.get('fallos_clave') || 0);
  if (fallos >= MAX_FALLOS_CLAVE) return { error: 'Hubo muchos intentos con una clave incorrecta. Esperá 15 minutos.' };
  if (huella_(d.clave || '') !== huella_(clave)) {
    c.put('fallos_clave', String(fallos + 1), BLOQUEO_SEG);
    return { error: 'Clave incorrecta.' };
  }
  return { visitas: filas_(HOJA_VISITAS, COL_VISITAS, 5000), contactos: filas_(HOJA_CONTACTOS, COL_CONTACTOS, 500) };
}

function doGet() {
  return json_({ ok: true, servicio: 'Registro de Intelligent Microapps' });
}

function filas_(nombre, cols, max) {
  const h = hoja_(nombre, cols);
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  const desde = Math.max(2, h.getLastRow() - max + 1);
  return h.getRange(desde, 1, h.getLastRow() - desde + 1, cols.length).getValues()
    .map(r => r.map(v => v instanceof Date ? v.toISOString() : v));
}

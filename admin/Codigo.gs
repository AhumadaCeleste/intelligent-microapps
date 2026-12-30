/**
 * Intelligent Microapps · registro de visitas y contactos del sitio.
 * Se pega en una planilla de Google: Extensiones > Apps Script.
 * Guarda las visitas sin datos personales y los contactos que la gente deja en el formulario.
 * La clave del tablero se guarda en Configuración del proyecto > Propiedades de la secuencia de comandos,
 * con el nombre CLAVE_ADMIN. Nunca va en el sitio.
 */
const HOJA_VISITAS = 'Visitas';
const HOJA_CONTACTOS = 'Contactos';
const COL_VISITAS = ['Fecha', 'Visita', 'Evento', 'Detalle', 'Página', 'Origen', 'Dispositivo'];
const COL_CONTACTOS = ['Fecha', 'Nombre', 'Empresa', 'Rubro', 'Tarea', 'Contacto'];

function hoja_(nombre, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.appendRow(cols); h.setFrozenRows(1); }
  return h;
}
// Corta textos largos y evita que un texto se tome como fórmula.
function limpio_(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) { return ContentService.createTextOutput('ok'); }
  const lock = LockService.getScriptLock();
  lock.tryLock(5000);
  try {
    if (d.evento === 'contacto') {
      hoja_(HOJA_CONTACTOS, COL_CONTACTOS).appendRow([new Date(), limpio_(d.nombre, 80), limpio_(d.empresa, 80), limpio_(d.rubro, 60), limpio_(d.tarea, 600), limpio_(d.contacto, 120)]);
    } else {
      hoja_(HOJA_VISITAS, COL_VISITAS).appendRow([new Date(), limpio_(d.visita, 20), limpio_(d.evento, 30), limpio_(d.detalle, 80), limpio_(d.pagina, 60), limpio_(d.origen, 80), limpio_(d.dispositivo, 20)]);
    }
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}

function doGet(e) {
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE_ADMIN');
  const p = (e && e.parameter) || {};
  let out;
  if (!clave) out = { error: 'Falta definir CLAVE_ADMIN en las propiedades del proyecto.' };
  else if (p.clave !== clave) out = { error: 'Clave incorrecta.' };
  else out = { visitas: filas_(HOJA_VISITAS, COL_VISITAS, 5000), contactos: filas_(HOJA_CONTACTOS, COL_CONTACTOS, 500) };
  const txt = JSON.stringify(out);
  if (p.callback && /^[\w.]+$/.test(p.callback)) return ContentService.createTextOutput(p.callback + '(' + txt + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
}

function filas_(nombre, cols, max) {
  const h = hoja_(nombre, cols);
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  const desde = Math.max(2, h.getLastRow() - max + 1);
  return h.getRange(desde, 1, h.getLastRow() - desde + 1, cols.length).getValues()
    .map(r => r.map(v => v instanceof Date ? v.toISOString() : v));
}

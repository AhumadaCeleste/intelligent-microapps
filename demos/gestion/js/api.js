// Comunicación con el servidor. Cada pedido viaja con el pase de Google de la persona.
import { CONFIG, MODO_DEMO } from './config.js';

let token = null;
let alVencer = null;

export function fijarToken(t) { token = t; }
export function borrarToken() { token = null; }
export function alVencerSesion(fn) { alVencer = fn; }

export async function llamar(accion, datos = {}) {
  if (MODO_DEMO) {
    const demo = await import('./demo.js');
    return demo.llamar(accion, datos);
  }
  let respuesta;
  try {
    // text/plain evita la consulta previa de CORS que Apps Script no responde
    respuesta = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token, accion, datos }),
      redirect: 'follow',
      credentials: 'omit',
      cache: 'no-store'
    });
  } catch (e) {
    throw crearError('SIN_CONEXION', 'No hay conexión con el servidor. Revisá tu internet y volvé a intentar.');
  }
  let cuerpo;
  try { cuerpo = await respuesta.json(); } catch (e) {
    throw crearError('RESPUESTA_INVALIDA', 'El servidor respondió algo inesperado. Si se repite, avisá a una administradora.');
  }
  if (!cuerpo.ok) {
    const err = crearError(cuerpo.error, cuerpo.mensaje || 'No se pudo completar la acción.');
    if (['INGRESO_VENCIDO', 'INGRESO_INVALIDO', 'SIN_INGRESO'].includes(cuerpo.error) && alVencer) alVencer(err);
    throw err;
  }
  return cuerpo.datos;
}

function crearError(codigo, mensaje) {
  const e = new Error(mensaje);
  e.codigo = codigo;
  return e;
}

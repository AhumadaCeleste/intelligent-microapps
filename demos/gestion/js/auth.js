// Ingreso con Google (Google Identity Services). El pase se guarda solo en memoria.
import { CONFIG, MODO_DEMO } from './config.js';

let callbackIngreso = null;
let temporizador = null;

export async function prepararIngreso(contenedor, alIngresar) {
  callbackIngreso = alIngresar;
  if (MODO_DEMO) {
    const b = document.createElement('button');
    b.className = 'boton boton--dorado';
    b.textContent = 'Entrar a la demostración';
    b.addEventListener('click', () => alIngresar('demo'));
    contenedor.replaceChildren(b);
    return;
  }
  const google = await esperarGoogle();
  if (!google) throw new Error('No se pudo cargar el botón de Google. Revisá tu conexión o desactivá bloqueadores de anuncios para este sitio.');
  google.accounts.id.initialize({
    client_id: CONFIG.CLIENT_ID,
    callback: (r) => recibir(r.credential),
    auto_select: true,
    cancel_on_tap_outside: false,
    itp_support: true,
    use_fedcm_for_prompt: true
  });
  google.accounts.id.renderButton(contenedor, {
    theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: 'es-419', width: 300
  });
  google.accounts.id.prompt();
}

function recibir(credencial) {
  programarRenovacion(credencial);
  if (callbackIngreso) callbackIngreso(credencial);
}

/** Pide un pase nuevo a Google cinco minutos antes de que venza el actual. */
function programarRenovacion(credencial) {
  clearTimeout(temporizador);
  const exp = leerPase(credencial).exp;
  if (!exp) return;
  const espera = exp * 1000 - Date.now() - 5 * 60 * 1000;
  if (espera > 0) temporizador = setTimeout(() => window.google && window.google.accounts.id.prompt(), espera);
}

export function leerPase(credencial) {
  try {
    const parte = credencial.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(parte))));
  } catch (e) { return {}; }
}

export function pedirNuevoIngreso() {
  if (!MODO_DEMO && window.google) window.google.accounts.id.prompt();
}

export function salir() {
  clearTimeout(temporizador);
  if (!MODO_DEMO && window.google) window.google.accounts.id.disableAutoSelect();
}

function esperarGoogle() {
  return new Promise((resolver) => {
    let intentos = 0;
    const mirar = () => {
      if (window.google && window.google.accounts && window.google.accounts.id) return resolver(window.google);
      if (++intentos > 100) return resolver(null);
      setTimeout(mirar, 100);
    };
    mirar();
  });
}

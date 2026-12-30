/**
 * Configuración de la página. Acá NO va nada secreto: este archivo lo puede ver
 * cualquiera que abra la página. Los permisos y los datos los controla el servidor.
 *
 * CLIENT_ID → identificador público del botón "Acceder con Google" (Google Cloud).
 * API_URL   → URL de la implementación del servidor de Apps Script (termina en /exec).
 *
 * Si API_URL queda vacío, la página funciona en MODO DEMOSTRACIÓN con datos de ejemplo.
 */
export const CONFIG = {
  CLIENT_ID: '',
  API_URL: ''
};

export const MODO_DEMO = !CONFIG.API_URL;

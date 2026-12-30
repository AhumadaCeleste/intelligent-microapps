// Herramientas de interfaz: creación segura de elementos, ventanas, avisos y fechas.
// Todo el texto se inserta como texto (nunca como HTML) para evitar código malicioso.

export function h(etiqueta, atributos = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith('--')) el.style.setProperty(prop, val); else el.style[prop] = val;
      }
    }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'href' && typeof v === 'string' && /^\s*javascript:/i.test(v)) continue;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  agregar(el, hijos);
  return el;
}

function agregar(el, hijos) {
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  }
}

const NS = 'http://www.w3.org/2000/svg';
export function icono(nombre) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', '#i-' + nombre);
  svg.append(use);
  return svg;
}

/** Enlace externo seguro: solo http(s), abre en pestaña nueva sin dar acceso a esta página. */
export function enlace(url, ...hijos) {
  const seguro = /^https?:\/\//i.test(url || '') ? url : null;
  return h('a', { href: seguro || undefined, target: '_blank', rel: 'noopener noreferrer' }, ...hijos);
}

// ── Avisos emergentes
export function avisar(mensaje, { error = false, accion = null, duracion = 4500 } = {}) {
  const zona = document.getElementById('avisos-flotantes');
  const t = h('div', { class: 'toast' + (error ? ' error' : ''), role: error ? 'alert' : 'status' }, h('span', { text: mensaje }));
  let cerrado = false;
  const cerrar = () => { if (!cerrado) { cerrado = true; t.remove(); } };
  if (accion) t.append(h('button', { onclick: () => { cerrar(); accion.fn(); } }, accion.texto));
  zona.append(t);
  setTimeout(cerrar, duracion);
  return cerrar;
}
export function avisarError(e) { avisar(e && e.message ? e.message : 'No se pudo completar la acción.', { error: true, duracion: 7000 }); }

// ── Ventanas
const pilaVentanas = [];
export function abrirVentana({ titulo, cuerpo, pie = [], ancha = false, alCerrar = null }) {
  const anterior = document.activeElement;
  const idTitulo = 'v-' + Math.random().toString(36).slice(2);
  const botonCerrar = h('button', { class: 'cerrar', 'aria-label': 'Cerrar', onclick: () => cerrar() }, '×');
  const ventana = h('div', { class: 'ventana' + (ancha ? ' ventana--ancha' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idTitulo },
    h('div', { class: 'ventana__cabecera' }, h('h2', { id: idTitulo, text: titulo }), botonCerrar),
    h('div', { class: 'ventana__cuerpo' }, cuerpo),
    pie.length ? h('div', { class: 'ventana__pie' }, pie) : null
  );
  const velo = h('div', { class: 'velo' }, ventana);
  velo.addEventListener('mousedown', (e) => { if (e.target === velo) cerrar(); });
  const teclas = (e) => {
    if (e.key === 'Escape' && pilaVentanas[pilaVentanas.length - 1] === velo) { e.stopPropagation(); cerrar(); }
    if (e.key === 'Tab') atraparFoco(e, ventana);
  };
  document.addEventListener('keydown', teclas, true);
  document.body.append(velo);
  pilaVentanas.push(velo);
  const primero = ventana.querySelector('.ventana__cuerpo input:not([readonly]), .ventana__cuerpo select, .ventana__cuerpo textarea') || botonCerrar;
  setTimeout(() => primero.focus(), 30);
  let abierta = true;
  function cerrar() {
    if (!abierta) return;
    abierta = false;
    document.removeEventListener('keydown', teclas, true);
    velo.remove();
    pilaVentanas.splice(pilaVentanas.indexOf(velo), 1);
    if (anterior && anterior.focus) anterior.focus();
    if (alCerrar) alCerrar();
  }
  return { cerrar, ventana };
}

function atraparFoco(e, contenedor) {
  const focos = [...contenedor.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
  if (!focos.length) return;
  const primero = focos[0], ultimo = focos[focos.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

export function confirmar(mensaje, { textoSi = 'Confirmar', peligro = false } = {}) {
  return new Promise((resolver) => {
    let respondido = false;
    const si = h('button', { class: 'boton ' + (peligro ? 'boton--peligro' : 'boton--primario'), onclick: () => { respondido = true; v.cerrar(); resolver(true); } }, textoSi);
    const no = h('button', { class: 'boton', onclick: () => v.cerrar() }, 'Cancelar');
    const v = abrirVentana({ titulo: 'Confirmar', cuerpo: h('p', { text: mensaje }), pie: [no, si], alCerrar: () => { if (!respondido) resolver(false); } });
  });
}

/** Ejecuta una acción en un botón mostrando estado de espera. */
export async function conEspera(boton, fn, textoEspera = 'Guardando…') {
  const original = [...boton.childNodes];
  boton.disabled = true;
  boton.textContent = textoEspera;
  try { return await fn(); } finally { boton.disabled = false; boton.replaceChildren(...original); }
}

// ── Fechas (todas en formato AAAA-MM-DD, hora local de Córdoba)
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export { DIAS, DIAS_CORTOS, MESES };

export function iso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function hoyISO() { return iso(new Date()); }
export function aFecha(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
export function sumarDias(s, n) { const d = aFecha(s); d.setDate(d.getDate() + n); return iso(d); }
export function lunesDe(s) { const d = aFecha(s); const dia = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dia); return iso(d); }
export function fechaLarga(s) { const d = aFecha(s); return d ? `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}` : ''; }
export function fechaMedia(s) { const d = aFecha(s); return d ? `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}` : ''; }
export function fechaCorta(s) { const d = aFecha(s); return d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') : ''; }
export function diaCorto(s) { const d = aFecha(s); return d ? DIAS_CORTOS[d.getDay()] : ''; }
export function momentoLegible(fechaHora) {
  if (!fechaHora) return '—';
  const d = new Date(fechaHora);
  if (isNaN(d)) return fechaHora;
  const hoy = hoyISO();
  const dia = iso(d);
  const hora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  if (dia === hoy) return 'hoy ' + hora;
  if (dia === sumarDias(hoy, -1)) return 'ayer ' + hora;
  return fechaCorta(dia) + ' ' + hora;
}
export function semanasDesde(fechaHora) {
  const d = new Date(fechaHora);
  if (isNaN(d)) return 0;
  return Math.floor((Date.now() - d.getTime()) / (7 * 86400000));
}

// ── Personas, áreas y colores
// Colores de la interfaz: azul, verde y celeste (con texto que contraste)
const COLORES_AVATAR = [
  { fondo: '#00427F', texto: '#FFFFFF' }, { fondo: '#3F8A3C', texto: '#FFFFFF' }, { fondo: '#2BB5A0', texto: '#002F5C' }
];
const TINTES_POSTIT = ['#FFFFFF', '#E3EFF9', '#E3F1E2'];
function indice(texto, n) { let x = 0; for (const c of String(texto || '')) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x % n; }
export function colorPersona(p) { return COLORES_AVATAR[indice(p && p.id, COLORES_AVATAR.length)]; }
/** Color de post-it por área: sigue el orden de la lista de áreas para que no se repitan seguidos. */
export function tintePostit(area, areas = []) {
  if (!area) return '#FFFFFF';
  const i = areas.indexOf(area);
  return TINTES_POSTIT[(i >= 0 ? i : indice(area, TINTES_POSTIT.length)) % TINTES_POSTIT.length];
}
export function iniciales(p) {
  if (!p) return '?';
  const partes = String(p.nombre || p.nombreCorto || '?').split(/\s+/).filter(Boolean);
  return ((partes[0] || '?')[0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}
export function avatar(p, grande = false) {
  const c = colorPersona(p);
  return h('span', { class: 'avatar' + (grande ? ' avatar--grande' : ''), style: { '--c': c.fondo, '--t': c.texto }, title: p ? p.nombre : '' }, iniciales(p));
}

/** Enlace de WhatsApp con mensaje armado (se abre la app o WhatsApp Web). */
export function enlaceWhatsApp(telefono, texto) {
  const numero = String(telefono || '').replace(/\D/g, '');
  if (!numero) return null;
  return 'https://wa.me/' + numero + (texto ? '?text=' + encodeURIComponent(texto) : '');
}

export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); avisar('Copiado'); }
  catch (e) { avisar('No se pudo copiar automáticamente. Seleccioná el texto y copialo.', { error: true }); }
}

/** Resalta @menciones sin usar HTML. */
export function textoConMenciones(texto, integrantes) {
  const frag = document.createDocumentFragment();
  const nombres = integrantes.flatMap((i) => [i.nombreCorto, i.nombre]).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!nombres.length) { frag.append(texto); return frag; }
  const re = new RegExp('(@(?:' + nombres.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + '))', 'gi');
  String(texto).split(re).forEach((parte, i) => frag.append(i % 2 ? h('span', { class: 'mencion' }, parte) : parte));
  return frag;
}

/**
 * Selector múltiple con búsqueda (personas o áreas).
 * opciones: [{ valor, etiqueta, persona? }]
 */
export function selectorMultiple({ opciones, elegidos = [], placeholder = 'Buscar…', etiqueta = '', soloLectura = false }) {
  let valores = [...elegidos].filter((v) => opciones.some((o) => o.valor === v));
  const fichas = h('div', { class: 'selector__elegidos' });
  const entrada = h('input', { type: 'text', placeholder, 'aria-label': etiqueta || placeholder, disabled: soloLectura });
  const lista = h('div', { class: 'selector__opciones oculto', role: 'listbox' });
  const raiz = h('div', { class: 'selector' }, fichas, lista);
  fichas.append(entrada);

  function pintar() {
    fichas.replaceChildren();
    valores.forEach((v) => {
      const o = opciones.find((x) => x.valor === v);
      if (!o) return;
      fichas.append(h('span', { class: 'ficha' }, o.persona ? avatar(o.persona) : null, o.etiqueta,
        soloLectura ? null : h('button', { type: 'button', 'aria-label': 'Quitar ' + o.etiqueta, onclick: () => { valores = valores.filter((x) => x !== v); pintar(); raiz.dispatchEvent(new Event('change')); } }, '×')));
    });
    if (!soloLectura) fichas.append(entrada);
    filtrar();
  }
  function filtrar() {
    const q = normalizar(entrada.value);
    lista.replaceChildren();
    opciones.filter((o) => !valores.includes(o.valor) && normalizar(o.etiqueta).includes(q)).slice(0, 40).forEach((o) => {
      lista.append(h('button', { type: 'button', onmousedown: (e) => e.preventDefault(), onclick: () => { valores.push(o.valor); entrada.value = ''; pintar(); entrada.focus(); raiz.dispatchEvent(new Event('change')); } }, o.persona ? avatar(o.persona) : null, o.etiqueta));
    });
  }
  entrada.addEventListener('focus', () => { lista.classList.remove('oculto'); filtrar(); });
  entrada.addEventListener('blur', () => setTimeout(() => lista.classList.add('oculto'), 120));
  entrada.addEventListener('input', filtrar);
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const b = lista.querySelector('button'); if (b) b.click(); }
    if (e.key === 'Backspace' && !entrada.value && valores.length) { valores.pop(); pintar(); }
  });
  pintar();
  return { elemento: raiz, valores: () => [...valores] };
}

export function normalizar(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

export function campo(texto, control, ayuda) {
  return h('label', { class: 'campo' }, h('span', { text: texto }), control, ayuda ? h('small', { text: ayuda }) : null);
}
export function campoBloque(texto, control, ayuda) {
  return h('div', { class: 'campo' }, h('span', { text: texto }), control, ayuda ? h('small', { text: ayuda }) : null);
}
export function opcionesSelect(lista, elegido, vacio) {
  const ops = [];
  if (vacio !== undefined) ops.push(h('option', { value: '' }, vacio));
  lista.forEach((o) => {
    const valor = typeof o === 'string' ? o : o.valor;
    const texto = typeof o === 'string' ? o : o.etiqueta;
    ops.push(h('option', { value: valor, selected: valor === elegido }, texto));
  });
  return ops;
}

/**
 * Borrado con "Deshacer": se quita de la pantalla al instante y recién se borra
 * en el servidor si en 6 segundos nadie tocó "Deshacer".
 */
export function eliminarConDeshacer({ mensaje, quitarLocal, restaurarLocal, ejecutar }) {
  quitarLocal();
  let deshecho = false;
  avisar(mensaje, {
    duracion: 6000,
    accion: { texto: 'Deshacer', fn: () => { deshecho = true; restaurarLocal(); } }
  });
  setTimeout(async () => {
    if (deshecho) return;
    try { await ejecutar(); } catch (e) { avisarError(e); restaurarLocal(); }
  }, 6200);
}

/** Color de texto legible sobre un fondo (blanco o azul oscuro). */
export function textoSobre(hex) {
  const m = String(hex || '').match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return '#FFFFFF';
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#002F5C' : '#FFFFFF';
}

/** Planilla CSV (separada por punto y coma, como la abre Excel en español) con el origen de cada fila. */
export function descargarCsv(nombre, columnas, filas) {
  const celda = (v) => { const s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v); return /[;"\n\r]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
  const texto = '﻿' + [columnas, ...filas].map((f) => f.map(celda).join(';')).join('\r\n');
  const a = h('a', { href: URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' })), download: nombre.replace(/[^\w\sáéíóúñÁÉÍÓÚÑ-]/g, '').trim().replace(/\s+/g, '_') + '.csv' });
  document.body.append(a); a.click(); a.remove();
}

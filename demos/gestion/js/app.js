// Arranque de la página: ingreso, menú, buscador, avisos, sincronización y navegación entre secciones.
import { MODO_DEMO } from './config.js';
import { llamar, fijarToken, alVencerSesion } from './api.js';
import * as auth from './auth.js';
import { h, avisar, avisarError, abrirVentana, momentoLegible, normalizar, fechaCorta, iniciales } from './ui.js';
import { mostrarClima } from './clima.js';
import { estado, cargarInicio, esAdmin, esLector, esSoloAgenda, alRefrescar, refrescar, tareaAbierta } from './estado.js';

const VISTAS = {
  inicio: () => import('./vistas/inicio.js'),
  agenda: () => import('./vistas/agenda.js'),
  datos: () => import('./vistas/datos.js'),
  tablero: () => import('./vistas/tablero.js'),
  actas: () => import('./vistas/actas.js'),
  constelacion: () => import('./vistas/constelacion.js'),
  equipo: () => import('./vistas/equipo.js'),
  sugerencias: () => import('./vistas/sugerencias.js'),
  ajustes: () => import('./vistas/ajustes.js')
};

const $ = (id) => document.getElementById(id);
let iniciado = false;
let vistaActual = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (MODO_DEMO) $('aviso-demo').classList.remove('oculto');
  alVencerSesion(() => {
    avisar('Tu sesión venció. Volvé a ingresar con Google.', { error: true });
    auth.pedirNuevoIngreso();
  });
  try {
    await auth.prepararIngreso($('boton-google'), alIngresar);
  } catch (e) {
    mensajeIngreso(e.message, true);
  }
});

async function alIngresar(credencial) {
  if (credencial !== 'demo') fijarToken(credencial);
  if (iniciado) return; // renovación silenciosa del pase
  mensajeIngreso('Abriendo el sistema…');
  try {
    cargarInicio(await llamar('inicio'));
  } catch (e) {
    mensajeIngreso(e.message, true);
    return;
  }
  iniciado = true;
  $('ingreso').classList.add('oculto');
  $('app').classList.remove('oculto');
  armarEstructura();
  window.addEventListener('hashchange', navegar);
  alRefrescar(() => { actualizarEstructura(); if (vistaActual === 'datos') navegar(); else mostrarVista(vistaActual, null); });
  navegar();
  mostrarClima(document.getElementById('clima'));
}

function mensajeIngreso(texto, error = false) {
  const m = $('mensaje-ingreso');
  m.textContent = texto;
  m.classList.toggle('error', error);
  m.classList.remove('oculto');
}

// ─────────────── Estructura ───────────────
function armarEstructura() {
  const cfg = estado.config;
  for (const id of ['acceso-encuentros']) $(id).href = cfg.gestorEncuentrosUrl || '#';
  $('acceso-constelacion').href = cfg.constelacionFormUrl || '#';
  $('acceso-abrir-constelacion').href = cfg.constelacionUrl || cfg.constelacionFormUrl || '#';
  $('nav-ajustes').classList.toggle('oculto', !esAdmin());
  if (esSoloAgenda()) {
    // Acceso de solo agenda: se oculta todo lo demás (el servidor igual rechaza cualquier otro pedido)
    document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('oculto', a.dataset.vista !== 'agenda'));
    document.querySelector('.accesos').classList.add('oculto');
    document.querySelector('.buscador').classList.add('oculto');
    $('boton-sincro').classList.add('oculto');
    $('boton-sugerir').classList.add('oculto');
    $('boton-avisos').parentElement.classList.add('oculto');
    document.querySelector('.marca').setAttribute('href', '#agenda');
  }

  $('boton-menu').addEventListener('click', () => {
    const abierta = $('app').classList.toggle('menu-abierto');
    $('boton-menu').setAttribute('aria-expanded', String(abierta));
  });
  $('nav').addEventListener('click', () => $('app').classList.remove('menu-abierto'));

  $('boton-sincro').addEventListener('click', sincronizar);
  $('boton-sugerir').addEventListener('click', async () => (await VISTAS.sugerencias()).elegirPropuesta());
  configurarBuscador();
  configurarDesplegable('boton-avisos', 'panel-avisos', pintarAvisos, marcarAvisosLeidos);
  configurarDesplegable('boton-usuario', 'panel-usuario', pintarUsuario);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('buscar').focus(); }
  });
  actualizarEstructura();
}

function actualizarEstructura() {
  $('ultima-sincro').textContent = estado.config.ultimaSincronizacion ? momentoLegible(estado.config.ultimaSincronizacion) : 'nunca';
  $('boton-sincro').title = 'Última actualización: ' + ($('ultima-sincro').textContent) + '. Tocá para volver a leer la Constelación y las agendas de Drive.';
  $('boton-usuario').textContent = iniciales(estado.yo);

  const sinLeer = estado.notificaciones.filter((n) => !n.leida).length;
  $('punto-avisos').textContent = sinLeer > 9 ? '9+' : String(sinLeer);
  $('punto-avisos').classList.toggle('oculto', !sinLeer);

  const mias = estado.tareas.filter((t) => tareaAbierta(t) && t.responsables.includes(estado.yo.id)).length;
  contador('contador-tablero', mias, 'tareas tuyas abiertas');
  contador('contador-constelacion', esAdmin() ? estado.fuentes.filter((f) => f.estado === 'Nuevo').length : 0, 'archivos nuevos sin configurar');
  contador('contador-equipo', esAdmin() ? estado.solicitudes.length : 0, 'pedidos de ingreso');
}

function contador(id, n, titulo) {
  const el = $(id);
  el.textContent = String(n);
  el.title = n + ' ' + titulo;
  el.classList.toggle('oculto', !n);
}

// ─────────────── Navegación ───────────────
function navegar() {
  const [vista, ...resto] = (location.hash.replace(/^#/, '') || 'inicio').split('/');
  let nombre = VISTAS[vista] && (vista !== 'ajustes' || esAdmin()) ? vista : 'inicio';
  if (esSoloAgenda()) nombre = 'agenda';
  const ref = resto.length ? decodeURIComponent(resto.join('/')) : null;
  mostrarVista(nombre, ref);
}

async function mostrarVista(nombre, ref) {
  nombre = nombre || 'inicio';
  const cambio = nombre !== vistaActual;
  vistaActual = nombre;
  document.querySelectorAll('#nav a').forEach((a) => {
    if (a.dataset.vista === nombre) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const contenedor = $('vista');
  try {
    const modulo = await VISTAS[nombre]();
    if (vistaActual !== nombre) return;
    await modulo.mostrar(contenedor, ref);
    if (cambio) { contenedor.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  } catch (e) {
    console.error(e);
    contenedor.replaceChildren(h('div', { class: 'banda-aviso banda-aviso--error' }, e.message || 'No se pudo abrir la sección.'));
  }
}

// ─────────────── Sincronización ───────────────
async function sincronizar() {
  const b = $('boton-sincro');
  if (b.classList.contains('girando')) return;
  b.classList.add('girando');
  try {
    const r = await llamar('constelacion.sincronizar');
    cargarInicio(await llamar('inicio'));
    estado.eventosPorRango.clear();
    estado.forzarAgenda = true;
    estado.ultimosCambios = { ...(r.cambios || {}), momento: r.ultimaSincronizacion };
    refrescar();
    mostrarCambios(r);
    actualizarDatosEnSegundoPlano();
  } catch (e) { avisarError(e); }
  finally { b.classList.remove('girando'); }
}

/** Si hay archivos conectados a la base de datos, relee los que cambiaron (sin bloquear la pantalla). */
async function actualizarDatosEnSegundoPlano() {
  if (!estado.fuentes.some((f) => f.mapeado) || esLector()) return;
  try {
    const r = await llamar('datos.actualizar');
    estado.datosResumen = null;
    try { estado.datosIndicadores = await llamar('datos.indicadoresActualizar'); } catch (e) { estado.datosIndicadores = null; }
    estado.datosCuadro = null;
    if ((r.leidos || []).length) avisar('Base de datos actualizada: ' + r.leidos.map((x) => x.nombre).join(', '));
    if ((r.errores || []).length) avisar('No se pudieron leer: ' + r.errores.map((x) => x.nombre).join(', '), { error: true, duracion: 8000 });
    if (vistaActual === 'datos' && location.hash.replace(/^#/, '') === 'datos') refrescar();
  } catch (e) { console.warn('Datos no actualizados', e); }
}

/** Después de releer: si nada cambió, un aviso corto; si hubo cambios, el detalle de qué archivos. */
function mostrarCambios(r) {
  const c = r.cambios || {};
  const grupos = [
    { clave: 'nuevos', titulo: 'Archivos nuevos', ayuda: 'Se cargaron en el formulario de Constelación.' },
    { clave: 'modificados', titulo: 'Archivos modificados', ayuda: 'Se editó el archivo o su ficha desde la última lectura.' },
    { clave: 'quitados', titulo: 'Ya no están en Constelación', ayuda: 'Se borraron del índice de vínculos.' },
    { clave: 'sinAcceso', titulo: 'El sistema perdió el acceso', ayuda: 'Hay que volver a compartirlos como lector con la cuenta del sistema.' }
  ].filter((g) => (c[g.clave] || []).length);
  if (!grupos.length) {
    avisar('Todo al día: la Constelación, los formularios y las agendas están leídos y no hubo cambios' + (r.sinAcceso ? ' · ' + r.sinAcceso + ' archivo(s) siguen sin acceso' : '') + '.');
    return;
  }
  const total = grupos.reduce((n, g) => n + c[g.clave].length, 0);
  const ver = h('a', { class: 'boton boton--primario', href: '#constelacion' }, 'Ver en Constelación');
  const v = abrirVentana({
    titulo: total === 1 ? 'Hubo 1 cambio en Constelación' : 'Hubo ' + total + ' cambios en Constelación',
    cuerpo: h('div', { class: 'cambios' }, grupos.map((g) => h('section', {},
      h('h3', { text: g.titulo + ' (' + c[g.clave].length + ')' }),
      h('p', { class: 'ayuda', text: g.ayuda }),
      h('ul', {}, c[g.clave].map((x) => h('li', {},
        h('strong', { text: x.nombre }),
        x.area ? h('span', { text: ' · ' + x.area }) : null,
        x.motivo ? h('small', { text: x.motivo + (x.cuando ? ' (' + momentoLegible(x.cuando) + ')' : '') }) : null)))))),
    pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cerrar'), ver]
  });
  ver.addEventListener('click', () => v.cerrar());
}

// ─────────────── Buscador ───────────────
function configurarBuscador() {
  const entrada = $('buscar');
  const caja = $('resultados');
  let elegido = -1;
  const cerrar = () => { caja.classList.add('oculto'); elegido = -1; };
  entrada.addEventListener('input', () => pintarResultados(entrada.value));
  entrada.addEventListener('focus', () => { if (entrada.value) pintarResultados(entrada.value); });
  entrada.addEventListener('blur', () => setTimeout(cerrar, 150));
  entrada.addEventListener('keydown', (e) => {
    const botones = [...caja.querySelectorAll('button')];
    if (e.key === 'Escape') { entrada.value = ''; cerrar(); entrada.blur(); }
    if (!botones.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); elegido = Math.min(elegido + 1, botones.length - 1); botones[elegido].focus(); }
    if (e.key === 'Enter') { e.preventDefault(); botones[Math.max(elegido, 0)].click(); }
  });
  caja.addEventListener('keydown', (e) => {
    const botones = [...caja.querySelectorAll('button')];
    const i = botones.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (botones[i + 1] || botones[i]).focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); i <= 0 ? entrada.focus() : botones[i - 1].focus(); }
    if (e.key === 'Escape') { cerrar(); entrada.focus(); }
  });

  function pintarResultados(texto) {
    const q = normalizar(texto.trim());
    caja.replaceChildren();
    if (q.length < 2) return cerrar();
    const hallados = [];
    const coincide = (...campos) => campos.some((c) => normalizar(c).includes(q));
    estado.tareas.forEach((t) => { if (coincide(t.titulo, t.descripcion, t.eje, t.areas.join(' '))) hallados.push({ texto: t.titulo, tipo: 'Tarea', ir: '#tablero/' + t.id }); });
    estado.actas.forEach((a) => { if (coincide(a.titulo, a.resumen, 'acta ' + a.numero)) hallados.push({ texto: 'Acta N° ' + a.numero + ' · ' + a.titulo, tipo: 'Acta', ir: '#actas/' + a.id }); });
    const eventosVistos = new Set();
    estado.eventosPorRango.forEach((lista) => lista.forEach((ev) => {
      if (eventosVistos.has(ev.id)) return;
      eventosVistos.add(ev.id);
      if (coincide(ev.titulo, ev.lugar, ev.descripcion)) hallados.push({ texto: ev.titulo, tipo: 'Evento ' + fechaCorta(ev.fecha), ir: '#agenda/' + ev.id });
    }));
    estado.fuentes.forEach((f) => { if (coincide(f.nombre, f.descripcion, f.area, f.programa)) hallados.push({ texto: f.nombre, tipo: 'Archivo · ' + f.area, url: f.url }); });
    estado.integrantes.forEach((p) => { if (coincide(p.nombre, p.nombreCorto, p.areas.join(' '))) hallados.push({ texto: p.nombre, tipo: 'Persona', ir: '#equipo/' + p.id }); });

    if (!hallados.length) caja.append(h('div', { class: 'vacio' }, 'Sin resultados para «' + texto.trim() + '».'));
    hallados.slice(0, 14).forEach((r) => {
      caja.append(h('button', {
        type: 'button', role: 'option',
        onclick: () => {
          cerrar(); entrada.value = '';
          if (r.url) window.open(r.url, '_blank', 'noopener,noreferrer');
          else location.hash = r.ir;
        }
      }, h('span', { text: r.texto }), h('small', { text: r.tipo })));
    });
    caja.classList.remove('oculto');
  }
}

// ─────────────── Desplegables: avisos y cuenta ───────────────
function configurarDesplegable(idBoton, idPanel, pintar, alAbrir) {
  const boton = $(idBoton);
  const panel = $(idPanel);
  boton.addEventListener('click', (e) => {
    e.stopPropagation();
    const abrir = panel.classList.contains('oculto');
    document.querySelectorAll('.desplegable').forEach((d) => d.classList.add('oculto'));
    if (abrir) {
      pintar(panel);
      panel.classList.remove('oculto');
      boton.setAttribute('aria-expanded', 'true');
      if (alAbrir) alAbrir();
    } else boton.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && e.target !== boton) { panel.classList.add('oculto'); boton.setAttribute('aria-expanded', 'false'); }
  });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { panel.classList.add('oculto'); boton.focus(); } });
}

function pintarAvisos(panel) {
  const lista = estado.notificaciones;
  panel.replaceChildren(
    h('header', {}, h('span', { text: 'Avisos' }), h('small', { text: lista.filter((n) => !n.leida).length + ' sin leer' })),
    lista.length
      ? h('ul', {}, lista.slice(0, 40).map((n) => h('li', { class: n.leida ? '' : 'nueva' },
        h('button', { onclick: () => { panel.classList.add('oculto'); location.hash = '#' + (n.vista || 'agenda') + (n.refId ? '/' + encodeURIComponent(n.refId) : ''); } },
          n.texto, h('small', { text: momentoLegible(n.fecha) })))))
      : h('div', { class: 'vacio-grande' }, 'No tenés avisos. Te avisamos acá cuando te asignen una tarea, te mencionen o te sumen a un evento.')
  );
}

async function marcarAvisosLeidos() {
  if (!estado.notificaciones.some((n) => !n.leida)) return;
  try {
    await llamar('notificaciones.marcarLeidas');
    estado.notificaciones.forEach((n) => { n.leida = true; });
    setTimeout(actualizarEstructura, 1500);
  } catch (e) { /* no es grave */ }
}

function pintarUsuario(panel) {
  const yo = estado.yo;
  panel.replaceChildren(
    h('header', {}, h('span', { text: yo.nombre }), h('small', { text: yo.rol })),
    h('div', { style: { padding: '12px 16px' } },
      yo.areas.length ? h('p', { text: yo.areas.join(' · ') }) : null,
      h('p', { style: { margin: '6px 0 0' } }, h('a', { href: '#equipo/' + yo.id, style: { color: 'var(--azul)', fontWeight: 700 } }, 'Ver mi ficha en Equipo')),
      h('button', { class: 'boton', style: { marginTop: '14px', width: '100%' }, onclick: () => { auth.salir(); location.hash = ''; location.reload(); } }, 'Salir')
    )
  );
}

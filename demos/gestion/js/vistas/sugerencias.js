// Sugerencias: indicadores que el equipo quiere ver en los tableros, ideas para el sistema y problemas.
// Todos las leen, proponen, apoyan («Yo también lo necesito») y comentan; las administradoras responden.
import { llamar } from '../api.js';
import {
  h, icono, avisar, avisarError, abrirVentana, conEspera, confirmar, avatar, momentoLegible,
  campo, opcionesSelect, normalizar, descargarCsv
} from '../ui.js';
import { estado, esAdmin, persona, nombreDe, misAreas } from '../estado.js';
import { bloqueComentarios } from './comentarios.js';

export const ESTADOS_SUGERENCIA = ['Nueva', 'En análisis', 'En construcción', 'Hecha', 'No por ahora'];
const CLASE_ESTADO = { 'Nueva': 'etiqueta--nuevo', 'En análisis': '', 'En construcción': 'etiqueta--admin', 'Hecha': 'etiqueta--excel', 'No por ahora': '' };
const PARA = ['Dirección General', 'Mi área', 'Todo el equipo', 'Inspección y escuelas', 'Otro'];
const TIPOS = { indicador: 'Indicador para tablero', mejora: 'Idea para el sistema', problema: 'Problema' };
const CLASE_TIPO = { indicador: ' etiqueta--indicador', problema: ' etiqueta--alerta', mejora: '' };
const SECCIONES = ['Inicio', 'Agenda', 'Tablero', 'Datos', 'Actas', 'Constelación', 'Sugerencias', 'Equipo', 'Ajustes', 'Ingreso o cuenta', 'Otra'];
const SECCION_DE_VISTA = { inicio: 'Inicio', agenda: 'Agenda', tablero: 'Tablero', datos: 'Datos', actas: 'Actas', constelacion: 'Constelación', sugerencias: 'Sugerencias', equipo: 'Equipo', ajustes: 'Ajustes' };
const textoEstado = (s) => (s.tipo === 'problema' && s.estado === 'Hecha' ? 'Resuelto' : s.estado);
const esRefNueva = (ref) => ref === 'indicador' || ref === 'mejora' || ref === 'problema';

let sugerencias = null; // se cargan al entrar
let contenedorActual = null;
const filtro = { tipo: '', estado: '', area: '', orden: 'apoyos', texto: '' };

export async function mostrar(contenedor, ref) {
  contenedorActual = contenedor;
  if (esRefNueva(ref)) { dibujar(contenedor); proponer(ref); }
  if (!sugerencias || !ref) {
    if (!sugerencias) contenedor.replaceChildren(h('p', { class: 'cargando', style: { color: 'var(--tinta-clara)' }, text: 'Cargando sugerencias…' }));
    try { sugerencias = await llamar('sugerencias.listar'); } catch (e) {
      if (!sugerencias) { contenedor.replaceChildren(h('div', { class: 'banda-aviso banda-aviso--error' }, e.message)); return; }
    }
  }
  if (!contenedor.isConnected) return;
  dibujar(contenedor);
  if (ref && !esRefNueva(ref)) {
    const s = sugerencias.find((x) => x.id === ref);
    if (s) verSugerencia(s, contenedor); else avisar('Esa sugerencia ya no existe.', { error: true });
  }
}

/** Botón llamativo reutilizable (también va en Inicio y en Datos). */
export function llamadoIndicadores({ compacto = false } = {}) {
  return h('a', { class: 'llamado-indicadores' + (compacto ? ' llamado-indicadores--compacto' : ''), href: '#sugerencias/indicador' },
    h('span', { class: 'llamado-indicadores__icono', 'aria-hidden': 'true' }, icono('idea')),
    h('span', {},
      h('b', { text: '¿Qué indicadores necesitás ver en un tablero?' }),
      h('small', { text: compacto ? 'Contanos y lo sumamos a las sugerencias del equipo.' : 'Contanos qué querés medir y para qué. Todo el equipo puede ver, apoyar y comentar las propuestas.' })),
    h('span', { class: 'llamado-indicadores__accion', text: 'Proponer' }));
}

function ordenar(lista) {
  const l = [...lista];
  if (filtro.orden === 'recientes') return l.sort((a, b) => String(b.creado).localeCompare(String(a.creado)));
  return l.sort((a, b) => b.apoyos.length - a.apoyos.length || String(b.creado).localeCompare(String(a.creado)));
}

function filtradas() {
  const q = normalizar(filtro.texto);
  return ordenar(sugerencias.filter((s) => (!filtro.tipo || s.tipo === filtro.tipo) && (!filtro.estado || s.estado === filtro.estado) &&
    (!filtro.area || s.area === filtro.area) &&
    (!q || normalizar([s.titulo, s.detalle, s.fuente, s.para, s.respuesta, nombreDe(s.autorId)].join(' ')).includes(q))));
}

const visible = () => contenedorActual && contenedorActual.isConnected && location.hash.startsWith('#sugerencias');

function dibujar(contenedor) {
  const lista = sugerencias ? filtradas() : [];
  const cuenta = (t) => (sugerencias ? sugerencias.filter((s) => s.tipo === t).length : 0);
  const cabecera = h('div', { class: 'vista__cabecera' },
    h('div', {}, h('h1', { text: 'Sugerencias y problemas' }),
      h('p', { text: 'Los indicadores que el equipo quiere ver en los tableros, las ideas para mejorar el sistema y los problemas encontrados. Todos pueden leerlos, apoyarlos y comentarlos.' })),
    h('button', { class: 'boton boton--primario', type: 'button', onclick: () => elegirPropuesta() }, icono('mas'), 'Sugerir o reportar'),
    h('button', { class: 'boton', type: 'button', onclick: () => exportar(lista) }, icono('descargar'), 'Exportar'));

  const recargar = () => dibujar(contenedor);
  const sel = (clave, opciones, vacio) => h('select', { 'aria-label': vacio, onchange: (e) => { filtro[clave] = e.target.value; recargar(); } }, opcionesSelect(opciones, filtro[clave], vacio));
  const buscar = h('input', {
    type: 'search', placeholder: 'Buscar', value: filtro.texto, 'aria-label': 'Buscar en las sugerencias',
    oninput: (e) => { filtro.texto = e.target.value; recargar(); setTimeout(() => { const i = contenedor.querySelector('.filtros input[type=search]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }
  });
  const filtros = h('div', { class: 'filtros' }, buscar,
    sel('tipo', Object.entries(TIPOS).map(([valor, etiqueta]) => ({ valor, etiqueta })), 'Todos los tipos'),
    sel('estado', ESTADOS_SUGERENCIA, 'Todos los estados'),
    sel('area', estado.config.areas || [], 'Todas las áreas'),
    h('select', { 'aria-label': 'Orden', onchange: (e) => { filtro.orden = e.target.value; recargar(); } },
      opcionesSelect([{ valor: 'apoyos', etiqueta: 'Más apoyadas primero' }, { valor: 'recientes', etiqueta: 'Más recientes primero' }], filtro.orden)));

  const cuerpo = !sugerencias ? null : lista.length
    ? h('div', { class: 'sugerencias-lista' }, lista.map((s) => tarjeta(s, contenedor)))
    : h('div', { class: 'vacio-grande' }, h('h3', { text: sugerencias.length ? 'No hay sugerencias con esos filtros' : 'Todavía no hay sugerencias' }),
      sugerencias.length ? null : h('p', { text: 'Sé la primera persona en proponer un indicador.' }));

  contenedor.replaceChildren(cabecera, llamadoIndicadores(),
    sugerencias && sugerencias.length ? h('p', { class: 'sugerencias-resumen', text: [
      cuenta('indicador') + (cuenta('indicador') === 1 ? ' indicador propuesto' : ' indicadores propuestos'),
      cuenta('mejora') + (cuenta('mejora') === 1 ? ' idea para el sistema' : ' ideas para el sistema'),
      cuenta('problema') + (cuenta('problema') === 1 ? ' problema reportado' : ' problemas reportados')].join(' · ') }) : null,
    filtros, cuerpo);
}

function botonApoyo(s, contenedor, alCambiar) {
  const mio = s.autorId === estado.yo.id;
  const apoyo = s.apoyos.includes(estado.yo.id);
  const total = s.apoyos.length;
  const b = h('button', {
    class: 'boton boton--chico apoyo' + (apoyo ? ' apoyo--activo' : ''), type: 'button', 'aria-pressed': String(apoyo), disabled: mio,
    title: mio ? 'La propusiste vos' : apoyo ? 'Quitar mi apoyo' : 'Sumar mi apoyo'
  }, '👍 ' + (s.tipo === 'problema' ? (apoyo ? 'Me pasa' : 'A mí también me pasa') : (apoyo ? 'Lo necesito' : 'Yo también lo necesito')) + (total ? ' · ' + total : ''));
  b.addEventListener('click', async () => {
    await conEspera(b, async () => {
      try {
        const r = await llamar('sugerencia.apoyar', { id: s.id, apoyar: !apoyo });
        Object.assign(s, r);
        if (alCambiar) alCambiar(); else dibujar(contenedor);
      } catch (e) { avisarError(e); }
    }, '…');
  });
  return b;
}

function etiquetaEstado(s) { return h('span', { class: 'etiqueta ' + (CLASE_ESTADO[s.estado] || ''), text: textoEstado(s) }); }

function tarjeta(s, contenedor) {
  const autor = persona(s.autorId);
  return h('article', { class: 'tarjeta sugerencia' },
    h('div', { class: 'sugerencia__etiquetas' },
      h('span', { class: 'etiqueta' + (CLASE_TIPO[s.tipo] || ''), text: TIPOS[s.tipo] || s.tipo }),
      etiquetaEstado(s), s.area ? h('span', { class: 'etiqueta', text: s.area }) : null),
    h('h3', {}, h('button', { class: 'sugerencia__titulo', type: 'button', onclick: () => verSugerencia(s, contenedor) }, s.titulo)),
    s.detalle ? h('p', { class: 'sugerencia__detalle', text: s.detalle.length > 220 ? s.detalle.slice(0, 220) + '…' : s.detalle }) : null,
    s.tipo === 'problema'
      ? (s.para ? h('p', { class: 'sugerencia__meta', text: 'Sección: ' + s.para }) : null)
      : s.para || s.fuente ? h('p', { class: 'sugerencia__meta', text: [s.para ? 'Para: ' + s.para : '', s.fuente ? 'Dato: ' + s.fuente : ''].filter(Boolean).join(' · ') }) : null,
    s.respuesta ? h('div', { class: 'sugerencia__respuesta' }, h('b', { text: 'Respuesta: ' }), s.respuesta) : null,
    h('div', { class: 'sugerencia__pie' },
      h('span', { class: 'sugerencia__autor' }, autor ? avatar(autor) : null, h('span', { text: (autor ? autor.nombreCorto || autor.nombre : 'Alguien') + ' · ' + momentoLegible(s.creado) })),
      botonApoyo(s, contenedor),
      h('button', { class: 'boton boton--chico', type: 'button', onclick: () => verSugerencia(s, contenedor) }, 'Ver y comentar')));
}

// ─────────────── Elegir qué cargar (botón de la barra superior) ───────────────
export function elegirPropuesta() {
  const opcion = (tipo, emoji, titulo, texto) => h('button', { class: 'opcion-propuesta', type: 'button', onclick: () => { v.cerrar(); proponer(tipo); } },
    h('span', { class: 'opcion-propuesta__emoji', 'aria-hidden': 'true', text: emoji }),
    h('span', {}, h('b', { text: titulo }), h('small', { text: texto })));
  const v = abrirVentana({
    titulo: '¿Qué querés contarnos?',
    cuerpo: h('div', { class: 'opciones-propuesta' },
      opcion('indicador', '📊', 'Un indicador para un tablero', 'Un dato que querés ver siempre actualizado: una cantidad, un porcentaje, una comparación.'),
      opcion('mejora', '💡', 'Una idea o sugerencia', 'Algo que le sumarías o cambiarías al sistema para que les sirva más.'),
      opcion('problema', '⚠️', 'Un problema', 'Algo que no funciona, da error o no se entiende.'),
      h('p', { class: 'ayuda', style: { margin: '6px 0 0' } }, 'Todo el equipo lo va a poder ver, apoyar y comentar en ', h('a', { href: '#sugerencias', onclick: () => v.cerrar() }, 'Sugerencias'), '.')),
    pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar')]
  });
}

// ─────────────── Proponer / editar ───────────────
export function proponer(tipo, s = null) {
  const tipoFinal = s ? s.tipo : tipo;
  if (tipoFinal === 'problema') return reportarProblema(s);
  const esIndicador = tipoFinal === 'indicador';
  const titulo = h('input', { type: 'text', required: true, maxlength: 200, value: s ? s.titulo : '',
    placeholder: esIndicador ? 'Ej.: escuelas con pasantías por región' : 'Ej.: poder filtrar la agenda por región' });
  const detalle = h('textarea', { rows: 4, maxlength: 3000, placeholder: esIndicador ? 'Ej.: para saber dónde faltan convenios y planificar las visitas del año.' : 'Contanos qué te facilitaría el trabajo.' }, s ? s.detalle : '');
  const para = h('select', {}, opcionesSelect(PARA, s ? s.para : '', 'Elegí'));
  const listaFuentes = 'fuentes-sugerencia';
  const fuente = h('input', { type: 'text', maxlength: 500, list: listaFuentes, value: s ? s.fuente : '', placeholder: 'Un archivo de la Constelación, una planilla de tu área… (si lo sabés)' });
  const datalist = h('datalist', { id: listaFuentes }, (estado.fuentes || []).map((f) => h('option', { value: f.nombre })));
  const areaInicial = s ? s.area : (misAreas()[0] || '');
  const area = h('select', {}, opcionesSelect(estado.config.areas || [], areaInicial, 'Sin área'));

  const guardar = h('button', { class: 'boton boton--primario', type: 'submit', form: 'form-sugerencia' }, s ? 'Guardar cambios' : 'Enviar al equipo');
  const form = h('form', { id: 'form-sugerencia' },
    h('p', { class: 'ayuda', style: { marginTop: 0 }, text: esIndicador
      ? 'Un indicador es un dato que querés ver siempre actualizado en un tablero: una cantidad, un porcentaje, una comparación. Cuanto más concreto, más fácil armarlo.'
      : 'Cualquier idea para que el sistema les sirva más. Todo el equipo la va a poder ver y apoyar.' }),
    campo(esIndicador ? '¿Qué indicador querés ver?' : '¿Qué te gustaría que tenga el sistema?', titulo),
    campo(esIndicador ? '¿Para qué te sirve? ¿Qué decisión ayudaría a tomar?' : 'Contanos un poco más', detalle),
    esIndicador ? h('div', { class: 'fila' }, campo('¿Para quién es?', para), campo('Área', area)) : campo('Área', area),
    esIndicador ? [campo('¿De dónde podría salir el dato?', fuente, 'Opcional. Ayuda a saber si ya lo tenemos.'), datalist] : null);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!titulo.value.trim()) { titulo.focus(); return; }
    await conEspera(guardar, async () => {
      try {
        const r = await llamar('sugerencia.guardar', {
          id: s ? s.id : undefined, tipo: s ? s.tipo : tipo, titulo: titulo.value, detalle: detalle.value,
          para: esIndicador ? para.value : '', fuente: esIndicador ? fuente.value : '', area: area.value
        });
        guardado(r, v, s ? 'Cambios guardados.' : '¡Gracias! Tu propuesta ya la ve todo el equipo.');
      } catch (err) { avisarError(err); }
    }, 'Enviando…');
  });
  const v = abrirVentana({
    titulo: s ? 'Editar sugerencia' : esIndicador ? 'Proponer un indicador' : 'Idea para el sistema',
    cuerpo: form,
    pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), guardar],
    alCerrar: limpiarHash
  });
  setTimeout(() => titulo.focus(), 50);
}

function limpiarHash() { if (/^#sugerencias\/(indicador|mejora|problema)$/.test(location.hash)) history.replaceState(null, '', '#sugerencias'); }

/** Después de guardar: actualiza la lista (si está abierta) y avisa con un enlace para verla. */
function guardado(r, v, mensaje) {
  if (sugerencias) {
    const i = sugerencias.findIndex((x) => x.id === r.id);
    if (i >= 0) sugerencias[i] = r; else sugerencias.unshift(r);
  }
  v.cerrar();
  limpiarHash();
  if (visible()) { dibujar(contenedorActual); avisar(mensaje); }
  else avisar(mensaje, { accion: { texto: 'Ver', fn: () => { location.hash = '#sugerencias'; } } });
}

function reportarProblema(s = null) {
  const vistaActual = location.hash.replace(/^#/, '').split('/')[0] || 'inicio';
  const titulo = h('input', { type: 'text', required: true, maxlength: 200, value: s ? s.titulo : '', placeholder: 'Ej.: no se guarda el evento cuando adjunto la invitación' });
  const detalle = h('textarea', { rows: 5, maxlength: 3000, placeholder: 'Qué estabas haciendo, qué esperabas que pasara y qué pasó. Si apareció un mensaje, copialo acá.' }, s ? s.detalle : '');
  const seccion = h('select', {}, opcionesSelect(SECCIONES, s ? s.para : (SECCION_DE_VISTA[vistaActual] || ''), 'Elegí'));
  const area = h('select', {}, opcionesSelect(estado.config.areas || [], s ? s.area : (misAreas()[0] || ''), 'Sin área'));
  // Datos del equipo usado, para poder reproducir el problema
  const pantalla = window.innerWidth + '×' + window.innerHeight;
  const ua = navigator.userAgent;
  const nav = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Otro navegador';
  const so = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  const dispositivo = s ? s.fuente : [nav, so, pantalla, window.matchMedia('(display-mode: standalone)').matches ? 'app instalada' : 'web'].filter(Boolean).join(' · ');

  const guardar = h('button', { class: 'boton boton--primario', type: 'submit', form: 'form-problema' }, s ? 'Guardar cambios' : 'Reportar');
  const form = h('form', { id: 'form-problema' },
    h('p', { class: 'ayuda', style: { marginTop: 0 }, text: 'Contanos qué falló. Cuanto más detalle, más rápido lo arreglamos. Si a otra persona le pasa lo mismo, va a poder sumarse.' }),
    campo('¿Qué problema encontraste?', titulo),
    campo('¿Qué pasó?', detalle),
    h('div', { class: 'fila' }, campo('¿En qué parte del sistema?', seccion), campo('Área', area)),
    h('p', { class: 'ayuda', text: 'Se adjunta tu navegador y tamaño de pantalla: ' + dispositivo + '.' }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!titulo.value.trim()) { titulo.focus(); return; }
    await conEspera(guardar, async () => {
      try {
        const r = await llamar('sugerencia.guardar', { id: s ? s.id : undefined, tipo: 'problema', titulo: titulo.value, detalle: detalle.value, para: seccion.value, fuente: dispositivo, area: area.value });
        guardado(r, v, s ? 'Cambios guardados.' : 'Gracias, ya les avisamos a las administradoras.');
      } catch (err) { avisarError(err); }
    }, 'Enviando…');
  });
  const v = abrirVentana({
    titulo: s ? 'Editar problema' : 'Reportar un problema', cuerpo: form,
    pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), guardar],
    alCerrar: limpiarHash
  });
  setTimeout(() => titulo.focus(), 50);
}

// ─────────────── Detalle ───────────────
function verSugerencia(s, contenedor) {
  const autor = persona(s.autorId);
  const zonaApoyo = h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', margin: '6px 0 14px' } });
  const pintarApoyo = () => {
    const nombres = s.apoyos.map(nombreDe);
    zonaApoyo.replaceChildren(botonApoyo(s, contenedor, () => { pintarApoyo(); dibujar(contenedor); }),
      h('small', { style: { color: 'var(--tinta-suave)' }, text: nombres.length ? 'Lo apoyan: ' + nombres.join(', ') : 'Todavía nadie lo apoyó.' }));
  };
  pintarApoyo();

  const esProblema = s.tipo === 'problema';
  const filas = [
    ['Tipo', TIPOS[s.tipo] || s.tipo], ['Estado', textoEstado(s)], ['Área', s.area],
    [esProblema ? 'Sección' : 'Para', s.para], [esProblema ? 'Equipo usado' : 'Dato de origen', s.fuente],
    ['Propuesta por', (autor ? autor.nombre : 'Alguien') + ' · ' + momentoLegible(s.creado)]
  ].filter(([, valor]) => valor);

  const zonaAdmin = esAdmin() ? panelRespuesta(s, contenedor, () => v.cerrar()) : null;
  const cuerpo = h('div', {},
    s.detalle ? h('p', { class: 'texto-largo', text: s.detalle }) : null,
    h('dl', { class: 'datos-lista' }, filas.map(([t, valor]) => [h('dt', { text: t }), h('dd', { text: valor })])),
    zonaApoyo,
    s.respuesta && !esAdmin() ? h('div', { class: 'sugerencia__respuesta' }, h('b', { text: 'Respuesta de ' + nombreDe(s.respondidoPor) + ': ' }), s.respuesta) : null,
    zonaAdmin,
    bloqueComentarios('sugerencia', s.id));

  const pie = [];
  if (esAdmin() || s.autorId === estado.yo.id) {
    pie.push(h('button', { class: 'boton boton--peligro', type: 'button', onclick: async () => {
      if (!(await confirmar('¿Borrar esta sugerencia? Las administradoras pueden recuperarla desde la papelera.', { textoSi: 'Borrar', peligro: true }))) return;
      try {
        await llamar('sugerencia.eliminar', { id: s.id });
        sugerencias = sugerencias.filter((x) => x.id !== s.id);
        v.cerrar(); dibujar(contenedor); avisar('Sugerencia borrada.');
      } catch (e) { avisarError(e); }
    } }, 'Borrar'));
    pie.push(h('button', { class: 'boton', type: 'button', onclick: () => { v.cerrar(); proponer(s.tipo, s); } }, 'Editar'));
  }
  pie.push(h('button', { class: 'boton boton--primario', type: 'button', onclick: () => v.cerrar() }, 'Cerrar'));
  const v = abrirVentana({
    titulo: s.titulo, cuerpo, pie, ancha: true,
    alCerrar: () => { if (location.hash.startsWith('#sugerencias/')) history.replaceState(null, '', '#sugerencias'); }
  });
}

function panelRespuesta(s, contenedor, cerrar) {
  const est = h('select', {}, opcionesSelect(ESTADOS_SUGERENCIA, s.estado));
  const resp = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Ej.: lo sumamos a la pestaña Datos en diciembre.' }, s.respuesta || '');
  const guardar = h('button', { class: 'boton boton--primario boton--chico', type: 'button' }, 'Guardar respuesta');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    try {
      const r = await llamar('sugerencia.responder', { id: s.id, estado: est.value, respuesta: resp.value });
      Object.assign(s, r);
      dibujar(contenedor); cerrar();
      avisar('Respuesta guardada. Le avisamos a quien la propuso y a quienes la apoyan.');
    } catch (e) { avisarError(e); }
  }));
  return h('section', { class: 'sugerencia__admin' },
    h('h3', { text: 'Respuesta de la coordinación' }),
    campo('Estado', est), campo('Respuesta para el equipo', resp, 'Se avisa a quien la propuso y a quienes la apoyan.'), guardar);
}

function exportar(lista) {
  descargarCsv('Sugerencias Equipo Demo', ['Tipo', 'Título', 'Detalle', 'Para / Sección', 'Dato de origen / Equipo usado', 'Área', 'Propuesta por', 'Fecha', 'Apoyos', 'Quiénes apoyan', 'Estado', 'Respuesta'],
    lista.map((s) => [TIPOS[s.tipo] || s.tipo, s.titulo, s.detalle || '', s.para || '', s.fuente || '', s.area || '', nombreDe(s.autorId),
      String(s.creado || '').slice(0, 10).split('-').reverse().join('/'), s.apoyos.length, s.apoyos.map(nombreDe).join(', '), textoEstado(s), s.respuesta || '']));
  avisar(lista.length + ' sugerencia(s) exportada(s).');
}

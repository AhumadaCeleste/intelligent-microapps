// Tablero de tareas del equipo: post-its que se arrastran entre columnas.
import { llamar } from '../api.js';
import {
  h, icono, avatar, avisar, avisarError, abrirVentana, conEspera, eliminarConDeshacer, confirmar,
  hoyISO, fechaCorta, fechaLarga, semanasDesde, tintePostit, enlaceWhatsApp, enlace,
  selectorMultiple, campo, campoBloque, opcionesSelect, normalizar
} from '../ui.js';
import {
  estado, persona, esLector, puedeEditarTarea, puedeEliminarTarea, reemplazar, quitar, tareaAbierta,
  opcionesPersonas, opcionesAreas, refrescar
} from '../estado.js';
import { bloqueComentarios } from './comentarios.js';

export const COLUMNAS = [
  { id: 'porhacer', titulo: 'Por hacer', ayuda: 'Pendiente, a iniciar, a definir, a convocar' },
  { id: 'enproceso', titulo: 'En proceso', ayuda: 'En organización, en gestión, esta semana' },
  { id: 'bloqueado', titulo: 'Bloqueado', ayuda: 'Necesita ayuda de otra área' },
  { id: 'completado', titulo: 'Completado', ayuda: 'Hecho. En la reunión del lunes se revisan y se archivan.' }
];
/** Archivada: completada y revisada en la reunión. No ocupa lugar en el tablero; queda en «Archivo». */
export const ARCHIVADA = { id: 'archivado', titulo: 'Archivada' };
export const ESTADOS = COLUMNAS.concat([ARCHIVADA]);

const filtros = { area: '', persona: '', eje: '', texto: '', mias: false, verTodasCompletas: false };

export function mostrar(contenedor, ref) {
  dibujar(contenedor);
  if (ref) {
    const t = estado.tareas.find((x) => x.id === ref);
    if (t) verTarea(t); else avisar('Esa tarea ya no está en el tablero.', { error: true });
  }
}

function filtradas() {
  const q = normalizar(filtros.texto);
  const hace30 = new Date(Date.now() - 30 * 86400000).toISOString();
  return estado.tareas.filter((t) =>
    (!filtros.area || t.areas.includes(filtros.area)) &&
    (!filtros.persona || t.responsables.includes(filtros.persona)) &&
    (!filtros.eje || t.eje === filtros.eje) &&
    (!filtros.mias || t.responsables.includes(estado.yo.id) || t.areas.some((a) => estado.yo.areas.includes(a))) &&
    (!q || normalizar(t.titulo + ' ' + t.descripcion).includes(q)) &&
    (t.columna !== 'completado' || filtros.verTodasCompletas || !t.completada || t.completada >= hace30));
}

function dibujar(contenedor) {
  const lista = filtradas();
  const cabecera = h('div', { class: 'vista__cabecera' },
    h('div', {}, h('h1', { text: 'Tablero del equipo' }), h('p', { text: 'Las tareas que salen de cada encuentro. Arrastrá un post-it para cambiarlo de columna; tocalo para ver detalles y comentar.' })),
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'boton', onclick: () => verArchivo() }, '🗄️ Archivo (' + estado.tareas.filter((t) => t.columna === 'archivado').length + ')'),
      esLector() ? null : h('button', { class: 'boton boton--primario', onclick: () => editarTarea({}) }, icono('mas'), 'Nueva tarea')));

  const barra = h('div', { class: 'filtros' },
    h('input', { type: 'search', placeholder: 'Filtrar por texto', value: filtros.texto, 'aria-label': 'Filtrar por texto', oninput: (e) => { filtros.texto = e.target.value; pintarColumnas(); } }),
    h('select', { 'aria-label': 'Área', onchange: (e) => { filtros.area = e.target.value; pintarColumnas(); } }, opcionesSelect(estado.config.areas || [], filtros.area, 'Todas las áreas')),
    h('select', { 'aria-label': 'Persona', onchange: (e) => { filtros.persona = e.target.value; pintarColumnas(); } }, opcionesSelect(opcionesPersonas(), filtros.persona, 'Todas las personas')),
    h('select', { 'aria-label': 'Eje', onchange: (e) => { filtros.eje = e.target.value; pintarColumnas(); } }, opcionesSelect(estado.config.ejes || [], filtros.eje, 'Todos los ejes')),
    h('label', { class: 'casilla', style: { margin: 0 } }, h('input', { type: 'checkbox', checked: filtros.mias, onchange: (e) => { filtros.mias = e.target.checked; pintarColumnas(); } }), 'Mis tareas y las de mi área'));

  const tablero = h('div', { class: 'tablero' });
  contenedor.replaceChildren(cabecera, barra, tablero);
  pintarColumnas();

  function pintarColumnas() {
    const tareas = filtradas();
    tablero.replaceChildren(...COLUMNAS.map((c) => columna(c, tareas.filter((t) => t.columna === c.id).sort((a, b) => b.orden - a.orden), pintarColumnas)));
  }
  void lista;
}

function columna(c, tareas, repintar) {
  const zona = h('div', { class: 'columna__lista', 'aria-label': c.titulo });
  const col = h('section', { class: 'columna', style: { '--cc': 'var(--col-' + c.id + ')' } },
    h('header', {}, h('h2', { text: c.titulo }), h('span', { class: 'cantidad', text: String(tareas.length) }),
      c.id === 'completado' ? h('button', { class: 'boton boton--chico boton--texto', onclick: () => { filtros.verTodasCompletas = !filtros.verTodasCompletas; repintar(); } }, filtros.verTodasCompletas ? 'Últimos 30 días' : 'Ver todas') : null),
    h('p', { class: 'columna__ayuda', text: c.ayuda }),
    c.id === 'completado' && tareas.some(puedeEditarTarea) ? h('button', { class: 'boton boton--chico', style: { margin: '0 0 10px' }, title: 'Pasar las tareas completadas al Archivo', onclick: () => archivarCompletadas(tareas.filter(puedeEditarTarea)) }, '🗄️ Archivar completadas') : null,
    zona);
  tareas.forEach((t) => zona.append(postit(t)));
  if (!tareas.length) zona.append(h('p', { style: { color: 'var(--tinta-suave)', fontSize: '.86rem', textAlign: 'center', padding: '20px 0' }, text: c.id === 'bloqueado' ? 'Nada bloqueado 🎉' : 'Sin tareas' }));

  // Arrastrar y soltar
  col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('encima'); });
  col.addEventListener('dragleave', (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('encima'); });
  col.addEventListener('drop', (e) => {
    e.preventDefault();
    col.classList.remove('encima');
    const id = e.dataTransfer.getData('text/plain');
    const t = estado.tareas.find((x) => x.id === id);
    if (t && t.columna !== c.id) moverTarea(t, c.id);
  });
  return col;
}

function postit(t) {
  const hoy = hoyISO();
  const vencida = t.fechaLimite && t.fechaLimite < hoy && tareaAbierta(t);
  const semanas = semanasDesde(t.creado);
  const acta = t.actaId ? estado.actas.find((a) => a.id === t.actaId) : null;
  const giro = ((t.id.charCodeAt(t.id.length - 1) % 5) - 2) * 0.35;
  const puede = puedeEditarTarea(t);
  const el = h('article', {
    class: 'postit', tabindex: 0, role: 'button', draggable: puede ? 'true' : 'false',
    'aria-label': t.titulo + (vencida ? ', vencida' : ''),
    style: { '--area': tintePostit(t.areas[0], estado.config.areas || []), '--giro': giro + 'deg', cursor: puede ? 'grab' : 'pointer' },
    onclick: () => verTarea(t),
    onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); verTarea(t); } }
  },
  t.areas.length ? h('div', { class: 'postit__areas', text: t.areas.join(' · ') }) : null,
  h('div', { class: 'postit__titulo', text: t.titulo }),
  h('div', { class: 'postit__pie' },
    t.fechaLimite ? h('span', { class: 'vence' + (vencida ? ' vencida' : ''), text: (vencida ? 'Venció ' : 'Vence ') + fechaCorta(t.fechaLimite) }) : null,
    t.eje ? h('span', { class: 'eje', text: t.eje }) : null,
    h('span', { class: 'avatares' }, t.responsables.slice(0, 4).map((id) => avatar(persona(id))))),
  (tareaAbierta(t) && semanas >= 2) || acta
    ? h('div', { class: 'postit__antiguedad', text: [acta ? 'Del Acta N° ' + acta.numero : '', tareaAbierta(t) && semanas >= 2 ? 'abierta hace ' + semanas + ' semanas' : ''].filter(Boolean).join(' · ') })
    : null);
  if (puede) {
    el.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'move'; el.classList.add('arrastrando'); });
    el.addEventListener('dragend', () => el.classList.remove('arrastrando'));
  }
  return el;
}

async function moverTarea(t, columna, { silencio = false } = {}) {
  const antes = { columna: t.columna, completada: t.completada, orden: t.orden };
  t.columna = columna;
  t.orden = Date.now();
  if (!tareaAbierta(t) && !t.completada) t.completada = new Date().toISOString();
  if (!silencio) refrescar();
  try {
    const r = await llamar('tarea.mover', { id: t.id, columna, orden: t.orden });
    reemplazar(estado.tareas, r);
    if (silencio) return;
    if (columna === 'completado') avisar('¡Tarea completada! ✅');
    if (columna === 'archivado') avisar('Tarea archivada 🗄️');
    if (columna === 'bloqueado') avisar('Se avisó a las administradoras que esta tarea necesita ayuda.');
    refrescar();
  } catch (e) {
    Object.assign(t, antes);
    if (silencio) throw e;
    avisarError(e);
    refrescar();
  }
}

// ─────────────── Archivo de tareas resueltas ───────────────
async function archivarCompletadas(tareas) {
  if (!tareas.length) return;
  if (!(await confirmar('¿Archivar ' + (tareas.length === 1 ? 'la tarea completada' : 'las ' + tareas.length + ' tareas completadas') + '? Dejan de verse en el tablero y quedan guardadas en «Archivo», donde se pueden consultar o restaurar.', { textoSi: 'Archivar' }))) return;
  let ok = 0;
  for (const t of tareas) { try { await moverTarea(t, 'archivado', { silencio: true }); ok++; } catch (e) { /* se informa abajo */ } }
  refrescar();
  avisar(ok === tareas.length ? ok + ' tarea(s) archivada(s) 🗄️' : 'Se archivaron ' + ok + ' de ' + tareas.length + '. Probá de nuevo con las que quedaron.', { error: ok !== tareas.length });
}

function verArchivo() {
  let q = '';
  const lista = h('div');
  const pintar = () => {
    const nq = normalizar(q);
    const tareas = estado.tareas.filter((t) => t.columna === 'archivado' && (!nq || normalizar(t.titulo + ' ' + t.descripcion + ' ' + t.areas.join(' ')).includes(nq)))
      .sort((a, b) => String(b.completada || b.actualizado).localeCompare(String(a.completada || a.actualizado)));
    if (!tareas.length) { lista.replaceChildren(h('p', { style: { color: 'var(--tinta-suave)' }, text: q ? 'No hay tareas archivadas con ese texto.' : 'Todavía no hay tareas archivadas. Las completadas se archivan desde la columna «Completado».' })); return; }
    lista.replaceChildren(h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla' },
      h('thead', {}, h('tr', {}, ['Tarea', 'Áreas', 'Completada', ''].map((x) => h('th', { text: x })))),
      h('tbody', {}, tareas.map((t) => h('tr', {},
        h('td', { class: 'nombre' }, h('a', { href: '#tablero', onclick: (e) => { e.preventDefault(); verTarea(t); } }, t.titulo)),
        h('td', { text: t.areas.join(', ') || '—' }),
        h('td', { text: t.completada ? fechaCorta(String(t.completada).slice(0, 10)) : '—' }),
        h('td', { style: { textAlign: 'right' } }, puedeEditarTarea(t) ? h('button', { class: 'boton boton--chico', onclick: async () => { await moverTarea(t, 'completado'); pintar(); } }, 'Volver al tablero') : null)))))));
  };
  const buscar = h('input', { type: 'search', placeholder: 'Buscar en el archivo', 'aria-label': 'Buscar en el archivo', oninput: (e) => { q = e.target.value; pintar(); } });
  pintar();
  const v = abrirVentana({ titulo: '🗄️ Archivo de tareas resueltas', ancha: true,
    cuerpo: h('div', {}, h('p', { text: 'Las tareas que se completaron y se revisaron en la reunión de los lunes. Quedan como registro histórico.' }), buscar, h('div', { style: { marginTop: '12px' } }, lista)),
    pie: [h('button', { class: 'boton', onclick: () => v.cerrar() }, 'Cerrar')] });
}

// ─────────────── Detalle ───────────────
function verTarea(t) {
  const puede = puedeEditarTarea(t);
  const acta = t.actaId ? estado.actas.find((a) => a.id === t.actaId) : null;
  const creador = persona(t.creadoPor);
  const responsables = t.responsables.map(persona).filter(Boolean);

  const mover = h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Mover a' }, ESTADOS.filter((c) => c.id !== 'archivado' || !tareaAbierta(t)).map((c) =>
    h('button', { 'aria-pressed': String(t.columna === c.id), disabled: !puede, onclick: () => { if (t.columna !== c.id) { moverTarea(t, c.id); v.cerrar(); } } }, c.titulo)));

  const whatsapps = responsables.filter((p) => p.telefono).map((p) => {
    const link = enlaceWhatsApp(p.telefono, 'Hola ' + p.nombreCorto + ', te escribo por la tarea «' + t.titulo + '»' + (t.fechaLimite ? ' (vence el ' + fechaCorta(t.fechaLimite) + ')' : '') + '. ' + (estado.config.urlSitio ? estado.config.urlSitio + '/#tablero/' + t.id : ''));
    return enlace(link, h('span', { class: 'boton boton--chico boton-wa' }, icono('wa'), 'Avisar a ' + p.nombreCorto));
  });

  const cuerpo = h('div', {},
    h('div', { style: { marginBottom: '16px' } }, mover),
    h('dl', { class: 'datos-lista' },
      h('dt', { text: 'Áreas' }), h('dd', { text: t.areas.join(', ') || '—' }),
      h('dt', { text: 'Responsables' }), h('dd', {}, responsables.length ? h('span', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } }, responsables.map((p) => h('span', { class: 'ficha' }, avatar(p), p.nombreCorto))) : 'Toda el área'),
      h('dt', { text: 'Vence' }), h('dd', { text: t.fechaLimite ? fechaLarga(t.fechaLimite) : 'Sin fecha' }),
      t.eje ? [h('dt', { text: 'Eje' }), h('dd', { text: t.eje })] : null,
      t.estadoOriginal ? [h('dt', { text: 'Estado en el acta' }), h('dd', { text: t.estadoOriginal })] : null,
      acta ? [h('dt', { text: 'Origen' }), h('dd', {}, h('a', { href: '#actas/' + acta.id }, 'Acta N° ' + acta.numero + ' · ' + fechaCorta(acta.fecha)))] : null,
      h('dt', { text: 'Creada por' }), h('dd', { text: (creador ? creador.nombreCorto : '—') + (semanasDesde(t.creado) >= 1 ? ' · hace ' + semanasDesde(t.creado) + ' semana(s)' : '') })),
    t.descripcion ? h('p', { class: 'texto-largo', text: t.descripcion }) : null,
    whatsapps.length ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '8px 0' } }, whatsapps) : null,
    bloqueComentarios('tarea', t.id));

  const pie = [];
  if (puedeEliminarTarea(t)) pie.push(h('button', { class: 'boton boton--peligro izquierda', onclick: () => { v.cerrar(); borrarTarea(t); } }, 'Eliminar'));
  if (puede) pie.push(h('button', { class: 'boton boton--primario', onclick: () => { v.cerrar(); editarTarea(t); } }, 'Editar'));
  const v = abrirVentana({ titulo: t.titulo, cuerpo, pie });
}

function borrarTarea(t) {
  eliminarConDeshacer({
    mensaje: 'Tarea eliminada',
    quitarLocal: () => { quitar(estado.tareas, t.id); refrescar(); },
    restaurarLocal: () => { reemplazar(estado.tareas, t); refrescar(); },
    ejecutar: () => llamar('tarea.eliminar', { id: t.id })
  });
}

// ─────────────── Formulario ───────────────
export function editarTarea(t, { alGuardar } = {}) {
  const nueva = !t.id;
  const titulo = h('input', { type: 'text', value: t.titulo || '', maxlength: 300, required: true });
  const descripcion = h('textarea', { maxlength: 5000 }, t.descripcion || '');
  const fecha = h('input', { type: 'date', value: t.fechaLimite || '' });
  const eje = h('select', {}, opcionesSelect(estado.config.ejes || [], t.eje || '', 'Sin eje'));
  const estadoOriginal = h('input', { type: 'text', value: t.estadoOriginal || '', placeholder: 'Pendiente, a convocar, en gestión…', maxlength: 60 });
  const acta = h('select', {}, opcionesSelect([...estado.actas].sort((a, b) => b.numero - a.numero).map((a) => ({ valor: a.id, etiqueta: 'Acta N° ' + a.numero + ' · ' + fechaCorta(a.fecha) })), t.actaId || '', 'No viene de un acta'));
  const columna = h('select', {}, opcionesSelect(ESTADOS.map((c) => ({ valor: c.id, etiqueta: c.titulo })), t.columna || 'porhacer'));
  const areas = selectorMultiple({ opciones: opcionesAreas(), elegidos: t.areas || [], placeholder: 'Áreas responsables', etiqueta: 'Áreas' });
  const responsables = selectorMultiple({ opciones: opcionesPersonas(), elegidos: t.responsables || [], placeholder: 'Personas responsables (opcional)', etiqueta: 'Responsables' });

  // Aviso de posible duplicado (las tareas se repiten entre actas)
  const duplicado = h('div');
  titulo.addEventListener('input', () => {
    const q = normalizar(titulo.value).replace(/\s+/g, ' ').trim();
    const parecida = q.length > 12 && estado.tareas.find((x) => x.id !== t.id && tareaAbierta(x) && (normalizar(x.titulo).includes(q.slice(0, 24)) || q.includes(normalizar(x.titulo).slice(0, 24))));
    duplicado.replaceChildren(...(parecida ? [h('div', { class: 'banda-aviso' }, h('span', {}, 'Ya hay una tarea parecida abierta: ', h('a', { href: '#tablero/' + parecida.id, onclick: () => v.cerrar() }, '«' + parecida.titulo + '»'), '. Si es la misma, conviene actualizar esa en lugar de crear otra.'))] : []));
  });

  const cuerpo = h('form', { onsubmit: (e) => e.preventDefault() },
    campo('Tarea', titulo), duplicado,
    campoBloque('Áreas responsables', areas.elemento, 'Si no elegís personas, el aviso les llega a todos los integrantes de estas áreas.'),
    campoBloque('Personas responsables', responsables.elemento),
    h('div', { class: 'fila' }, campo('Fecha límite', fecha), campo('Eje de trabajo', eje), campo('Columna', columna)),
    h('div', { class: 'fila' }, campo('Estado según el acta', estadoOriginal), campo('Viene del acta', acta)),
    campo('Detalle', descripcion));

  const guardar = h('button', { class: 'boton boton--primario', type: 'button' }, nueva ? 'Crear tarea' : 'Guardar cambios');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    if (!titulo.value.trim()) { avisar('Escribí la tarea.', { error: true }); return; }
    try {
      const r = await llamar('tarea.guardar', { tarea: {
        id: t.id, titulo: titulo.value, descripcion: descripcion.value, fechaLimite: fecha.value, eje: eje.value,
        estadoOriginal: estadoOriginal.value, actaId: acta.value, columna: columna.value,
        areas: areas.valores(), responsables: responsables.valores()
      } });
      reemplazar(estado.tareas, r);
      v.cerrar();
      avisar(nueva ? 'Tarea creada' : 'Tarea guardada');
      if (alGuardar) alGuardar(r); else refrescar();
    } catch (e) { avisarError(e); }
  }));
  const v = abrirVentana({ titulo: nueva ? 'Nueva tarea' : 'Editar tarea', cuerpo, ancha: true, pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), guardar] });
}

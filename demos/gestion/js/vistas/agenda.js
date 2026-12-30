// Agenda compartida: eventos del sistema + agendas de Drive conectadas.
import { llamar } from '../api.js';
import {
  h, icono, enlace, avatar, avisar, avisarError, abrirVentana, confirmar, conEspera, eliminarConDeshacer,
  hoyISO, aFecha, iso, sumarDias, lunesDe, fechaLarga, fechaMedia, fechaCorta, MESES, DIAS_CORTOS,
  selectorMultiple, campo, campoBloque, opcionesSelect, textoSobre, descargarCsv, DIAS
} from '../ui.js';
import { estado, persona, esAdmin, esLector, esSoloAgenda, puedoCrearEventos, areasQuePuedoUsar, opcionesPersonas, comparteArea } from '../estado.js';
import { bloqueComentarios } from './comentarios.js';

let modo = 'mes';
let fechaRef = hoyISO();
let filtroArea = '';
let soloMios = false;
const ocultas = new Set();
let ultimoRender = 0;

export async function mostrar(contenedor, ref) {
  const render = ++ultimoRender;
  contenedor.replaceChildren(cabecera(), h('div', { class: 'vacio-grande', text: 'Cargando la agenda…' }));
  let datos;
  try {
    datos = await cargarRango(...rango());
  } catch (e) {
    contenedor.replaceChildren(cabecera(), h('div', { class: 'banda-aviso banda-aviso--error' }, e.message));
    return;
  }
  if (render !== ultimoRender) return;
  dibujar(contenedor, datos);
  if (ref === 'nuevo') { if (puedoCrearEventos()) editarEvento({ fecha: hoyISO() }); history.replaceState(null, '', '#agenda'); }
  else if (ref) abrirPorId(ref, datos.eventos);
}

function rango() {
  if (modo === 'semana') { const l = lunesDe(fechaRef); return [l, sumarDias(l, 6)]; }
  if (modo === 'lista') return [fechaRef, sumarDias(fechaRef, 60)];
  const d = aFecha(fechaRef);
  const primero = lunesDe(iso(new Date(d.getFullYear(), d.getMonth(), 1)));
  return [primero, sumarDias(primero, 41)];
}

async function cargarRango(desde, hasta) {
  const clave = desde + '|' + hasta;
  const forzar = !!estado.forzarAgenda;
  if (!forzar && estado.eventosPorRango.has(clave)) return { eventos: estado.eventosPorRango.get(clave), avisos: estado.avisosAgenda || [] };
  const r = await llamar('agenda.eventos', { desde, hasta, refrescar: forzar });
  estado.forzarAgenda = false;
  estado.eventosPorRango.set(clave, r.eventos);
  estado.avisosAgenda = r.avisos;
  return r;
}

function invalidar() { estado.eventosPorRango.clear(); }

async function abrirPorId(id, eventos) {
  let ev = eventos.find((e) => e.id === id);
  if (!ev) {
    try { ev = (await cargarRango(sumarDias(hoyISO(), -120), sumarDias(hoyISO(), 400))).eventos.find((e) => e.id === id); } catch (e) { /* sin datos */ }
  }
  if (ev) verEvento(ev); else avisar('Ese evento ya no está en la agenda.', { error: true });
}

// ─────────────── Dibujo ───────────────
function cabecera() {
  const acciones = [];
  if (esAdmin()) acciones.push(h('button', { class: 'boton', onclick: gestionarAgendas }, icono('ajustes'), 'Gestionar agendas'));
  if (puedoCrearEventos()) acciones.push(h('button', { class: 'boton boton--primario', onclick: () => editarEvento({ fecha: fechaRef < hoyISO() ? hoyISO() : fechaRef }) }, icono('mas'), 'Nuevo evento'));
  return h('div', { class: 'vista__cabecera' },
    h('div', {}, h('h1', { text: 'Agenda compartida' }), h('p', { text: esSoloAgenda() ? 'Los eventos de todas las áreas en un solo calendario. Podés cargar eventos, editarlos, sumarte como participante y dejar notas.' : 'Los eventos de todas las áreas en un solo calendario. Cada área edita los suyos y todos pueden comentar.' })),
    acciones);
}

function dibujar(contenedor, datos) {
  const visibles = datos.eventos.filter((ev) =>
    !ocultas.has(ev.agendaId) &&
    (!filtroArea || ev.area === filtroArea) &&
    (!soloMios || ev.participantes.includes(estado.yo.id) || ev.desayuno.includes(estado.yo.id)));

  const titulo = modo === 'semana'
    ? 'Semana del ' + fechaCorta(lunesDe(fechaRef)) + ' al ' + fechaCorta(sumarDias(lunesDe(fechaRef), 6))
    : modo === 'lista' ? 'Desde el ' + fechaMedia(fechaRef)
      : MESES[aFecha(fechaRef).getMonth()].replace(/^./, (c) => c.toUpperCase()) + ' ' + aFecha(fechaRef).getFullYear();

  const mover = (n) => {
    const d = aFecha(fechaRef);
    if (modo === 'mes') fechaRef = iso(new Date(d.getFullYear(), d.getMonth() + n, 1));
    else fechaRef = sumarDias(fechaRef, n * (modo === 'semana' ? 7 : 30));
    mostrar(contenedor);
  };
  const botonModo = (valor, texto) => h('button', { 'aria-pressed': String(modo === valor), onclick: () => { modo = valor; mostrar(contenedor); } }, texto);

  const barra = h('div', { class: 'agenda-barra' },
    h('div', { class: 'navegar' },
      h('button', { class: 'boton boton--chico', 'aria-label': 'Anterior', onclick: () => mover(-1) }, '‹'),
      h('button', { class: 'boton boton--chico', onclick: () => { fechaRef = hoyISO(); mostrar(contenedor); } }, 'Hoy'),
      h('button', { class: 'boton boton--chico', 'aria-label': 'Siguiente', onclick: () => mover(1) }, '›')),
    h('h2', { text: titulo }),
    h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Vista' }, botonModo('mes', 'Mes'), botonModo('semana', 'Semana'), botonModo('lista', 'Lista')),
    h('div', { class: 'filtros', style: { margin: 0 } },
      h('select', { 'aria-label': 'Filtrar por área', onchange: (e) => { filtroArea = e.target.value; dibujar(contenedor, datos); } }, opcionesSelect(estado.config.areas || [], filtroArea, 'Todas las áreas')),
      h('label', { class: 'casilla', style: { margin: 0 } }, h('input', { type: 'checkbox', checked: soloMios, onchange: (e) => { soloMios = e.target.checked; dibujar(contenedor, datos); } }), 'Solo donde participo')),
    h('button', { class: 'boton boton--chico', type: 'button', onclick: exportarAgenda }, icono('descargar'), 'Exportar'));

  const fuentes = [{ id: 'sistema', nombre: 'Agenda del sistema', color: '#00427F' }].concat(estado.agendas.filter((a) => a.activa));
  const leyenda = h('div', { class: 'leyenda', role: 'group', 'aria-label': 'Agendas visibles' }, fuentes.map((f) =>
    h('button', { 'aria-pressed': String(!ocultas.has(f.id)), onclick: () => { ocultas.has(f.id) ? ocultas.delete(f.id) : ocultas.add(f.id); dibujar(contenedor, datos); } },
      h('i', { style: { background: f.color } }), f.nombre)));

  const avisos = (datos.avisos || []).map((a) => h('div', { class: 'banda-aviso banda-aviso--error' }, h('span', {}, h('strong', { text: a.agenda + ': ' }), a.mensaje)));

  let cuerpo;
  if (modo === 'mes') cuerpo = vistaMes(visibles);
  else if (modo === 'semana') cuerpo = vistaSemana(visibles);
  else cuerpo = vistaLista(visibles);

  contenedor.replaceChildren(cabecera(), barra, leyenda, ...avisos, cuerpo);
}

function eventosDelDia(eventos, dia) {
  return eventos.filter((ev) => ev.fecha <= dia && (ev.fechaFin || ev.fecha) >= dia);
}

function pastilla(ev) {
  return h('button', {
    class: 'pastilla', style: { '--c': ev.color },
    title: (ev.horaInicio ? ev.horaInicio + ' · ' : '') + ev.titulo + (ev.lugar ? ' · ' + ev.lugar : ''),
    onclick: (e) => { e.stopPropagation(); verEvento(ev); }
  }, ev.horaInicio ? h('b', { text: ev.horaInicio }) : null, h('span', { text: ev.titulo }));
}

function vistaMes(eventos) {
  const [desde] = rango();
  const mesActual = aFecha(fechaRef).getMonth();
  const hoy = hoyISO();
  const grilla = h('div', { class: 'mes', role: 'grid' }, ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => h('div', { class: 'mes__dia-semana', role: 'columnheader', text: d })));
  for (let i = 0; i < 42; i++) {
    const dia = sumarDias(desde, i);
    const delDia = eventosDelDia(eventos, dia);
    const celda = h('div', {
      class: 'mes__celda' + (aFecha(dia).getMonth() !== mesActual ? ' otro-mes' : '') + (dia === hoy ? ' hoy' : ''),
      role: 'gridcell', 'aria-label': fechaLarga(dia) + (delDia.length ? ', ' + delDia.length + ' evento(s)' : ''),
      onclick: () => {
        // En el celular, tocar un día muestra la lista desde ese día; en pantallas grandes, crea un evento
        if (window.innerWidth < 640) { fechaRef = dia; modo = 'lista'; mostrar(document.getElementById('vista')); }
        else if (puedoCrearEventos()) editarEvento({ fecha: dia });
      }
    }, h('span', { class: 'mes__numero', text: String(aFecha(dia).getDate()) }));
    delDia.slice(0, 3).forEach((ev) => celda.append(pastilla(ev)));
    if (delDia.length > 3) celda.append(h('button', { class: 'mes__mas boton--texto', style: { border: 0, background: 'none', cursor: 'pointer', textAlign: 'left' }, onclick: (e) => { e.stopPropagation(); fechaRef = dia; modo = 'semana'; location.hash = '#agenda'; mostrar(document.getElementById('vista')); } }, '+' + (delDia.length - 3) + ' más'));
    grilla.append(celda);
  }
  return grilla;
}

function bloqueEvento(ev) {
  return h('button', { class: 'evento-bloque', style: { '--c': ev.color, '--t': textoSobre(ev.color) }, onclick: () => verEvento(ev) },
    h('b', { text: [ev.horaInicio && ev.horaInicio + (ev.horaFin ? '–' + ev.horaFin : ''), ev.agendaNombre].filter(Boolean).join(' · ') }),
    h('span', { text: ev.titulo }));
}

function vistaSemana(eventos) {
  const lunes = lunesDe(fechaRef);
  const hoy = hoyISO();
  return h('div', { class: 'semana' }, [0, 1, 2, 3, 4, 5, 6].map((n) => {
    const dia = sumarDias(lunes, n);
    return h('section', { class: 'semana__dia' + (dia === hoy ? ' hoy' : ''), 'aria-label': fechaLarga(dia) },
      h('header', {}, h('strong', { text: String(aFecha(dia).getDate()) }), h('span', { text: DIAS_CORTOS[aFecha(dia).getDay()] })),
      eventosDelDia(eventos, dia).map(bloqueEvento),
      !puedoCrearEventos() ? null : h('button', { class: 'semana__agregar', onclick: () => editarEvento({ fecha: dia }) }, '+ Agregar'));
  }));
}

function vistaLista(eventos) {
  const porDia = new Map();
  eventos.forEach((ev) => {
    let d = ev.fecha < fechaRef ? fechaRef : ev.fecha;
    const fin = ev.fechaFin || ev.fecha;
    while (d <= fin) { if (!porDia.has(d)) porDia.set(d, []); porDia.get(d).push(ev); d = sumarDias(d, 1); if (porDia.size > 400) break; }
  });
  const dias = [...porDia.keys()].filter((d) => d >= fechaRef).sort();
  if (!dias.length) return h('div', { class: 'vacio-grande' }, h('h3', { text: 'No hay eventos en estos 60 días' }), !puedoCrearEventos() ? null : h('button', { class: 'boton boton--primario', onclick: () => editarEvento({ fecha: hoyISO() }) }, 'Agregar un evento'));
  return h('div', { class: 'lista-dias' }, dias.map((d) => h('section', {},
    h('h3', {}, fechaMedia(d).replace(/^./, (c) => c.toUpperCase()), d === hoyISO() ? h('small', { text: 'hoy' }) : null),
    h('div', { class: 'eventos' }, porDia.get(d).map((ev) => h('button', { class: 'fila-evento', style: { '--c': ev.color }, onclick: () => verEvento(ev) },
      h('span', { class: 'hora', text: ev.horaInicio ? ev.horaInicio + (ev.horaFin ? '–' + ev.horaFin : '') : 'Todo el día' }),
      h('span', {}, h('span', { class: 'titulo', text: ev.titulo }), h('br'), h('span', { class: 'detalle', text: [ev.lugar, ev.area, ev.agendaNombre].filter(Boolean).join(' · ') })),
      h('span', { class: 'avatares' }, ev.participantes.slice(0, 4).map((id) => avatar(persona(id))),
        (ev.otros || []).length ? h('span', { class: 'mas-otros', title: ev.otros.join(', '), text: '+' + ev.otros.length }) : null)))))));
}

// ─────────────── Detalle ───────────────
function verEvento(ev) {
  const nombres = (ids) => ids.length ? h('span', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } }, ids.map((id) => { const p = persona(id); return h('span', { class: 'ficha' }, avatar(p), p ? p.nombreCorto : '—'); })) : h('span', { text: '—' });
  const fechaTexto = fechaLarga(ev.fecha) + (ev.fechaFin && ev.fechaFin !== ev.fecha ? ' al ' + fechaLarga(ev.fechaFin) : '');
  const cuerpo = h('div', {},
    h('dl', { class: 'datos-lista' },
      h('dt', { text: 'Fecha' }), h('dd', { text: fechaTexto }),
      h('dt', { text: 'Horario' }), h('dd', { text: ev.horaInicio ? ev.horaInicio + (ev.horaFin ? ' a ' + ev.horaFin : '') : 'Sin horario' }),
      ev.lugar ? [h('dt', { text: 'Lugar' }), h('dd', { text: ev.lugar })] : null,
      h('dt', { text: 'Área' }), h('dd', { text: ev.area || '—' }),
      h('dt', { text: 'Agenda' }), h('dd', {}, ev.agendaNombre, ev.externo && ev.urlOrigen ? [' · ', enlace(ev.urlOrigen, 'Abrir el archivo de origen')] : null),
      h('dt', { text: 'Participan' }), h('dd', {}, nombres(ev.participantes)),
      (ev.otros || []).length ? [h('dt', { text: 'Otras personas' }), h('dd', {}, h('ul', { class: 'lista-otros' }, ev.otros.map((n) => h('li', { text: n }))))] : null,
      ev.desayuno.length ? [h('dt', { text: 'Desayuno' }), h('dd', {}, nombres(ev.desayuno))] : null,
      ev.link ? [h('dt', { text: 'Enlace' }), h('dd', {}, enlace(ev.link, ev.link.replace(/^https?:\/\//, '').slice(0, 60)))] : null,
      ev.adjunto ? [h('dt', { text: 'Invitación' }), h('dd', {}, vistaAdjunto(ev.adjunto))] : null),
    ev.descripcion ? h('p', { class: 'texto-largo', text: ev.descripcion }) : null,
    bloqueComentarios('evento', ev.id, 'Notas del equipo'));

  const pie = [];
  if (!esLector()) {
    const participo = ev.participantes.includes(estado.yo.id);
    pie.push(h('button', { class: 'boton' + (participo ? '' : ' boton--dorado'), type: 'button', onclick: (e) => conEspera(e.currentTarget, async () => {
      try {
        const r = await llamar('evento.participar', { id: ev.id, sumarme: !participo, titulo: ev.titulo, fecha: ev.fecha });
        ev.participantes = r.participantes;
        estado.eventosPorRango.forEach((l) => l.forEach((x) => { if (x.id === ev.id) x.participantes = r.participantes; }));
        v.cerrar(); avisar(participo ? 'Ya no figurás en «' + ev.titulo + '»' : 'Quedaste anotado/a en «' + ev.titulo + '»');
        mostrar(document.getElementById('vista'));
      } catch (err) { avisarError(err); }
    }) }, participo ? 'Ya no participo' : '🙋 Sumarme'));
  }
  const asistentes = listaAsistentes(ev);
  if (asistentes.length) pie.push(h('button', { class: 'boton', type: 'button', onclick: () => copiarAsistentes(ev, asistentes) }, 'Copiar lista de asistentes'));
  if (ev.editable) {
    pie.push(h('button', { class: 'boton boton--peligro izquierda', title: ev.externo ? 'Lo quita del calendario del sistema; el archivo de Drive no se toca' : '', onclick: () => { v.cerrar(); borrarEvento(ev); } }, ev.externo ? 'Quitar de la agenda' : 'Eliminar'));
  }
  if (ev.editable) pie.push(h('button', { class: 'boton boton--primario', onclick: () => { v.cerrar(); editarEvento(ev); } }, ev.externo ? 'Editar participantes' : 'Editar'));
  const v = abrirVentana({ titulo: ev.titulo, cuerpo, pie, ancha: false });
}

/** Todas las personas del evento (equipo y otras), con nombre completo: sirve a Personal para registrar asistencias. */
function listaAsistentes(ev) {
  const delEquipo = ev.participantes.map((id) => { const p = persona(id); return p ? p.nombre + (p.areas && p.areas.length ? ' (' + p.areas.join(', ') + ')' : '') : null; }).filter(Boolean);
  return delEquipo.concat(ev.otros || []);
}
async function copiarAsistentes(ev, asistentes) {
  const fecha = fechaLarga(ev.fecha) + (ev.horaInicio ? ', ' + ev.horaInicio + (ev.horaFin ? ' a ' + ev.horaFin : '') + ' h' : '');
  const texto = ev.titulo + '\n' + fecha + (ev.lugar ? '\n' + ev.lugar : '') + '\n\nParticipantes (' + asistentes.length + '):\n' + asistentes.map((n, i) => (i + 1) + '. ' + n).join('\n');
  try { await navigator.clipboard.writeText(texto); avisar('Lista copiada: pegala en un correo o en una planilla'); }
  catch { avisar('No se pudo copiar. Seleccioná la lista a mano.', { error: true }); }
}

/** Miniatura de la invitación (imagen o PDF guardado en Drive) con enlace para abrirla. */
function idDrive(url) { const m = String(url).match(/\/d\/([\w-]{20,})/) || String(url).match(/[?&]id=([\w-]{20,})/); return m ? m[1] : ''; }
function vistaAdjunto(url) {
  const id = idDrive(url);
  return h('span', { style: { display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' } },
    id ? enlace(url, h('img', { src: 'https://drive.google.com/thumbnail?id=' + id + '&sz=w600', alt: 'Invitación del evento', loading: 'lazy', style: { maxWidth: '100%', maxHeight: '320px', borderRadius: '8px', border: '1px solid var(--borde, #ddd)' }, onerror: (e) => e.target.remove() })) : null,
    enlace(url, 'Abrir la invitación'));
}

/** Achica las fotos antes de subirlas (las del celular pesan mucho). PDF y otros formatos se suben tal cual. */
async function prepararArchivo(f) {
  const leer = (blob) => new Promise((ok, mal) => { const l = new FileReader(); l.onload = () => ok(String(l.result).split(',')[1]); l.onerror = () => mal(new Error('No se pudo leer el archivo.')); l.readAsDataURL(blob); });
  if (/^image\/(jpeg|png|webp)$/.test(f.type)) {
    try {
      const img = await createImageBitmap(f);
      const escala = Math.min(1, 1800 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * escala); c.height = Math.round(img.height * escala);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
      if (blob && blob.size < f.size) return { base64: await leer(blob), mime: 'image/jpeg', nombre: f.name.replace(/\.\w+$/, '') + '.jpg' };
    } catch (e) { /* se sube el original */ }
  }
  return { base64: await leer(f), mime: f.type || (f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : ''), nombre: f.name };
}

function borrarEvento(ev) {
  const listas = [...estado.eventosPorRango.values()];
  const respaldo = listas.map((l) => [...l]);
  eliminarConDeshacer({
    mensaje: ev.externo ? 'Evento quitado de la agenda' : 'Evento eliminado',
    quitarLocal: () => { listas.forEach((l) => { const i = l.findIndex((x) => x.id === ev.id); if (i >= 0) l.splice(i, 1); }); mostrar(document.getElementById('vista')); },
    restaurarLocal: () => { listas.forEach((l, i) => { l.splice(0, l.length, ...respaldo[i]); }); mostrar(document.getElementById('vista')); },
    ejecutar: async () => { await llamar('evento.eliminar', { id: ev.id, titulo: ev.titulo, fecha: ev.fecha }); invalidar(); }
  });
}

// ─────────────── Formulario ───────────────
function editarEvento(ev) {
  const externo = !!ev.externo;
  const nuevo = !ev.id;
  const areas = areasQuePuedoUsar();
  if (nuevo && !areas.length) {
    avisar('Para crear eventos tenés que tener un área asignada. Pedíselo a una administradora.', { error: true });
    return;
  }
  const todasLasAreas = esAdmin() || esSoloAgenda();
  const f = {
    titulo: h('input', { type: 'text', value: ev.titulo || '', required: true, maxlength: 200, readonly: externo }),
    area: h('select', { disabled: externo }, opcionesSelect(externo ? [ev.area] : (nuevo ? areas : (todasLasAreas || comparteArea(ev.area) ? areas.concat(areas.includes(ev.area) ? [] : [ev.area]) : [ev.area])), ev.area || areas[0])),
    fecha: h('input', { type: 'date', value: ev.fecha || hoyISO(), required: true, readonly: externo }),
    fechaFin: h('input', { type: 'date', value: ev.fechaFin || '', readonly: externo }),
    horaInicio: h('input', { type: 'time', value: ev.horaInicio || '', readonly: externo }),
    horaFin: h('input', { type: 'time', value: ev.horaFin || '', readonly: externo }),
    lugar: h('input', { type: 'text', value: ev.lugar || '', maxlength: 200, readonly: externo }),
    descripcion: h('textarea', { maxlength: 3000, readonly: externo }, ev.descripcion || ''),
    link: h('input', { type: 'url', value: ev.link || '', placeholder: 'https://…' })
  };
  // Todas las personas habilitadas en el sistema, sin importar su rol, pueden sumarse como participantes
  const participantes = selectorMultiple({ opciones: opcionesPersonas({ todos: true }), elegidos: ev.participantes || [], placeholder: 'Sumar personas del equipo', etiqueta: 'Participantes' });
  const otros = h('textarea', { rows: 3, maxlength: 6000, placeholder: 'Una persona por renglón. Ej.: Laura Gómez – Inspección Región 3', style: { minHeight: '76px' } }, (ev.otros || []).join('\n'));
  const desayuno = selectorMultiple({ opciones: opcionesPersonas({ todos: true }), elegidos: ev.desayuno || [], placeholder: 'Quiénes llevan el desayuno', etiqueta: 'Desayuno' });
  const choques = h('div');

  // Invitación (imagen o PDF): sirve a Personal para constatar el evento
  let adjunto = ev.adjunto || '';
  const archivoAdj = h('input', { type: 'file', accept: 'image/*,application/pdf' });
  const estadoAdj = h('div', { style: { marginTop: '6px' } });
  const pintarAdj = () => estadoAdj.replaceChildren(...(adjunto ? [vistaAdjunto(adjunto), h('button', { class: 'boton boton--chico boton--texto', type: 'button', onclick: () => { adjunto = ''; archivoAdj.value = ''; pintarAdj(); } }, 'Quitar invitación')] : []));
  pintarAdj();
  archivoAdj.addEventListener('change', async () => {
    const f = archivoAdj.files[0];
    if (!f) return;
    if (f.size > 25 * 1024 * 1024) { avisar('El archivo es demasiado grande.', { error: true }); archivoAdj.value = ''; return; }
    estadoAdj.replaceChildren(h('small', { text: 'Subiendo ' + f.name + '…' }));
    guardar.disabled = true;
    try {
      const datos = await prepararArchivo(f);
      if (datos.base64.length > 11 * 1024 * 1024) throw new Error('El archivo supera los 8 MB.');
      const r = await llamar('evento.subirAdjunto', datos);
      adjunto = r.url;
      pintarAdj();
    } catch (e) { archivoAdj.value = ''; pintarAdj(); avisarError(e); }
    finally { guardar.disabled = false; }
  });

  const revisarChoques = () => {
    const fecha = f.fecha.value;
    const todos = new Map();
    estado.eventosPorRango.forEach((l) => l.forEach((x) => todos.set(x.id, x)));
    const avisos = [];
    participantes.valores().forEach((id) => {
      const otros = [...todos.values()].filter((x) => x.id !== ev.id && x.fecha <= fecha && (x.fechaFin || x.fecha) >= fecha && x.participantes.includes(id));
      if (otros.length) avisos.push((persona(id) || {}).nombreCorto + ' ya tiene «' + otros[0].titulo + '» ese día');
    });
    choques.replaceChildren(...(avisos.length ? [h('div', { class: 'banda-aviso' }, h('span', { text: '⚠️ ' + avisos.join(' · ') }))] : []));
  };
  participantes.elemento.addEventListener('change', revisarChoques);
  f.fecha.addEventListener('change', revisarChoques);

  const cuerpo = h('form', { onsubmit: (e) => e.preventDefault() },
    externo ? h('div', { class: 'banda-aviso' }, h('span', { text: 'Este evento viene de la agenda «' + ev.agendaNombre + '». El título, la fecha y el lugar se cambian en ese archivo; acá podés sumar participantes (del equipo y otras personas), desayuno, un enlace y la invitación.' })) : null,
    campo('Título', f.titulo),
    h('div', { class: 'fila' }, campo('Área responsable', f.area), campo('Fecha', f.fecha), campo('Hasta (si dura varios días)', f.fechaFin)),
    h('div', { class: 'fila' }, campo('Desde', f.horaInicio), campo('Hasta', f.horaFin), campo('Lugar', f.lugar)),
    campoBloque('Participantes del equipo', participantes.elemento, 'Les llega un aviso y un recordatorio el día anterior.'),
    choques,
    campo('Otras personas que participan', otros, 'Personas que no son referentes (docentes, supervisores, invitados). Quedan registradas para Personal; no reciben avisos.'),
    campoBloque('Desayuno a cargo de', desayuno.elemento, 'Para la reunión de los lunes: se les recuerda el viernes anterior.'),
    campo('Descripción', f.descripcion),
    campo('Enlace (carpeta, flyer, inscripción)', f.link),
    campoBloque('Invitación (foto o PDF)', h('div', {}, archivoAdj, estadoAdj), 'Subí la imagen de la invitación o la convocatoria: queda como respaldo para Personal.'));

  const guardar = h('button', { class: 'boton boton--primario', type: 'button' }, 'Guardar evento');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    if (!externo && (!f.titulo.value.trim() || !f.fecha.value)) { avisar('Completá título y fecha.', { error: true }); return; }
    if (f.fechaFin.value && f.fechaFin.value < f.fecha.value) { avisar('La fecha de fin es anterior al inicio.', { error: true }); return; }
    try {
      await llamar('evento.guardar', { evento: {
        id: ev.id, externo, agendaId: ev.agendaId,
        titulo: f.titulo.value, area: f.area.value, fecha: f.fecha.value, fechaFin: f.fechaFin.value,
        horaInicio: f.horaInicio.value, horaFin: f.horaFin.value, lugar: f.lugar.value, descripcion: f.descripcion.value,
        link: f.link.value, adjunto, participantes: participantes.valores(), desayuno: desayuno.valores(),
        otros: otros.value.split('\n').map((x) => x.trim()).filter(Boolean)
      } });
      v.cerrar();
      invalidar();
      avisar('Evento guardado');
      mostrar(document.getElementById('vista'));
    } catch (e) { avisarError(e); }
  }));
  const pie = [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), guardar];
  if (!nuevo && ev.editable) pie.unshift(h('button', { class: 'boton boton--peligro izquierda', type: 'button', onclick: () => { v.cerrar(); borrarEvento(ev); } }, externo ? 'Quitar de la agenda' : 'Eliminar evento'));
  const v = abrirVentana({ titulo: nuevo ? 'Nuevo evento' : 'Editar evento', cuerpo, pie, ancha: true });
  revisarChoques();
}

// ─────────────── Exportar (día, semana o mes) ───────────────
const capital = (t) => t.replace(/^./, (c) => c.toUpperCase());

/** Desde y hasta del período elegido: el día, la semana de lunes a domingo o el mes calendario. */
export function periodoExportar(tipo, fecha) {
  if (tipo === 'dia') return { desde: fecha, hasta: fecha, titulo: capital(fechaLarga(fecha)), archivo: fecha };
  if (tipo === 'semana') {
    const l = lunesDe(fecha), d = sumarDias(l, 6);
    return { desde: l, hasta: d, titulo: 'Semana del ' + fechaMedia(l) + ' al ' + fechaMedia(d) + ' de ' + aFecha(d).getFullYear(), archivo: 'semana ' + l };
  }
  const f = aFecha(fecha);
  const desde = iso(new Date(f.getFullYear(), f.getMonth(), 1)), hasta = iso(new Date(f.getFullYear(), f.getMonth() + 1, 0));
  return { desde, hasta, titulo: capital(MESES[f.getMonth()]) + ' ' + f.getFullYear(), archivo: MESES[f.getMonth()] + ' ' + f.getFullYear() };
}

/** Eventos que caen (aunque sea un día) dentro del período, ordenados por fecha y hora. */
export function eventosDelPeriodo(eventos, desde, hasta, { area = '', soloMios = false, yo = '', ocultas: sinVer = new Set() } = {}) {
  return eventos.filter((ev) => ev.fecha <= hasta && (ev.fechaFin || ev.fecha) >= desde &&
    !sinVer.has(ev.agendaId) && (!area || ev.area === area) &&
    (!soloMios || ev.participantes.includes(yo) || (ev.desayuno || []).includes(yo)))
    .sort((a, b) => (a.fecha + (a.horaInicio || '00:00')).localeCompare(b.fecha + (b.horaInicio || '00:00')) || a.titulo.localeCompare(b.titulo));
}

const nombresDe = (ids) => (ids || []).map((id) => { const p = persona(id); return p ? p.nombre : null; }).filter(Boolean);
const dma = (f) => f ? f.split('-').reverse().join('/') : '';
const horarioDe = (ev) => ev.horaInicio ? ev.horaInicio + (ev.horaFin ? ' a ' + ev.horaFin : '') : 'Todo el día';

function exportarAgenda() {
  let tipo = modo === 'semana' ? 'semana' : modo === 'lista' ? 'dia' : 'mes';
  const fecha = h('input', { type: 'date', value: fechaRef, required: true });
  const area = h('select', {}, opcionesSelect(estado.config.areas || [], filtroArea, 'Todas las áreas'));
  const mios = h('input', { type: 'checkbox', checked: soloMios });
  const conOcultas = h('input', { type: 'checkbox', checked: false });
  const resumen = h('p', { class: 'ayuda', style: { margin: '4px 0 0' } });
  const segmento = h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Período' });
  const pintarSegmento = () => segmento.replaceChildren(...[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']].map(([v, t]) =>
    h('button', { type: 'button', 'aria-pressed': String(tipo === v), onclick: () => { tipo = v; pintarSegmento(); actualizar(); } }, t)));
  const actualizar = () => {
    if (!fecha.value) { resumen.textContent = 'Elegí una fecha.'; return; }
    const p = periodoExportar(tipo, fecha.value);
    resumen.textContent = tipo === 'dia' ? 'Se exporta el ' + fechaLarga(p.desde) + '.' : 'Se exporta del ' + fechaLarga(p.desde) + ' al ' + fechaLarga(p.hasta) + '.';
  };
  fecha.addEventListener('change', actualizar);
  pintarSegmento(); actualizar();

  const hayOcultas = ocultas.size > 0;
  const opciones = () => ({ area: area.value, soloMios: mios.checked, yo: estado.yo.id, ocultas: hayOcultas && !conOcultas.checked ? ocultas : new Set() });

  async function obtener(boton) {
    if (!fecha.value) { avisar('Elegí una fecha.', { error: true }); return null; }
    const p = periodoExportar(tipo, fecha.value);
    let eventos;
    await conEspera(boton, async () => {
      try { eventos = (await cargarRango(p.desde, p.hasta)).eventos; } catch (e) { avisarError(e); }
    }, 'Preparando…');
    if (!eventos) return null;
    const lista = eventosDelPeriodo(eventos, p.desde, p.hasta, opciones());
    const filtros = [area.value ? 'Área: ' + area.value : 'Todas las áreas', mios.checked ? 'solo donde participa ' + (persona(estado.yo.id) || {}).nombre : null,
      hayOcultas && !conOcultas.checked ? 'sin las agendas ocultas en pantalla' : null].filter(Boolean).join(' · ');
    return { p, lista, filtros };
  }

  const csv = h('button', { class: 'boton', type: 'button' }, icono('descargar'), 'Planilla (Excel)');
  csv.addEventListener('click', async () => {
    const r = await obtener(csv);
    if (!r) return;
    const filas = r.lista.map((ev) => [dma(ev.fecha), capital(DIAS[aFecha(ev.fecha).getDay()]), ev.fechaFin && ev.fechaFin !== ev.fecha ? dma(ev.fechaFin) : '',
      ev.horaInicio || '', ev.horaFin || '', ev.titulo, ev.area || '', ev.lugar || '', ev.agendaNombre || '',
      nombresDe(ev.participantes).join(', '), (ev.otros || []).join(', '), nombresDe(ev.desayuno).join(', '),
      ev.descripcion || '', ev.link || '', ev.adjunto || '']);
    descargarCsv('Agenda Equipo Demo - ' + r.p.archivo, ['Fecha', 'Día', 'Hasta', 'Desde (hora)', 'Hasta (hora)', 'Evento', 'Área', 'Lugar', 'Agenda',
      'Participantes del equipo', 'Otras personas', 'Desayuno', 'Descripción', 'Enlace', 'Invitación'], filas);
    avisar(r.lista.length ? 'Planilla descargada: ' + r.lista.length + ' evento(s) de ' + r.p.titulo.toLowerCase() + '.' : 'Planilla descargada, pero no hay eventos en ese período.');
  });

  const descargarPdf = h('button', { class: 'boton boton--primario', type: 'button' }, icono('descargar'), 'Descargar PDF');
  descargarPdf.addEventListener('click', async () => {
    const r = await obtener(descargarPdf);
    if (!r) return;
    await conEspera(descargarPdf, async () => {
      try {
        await generarPdf(r, await logoComoDatos());
        avisar('PDF descargado: ' + r.lista.length + ' evento(s) de ' + r.p.titulo.toLowerCase() + '.');
      } catch (e) { avisarError(e); }
    }, 'Armando el PDF…');
  });

  const pdf = h('button', { class: 'boton', type: 'button' }, 'Imprimir');
  pdf.addEventListener('click', async () => {
    // La ventana se abre con el clic (si no, el navegador la bloquea) y se completa cuando llegan los datos
    const w = window.open('', '_blank');
    if (!w) { avisar('El navegador bloqueó la ventana. Permití las ventanas emergentes para este sitio.', { error: true }); return; }
    w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Agenda Equipo Demo</title></head><body><p style="font-family:sans-serif">Preparando la agenda…</p></body></html>');
    w.document.close();
    const r = await obtener(pdf);
    if (!r) { w.close(); return; }
    imprimirAgenda(w, r, await logoComoDatos());
  });

  const v = abrirVentana({
    titulo: 'Exportar agenda',
    cuerpo: h('div', {},
      campoBloque('Período', segmento),
      campo('Fecha de referencia', fecha),
      resumen,
      h('div', { class: 'fila', style: { marginTop: '12px' } }, campo('Área', area)),
      h('label', { class: 'casilla' }, mios, 'Solo los eventos donde participo'),
      hayOcultas ? h('label', { class: 'casilla' }, conOcultas, 'Incluir las agendas que oculté en pantalla') : null,
      h('p', { class: 'ayuda', text: 'La planilla se abre con Excel o Google Sheets e incluye participantes, otras personas, lugar y enlaces. «Descargar PDF» baja el archivo listo para enviar; «Imprimir» abre la impresora.' })),
    pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), pdf, csv, descargarPdf]
  });
}

/** El logo va incrustado: la ventana de impresión no siempre descarga imágenes por su cuenta. */
let logoCache = null;
async function logoComoDatos() {
  if (logoCache) return logoCache;
  try {
    const blob = await (await fetch(new URL('demo-icono.png', location.href))).blob();
    logoCache = await new Promise((ok, mal) => { const l = new FileReader(); l.onload = () => ok(l.result); l.onerror = mal; l.readAsDataURL(blob); });
  } catch (e) { logoCache = ''; }
  return logoCache;
}

/** Carga la librería de PDF (incluida en el sitio) solo cuando hace falta. */
let cargaJsPdf = null;
function jsPDFListo() {
  if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
  if (!cargaJsPdf) {
    cargaJsPdf = new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      s.onload = () => (window.jspdf ? ok(window.jspdf.jsPDF) : mal(new Error('No se pudo preparar el PDF.')));
      s.onerror = () => { cargaJsPdf = null; mal(new Error('No se pudo preparar el PDF. Revisá la conexión.')); };
      document.head.append(s);
    });
  }
  return cargaJsPdf;
}

/** PDF descargable (A4) con la misma organización que la versión para imprimir. */
async function generarPdf({ p, lista, filtros }, logo) {
  const JsPDF = await jsPDFListo();
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const AZUL = [0, 66, 127], VERDE = [0, 132, 61], CELESTE = [102, 170, 222], GRIS = [74, 88, 104], LINEA = [223, 230, 238];
  const M = 14, ANCHO = 210 - 2 * M, ALTO_UTIL = 297 - 16, COL_HORA = 27;
  let y = 10;

  // Banda institucional
  doc.setFillColor(...VERDE); doc.roundedRect(M, y, ANCHO, 14, 2, 2, 'F');
  let xTexto = M + 5;
  if (logo) { try { doc.addImage(logo, 'PNG', M + 4, y + 2.6, 49, 8.8); xTexto = M + 58; } catch (e) { /* sin logo */ } }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(255, 255, 255);
  doc.text(doc.splitTextToSize('Organización de demostración · datos inventados', M + ANCHO - xTexto - 4), xTexto, y + 8.6);
  y += 23;

  doc.setTextColor(...AZUL); doc.setFontSize(17); doc.text('Agenda · ' + p.titulo, M, y); y += 6;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...GRIS);
  doc.text(doc.splitTextToSize(filtros + ' · ' + lista.length + ' evento(s)', ANCHO), M, y); y += 7;

  const saltoSi = (alto) => { if (y + alto > ALTO_UTIL) { doc.addPage(); y = 16; return true; } return false; };

  const porDia = new Map();
  lista.forEach((ev) => {
    let dia = ev.fecha < p.desde ? p.desde : ev.fecha;
    const fin = (ev.fechaFin || ev.fecha) > p.hasta ? p.hasta : (ev.fechaFin || ev.fecha);
    while (dia <= fin) { if (!porDia.has(dia)) porDia.set(dia, []); porDia.get(dia).push(ev); dia = sumarDias(dia, 1); }
  });
  const dias = [...porDia.keys()].sort();
  if (!dias.length) { doc.setFont('helvetica', 'italic'); doc.setFontSize(10); doc.text('No hay eventos en este período.', M, y + 6); }

  const encabezadoDia = (dia, sigue) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(...AZUL);
    doc.text(capital(fechaLarga(dia)) + (sigue ? ' (continúa)' : ''), M, y + 4);
    doc.setDrawColor(...CELESTE); doc.setLineWidth(0.6); doc.line(M, y + 6, M + ANCHO, y + 6);
    y += 9;
  };

  dias.forEach((dia) => {
    saltoSi(22);
    y += 3;
    encabezadoDia(dia, false);
    porDia.get(dia).forEach((ev) => {
      const anchoTexto = ANCHO - COL_HORA - 2;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5);
      const titulo = doc.splitTextToSize(ev.titulo, anchoTexto);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8);
      const detalles = [
        [ev.lugar, ev.area, ev.agendaNombre].filter(Boolean).join(' · '),
        nombresDe(ev.participantes).length ? 'Participan: ' + nombresDe(ev.participantes).join(', ') : '',
        (ev.otros || []).length ? 'Otras personas: ' + ev.otros.join(', ') : '',
        nombresDe(ev.desayuno).length ? 'Desayuno: ' + nombresDe(ev.desayuno).join(', ') : '',
        ev.fechaFin && ev.fechaFin !== ev.fecha ? 'Dura: del ' + fechaMedia(ev.fecha) + ' al ' + fechaMedia(ev.fechaFin) : ''
      ].filter(Boolean).flatMap((t) => doc.splitTextToSize(t, anchoTexto));
      const alto = titulo.length * 4.6 + detalles.length * 3.9 + 4;
      if (saltoSi(alto)) encabezadoDia(dia, true);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(...AZUL);
      doc.text(horarioDe(ev), M + 1.5, y + 4.2);
      doc.setFontSize(10.5); doc.setTextColor(29, 39, 51);
      doc.text(titulo, M + COL_HORA, y + 4.2);
      let yy = y + 4.2 + titulo.length * 4.6 - 0.6;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8); doc.setTextColor(...GRIS);
      detalles.forEach((t) => { doc.text(t, M + COL_HORA, yy); yy += 3.9; });
      y += alto;
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.25); doc.line(M, y - 1.2, M + ANCHO, y - 1.2);
    });
  });

  // Pie con fecha de exportación y número de página
  const ahora = new Date();
  const pie = 'Exportado desde Gestión de equipo el ' + fechaLarga(iso(ahora)) + ' a las ' + String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0') + ' por ' + ((persona(estado.yo.id) || {}).nombre || '');
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(122, 135, 150);
    doc.text(pie, M, 289);
    doc.text('Página ' + i + ' de ' + paginas, M + ANCHO, 289, { align: 'right' });
  }
  doc.setProperties({ title: 'Agenda Equipo Demo - ' + p.titulo, creator: 'Gestión de equipo' });
  doc.save(('Agenda Equipo Demo - ' + p.archivo).replace(/[^\w\sáéíóúñÁÉÍÓÚÑ-]/g, '').trim().replace(/\s+/g, '_') + '.pdf');
}

/** Arma la versión imprimible con la identidad institucional y abre el diálogo de impresión. */
function imprimirAgenda(w, { p, lista, filtros }, logo) {
  const d = w.document;
  d.title = 'Agenda Equipo Demo - ' + p.titulo;
  d.head.append(h('style', { text: `
    @page { size: A4; margin: 14mm 12mm; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, 'Segoe UI', Roboto, Arial, sans-serif; color: #1d2733; margin: 0; font-size: 11pt; }
    .banda { background: #00843D; color: #fff; display: flex; align-items: center; gap: 14px; padding: 10px 16px; border-radius: 6px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .banda img { height: 38px; }
    .banda b { font-size: 12pt; letter-spacing: .02em; }
    h1 { color: #00427F; margin: 18px 0 2px; font-size: 18pt; }
    .sub { color: #4a5868; margin: 0 0 14px; font-size: 10pt; }
    h2 { color: #00427F; font-size: 12pt; margin: 16px 0 6px; padding-bottom: 3px; border-bottom: 2px solid #66AADE; break-after: avoid; }
    table { width: 100%; border-collapse: collapse; }
    td { vertical-align: top; padding: 6px 8px; border-bottom: 1px solid #dfe6ee; }
    tr { break-inside: avoid; }
    td.hora { width: 92px; white-space: nowrap; font-weight: 600; color: #00427F; }
    .titulo { font-weight: 700; }
    .det { color: #4a5868; font-size: 9.5pt; margin-top: 2px; }
    .vacio { color: #4a5868; font-style: italic; margin-top: 24px; }
    .pie { margin-top: 22px; color: #7a8796; font-size: 8.5pt; }
  ` }));
  const porDia = new Map();
  lista.forEach((ev) => {
    let dia = ev.fecha < p.desde ? p.desde : ev.fecha;
    const fin = (ev.fechaFin || ev.fecha) > p.hasta ? p.hasta : (ev.fechaFin || ev.fecha);
    while (dia <= fin) { if (!porDia.has(dia)) porDia.set(dia, []); porDia.get(dia).push(ev); dia = sumarDias(dia, 1); }
  });
  const dias = [...porDia.keys()].sort();
  const linea = (rotulo, valor) => valor ? h('div', { class: 'det' }, h('b', { text: rotulo + ': ' }), valor) : null;
  const ahora = new Date();
  // La imagen se crea dentro de la ventana de impresión para que cargue allí
  const logoImp = d.createElement('img');
  logoImp.alt = '';
  if (logo) logoImp.src = logo;
  d.body.replaceChildren(...[
    h('div', { class: 'banda' }, h('b', { text: 'Organización de demostración · datos inventados' })),
    h('h1', { text: 'Agenda · ' + p.titulo }),
    h('p', { class: 'sub', text: filtros + ' · ' + lista.length + ' evento(s)' }),
    dias.length ? dias.map((dia) => [
      h('h2', { text: capital(fechaLarga(dia)) }),
      h('table', {}, h('tbody', {}, porDia.get(dia).map((ev) => h('tr', {},
        h('td', { class: 'hora', text: horarioDe(ev) }),
        h('td', {},
          h('div', { class: 'titulo', text: ev.titulo }),
          h('div', { class: 'det', text: [ev.lugar, ev.area, ev.agendaNombre].filter(Boolean).join(' · ') }),
          linea('Participan', nombresDe(ev.participantes).join(', ')),
          linea('Otras personas', (ev.otros || []).join(', ')),
          linea('Desayuno', nombresDe(ev.desayuno).join(', ')),
          ev.fechaFin && ev.fechaFin !== ev.fecha ? linea('Dura', 'del ' + fechaMedia(ev.fecha) + ' al ' + fechaMedia(ev.fechaFin)) : null))))) ])
      : h('p', { class: 'vacio', text: 'No hay eventos en este período.' }),
    h('p', { class: 'pie', text: 'Exportado desde Gestión de equipo el ' + fechaLarga(iso(ahora)) + ' a las ' + String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0') + ' por ' + ((persona(estado.yo.id) || {}).nombre || '') + '.' })].flat(Infinity).filter(Boolean));
  if (logo) d.querySelector('.banda').prepend(logoImp);
  let impreso = false;
  const imprimir = () => { if (impreso) return; impreso = true; w.focus(); w.print(); };
  if (logo && !logoImp.complete) { logoImp.addEventListener('load', imprimir); logoImp.addEventListener('error', imprimir); setTimeout(imprimir, 1500); } else setTimeout(imprimir, 100);
}

// ─────────────── Gestor de agendas (administradoras) ───────────────
function gestionarAgendas() {
  const lista = h('div');
  const pintar = () => {
    lista.replaceChildren();
    if (!estado.agendas.length) lista.append(h('p', { text: 'Todavía no hay agendas de Drive conectadas.' }));
    const tabla = h('table', { class: 'tabla' }, h('thead', {}, h('tr', {}, ['Agenda', 'Área', 'Estado', ''].map((t) => h('th', { text: t })))));
    const cuerpo = h('tbody');
    estado.agendas.forEach((a) => cuerpo.append(h('tr', {},
      h('td', { class: 'nombre' }, h('span', { style: { display: 'inline-block', width: '12px', height: '12px', borderRadius: '4px', background: a.color, marginRight: '8px' } }), enlace(a.url, a.nombre)),
      h('td', { text: a.area || '—' }),
      h('td', {}, h('span', { class: 'etiqueta' + (a.activa ? '' : ' etiqueta--alerta'), text: a.activa ? 'Leyendo' : 'Pausada' })),
      h('td', { style: { whiteSpace: 'nowrap', textAlign: 'right' } },
        h('button', { class: 'boton boton--chico', onclick: () => formularioAgenda(a, pintar) }, 'Editar o reemplazar'), ' ',
        h('button', { class: 'boton boton--chico', onclick: () => cambiarActiva(a, pintar) }, a.activa ? 'Pausar' : 'Reactivar'), ' ',
        h('button', { class: 'boton boton--chico boton--peligro', onclick: () => quitarAgenda(a, pintar) }, 'Quitar')))));
    tabla.append(cuerpo);
    if (estado.agendas.length) lista.append(h('div', { class: 'tabla-contenedor' }, tabla));
  };
  pintar();
  const v = abrirVentana({
    titulo: 'Agendas conectadas', ancha: true,
    cuerpo: h('div', {}, h('p', { text: 'Cada agenda es una planilla de Drive (Google Sheets o Excel). El sistema la lee y muestra sus eventos en el calendario. Quitar una agenda no borra nada en Drive.' }), lista),
    pie: [h('button', { class: 'boton', onclick: () => v.cerrar() }, 'Listo'), h('button', { class: 'boton boton--primario', onclick: () => formularioAgenda(null, pintar) }, icono('mas'), 'Agregar agenda')],
    alCerrar: () => mostrar(document.getElementById('vista'))
  });
}

async function cambiarActiva(a, repintar) {
  try {
    const r = await llamar('agendas.guardar', { agenda: { ...a, activa: !a.activa } });
    Object.assign(a, r); invalidar(); repintar();
  } catch (e) { avisarError(e); }
}

async function quitarAgenda(a, repintar) {
  if (!(await confirmar('¿Quitar la agenda «' + a.nombre + '»? Sus eventos dejan de verse en el calendario. El archivo de Drive no se toca.', { textoSi: 'Quitar', peligro: true }))) return;
  try {
    await llamar('agendas.eliminar', { id: a.id });
    estado.agendas = estado.agendas.filter((x) => x.id !== a.id);
    invalidar(); repintar(); avisar('Agenda quitada');
  } catch (e) { avisarError(e); }
}

const ADIVINAR = {
  colFecha: ['fecha', 'dia', 'día', 'fechas'],
  colTitulo: ['evento', 'actividad', 'titulo', 'título', 'nombre', 'tema', 'descripcion del evento'],
  colHoraInicio: ['hora', 'horario', 'hora inicio', 'inicio', 'desde'],
  colHoraFin: ['hora fin', 'fin', 'hasta', 'finaliza'],
  colLugar: ['lugar', 'sede', 'localidad', 'ubicacion', 'ubicación', 'direccion', 'dirección'],
  colDescripcion: ['descripcion', 'descripción', 'detalle', 'observaciones', 'notas']
};

function adivinar(encabezados, clave) {
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const candidatos = ADIVINAR[clave].map(norm);
  return encabezados.find((e) => candidatos.includes(norm(e))) || encabezados.find((e) => candidatos.some((c) => norm(e).includes(c))) || '';
}

function formularioAgenda(a, repintar) {
  const url = h('input', { type: 'url', value: a ? a.url : '', placeholder: 'https://docs.google.com/spreadsheets/d/…', required: true });
  const nombre = h('input', { type: 'text', value: a ? a.nombre : '', maxlength: 100 });
  const area = h('select', {}, opcionesSelect(estado.config.areas || [], a ? a.area : '', 'Elegí el área'));
  const color = h('input', { type: 'color', value: a ? a.color : '#66AADE', style: { width: '70px', padding: '2px' } });
  const zonaMapeo = h('div');
  const leer = h('button', { class: 'boton boton--dorado', type: 'button' }, 'Leer columnas del archivo');
  let previa = null;
  const sel = {};

  async function leerColumnas(hoja, filaEncabezado) {
    await conEspera(leer, async () => {
      try {
        previa = await llamar('agendas.vistaPrevia', { url: url.value.trim(), hoja, filaEncabezado });
        pintarMapeo(filaEncabezado || (a && a.filaEncabezado) || 1);
      } catch (e) { avisarError(e); }
    }, 'Leyendo…');
  }

  function pintarMapeo(filaEncabezado) {
    const enc = previa.encabezados;
    const elegir = (clave, texto, obligatorio) => {
      const actual = a && a[clave] && enc.includes(a[clave]) ? a[clave] : adivinar(enc, clave);
      sel[clave] = h('select', {}, opcionesSelect(enc, actual, obligatorio ? 'Elegí la columna' : 'No usar'));
      return campo(texto + (obligatorio ? ' *' : ''), sel[clave]);
    };
    const hoja = h('select', { onchange: () => leerColumnas(hoja.value, Number(fila.value) || 1) }, opcionesSelect(previa.hojas, previa.hoja));
    const fila = h('input', { type: 'number', min: 1, max: 50, value: filaEncabezado, onchange: () => leerColumnas(hoja.value, Number(fila.value) || 1) });
    sel.hoja = hoja; sel.fila = fila;
    zonaMapeo.replaceChildren(
      h('h3', { text: '¿Qué columna es cada dato?', style: { margin: '10px 0' } }),
      h('div', { class: 'fila' }, campo('Hoja', hoja), campo('Fila de los títulos', fila)),
      h('div', { class: 'fila' }, elegir('colFecha', 'Fecha', true), elegir('colTitulo', 'Título del evento', true), elegir('colLugar', 'Lugar')),
      h('div', { class: 'fila' }, elegir('colHoraInicio', 'Hora (o horario "9 a 17")'), elegir('colHoraFin', 'Hora de fin'), elegir('colDescripcion', 'Descripción')),
      h('p', { text: 'Primeras filas del archivo:', style: { fontWeight: 600, margin: '6px 0' } }),
      h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla' },
        h('thead', {}, h('tr', {}, enc.map((e) => h('th', { text: e })))),
        h('tbody', {}, previa.muestra.map((f) => h('tr', {}, f.map((c) => h('td', { text: c }))))))));
  }

  leer.addEventListener('click', () => {
    if (!/^https:\/\/(docs|drive)\.google\.com\//.test(url.value.trim())) { avisar('Pegá un enlace de Google Drive.', { error: true }); return; }
    leerColumnas(a ? a.hoja : '', a ? a.filaEncabezado : 1);
  });

  const guardar = h('button', { class: 'boton boton--primario', type: 'button' }, 'Guardar agenda');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    if (!previa) { avisar('Primero tocá «Leer columnas del archivo».', { error: true }); return; }
    if (!nombre.value.trim() || !sel.colFecha.value || !sel.colTitulo.value) { avisar('Completá el nombre y elegí las columnas de fecha y título.', { error: true }); return; }
    try {
      const r = await llamar('agendas.guardar', { agenda: {
        id: a ? a.id : undefined, url: url.value.trim(), nombre: nombre.value, area: area.value, color: color.value,
        hoja: sel.hoja.value, filaEncabezado: Number(sel.fila.value) || 1,
        colFecha: sel.colFecha.value, colTitulo: sel.colTitulo.value, colHoraInicio: sel.colHoraInicio.value,
        colHoraFin: sel.colHoraFin.value, colLugar: sel.colLugar.value, colDescripcion: sel.colDescripcion.value,
        activa: a ? a.activa : true
      } });
      const i = estado.agendas.findIndex((x) => x.id === r.id);
      if (i >= 0) estado.agendas[i] = r; else estado.agendas.push(r);
      invalidar(); repintar(); v.cerrar(); avisar('Agenda guardada');
    } catch (e) { avisarError(e); }
  }));

  const v = abrirVentana({
    titulo: a ? 'Editar agenda' : 'Agregar agenda', ancha: true,
    cuerpo: h('div', {},
      h('div', { class: 'banda-aviso' }, h('span', { text: 'Sirve una Hoja de cálculo de Google o un Excel subido a Drive. Si la agenda está en un documento de Word, primero copiá la tabla a una Hoja de cálculo de Google y pegá acá ese enlace. La cuenta del sistema tiene que tener permiso de lectura.' })),
      campo('Enlace del archivo', url, a ? 'Para reemplazar la agenda por otra (por ejemplo, el Word convertido a Sheets) pegá el enlace nuevo y volvé a leer las columnas.' : null),
      h('div', { class: 'fila' }, campo('Nombre que se ve en el calendario', nombre), campo('Área dueña de la agenda', area), campo('Color', color)),
      leer, zonaMapeo),
    pie: [h('button', { class: 'boton', onclick: () => v.cerrar() }, 'Cancelar'), guardar]
  });
  if (a) leerColumnas(a.hoja, a.filaEncabezado);
}

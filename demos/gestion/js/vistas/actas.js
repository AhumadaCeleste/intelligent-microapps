// Actas de los encuentros: biblioteca, carga del documento y mensaje de WhatsApp de la semana.
import { llamar } from '../api.js';
import {
  h, icono, enlace, avisar, avisarError, abrirVentana, conEspera, eliminarConDeshacer, copiar,
  hoyISO, fechaLarga, fechaCorta, diaCorto, lunesDe, sumarDias, enlaceWhatsApp, normalizar, campo, campoBloque
} from '../ui.js';
import { estado, esAdmin, nombreDe, reemplazar, quitar, refrescar, tareaAbierta } from '../estado.js';
import { bloqueComentarios } from './comentarios.js';
import { ESTADOS, editarTarea } from './tablero.js';

let busqueda = '';

export function mostrar(contenedor, ref) {
  dibujar(contenedor);
  if (ref) {
    const a = estado.actas.find((x) => x.id === ref);
    if (a) verActa(a); else avisar('Esa acta no existe o fue eliminada.', { error: true });
  }
}

function dibujar(contenedor) {
  const q = normalizar(busqueda);
  const actas = [...estado.actas].sort((a, b) => b.numero - a.numero).filter((a) => !q || normalizar(a.titulo + ' ' + a.resumen + ' ' + a.numero).includes(q));
  const cabecera = h('div', { class: 'vista__cabecera' },
    h('div', {}, h('h1', { text: 'Actas de los encuentros' }), h('p', { text: 'Todas las actas de las reuniones de referentes, con sus tareas y el mensaje de la semana para compartir.' })),
    h('a', { class: 'boton boton--dorado', href: estado.config.gestorEncuentrosUrl || '#', target: '_blank', rel: 'noopener noreferrer' }, icono('reloj'), 'Gestor de Encuentros'),
    esAdmin() ? h('button', { class: 'boton boton--primario', onclick: () => editarActa({}) }, icono('mas'), 'Nueva acta') : null);

  const buscador = h('div', { class: 'filtros' }, h('input', { type: 'search', placeholder: 'Buscar en las actas', value: busqueda, 'aria-label': 'Buscar en las actas', oninput: (e) => { busqueda = e.target.value; dibujar(contenedor); setTimeout(() => { const i = contenedor.querySelector('input[type=search]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); } }));

  const grilla = actas.length
    ? h('div', { class: 'actas-grilla' }, actas.map((a) => {
      const tareas = estado.tareas.filter((t) => t.actaId === a.id);
      const hechas = tareas.filter((t) => !tareaAbierta(t)).length;
      return h('article', { class: 'tarjeta acta-tarjeta' },
        h('span', { class: 'numero', text: 'N° ' + a.numero }),
        h('h3', { text: a.titulo }),
        h('span', { class: 'fecha', text: fechaLarga(a.fecha) + (a.modalidad ? ' · ' + a.modalidad : '') }),
        tareas.length ? h('span', { class: 'etiqueta', text: hechas + ' de ' + tareas.length + ' tareas completadas' }) : null,
        h('div', { class: 'acciones' },
          h('button', { class: 'boton boton--chico boton--primario', onclick: () => verActa(a) }, 'Ver acta'),
          a.linkDocumento ? enlace(a.linkDocumento, h('span', { class: 'boton boton--chico' }, icono('externo'), 'Documento')) : null));
    }))
    : h('div', { class: 'vacio-grande' }, h('h3', { text: q ? 'No hay actas que coincidan' : 'Todavía no hay actas cargadas' }),
      esAdmin() && !q ? h('button', { class: 'boton boton--primario', onclick: () => editarActa({}) }, 'Cargar la primera acta') : null);

  contenedor.replaceChildren(cabecera, buscador, grilla);
}

// ─────────────── Detalle ───────────────
function verActa(a) {
  const tareas = estado.tareas.filter((t) => t.actaId === a.id);
  const cuerpo = h('div', {},
    h('dl', { class: 'datos-lista' },
      h('dt', { text: 'Fecha' }), h('dd', { text: fechaLarga(a.fecha) }),
      a.modalidad ? [h('dt', { text: 'Modalidad' }), h('dd', { text: a.modalidad })] : null,
      h('dt', { text: 'Documento' }), h('dd', {}, a.linkDocumento ? enlace(a.linkDocumento, 'Abrir el acta completa') : 'Sin documento adjunto')),
    a.resumen ? [h('h3', { text: 'Resumen', style: { margin: '8px 0' } }), h('p', { class: 'texto-largo', text: a.resumen })] : null,
    h('h3', { text: 'Tareas de este encuentro', style: { margin: '16px 0 8px' } }),
    tareas.length
      ? h('ul', { class: 'tareas-acta' }, tareas.map((t) => h('li', {},
        h('a', { href: '#tablero/' + t.id, onclick: () => v.cerrar() }, t.titulo),
        h('span', { class: 'etiqueta', text: (ESTADOS.find((c) => c.id === t.columna) || { titulo: t.columna }).titulo }))))
      : h('p', { style: { color: 'var(--tinta-suave)' }, text: 'No hay tareas vinculadas a esta acta.' }),
    esAdmin() ? h('button', { class: 'boton boton--chico', onclick: () => editarTarea({ actaId: a.id, estadoOriginal: 'Pendiente' }, { alGuardar: () => { v.cerrar(); refrescar(); verActa(a); } }) }, icono('mas'), 'Agregar tarea de esta acta') : null,
    a.mensajeWhatsApp ? [h('h3', { text: 'Mensaje de la semana', style: { margin: '18px 0 8px' } }), h('p', { class: 'texto-largo tarjeta', style: { boxShadow: 'none' }, text: a.mensajeWhatsApp })] : null,
    bloqueComentarios('acta', a.id));

  const pie = [];
  if (esAdmin()) {
    pie.push(h('button', { class: 'boton boton--peligro izquierda', onclick: () => { v.cerrar(); borrarActa(a); } }, 'Eliminar'));
    pie.push(h('button', { class: 'boton boton-wa', onclick: () => { v.cerrar(); componerMensaje(a); } }, icono('wa'), 'Mensaje de WhatsApp'));
    pie.push(h('button', { class: 'boton boton--primario', onclick: () => { v.cerrar(); editarActa(a); } }, 'Editar'));
  } else if (a.mensajeWhatsApp) {
    pie.push(h('button', { class: 'boton', onclick: () => copiar(a.mensajeWhatsApp) }, 'Copiar mensaje'));
  }
  const v = abrirVentana({ titulo: 'Acta N° ' + a.numero + ' · ' + a.titulo, cuerpo, pie, ancha: true });
}

function borrarActa(a) {
  eliminarConDeshacer({
    mensaje: 'Acta N° ' + a.numero + ' eliminada',
    quitarLocal: () => { quitar(estado.actas, a.id); refrescar(); },
    restaurarLocal: () => { reemplazar(estado.actas, a); refrescar(); },
    ejecutar: () => llamar('acta.eliminar', { id: a.id })
  });
}

// ─────────────── Formulario (administradoras) ───────────────
function editarActa(a) {
  const nueva = !a.id;
  const siguiente = estado.actas.reduce((m, x) => Math.max(m, x.numero), 0) + 1;
  const numero = h('input', { type: 'number', min: 1, value: a.numero || siguiente });
  const fecha = h('input', { type: 'date', value: a.fecha || lunesDe(hoyISO()) });
  const titulo = h('input', { type: 'text', value: a.titulo || 'Encuentro de referentes · "Conectados para avanzar"', maxlength: 200 });
  const modalidad = h('input', { type: 'text', value: a.modalidad || 'Presencial y virtual', maxlength: 100 });
  const resumen = h('textarea', { maxlength: 20000, placeholder: 'Apertura, exposición de cada área, acuerdos generales, próximos encuentros…', style: { minHeight: '180px' } }, a.resumen || '');
  const link = h('input', { type: 'url', value: a.linkDocumento || '', placeholder: 'https://drive.google.com/…' });
  const archivo = h('input', { type: 'file', accept: '.pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword' });
  const avisarEquipo = h('input', { type: 'checkbox', checked: nueva });
  const estadoArchivo = h('small');

  archivo.addEventListener('change', async () => {
    const f = archivo.files[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) { avisar('El archivo supera los 10 MB.', { error: true }); archivo.value = ''; return; }
    estadoArchivo.textContent = 'Subiendo ' + f.name + '…';
    try {
      const base64 = await leerBase64(f);
      const r = await llamar('acta.subirArchivo', { nombre: f.name, mime: f.type || (f.name.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), base64 });
      link.value = r.url;
      estadoArchivo.textContent = 'Listo: se guardó en la carpeta Actas del sistema (solo la ve el equipo).';
    } catch (e) { estadoArchivo.textContent = ''; avisarError(e); }
  });

  const cuerpo = h('form', { onsubmit: (e) => e.preventDefault() },
    h('div', { class: 'fila' }, campo('Número', numero), campo('Fecha del encuentro', fecha), campo('Modalidad', modalidad)),
    campo('Título', titulo),
    campo('Resumen', resumen, 'Lo que querés que se pueda buscar después. El acta completa va en el documento.'),
    h('div', { class: 'fila' }, campo('Enlace al documento del acta', link), campoBloque('O subí el archivo (PDF o Word, hasta 10 MB)', archivo)),
    estadoArchivo,
    nueva ? h('label', { class: 'casilla', style: { marginTop: '12px' } }, avisarEquipo, 'Avisar al equipo que se publicó el acta') : null);

  const guardar = h('button', { class: 'boton boton--primario', type: 'button' }, nueva ? 'Publicar acta' : 'Guardar cambios');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    if (!fecha.value) { avisar('Elegí la fecha del encuentro.', { error: true }); return; }
    try {
      const r = await llamar('acta.guardar', { acta: {
        id: a.id, numero: Number(numero.value), fecha: fecha.value, titulo: titulo.value, modalidad: modalidad.value,
        resumen: resumen.value, linkDocumento: link.value.trim(), mensajeWhatsApp: a.mensajeWhatsApp || '', avisarEquipo: avisarEquipo.checked
      } });
      reemplazar(estado.actas, r);
      v.cerrar();
      avisar(nueva ? 'Acta publicada' : 'Acta guardada');
      refrescar();
      if (nueva) componerMensaje(r);
    } catch (e) { avisarError(e); }
  }));
  const v = abrirVentana({ titulo: nueva ? 'Nueva acta' : 'Editar Acta N° ' + a.numero, cuerpo, ancha: true, pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), guardar] });
}

function leerBase64(archivo) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result).split(',')[1]);
    lector.onerror = () => rechazar(new Error('No se pudo leer el archivo.'));
    lector.readAsDataURL(archivo);
  });
}

// ─────────────── Mensaje de WhatsApp ───────────────
const EMOJI_EJE = {
  'repositorio': '🔓', 'seguimiento de tramites': '🚦', 'fondos y rendiciones': '💰', 'plan dual y empresas': '🤝',
  'plataformas': '💻', 'comunicacion': '🌐', 'capacitacion': '🎓', 'agenda y eventos': '📅', 'normativa': '⚖️'
};

async function componerMensaje(a) {
  const area = h('textarea', { class: 'mensaje-wa', 'aria-label': 'Mensaje de WhatsApp' }, a.mensajeWhatsApp || 'Armando el borrador…');
  const numero = estado.config.whatsappNumero;
  const generar = h('button', { class: 'boton', type: 'button' }, 'Volver a generar');
  const guardar = h('button', { class: 'boton', type: 'button' }, 'Guardar en el acta');
  const enviar = h('button', { class: 'boton boton-wa', type: 'button', disabled: !numero }, icono('wa'), 'Enviar a mi WhatsApp');

  const armar = async () => {
    area.value = 'Armando el borrador con las tareas y la agenda…';
    try { area.value = await generarMensaje(a); } catch (e) { area.value = ''; avisarError(e); }
  };
  generar.addEventListener('click', armar);
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    try {
      const r = await llamar('acta.guardar', { acta: { ...a, mensajeWhatsApp: area.value } });
      reemplazar(estado.actas, r); Object.assign(a, r);
      avisar('Mensaje guardado en el acta');
    } catch (e) { avisarError(e); }
  }));
  enviar.addEventListener('click', () => {
    const url = enlaceWhatsApp(numero, area.value);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  });

  const v = abrirVentana({
    titulo: 'Mensaje de la semana · Acta N° ' + a.numero, ancha: true,
    cuerpo: h('div', {},
      h('p', { text: 'Se arma solo con las tareas abiertas (agrupadas por eje), los eventos de la semana, lo que se viene y el desayuno. Revisalo y ajustalo antes de enviarlo.' }),
      numero ? null : h('div', { class: 'banda-aviso' }, h('span', { text: 'Falta cargar tu número de WhatsApp en Ajustes para usar «Enviar a mi WhatsApp». Mientras tanto podés copiarlo.' })),
      area),
    pie: [generar, h('button', { class: 'boton', type: 'button', onclick: () => copiar(area.value) }, 'Copiar'), guardar, enviar]
  });
  void v;
  if (!a.mensajeWhatsApp) armar();
}

async function generarMensaje(a) {
  const lunes = lunesDe(a.fecha);
  const viernes = sumarDias(lunes, 4);
  const r = await llamar('agenda.eventos', { desde: lunes, hasta: sumarDias(lunes, 45) });
  const eventos = r.eventos;
  const url = (estado.config.urlSitio || location.origin) + '/#actas/' + a.id;

  const abiertas = estado.tareas.filter(tareaAbierta);
  const deEstaActa = abiertas.filter((t) => t.actaId === a.id);
  const base = deEstaActa.length ? deEstaActa : abiertas;
  const porEje = new Map();
  base.forEach((t) => { const k = t.eje || 'Otros temas'; if (!porEje.has(k)) porEje.set(k, []); porEje.get(k).push(t); });

  const lineas = [];
  lineas.push('🚀 LÍNEAS DE ACCIÓN · Semana del ' + fechaCorta(lunes) + ' al ' + fechaCorta(viernes));
  lineas.push('Encuentro de Referentes Equipo Demo', '');
  lineas.push('¡Gracias por el compromiso de cada área! 💪 Estos son los focos de trabajo de la semana:', '');
  let n = 0;
  porEje.forEach((tareas, eje) => {
    n++;
    lineas.push((EMOJI_EJE[normalizar(eje)] || '📌') + ' ' + n + '. ' + eje.toUpperCase());
    tareas.forEach((t) => lineas.push('* ' + (t.areas.length ? t.areas.join(' + ') + ': ' : '') + t.titulo + (t.columna === 'bloqueado' ? ' 🚧' : '')));
    lineas.push('');
  });

  const semana = eventos.filter((e) => e.fecha >= lunes && e.fecha <= sumarDias(lunes, 6) && !esReunionLunes(e));
  if (semana.length) {
    lineas.push('📅 AGENDA DE LA SEMANA');
    semana.forEach((e) => lineas.push('▫️ ' + diaCorto(e.fecha) + ' ' + fechaCorta(e.fecha) + ' · ' + e.titulo + (e.lugar ? ' · ' + e.lugar : '')));
    lineas.push('');
  }
  const viene = eventos.filter((e) => e.fecha > sumarDias(lunes, 6) && e.fecha <= sumarDias(lunes, 40) && !esReunionLunes(e));
  if (viene.length) {
    lineas.push('🗓️ Y SE VIENE');
    viene.slice(0, 10).forEach((e) => lineas.push('* ' + (e.fechaFin && e.fechaFin !== e.fecha ? fechaCorta(e.fecha).slice(0, 2) + ' y ' + fechaCorta(e.fechaFin) : fechaCorta(e.fecha)) + ' · ' + e.titulo + (e.lugar ? ', ' + e.lugar : '')));
    lineas.push('');
  }
  lineas.push('En el próximo encuentro conversaremos sobre el avance de estas líneas de trabajo.', '');
  lineas.push('📎 Acta completa: ' + url);

  const desayunoHoy = eventos.find((e) => e.fecha === a.fecha && e.desayuno.length);
  const proximoLunes = sumarDias(lunes, 7);
  const desayunoProximo = eventos.find((e) => e.fecha === proximoLunes && e.desayuno.length);
  const nombres = (ids) => ids.map(nombreDe).join(' y ');
  if (desayunoHoy) lineas.push('', 'Gracias a ' + nombres(desayunoHoy.desayuno) + ' por el desayuno que nos compartieron ☕🥰');
  if (desayunoProximo) lineas.push('El próximo lunes el desayuno lo traen ' + nombres(desayunoProximo.desayuno) + ' 🥐');
  return lineas.join('\n');
}

function esReunionLunes(e) { return e.desayuno.length > 0 || /reuni[oó]n de referentes|encuentro de referentes/i.test(e.titulo); }

// Inicio: saludo, resumen del día y tres tarjetas (Esta semana, Tablero del equipo, Datos de la Dirección).
import { llamar } from '../api.js';
import { h, icono, hoyISO, lunesDe, sumarDias, aFecha, DIAS_CORTOS, MESES, momentoLegible, fechaCorta } from '../ui.js';
import { estado, esLector, misAreas, puedoCrearEventos, tareaAbierta } from '../estado.js';
import { COLUMNAS } from './tablero.js';
import { llamadoIndicadores } from './sugerencias.js';

const DIAS_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export async function mostrar(contenedor) {
  const hoy = hoyISO();
  const d = aFecha(hoy);
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buen día' : hora < 20 ? 'Buenas tardes' : 'Buenas noches';
  const lunes = lunesDe(hoy);

  const zonaSemana = h('div', {}, h('p', { style: { color: 'var(--tinta-suave)' }, text: 'Cargando la agenda…' }));
  const resumen = h('div', { class: 'resumen' });

  contenedor.replaceChildren(
    h('section', { class: 'inicio__saludo' },
      h('div', {},
        h('div', { class: 'vista__fecha', text: DIAS_LARGOS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()] }),
        h('h1', { text: saludo + ', ' + (estado.yo.nombreCorto || estado.yo.nombre.split(' ')[0]) }),
        resumen),
      !puedoCrearEventos() ? null : h('a', { class: 'boton boton--verde', href: '#agenda/nuevo', style: { minHeight: '52px', fontSize: '1rem' } }, icono('mas'), 'Nuevo evento')),
    llamadoIndicadores({ compacto: true }),
    h('div', { class: 'inicio__grilla' },
      h('section', { class: 'tarjeta', 'aria-labelledby': 'tit-semana' },
        h('div', { class: 'tarjeta__cabecera' }, h('h2', { id: 'tit-semana', text: 'Esta semana' }), h('a', { href: '#agenda' }, 'Ver agenda')),
        zonaSemana),
      tarjetaTablero(hoy),
      tarjetaDatos()));

  // Resumen de tareas (no depende de la agenda)
  const mias = estado.tareas.filter((t) => tareaAbierta(t) && (t.responsables.includes(estado.yo.id) || t.areas.some((a) => misAreas().includes(a))));
  const vencenHoy = mias.filter((t) => t.fechaLimite === hoy).length;
  const vencidas = mias.filter((t) => t.fechaLimite && t.fechaLimite < hoy).length;

  let eventos = [];
  let fallo = false;
  try {
    const r = await llamar('agenda.eventos', { desde: lunes, hasta: sumarDias(hoy, 21) });
    eventos = r.eventos;
  } catch (e) {
    fallo = true;
    zonaSemana.replaceChildren(h('p', { style: { color: 'var(--tinta-suave)' }, text: e.message }));
  }
  const semana = eventos.filter((ev) => ev.fecha <= sumarDias(lunes, 6) && (ev.fechaFin || ev.fecha) >= lunes);
  const proxReunion = eventos.find((ev) => ev.fecha >= hoy && (ev.desayuno.length || /reuni[oó]n de referentes|encuentro de referentes/i.test(ev.titulo)));

  const chips = [h('a', { href: '#agenda' }, semana.length + (semana.length === 1 ? ' evento esta semana' : ' eventos esta semana'))];
  if (vencenHoy) chips.push(h('a', { href: '#tablero' }, vencenHoy + (vencenHoy === 1 ? ' tarea vence hoy' : ' tareas vencen hoy')));
  else if (vencidas) chips.push(h('a', { href: '#tablero' }, vencidas + (vencidas === 1 ? ' tarea vencida' : ' tareas vencidas')));
  else chips.push(h('a', { href: '#tablero' }, mias.length + (mias.length === 1 ? ' tarea abierta en tu área' : ' tareas abiertas en tu área')));
  if (proxReunion) chips.push(h('a', { class: 'destacado', href: '#agenda/' + encodeURIComponent(proxReunion.id) }, 'Reunión ' + cuando(proxReunion, hoy)));
  resumen.replaceChildren(...chips);

  if (!fallo) {
    const lista = semana.length ? semana : eventos.filter((ev) => ev.fecha >= hoy).slice(0, 5);
    zonaSemana.replaceChildren(...(lista.length
      ? [semana.length ? null : h('p', { style: { color: 'var(--tinta-suave)', margin: '0 0 4px' }, text: 'Esta semana no hay eventos. Lo próximo:' }),
        ...lista.slice(0, 5).map((ev) => filaEvento(ev, hoy)),
        lista.length > 5 ? h('a', { href: '#agenda', style: { marginTop: '6px', fontWeight: 700 } }, 'Ver ' + (lista.length - 5) + ' más') : null]
      : [h('p', { style: { color: 'var(--tinta-suave)' }, text: 'No hay eventos cargados para los próximos días.' })]).filter(Boolean));
  }
}

function cuando(ev, hoy) {
  const dia = ev.fecha === hoy ? 'hoy' : ev.fecha === sumarDias(hoy, 1) ? 'mañana' : 'el ' + DIAS_LARGOS[aFecha(ev.fecha).getDay()].toLowerCase();
  return dia + (ev.horaInicio ? ' ' + ev.horaInicio.replace(/:00$/, '') + ' h' : '');
}

function filaEvento(ev, hoy) {
  const d = aFecha(ev.fecha);
  const detalle = [ev.horaInicio ? ev.horaInicio + (ev.horaFin ? ' a ' + ev.horaFin : '') : '', ev.lugar].filter(Boolean).join(' · ');
  return h('button', { class: 'evento-fila', onclick: () => { location.hash = '#agenda/' + encodeURIComponent(ev.id); } },
    h('span', { class: 'fecha-cuadro' + (ev.fecha === hoy ? ' hoy' : '') }, h('small', { text: DIAS_CORTOS[d.getDay()].toUpperCase() }), h('b', { text: String(d.getDate()) })),
    h('span', { style: { minWidth: 0 } },
      h('span', { class: 'evento-fila__titulo', style: { display: 'block' }, text: ev.titulo }),
      h('span', { class: 'evento-fila__detalle', style: { display: 'block' }, text: detalle || ev.agendaNombre })));
}

function tarjetaTablero(hoy) {
  const conteo = Object.fromEntries(COLUMNAS.map((c) => [c.id, estado.tareas.filter((t) => t.columna === c.id).length]));
  const max = Math.max(1, ...Object.values(conteo));
  const bloqueada = estado.tareas.find((t) => t.columna === 'bloqueado');
  const vencida = estado.tareas.find((t) => tareaAbierta(t) && t.fechaLimite && t.fechaLimite < hoy);
  const alerta = bloqueada || vencida;
  return h('section', { class: 'tarjeta', 'aria-labelledby': 'tit-tablero' },
    h('div', { class: 'tarjeta__cabecera' }, h('h2', { id: 'tit-tablero', text: 'Tablero del equipo' }), h('a', { href: '#tablero' }, 'Abrir')),
    COLUMNAS.map((c) => h('div', { class: 'barra-col' },
      h('div', {}, h('span', { text: c.titulo }), h('span', { text: String(conteo[c.id]) })),
      h('div', { class: 'barra', role: 'img', 'aria-label': c.titulo + ': ' + conteo[c.id] + ' tareas' },
        h('i', { style: { width: Math.max(conteo[c.id] ? 6 : 0, Math.round(conteo[c.id] / max * 100)) + '%', '--c': 'var(--col-' + c.id + ')' } })))),
    alerta
      ? h('button', { class: 'aviso-bloqueo', onclick: () => { location.hash = '#tablero/' + alerta.id; } },
        h('small', { text: bloqueada ? 'Bloqueada · necesita ayuda de otra área' : 'Vencida el ' + fechaCorta(alerta.fechaLimite) }),
        h('b', { text: alerta.titulo }))
      : h('p', { style: { marginTop: 'auto', color: 'var(--tinta-suave)' }, text: 'No hay tareas bloqueadas ni vencidas.' }));
}

function tarjetaDatos() {
  const hace30 = new Date(Date.now() - 30 * 86400000).toISOString();
  const datos = [
    { v: estado.fuentes.length, n: 'Archivos en Constelación', f: 'Índice de Vínculos' },
    { v: new Set(estado.fuentes.map((x) => x.area).filter(Boolean)).size, n: 'Áreas que aportan datos', f: 'Índice de Vínculos' },
    { v: estado.tareas.filter((t) => !tareaAbierta(t) && t.completada >= hace30.slice(0, 10)).length, n: 'Tareas completadas en 30 días', f: 'Tablero del equipo' },
    { v: estado.actas.length, n: 'Actas de encuentros', f: 'Actas' }
  ];
  return h('section', { class: 'tarjeta', 'aria-labelledby': 'tit-datos' },
    h('div', { class: 'tarjeta__cabecera' }, h('h2', { id: 'tit-datos', text: 'Datos de la Dirección' }), h('a', { href: '#datos' }, 'Ver datos')),
    h('div', { class: 'datos-grilla' }, datos.map((d) => h('div', { class: 'dato' }, h('strong', { text: String(d.v) }), h('span', { text: d.n }), h('small', { text: d.f })))),
    h('p', { style: { fontSize: '.82rem', color: 'var(--tinta-suave)', margin: '4px 0 0' }, text: 'Los indicadores de Fondo de equipamiento, pasantías, Aulas móviles y Plan Dual se suman al conectar esos archivos.' }),
    h('div', { class: 'pie-tarjeta' }, icono('sincro'), 'Constelación actualizada ' + (estado.config.ultimaSincronizacion ? momentoLegible(estado.config.ultimaSincronizacion) : '— tocá Actualizar')));
}

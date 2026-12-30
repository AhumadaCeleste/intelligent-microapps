// Estado compartido de la página (lo que devolvió el servidor) y reglas de permisos para la interfaz.
// Las reglas acá solo deciden qué botones mostrar: el servidor vuelve a controlar todo.

export const estado = {
  yo: null,
  config: {},
  integrantes: [],
  tareas: [],
  actas: [],
  fuentes: [],
  agendas: [],
  notificaciones: [],
  solicitudes: [],
  eventosPorRango: new Map()
};

export function cargarInicio(d) {
  estado.yo = d.yo;
  estado.config = d.config || {};
  estado.integrantes = d.integrantes || [];
  estado.tareas = d.tareas || [];
  estado.actas = d.actas || [];
  estado.fuentes = d.fuentes || [];
  estado.agendas = d.agendas || [];
  estado.notificaciones = d.notificaciones || [];
  estado.solicitudes = d.solicitudes || [];
}

export const persona = (id) => estado.integrantes.find((i) => i.id === id) || null;
export const nombreDe = (id) => { const p = persona(id); return p ? p.nombreCorto || p.nombre : 'Alguien'; };
export const esAdmin = () => !!estado.yo && estado.yo.rol === 'Administrador';
export const esSoloAgenda = () => !!estado.yo && estado.yo.rol === 'Agenda';
export const esLector = () => !!estado.yo && estado.yo.rol === 'Lector';
export const misAreas = () => (estado.yo && estado.yo.areas) || [];
export const comparteArea = (areas) => [].concat(areas || []).some((a) => misAreas().includes(a));

export function puedeEditarTarea(t) {
  if (esLector()) return false;
  return esAdmin() || t.creadoPor === estado.yo.id || comparteArea(t.areas) || (t.responsables || []).includes(estado.yo.id);
}
export function puedeEliminarTarea(t) { return esAdmin() || t.creadoPor === estado.yo.id; }
export function areasQuePuedoUsar() { return esAdmin() || esSoloAgenda() || !misAreas().length ? estado.config.areas || [] : misAreas(); }
/** Crear eventos: todos menos «Solo lectura». Quien no tiene área elige cualquiera. */
export const puedoCrearEventos = () => !esLector() && areasQuePuedoUsar().length > 0;

export function reemplazar(lista, obj) {
  const i = lista.findIndex((x) => x.id === obj.id);
  if (i >= 0) lista[i] = obj; else lista.push(obj);
}
export function quitar(lista, id) {
  const i = lista.findIndex((x) => x.id === id);
  if (i >= 0) lista.splice(i, 1);
}

/** Una tarea sigue abierta mientras no esté completada ni archivada. */
export const tareaAbierta = (t) => t.columna !== 'completado' && t.columna !== 'archivado';

/** Opciones para los selectores de personas. Con «todos», suma a quienes solo usan la agenda (participantes de eventos). */
export function opcionesPersonas({ todos = false } = {}) {
  return estado.integrantes.filter((p) => p.activo !== false && (todos || p.rol !== 'Agenda'))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((p) => ({ valor: p.id, etiqueta: p.nombre, persona: p }));
}
export function opcionesAreas() { return (estado.config.areas || []).map((a) => ({ valor: a, etiqueta: a })); }

// Aviso de "algo cambió": la vista actual se vuelve a dibujar
const oyentes = new Set();
export function alRefrescar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
export function refrescar() { oyentes.forEach((fn) => fn()); }

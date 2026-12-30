// Ajustes (solo administradoras): enlaces, áreas, ejes, papelera y registro de cambios.
import { llamar } from '../api.js';
import { h, avisar, avisarError, conEspera, momentoLegible, campo } from '../ui.js';
import { estado, esAdmin, cargarInicio, refrescar } from '../estado.js';

export async function mostrar(contenedor) {
  if (!esAdmin()) { contenedor.replaceChildren(h('div', { class: 'banda-aviso' }, 'Esta sección es solo para administradoras.')); return; }
  const c = estado.config;
  const campos = {
    CONSTELACION_ABRIR_URL: h('input', { type: 'url', value: c.constelacionUrl || '' }),
    CONSTELACION_FORM_URL: h('input', { type: 'url', value: c.constelacionFormUrl || '' }),
    GESTOR_ENCUENTROS_URL: h('input', { type: 'url', value: c.gestorEncuentrosUrl || '' }),
    URL_SITIO: h('input', { type: 'url', value: c.urlSitio || '' }),
    WHATSAPP_NUMERO: h('input', { type: 'tel', value: c.whatsappNumero || '', placeholder: '5493510000000' }),
    CONSTELACION_ID: h('input', { type: 'text', value: c.constelacionId || '' }),
    CONSTELACION_HOJA: h('input', { type: 'text', value: c.constelacionHoja || 'Vinculos' }),
    AREAS: h('textarea', {}, (c.areas || []).join('\n')),
    EJES: h('textarea', {}, (c.ejes || []).join('\n'))
  };
  const guardar = h('button', { class: 'boton boton--primario', type: 'button' }, 'Guardar ajustes');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    const cambios = {};
    Object.entries(campos).forEach(([k, el]) => {
      cambios[k] = (k === 'AREAS' || k === 'EJES') ? el.value.split('\n').map((x) => x.trim()).filter(Boolean).join(', ') : el.value.trim();
    });
    if (cambios.AREAS.includes(',,')) { avisar('Revisá la lista de áreas.', { error: true }); return; }
    try {
      await llamar('config.guardar', { config: cambios });
      cargarInicio(await llamar('inicio'));
      avisar('Ajustes guardados');
      refrescar();
    } catch (e) { avisarError(e); }
  }));

  const papelera = h('div', {}, h('p', { text: 'Cargando…' }));
  const registro = h('div', {}, h('p', { text: 'Cargando…' }));

  contenedor.replaceChildren(
    h('div', { class: 'vista__cabecera' }, h('div', {}, h('h1', { text: 'Ajustes' }), h('p', { text: 'Solo lo ven las administradoras. Los cambios valen para todo el equipo.' }))),
    h('div', { class: 'ajustes' },
      h('section', { class: 'tarjeta' }, h('h2', { text: 'Enlaces y WhatsApp' }),
        campo('Enlace para abrir Constelación', campos.CONSTELACION_ABRIR_URL, 'La página principal del sistema Constelaciones. Si pegás el enlace de la planilla, el botón abre igual la página de Constelaciones.'),
        campo('Formulario de carga de Constelación', campos.CONSTELACION_FORM_URL),
        campo('Gestor de Encuentros (reloj de la reunión)', campos.GESTOR_ENCUENTROS_URL),
        campo('Dirección de este sitio', campos.URL_SITIO, 'Se usa en los enlaces de los correos y del mensaje de WhatsApp.'),
        campo('Número de WhatsApp que recibe el mensaje de la semana', campos.WHATSAPP_NUMERO, 'Con 549 adelante, sin 0 ni 15.'),
        h('h3', { text: 'Constelación', style: { margin: '18px 0 10px' } }),
        campo('Identificador de la planilla', campos.CONSTELACION_ID, 'La parte del enlace entre /d/ y /edit.'),
        campo('Nombre de la hoja', campos.CONSTELACION_HOJA)),
      h('section', { class: 'tarjeta' }, h('h2', { text: 'Áreas y ejes' }),
        campo('Áreas (una por renglón)', campos.AREAS, 'Si cambiás el nombre de un área, revisá después las fichas del equipo.'),
        campo('Ejes de trabajo para las tareas (uno por renglón)', campos.EJES, 'Ordenan el mensaje de WhatsApp de la semana.'),
        guardar),
      h('section', { class: 'tarjeta' }, h('h2', { text: 'Papelera' }), h('p', { style: { color: 'var(--tinta-suave)' }, text: 'Lo eliminado no se borra de verdad: se puede restaurar desde acá.' }), papelera),
      h('section', { class: 'tarjeta' }, h('h2', { text: 'Registro de cambios' }), h('p', { style: { color: 'var(--tinta-suave)' }, text: 'Quién hizo qué y cuándo (últimos 300 movimientos).' }), registro)));

  cargarPapelera(papelera);
  try {
    const r = await llamar('auditoria.listar');
    registro.replaceChildren(r.length
      ? h('div', { class: 'tabla-contenedor', style: { maxHeight: '420px', overflow: 'auto' } }, h('table', { class: 'tabla' },
        h('thead', {}, h('tr', {}, ['Cuándo', 'Quién', 'Qué', 'Detalle'].map((t) => h('th', { text: t })))),
        h('tbody', {}, r.map((a) => h('tr', {}, h('td', { text: momentoLegible(a.fecha) }), h('td', { text: a.email.split('@')[0] }), h('td', { text: a.accion + ' · ' + a.tabla }), h('td', { text: a.detalle }))))))
      : h('p', { text: 'Sin movimientos todavía.' }));
  } catch (e) { registro.replaceChildren(h('p', { text: e.message })); }
}

async function cargarPapelera(zona) {
  try {
    const r = await llamar('papelera.listar');
    if (!r.length) { zona.replaceChildren(h('p', { text: 'La papelera está vacía.' })); return; }
    zona.replaceChildren(h('div', { class: 'tabla-contenedor', style: { maxHeight: '420px', overflow: 'auto' } }, h('table', { class: 'tabla' },
      h('thead', {}, h('tr', {}, ['Qué', 'Tipo', 'Eliminado', ''].map((t) => h('th', { text: t })))),
      h('tbody', {}, r.map((x) => {
        const b = h('button', { class: 'boton boton--chico' }, 'Restaurar');
        b.addEventListener('click', () => conEspera(b, async () => {
          try {
            await llamar('papelera.restaurar', { tabla: x.tabla, id: x.id });
            cargarInicio(await llamar('inicio'));
            estado.eventosPorRango.clear();
            avisar('Restaurado');
            cargarPapelera(zona);
          } catch (e) { avisarError(e); }
        }));
        return h('tr', {}, h('td', { text: x.titulo || x.id }), h('td', { text: x.tabla }), h('td', { text: momentoLegible(x.eliminado) }), h('td', {}, b));
      })))));
  } catch (e) { zona.replaceChildren(h('p', { text: e.message })); }
}

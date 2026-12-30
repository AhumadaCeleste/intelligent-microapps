// Equipo: integrantes, áreas, contacto y (para administradoras) altas, bajas y pedidos de ingreso.
import { llamar } from '../api.js';
import { h, icono, avatar, avisar, avisarError, abrirVentana, conEspera, confirmar, enlaceWhatsApp, enlace, normalizar, momentoLegible, selectorMultiple, campo, campoBloque, opcionesSelect } from '../ui.js';
import { estado, esAdmin, reemplazar, refrescar, opcionesAreas } from '../estado.js';

let texto = '';
let porArea = false;
let verBajas = false;

export function mostrar(contenedor, ref) {
  dibujar(contenedor);
  if (ref) {
    const p = estado.integrantes.find((x) => x.id === ref);
    if (p && esAdmin()) editarIntegrante(p);
    else if (p) setTimeout(() => { const el = document.getElementById('persona-' + p.id); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 50);
  }
}

function dibujar(contenedor) {
  const cabecera = h('div', { class: 'vista__cabecera' },
    h('div', {}, h('h1', { text: 'Equipo' }), h('p', { text: 'Referentes de cada área. Tocá el botón de WhatsApp para escribirle directo a alguien.' })),
    esAdmin() ? h('button', { class: 'boton boton--primario', onclick: () => editarIntegrante({}) }, icono('mas'), 'Agregar integrante') : null);

  const bajas = estado.integrantes.filter((p) => !p.activo).length;
  const barra = h('div', { class: 'filtros' },
    h('input', { type: 'search', placeholder: 'Buscar persona o área', value: texto, 'aria-label': 'Buscar persona o área', oninput: (e) => { texto = e.target.value; dibujarGrilla(); } }),
    h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Agrupar' },
      h('button', { 'aria-pressed': String(!porArea), onclick: () => { porArea = false; dibujar(contenedor); } }, 'Personas'),
      h('button', { 'aria-pressed': String(porArea), onclick: () => { porArea = true; dibujar(contenedor); } }, 'Por área')),
    esAdmin() && bajas ? h('label', { class: 'casilla', style: { margin: 0 } }, h('input', { type: 'checkbox', checked: verBajas, onchange: (e) => { verBajas = e.target.checked; dibujar(contenedor); } }), 'Mostrar dados de baja (' + bajas + ')') : null);

  const solicitudes = esAdmin() && estado.solicitudes.length ? bloqueSolicitudes() : null;
  const zona = h('div');
  contenedor.replaceChildren(...[cabecera, solicitudes, barra, zona].filter(Boolean));
  dibujarGrilla();

  function dibujarGrilla() {
    const q2 = normalizar(texto);
    const lista = estado.integrantes
      .filter((p) => p.activo || (verBajas && esAdmin()))
      .filter((p) => !q2 || normalizar(p.nombre + ' ' + p.nombreCorto + ' ' + p.areas.join(' ')).includes(q2))
      .sort((a, b) => (b.activo - a.activo) || a.nombre.localeCompare(b.nombre, 'es'));
    if (!porArea) { zona.replaceChildren(h('div', { class: 'equipo-grilla' }, lista.map(tarjeta))); return; }
    const areas = [...(estado.config.areas || []), 'Sin área asignada'];
    zona.replaceChildren(...areas.map((a) => {
      const miembros = lista.filter((p) => a === 'Sin área asignada' ? !p.areas.length : p.areas.includes(a));
      if (!miembros.length) return null;
      return h('section', { style: { marginBottom: '22px' } }, h('h2', { text: a, style: { marginBottom: '10px' } }), h('div', { class: 'equipo-grilla' }, miembros.map(tarjeta)));
    }).filter(Boolean));
  }
}

function tarjeta(p) {
  const wa = enlaceWhatsApp(p.telefono, 'Hola ' + p.nombreCorto + ' 👋');
  return h('article', { class: 'tarjeta persona' + (p.activo ? '' : ' inactiva'), id: 'persona-' + p.id, tabindex: -1 },
    h('header', {}, avatar(p, true), h('div', {},
      h('h3', { text: p.nombre }),
      h('span', { style: { color: 'var(--tinta-suave)' }, text: p.nombreCorto }),
      p.rol === 'Administrador' ? [' ', h('span', { class: 'etiqueta etiqueta--admin', text: 'Administra' })] : null,
      p.rol === 'Lector' ? [' ', h('span', { class: 'etiqueta', text: 'Solo lectura' })] : null,
      p.rol === 'Agenda' ? [' ', h('span', { class: 'etiqueta', text: 'Solo agenda' })] : null,
      p.activo ? null : [' ', h('span', { class: 'etiqueta etiqueta--alerta', text: 'De baja' })])),
    h('div', { class: 'areas' }, p.areas.length ? p.areas.map((a) => h('span', { class: 'etiqueta', text: a })) : h('span', { class: 'etiqueta etiqueta--alerta', text: 'Sin área' })),
    esAdmin() ? h('small', { text: (p.emails && p.emails.length ? p.emails.join(', ') : 'Sin correo: todavía no puede ingresar') + (p.avisos ? '' : ' · avisos por correo desactivados') }) : null,
    h('div', { class: 'acciones' },
      wa ? enlace(wa, h('span', { class: 'boton boton--chico boton-wa' }, icono('wa'), 'WhatsApp')) : h('span', { class: 'etiqueta', text: 'Sin teléfono' }),
      esAdmin() ? h('button', { class: 'boton boton--chico', onclick: () => editarIntegrante(p) }, 'Editar') : null));
}

function bloqueSolicitudes() {
  return h('section', { class: 'tarjeta', style: { marginBottom: '20px', borderColor: 'var(--dorado)' } },
    h('h2', { text: 'Pedidos de ingreso', style: { marginBottom: '6px' } }),
    h('p', { style: { color: 'var(--tinta-suave)' }, text: 'Cuentas que intentaron entrar o que cargaron vínculos en Constelación y todavía no están en el equipo.' }),
    estado.solicitudes.map((s) => {
      const asociar = h('select', { 'aria-label': 'Asociar a integrante' }, opcionesSelect(estado.integrantes.filter((p) => p.activo !== false).map((p) => ({ valor: p.id, etiqueta: p.nombre })), '', 'Es cuenta de…'));
      const rolNuevo = h('select', { 'aria-label': 'Rol si es una persona nueva' }, opcionesSelect([
        { valor: 'Agenda', etiqueta: 'Nueva: solo agenda' }, { valor: 'Referente', etiqueta: 'Nueva: referente (ve todo)' }, { valor: 'Lector', etiqueta: 'Nueva: solo lectura' }], 'Agenda'));
      asociar.addEventListener('change', () => { rolNuevo.disabled = !!asociar.value; });
      const resolver = async (habilitar, boton) => conEspera(boton, async () => {
        try {
          await llamar('solicitud.resolver', { email: s.email, habilitar, integranteId: asociar.value || undefined, nombre: s.email.split('@')[0], rol: rolNuevo.value });
          await recargar();
          avisar(habilitar ? 'Cuenta habilitada' : 'Pedido rechazado');
        } catch (e) { avisarError(e); }
      });
      const habilitar = h('button', { class: 'boton boton--chico boton--verde' }, 'Habilitar');
      const rechazar = h('button', { class: 'boton boton--chico' }, 'Rechazar');
      habilitar.addEventListener('click', () => resolver(true, habilitar));
      rechazar.addEventListener('click', () => resolver(false, rechazar));
      return h('div', { class: 'solicitud' },
        h('strong', { text: s.email }), h('small', { text: 'desde ' + momentoLegible(s.primera) }),
        asociar, rolNuevo, habilitar, rechazar);
    }),
    h('p', { style: { color: 'var(--tinta-suave)', fontSize: '.85rem', marginTop: '8px' }, text: 'Si elegís una persona, el correo se suma a su ficha y tiene su mismo acceso. Si no, se crea un integrante nuevo con el rol que elijas (por defecto, solo agenda).' }));
}

async function recargar() {
  const { cargarInicio } = await import('../estado.js');
  cargarInicio(await llamar('inicio'));
  refrescar();
}

function editarIntegrante(p) {
  const nuevo = !p.id;
  const nombre = h('input', { type: 'text', value: p.nombre || '', maxlength: 120, required: true });
  const corto = h('input', { type: 'text', value: p.nombreCorto || '', maxlength: 40, placeholder: 'Cómo lo llama el equipo (Lau, Sofi…)' });
  const emails = h('textarea', { rows: 2, placeholder: 'Uno o más correos de Google, separados por coma', style: { minHeight: '60px' } }, (p.emails || []).join(', '));
  const telefono = h('input', { type: 'tel', value: p.telefono || '', placeholder: '5493511234567', maxlength: 20 });
  const rol = h('select', {}, opcionesSelect([
    { valor: 'Referente', etiqueta: 'Referente: ve todo y edita lo de su área' },
    { valor: 'Administrador', etiqueta: 'Administradora: además configura el sistema' },
    { valor: 'Lector', etiqueta: 'Solo lectura' },
    { valor: 'Agenda', etiqueta: 'Solo agenda: ve el calendario y carga eventos de su área' }
  ], p.rol || 'Referente'));
  const avisos = h('input', { type: 'checkbox', checked: p.avisos !== false });
  const areas = selectorMultiple({ opciones: opcionesAreas(), elegidos: p.areas || [], placeholder: 'Áreas en las que trabaja', etiqueta: 'Áreas' });

  const cuerpo = h('form', { onsubmit: (e) => e.preventDefault() },
    h('div', { class: 'fila' }, campo('Nombre y apellido', nombre), campo('Nombre corto', corto)),
    campoBloque('Áreas', areas.elemento, 'Define qué eventos y tareas puede editar. Sin área, puede cargar eventos de cualquier área.'),
    campo('Correos habilitados para ingresar', emails, 'Con estos correos de Google la persona entra al sistema.'),
    h('div', { class: 'fila' }, campo('WhatsApp (con 549 y sin 0 ni 15)', telefono, 'Ejemplo: 5493510000000'), campo('Rol', rol)),
    h('label', { class: 'casilla' }, avisos, 'Recibe avisos por correo (tareas, menciones, eventos y resumen diario)'));

  const guardar = h('button', { class: 'boton boton--primario', type: 'button' }, nuevo ? 'Agregar' : 'Guardar');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    if (!nombre.value.trim()) { avisar('Escribí el nombre.', { error: true }); return; }
    let tel = telefono.value.replace(/\D/g, '');
    if (tel && tel.length === 10) tel = '549' + tel; // número local de 10 dígitos
    try {
      const r = await llamar('integrante.guardar', { integrante: {
        id: p.id, nombre: nombre.value, nombreCorto: corto.value, areas: areas.valores(),
        emails: emails.value.split(/[,;\s]+/).filter(Boolean), telefono: tel, rol: rol.value, avisos: avisos.checked, activo: p.activo !== false
      } });
      reemplazar(estado.integrantes, r);
      if (r.id === estado.yo.id) Object.assign(estado.yo, r);
      v.cerrar(); avisar(nuevo ? 'Integrante agregado' : 'Cambios guardados'); refrescar();
    } catch (e) { avisarError(e); }
  }));

  const pie = [];
  if (!nuevo && p.id !== estado.yo.id) {
    pie.push(h('button', {
      class: 'boton ' + (p.activo ? 'boton--peligro' : '') + ' izquierda', type: 'button',
      onclick: async () => {
        if (p.activo) {
          if (!(await confirmar('¿Dar de baja a ' + p.nombre + '? No va a poder ingresar más. Sus tareas y comentarios se conservan.', { textoSi: 'Dar de baja', peligro: true }))) return;
          try { await llamar('integrante.baja', { id: p.id }); const x = estado.integrantes.find((i) => i.id === p.id); if (x) x.activo = false; v.cerrar(); avisar(p.nombre + ' quedó dado de baja y ya no aparece en el equipo'); refrescar(); } catch (e) { avisarError(e); }
        } else {
          try { const r = await llamar('integrante.guardar', { integrante: { ...p, activo: true } }); reemplazar(estado.integrantes, r); v.cerrar(); avisar('Integrante reactivado'); refrescar(); } catch (e) { avisarError(e); }
        }
      }
    }, p.activo ? 'Dar de baja' : 'Reactivar'));
  }
  pie.push(h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), guardar);
  const v = abrirVentana({ titulo: nuevo ? 'Agregar integrante' : p.nombre, cuerpo, pie, ancha: true });
}

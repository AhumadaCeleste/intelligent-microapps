// Constelación: el índice de vínculos del equipo, ordenado por tema, con el control de acceso de cada archivo.
import { llamar } from '../api.js';
import { h, icono, enlace, avisar, avisarError, abrirVentana, conEspera, confirmar, normalizar, fechaCorta, momentoLegible, campo, opcionesSelect } from '../ui.js';
import { estado, esAdmin, reemplazar, refrescar } from '../estado.js';

const filtros = { texto: '', area: '', salud: '', soloNuevos: false, vista: 'temas' };

const MODOS = [
  { valor: 'link', etiqueta: 'Solo enlace' },
  { valor: 'indicadores', etiqueta: 'Solo indicadores (números y gráficos)' },
  { valor: 'detalle', etiqueta: 'Detalle (filas, con columnas aprobadas)' }
];

const textoSalud = (f) => f.salud === 'ok' ? 'El sistema puede abrirlo' : f.salud === 'sin_acceso' ? 'Sin acceso: hay que compartirlo como lector con la cuenta del sistema' : 'Sin revisar todavía';
const temaDe = (f) => f.tema || f.programa || f.area || 'Sin tema';

export function mostrar(contenedor) {
  const fuentes = estado.fuentes;
  const unicos = (campo) => [...new Set(fuentes.map((f) => f[campo]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const aplicarFiltros = () => {
    const q = normalizar(filtros.texto);
    return fuentes.filter((f) =>
      (!q || normalizar([f.nombre, f.descripcion, f.area, f.programa, f.categoria, f.tema].join(' ')).includes(q)) &&
      (!filtros.area || f.area === filtros.area) &&
      (!filtros.salud || f.salud === filtros.salud) &&
      (!filtros.soloNuevos || f.estado === 'Nuevo'))
      .sort((a, b) => String(b.fechaAlta).localeCompare(String(a.fechaAlta)));
  };

  const nuevos = fuentes.filter((f) => f.estado === 'Nuevo').length;
  const sinAcceso = fuentes.filter((f) => f.salud === 'sin_acceso');
  const temasTotales = new Set(fuentes.map(temaDe)).size;
  const repintar = () => mostrar(contenedor);

  const cabecera = h('div', { class: 'vista__cabecera' },
    h('div', {}, h('h1', { text: 'Constelación' }), h('p', { text: 'Los archivos de todas las áreas, ordenados por tema. Para sumar uno, cargalo en Constelación y después tocá «Actualizar».' })),
    h('a', { class: 'boton', href: estado.config.constelacionUrl || '#', target: '_blank', rel: 'noopener noreferrer' }, icono('externo'), 'Abrir Constelación'),
    h('a', { class: 'boton boton--verde', href: estado.config.constelacionFormUrl || '#', target: '_blank', rel: 'noopener noreferrer' }, icono('mas'), 'Cargar un vínculo'));

  const cifras = h('div', { class: 'resumen-cifras' },
    cifra(fuentes.length, 'archivos'),
    cifra(temasTotales, 'temas'),
    cifra(unicos('area').length, 'áreas que aportan'),
    esAdmin() ? cifra(nuevos, 'nuevos sin configurar', nuevos ? 'nuevo' : '') : null,
    cifra(sinAcceso.length, 'sin acceso para el sistema', sinAcceso.length ? 'alerta' : ''));

  const lectura = estado.config.ultimaSincronizacion
    ? h('p', { class: 'nota-lectura' }, icono('sincro'), 'Última lectura: ' + momentoLegible(estado.config.ultimaSincronizacion) + '. «Actualizar» vuelve a leer el índice de Constelación, revisa el acceso a cada archivo y te avisa qué cambió.')
    : h('div', { class: 'banda-aviso' }, h('span', { text: 'Todavía no se leyó la Constelación. Tocá «Actualizar» en la barra superior.' }));

  const cambios = bloqueUltimosCambios();
  const accesos = sinAcceso.length ? bloqueAccesos(sinAcceso, repintar) : null;

  const barra = h('div', { class: 'filtros' },
    h('input', { type: 'search', placeholder: 'Buscar por nombre, tema, área o descripción', value: filtros.texto, 'aria-label': 'Buscar archivos', oninput: (e) => { filtros.texto = e.target.value; pintarZona(); } }),
    h('select', { 'aria-label': 'Área', onchange: (e) => { filtros.area = e.target.value; pintarZona(); } }, opcionesSelect(unicos('area'), filtros.area, 'Todas las áreas')),
    h('select', { 'aria-label': 'Acceso', onchange: (e) => { filtros.salud = e.target.value; pintarZona(); } }, opcionesSelect([{ valor: 'ok', etiqueta: 'Accesibles' }, { valor: 'sin_acceso', etiqueta: 'Sin acceso' }], filtros.salud, 'Cualquier acceso')),
    esAdmin() ? h('label', { class: 'casilla', style: { margin: 0 } }, h('input', { type: 'checkbox', checked: filtros.soloNuevos, onchange: (e) => { filtros.soloNuevos = e.target.checked; pintarZona(); } }), 'Solo nuevos') : null,
    h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Ver como' },
      h('button', { 'aria-pressed': String(filtros.vista === 'temas'), onclick: () => { filtros.vista = 'temas'; repintar(); } }, 'Por tema'),
      h('button', { 'aria-pressed': String(filtros.vista === 'lista'), onclick: () => { filtros.vista = 'lista'; repintar(); } }, 'Lista')));

  const zona = h('div');
  contenedor.replaceChildren(...[cabecera, lectura, cambios, cifras, accesos, barra, zona].filter(Boolean));
  pintarZona();

  function pintarZona() {
    const filas = aplicarFiltros();
    if (!filas.length) {
      zona.replaceChildren(h('div', { class: 'vacio-grande' }, h('h3', { text: fuentes.length ? 'Ningún archivo coincide con el filtro' : 'La Constelación está vacía' }), fuentes.length ? null : h('p', { text: 'Tocá «Actualizar» para leerla.' })));
      return;
    }
    zona.replaceChildren(filtros.vista === 'lista' ? tabla(filas, repintar) : grillaTemas(filas, repintar));
  }
}

// ─────────────── Por tema ───────────────
function grillaTemas(filas, repintar) {
  const porTema = new Map();
  filas.forEach((f) => { const t = temaDe(f); if (!porTema.has(t)) porTema.set(t, []); porTema.get(t).push(f); });
  const temas = [...porTema.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'es'));
  return h('div', { class: 'temas-grilla' }, temas.map(([tema, lista]) => {
    const sin = lista.filter((f) => f.salud === 'sin_acceso').length;
    return h('section', { class: 'tarjeta tema' },
      h('header', {},
        h('h3', { text: tema }),
        h('span', { class: 'tema__cuenta', text: lista.length + (lista.length === 1 ? ' archivo' : ' archivos') }),
        sin ? h('span', { class: 'etiqueta etiqueta--alerta', text: sin + ' sin acceso' }) : null),
      h('ul', {}, lista.map((f) => h('li', { class: f.salud === 'sin_acceso' ? 'sin-acceso' : '' },
        h('span', { class: 'salud salud--' + (f.salud || 'desconocido'), title: textoSalud(f), 'aria-label': textoSalud(f), role: 'img' }),
        h('div', { class: 'tema__archivo' },
          enlace(f.url, f.nombre || '(sin nombre)'),
          h('small', {}, [f.tipo, f.area].filter(Boolean).join(' · '),
            f.estado === 'Nuevo' && esAdmin() ? [' ', h('span', { class: 'etiqueta etiqueta--nuevo', text: 'Nuevo' })] : null,
            f.mapeado ? [' ', h('span', { class: 'etiqueta etiqueta--excel', title: 'Sus datos se cruzan en Datos de la Dirección', text: f.esPadron ? 'Padrón de escuelas' : 'Alimenta datos' })] : null),
          f.mapeado && f.filas ? h('small', { class: 'tema__indicador', text: f.filas + ' filas · ' + f.emparejadas + ' con escuela identificada' }) : null),
        esAdmin() ? h('button', { class: 'boton boton--chico boton--icono', title: 'Configurar', 'aria-label': 'Configurar ' + (f.nombre || 'archivo'), onclick: () => configurar(f, repintar) }, icono('ajustes')) : null))));
  }));
}

// ─────────────── Lista ───────────────
function tabla(filas, repintar) {
  const encabezados = ['', 'Archivo', 'Tema', 'Área', 'Tipo', 'Cargado por', 'Alta'];
  if (esAdmin()) encabezados.push('');
  return h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla' },
    h('thead', {}, h('tr', {}, encabezados.map((t) => h('th', { text: t })))),
    h('tbody', {}, filas.map((f) => h('tr', {},
      h('td', {}, h('span', { class: 'salud salud--' + (f.salud || 'desconocido'), title: textoSalud(f) })),
      h('td', { class: 'nombre' }, enlace(f.url, f.nombre || '(sin nombre)'), f.estado === 'Nuevo' && esAdmin() ? [' ', h('span', { class: 'etiqueta etiqueta--nuevo', text: 'Nuevo' })] : null, f.descripcion ? h('small', { text: f.descripcion }) : null),
      h('td', { text: temaDe(f) }),
      h('td', { text: f.area }),
      h('td', {}, h('span', { class: 'etiqueta' + (f.tipo === 'Excel' ? ' etiqueta--excel' : ''), text: f.tipo || '—' })),
      h('td', { text: cargador(f.cargadoPor) }),
      h('td', { text: f.fechaAlta ? fechaCorta(String(f.fechaAlta).slice(0, 10)) || String(f.fechaAlta).slice(0, 10) : '—' }),
      esAdmin() ? h('td', {}, h('button', { class: 'boton boton--chico', onclick: () => configurar(f, repintar) }, 'Configurar')) : null)))));
}

// ─────────────── Revisión de accesos ───────────────
function bloqueAccesos(lista, repintar) {
  const porPersona = new Map();
  lista.forEach((f) => { const k = cargador(f.cargadoPor); if (!porPersona.has(k)) porPersona.set(k, []); porPersona.get(k).push(f); });
  return h('section', { class: 'tarjeta revision-accesos' },
    h('header', {},
      h('h2', { text: lista.length === 1 ? '1 archivo que el sistema no puede abrir' : lista.length + ' archivos que el sistema no puede abrir' }),
      h('button', { class: 'boton boton--chico', onclick: () => { filtros.salud = 'sin_acceso'; repintar(); } }, 'Ver solo estos')),
    h('p', { text: 'Cada responsable tiene que compartir su archivo como lector con la cuenta del sistema. Mientras tanto se ve el enlace, pero no se pueden leer sus datos.' }),
    h('ul', {}, [...porPersona.entries()].map(([quien, archivos]) => h('li', {},
      h('strong', { text: quien }), ': ',
      archivos.map((f, i) => [i ? ', ' : '', enlace(f.url, f.nombre || '(sin nombre)')])))));
}

function bloqueUltimosCambios() {
  const c = estado.ultimosCambios;
  if (!c) return null;
  const n = (k) => (c[k] || []).length;
  const total = n('nuevos') + n('modificados') + n('quitados') + n('sinAcceso');
  if (!total) return h('p', { class: 'nota-lectura nota-lectura--ok' }, 'En la última lectura no hubo cambios.');
  const partes = [];
  if (n('nuevos')) partes.push(n('nuevos') + ' nuevo(s): ' + c.nuevos.map((x) => x.nombre).join(', '));
  if (n('modificados')) partes.push(n('modificados') + ' modificado(s): ' + c.modificados.map((x) => x.nombre).join(', '));
  if (n('quitados')) partes.push(n('quitados') + ' quitado(s): ' + c.quitados.map((x) => x.nombre).join(', '));
  if (n('sinAcceso')) partes.push(n('sinAcceso') + ' perdieron el acceso: ' + c.sinAcceso.map((x) => x.nombre).join(', '));
  return h('div', { class: 'banda-aviso' }, h('span', {}, h('strong', { text: 'Cambios en la última lectura. ' }), partes.join(' · ')));
}

function cifra(n, texto, variante = '') {
  return h('div', { class: 'cifra' + (variante ? ' cifra--' + variante : '') }, h('strong', { text: String(n) }), h('span', { text: texto }));
}

function cargador(email) {
  if (!email) return 'Sin responsable';
  const p = estado.integrantes.find((i) => (i.emails || []).includes(email));
  return p ? p.nombreCorto : email.split('@')[0];
}

function configurar(f, repintar) {
  const modo = h('select', {}, opcionesSelect(MODOS, f.modo || 'link'));
  const tema = h('input', { type: 'text', value: f.tema || '', list: 'temas-sugeridos', maxlength: 80 });
  const temas = h('datalist', { id: 'temas-sugeridos' }, [...new Set(estado.fuentes.map((x) => x.tema).filter(Boolean))].map((t) => h('option', { value: t })));
  const guardar = h('button', { class: 'boton boton--primario', type: 'button' }, 'Guardar');
  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    try {
      const r = await llamar('fuente.configurar', { id: f.id, modo: modo.value, tema: tema.value });
      reemplazar(estado.fuentes, r);
      v.cerrar();
      avisar('Archivo configurado');
      refrescar();
      repintar();
    } catch (e) { avisarError(e); }
  }));
  const v = abrirVentana({
    titulo: f.nombre,
    cuerpo: h('div', {},
      h('dl', { class: 'datos-lista' },
        h('dt', { text: 'Área' }), h('dd', { text: f.area || '—' }),
        h('dt', { text: 'Tipo' }), h('dd', { text: f.tipo || '—' }),
        h('dt', { text: 'Cargado por' }), h('dd', { text: f.cargadoPor || '—' }),
        h('dt', { text: 'Acceso' }), h('dd', { text: textoSalud(f) }),
        f.modificado ? [h('dt', { text: 'Última edición' }), h('dd', { text: momentoLegible(f.modificado) })] : null),
      campo('Tema', tema, 'Agrupa el archivo en Constelación y en Datos (Fondo, Matrícula, Pasantías, AM…).'),
      campo('Cómo se usa en el sistema', modo, '«Indicadores» y «Detalle» habilitan que sus datos se lean para los tableros y los cruces.'),
      temas,
      esPlanilla(f) ? h('div', { class: 'banda-aviso' }, h('span', {},
        h('strong', { text: f.mapeado ? 'Este archivo ya alimenta la base de datos. ' : 'Para cruzar sus datos por escuela, ' }),
        f.mapeado ? 'Podés cambiar qué columnas se leen.' : 'indicá dónde está el CUE o el nombre de la escuela y qué columnas se pueden mostrar.'),
        h('button', { class: 'boton boton--chico', type: 'button', onclick: () => { v.cerrar(); configurarDatos(f, repintar); } }, f.mapeado ? 'Cambiar columnas' : 'Elegir columnas')) : null),
    pie: [h('button', { class: 'boton', onclick: () => v.cerrar() }, 'Cancelar'), guardar]
  });
}

const esPlanilla = (f) => /Planilla|Excel|CSV/.test(f.tipo || '') && f.salud !== 'sin_acceso';

const DATOS_COMUNES = ['Región', 'Localidad', 'Departamento', 'Matrícula', 'Secciones', 'Especialidad', 'Modalidad', 'Turno', 'Supervisor/a', 'Estado de la tarjeta Fondo', 'Monto Fondo', 'Fecha de visita', 'Estado'];

/** Ventana para decidir cómo se lee un archivo: hoja, columna de la escuela y columnas visibles. */
async function configurarDatos(f, repintar) {
  const cuerpo = h('div', { class: 'mapeo' }, h('p', { text: 'Abriendo el archivo…' }));
  const guardar = h('button', { class: 'boton boton--primario', type: 'button', disabled: true }, 'Guardar y leer datos');
  const v = abrirVentana({ titulo: 'Datos de «' + (f.nombre || 'archivo') + '»', cuerpo, pie: [h('button', { class: 'boton', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), guardar], ancha: true });
  let estadoMapeo = null;

  async function cargar(hoja, filaEncabezado) {
    cuerpo.replaceChildren(h('p', { text: 'Leyendo la hoja…' }));
    try {
      const p = await llamar('fuente.vistaPrevia', { id: f.id, hoja, filaEncabezado });
      const actual = p.actual && (p.actual.colCue >= 0 || p.actual.colNombre >= 0) && (!hoja || hoja === p.actual.hoja) ? p.actual : null;
      const previas = new Map((actual ? actual.columnas : []).map((c) => [c.c, c]));
      estadoMapeo = {
        hoja: p.hoja, filaEncabezado: p.filaEncabezado, esPadron: actual ? actual.esPadron : /escuelas|padr[oó]n/i.test(f.nombre || ''),
        colCue: actual ? actual.colCue : p.sugerencia.colCue, colNombre: actual ? actual.colNombre : p.sugerencia.colNombre,
        columnas: p.encabezados.map((n, i) => ({
          c: i, n, sensible: p.sugerencia.sensibles.includes(i),
          mostrar: actual ? previas.has(i) : !p.sugerencia.sensibles.includes(i) && i !== p.sugerencia.colCue,
          e: (previas.get(i) || {}).e || sugerirDato(n)
        }))
      };
      dibujar(p);
      guardar.disabled = false;
    } catch (e) {
      cuerpo.replaceChildren(h('div', { class: 'banda-aviso banda-aviso--error' }, h('span', { text: e.message || 'No se pudo abrir el archivo.' })));
    }
  }

  function dibujar(p) {
    const m = estadoMapeo;
    const opcionesCol = (vacio) => [{ valor: '-1', etiqueta: vacio }].concat(p.encabezados.map((n, i) => ({ valor: String(i), etiqueta: n })));
    const hoja = h('select', { onchange: (e) => cargar(e.target.value, m.filaEncabezado) }, opcionesSelect(p.hojas, m.hoja));
    const filaEnc = h('input', { type: 'number', min: 1, max: 20, value: m.filaEncabezado, style: { maxWidth: '90px' }, onchange: (e) => cargar(m.hoja, Number(e.target.value) || 1) });
    const colCue = h('select', { onchange: (e) => { m.colCue = Number(e.target.value); } }, opcionesSelect(opcionesCol('No tiene CUE'), String(m.colCue)));
    const colNombre = h('select', { onchange: (e) => { m.colNombre = Number(e.target.value); } }, opcionesSelect(opcionesCol('No tiene nombre'), String(m.colNombre)));
    const padron = h('input', { type: 'checkbox', checked: m.esPadron, onchange: (e) => { m.esPadron = e.target.checked; } });
    const lista = h('datalist', { id: 'datos-comunes' }, DATOS_COMUNES.map((d) => h('option', { value: d })));
    const ejemplos = (i) => p.muestra.map((r) => r[i]).filter((x) => x !== '' && x != null).slice(0, 3).join(' · ');

    cuerpo.replaceChildren(
      h('div', { class: 'fila' }, campo('Hoja', hoja), campo('Fila de los títulos', filaEnc, 'Si arriba hay títulos combinados, indicá en qué fila están los nombres de las columnas.')),
      h('div', { class: 'fila' },
        campo('Columna del CUE', colCue, 'Es la forma más segura de identificar la escuela.'),
        campo('Columna del nombre de la escuela', colNombre, 'Se usa cuando falta el CUE: «EDT 901», «E.D.T. N° 901»…')),
      h('label', { class: 'casilla' }, padron, 'Es el padrón de escuelas (manda el nombre, la región y la localidad de cada escuela)'),
      h('h3', { class: 'mapeo__titulo', text: 'Columnas que se pueden ver en la web (' + p.totalFilas + ' filas)' }),
      h('p', { class: 'ayuda', text: 'Solo se copian las columnas marcadas. Las que parecen datos personales (DNI, teléfonos, correos) quedan sin marcar. En «Dato común» poné el mismo nombre en todos los archivos que traen ese dato (por ejemplo «Matrícula»): así la ficha de cada escuela los compara y avisa si no coinciden.' }),
      lista,
      h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla mapeo__tabla' },
        h('thead', {}, h('tr', {}, ['Ver', 'Columna', 'Ejemplos', 'Dato común'].map((t) => h('th', { text: t })))),
        h('tbody', {}, m.columnas.map((c) => h('tr', { class: c.sensible ? 'sensible' : '' },
          h('td', {}, h('input', { type: 'checkbox', checked: c.mostrar, 'aria-label': 'Mostrar ' + c.n, onchange: (e) => { c.mostrar = e.target.checked; } })),
          h('td', {}, h('strong', { text: c.n }), c.sensible ? [' ', h('span', { class: 'etiqueta etiqueta--alerta', text: 'dato personal' })] : null),
          h('td', { class: 'ejemplos', text: ejemplos(c.c) || '—' }),
          h('td', {}, h('input', { type: 'text', list: 'datos-comunes', value: c.e, maxlength: 40, placeholder: '—', 'aria-label': 'Dato común de ' + c.n, oninput: (e) => { c.e = e.target.value; } }))))))));
  }

  guardar.addEventListener('click', () => conEspera(guardar, async () => {
    const m = estadoMapeo;
    if (!m) return;
    if (m.colCue < 0 && m.colNombre < 0) { avisar('Elegí la columna del CUE o la del nombre de la escuela.', { error: true }); return; }
    const sensiblesMarcadas = m.columnas.filter((c) => c.mostrar && c.sensible);
    if (sensiblesMarcadas.length && !(await confirmar('Marcaste columnas con datos personales (' + sensiblesMarcadas.map((c) => c.n).join(', ') + '). Las va a poder ver todo el equipo. ¿Seguir?', { textoSi: 'Sí, mostrarlas' }))) return;
    try {
      const r = await llamar('fuente.mapear', { id: f.id, mapeo: {
        hoja: m.hoja, filaEncabezado: m.filaEncabezado, colCue: m.colCue, colNombre: m.colNombre, esPadron: m.esPadron,
        columnas: m.columnas.filter((c) => c.mostrar).map((c) => ({ c: c.c, n: c.n, e: (c.e || '').trim() }))
      } });
      reemplazar(estado.fuentes, r);
      v.cerrar();
      avisar('Leyendo los datos de «' + f.nombre + '»…');
      const res = await llamar('datos.actualizar');
      const leido = (res.leidos || []).find((x) => x.nombre === f.nombre);
      const err = (res.errores || []).find((x) => x.nombre === f.nombre);
      if (err) avisar('No se pudo leer: ' + err.mensaje, { error: true, duracion: 8000 });
      else if (leido) avisar(leido.filas + ' filas leídas · ' + leido.emparejadas + ' con escuela identificada' + (leido.sinEmparejar ? ' · ' + leido.sinEmparejar + ' para revisar en Datos' : ''), { duracion: 7000 });
      const { cargarInicio } = await import('../estado.js');
      cargarInicio(await llamar('inicio'));
      estado.datosResumen = null;
      estado.datosIndicadores = null;
      estado.datosCuadro = null;
      refrescar();
      repintar();
    } catch (e) { avisarError(e); }
  }, 'Guardando…'));

  cargar();
}

function sugerirDato(nombre) {
  const n = String(nombre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (/^region|^zona/.test(n)) return 'Región';
  if (/localidad/.test(n)) return 'Localidad';
  if (/departamento/.test(n)) return 'Departamento';
  if (/matricula/.test(n)) return 'Matrícula';
  if (/especialidad|orientacion|tecnicatura/.test(n)) return 'Especialidad';
  if (/supervisor/.test(n)) return 'Supervisor/a';
  return '';
}

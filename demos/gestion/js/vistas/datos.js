// Datos de la Dirección: la base consolidada de los archivos de Constelación, cruzada por escuela.
// Pestañas: Indicadores (cuántas instituciones de cada tipo, pasantías, convenios, AM, Fondo),
// Escuelas (con la ficha de cada una), Archivos (estado de cada fuente) y Sin identificar
// (filas que no se pudieron atar a una escuela). Cada dato dice de qué archivo sale.
import { llamar } from '../api.js';
import { h, icono, enlace, avisar, avisarError, conEspera, normalizar, momentoLegible, opcionesSelect, abrirVentana, descargarCsv } from '../ui.js';
import { estado, esAdmin, esLector } from '../estado.js';
import { llamadoIndicadores } from './sugerencias.js';

const vista = { pestana: 'indicadores', texto: '', region: '', nivel: '', soloDiferencias: false };

export async function mostrar(contenedor, ref) {
  if (!estado.datosResumen) {
    contenedor.replaceChildren(cabecera(null), h('p', { class: 'nota-lectura', text: 'Cargando la base de datos…' }));
    try { estado.datosResumen = await llamar('datos.resumen'); } catch (e) {
      contenedor.replaceChildren(cabecera(null), h('div', { class: 'banda-aviso banda-aviso--error' }, h('span', { text: e.message || 'No se pudo cargar la base.' })));
      return;
    }
  }
  if (ref) return mostrarFicha(contenedor, ref);
  dibujar(contenedor);
}

function cabecera(r, contenedor) {
  const actualizar = !esLector() && contenedor ? h('button', { class: 'boton', type: 'button' }, icono('sincro'), 'Actualizar datos') : null;
  if (actualizar) actualizar.addEventListener('click', () => conEspera(actualizar, () => actualizarDatos(contenedor), 'Leyendo archivos…'));
  return h('div', { class: 'vista__cabecera' },
    h('div', {}, h('h1', { text: 'Datos de la Dirección' }),
      h('p', { text: 'Los datos de los archivos de Constelación, cruzados por escuela. Cada dato dice de qué archivo y de qué fila sale.' })),
    actualizar);
}

async function actualizarDatos(contenedor) {
  try {
    let r = await llamar('datos.actualizar');
    let vueltas = 0;
    while (r.faltan > 0 && vueltas < 4) { avisar('Faltan ' + r.faltan + ' archivo(s): sigo leyendo…'); r = await llamar('datos.actualizar'); vueltas++; }
    estado.datosResumen = await llamar('datos.resumen');
    let ind = null;
    try {
      ind = await llamar('datos.indicadoresActualizar');
      let vueltas2 = 0;
      while (ind.faltan > 0 && vueltas2 < 3) { avisar('Faltan ' + ind.faltan + ' informe(s): sigo leyendo…'); ind = await llamar('datos.indicadoresActualizar'); vueltas2++; }
      estado.datosIndicadores = ind;
      if (ind.errores && ind.errores.length) avisar('Informes que no se pudieron leer: ' + ind.errores.map((x) => x.nombre + ' (' + x.mensaje + ')').join(' · '), { error: true, duracion: 12000 });
    } catch (e) { estado.datosIndicadores = null; }
    estado.datosCuadro = null;
    const leidos = (r.leidos || []).length + (ind && ind.leidos ? ind.leidos.length : 0);
    const reubicados = (r.leidos || []).filter((x) => x.reubicado).map((x) => x.nombre);
    if (r.errores && r.errores.length) avisar('No se pudo leer: ' + r.errores.map((e) => e.nombre + ' (' + e.mensaje + ')').join(' · '), { error: true, duracion: 12000 });
    else if (reubicados.length) avisar('Las columnas de «' + reubicados.join('», «') + '» habían cambiado de lugar: el sistema las volvió a ubicar por su nombre.', { duracion: 9000 });
    else avisar(leidos ? leidos + ' archivo(s) leídos de nuevo · ' + r.escuelas + ' instituciones en la base' : 'Todo al día: ningún archivo cambió desde la última lectura.');
    dibujar(contenedor);
  } catch (e) { avisarError(e); }
}

// ─────────────── Pantalla principal ───────────────
function dibujar(contenedor) {
  const r = estado.datosResumen;
  const repintar = () => dibujar(contenedor);
  const archivos = r.archivos || [];
  const pendientes = r.totalSinEmparejar || 0;

  if (!archivos.length) {
    contenedor.replaceChildren(cabecera(r, contenedor), h('section', { class: 'tarjeta guia-datos' },
      h('h2', { text: 'Todavía no hay archivos conectados a la base' }),
      h('ol', {},
        h('li', {}, 'Andá a ', h('a', { href: '#constelacion', text: 'Constelación' }), ' y tocá el engranaje de una planilla (empezá por el padrón de escuelas).'),
        h('li', { text: 'Tocá «Elegir columnas»: indicá la columna del CUE o del nombre de la escuela y qué columnas se pueden ver.' }),
        h('li', { text: 'Repetí con los otros archivos (Fondo de equipamiento, matrícula, trayectorias…). En cada ficha de escuela vas a ver todos sus datos juntos.' })),
      esAdmin() ? null : h('p', { class: 'ayuda', text: 'Lo configura una administradora.' })));
    return;
  }

  const pestanas = [['indicadores', 'Indicadores'], ['cuadro', 'Armar cuadro'], ['escuelas', 'Escuelas (' + r.escuelas.length + ')'], ['archivos', 'Archivos (' + archivos.length + ')']];
  if (esAdmin() && pendientes) pestanas.push(['revisar', 'Sin identificar (' + pendientes + ')']);
  if (vista.pestana === 'revisar' && !(esAdmin() && pendientes)) vista.pestana = 'indicadores';
  const selector = h('div', { class: 'segmentado', role: 'tablist', 'aria-label': 'Secciones de Datos' }, pestanas.map(([id, t]) =>
    h('button', { role: 'tab', 'aria-selected': String(vista.pestana === id), 'aria-pressed': String(vista.pestana === id), onclick: () => { vista.pestana = id; repintar(); } }, t)));

  const nota = h('p', { class: 'nota-lectura' }, icono('sincro'), r.ultimaLectura ? 'Datos leídos ' + momentoLegible(r.ultimaLectura) + '. «Actualizar datos» vuelve a leer solo los archivos que cambiaron.' : 'Los datos todavía no se leyeron: tocá «Actualizar datos».');

  const zona = h('div');
  contenedor.replaceChildren(cabecera(r, contenedor), llamadoIndicadores({ compacto: true }), nota, selector, zona);
  if (vista.pestana === 'archivos') zona.append(pestanaArchivos(archivos, r, pendientes));
  else if (vista.pestana === 'revisar' && esAdmin()) zona.append(pestanaRevisar(r, repintar));
  else if (vista.pestana === 'escuelas') pestanaEscuelas(zona, r);
  else if (vista.pestana === 'cuadro') pestanaCuadro(zona);
  else pestanaIndicadores(zona);
}

function pestanaEscuelas(zona, r) {
  const regiones = [...new Set(r.escuelas.map((e) => e.region).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }));
  const lista = h('div');
  const pintar = () => {
    const q = normalizar(vista.texto);
    const filas = r.escuelas.filter((e) => (!q || normalizar([e.nombre, e.cue, e.localidad, e.departamento].join(' ')).includes(q)) &&
      (!vista.region || e.region === vista.region) && (!vista.nivel || e.nivel === vista.nivel))
      .sort((a, b) => b.fuentes - a.fuentes || a.nombre.localeCompare(b.nombre, 'es'));
    if (!filas.length) { lista.replaceChildren(h('div', { class: 'vacio-grande' }, h('h3', { text: 'Ninguna escuela coincide' }))); return; }
    lista.replaceChildren(h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla tabla--clic' },
      h('thead', {}, h('tr', {}, ['Escuela', 'CUE', 'Región', 'Localidad', 'Nivel', 'Archivos'].map((t) => h('th', { text: t })))),
      h('tbody', {}, filas.slice(0, 300).map((e) => h('tr', { tabindex: 0, onclick: () => { location.hash = '#datos/' + e.cue; }, onkeydown: (ev) => { if (ev.key === 'Enter') location.hash = '#datos/' + e.cue; } },
        h('td', { class: 'nombre' }, h('a', { href: '#datos/' + e.cue, text: e.nombre || 'CUE ' + e.cue })),
        h('td', { text: e.cue }), h('td', { text: e.region || '—' }), h('td', { text: e.localidad || '—' }), h('td', { text: e.nivel || '—' }),
        h('td', {}, h('span', { class: 'etiqueta' + (e.fuentes > 1 ? ' etiqueta--excel' : ''), text: e.fuentes + (e.fuentes === 1 ? ' archivo' : ' archivos') }))))))),
    ...(filas.length > 300 ? [h('p', { class: 'nota-lectura', text: 'Se muestran 300 de ' + filas.length + '. Usá el buscador para encontrar otras.' })] : []));
  };
  zona.append(
    h('div', { class: 'filtros' },
      h('input', { type: 'search', placeholder: 'Buscar por nombre, CUE o localidad', value: vista.texto, 'aria-label': 'Buscar escuela', oninput: (e) => { vista.texto = e.target.value; pintar(); } }),
      h('select', { 'aria-label': 'Región', onchange: (e) => { vista.region = e.target.value; pintar(); } }, opcionesSelect(regiones.map(String), vista.region, 'Todas las regiones')),
      h('select', { 'aria-label': 'Nivel', onchange: (e) => { vista.nivel = e.target.value; pintar(); } }, opcionesSelect(['Secundaria', 'Superior'], vista.nivel, 'Todos los niveles'))),
    lista);
  pintar();
}

function pestanaArchivos(archivos, r, pendientes) {
  const cifras = h('div', { class: 'resumen-cifras' },
    cifra(archivos.length, 'archivos conectados'),
    cifra(archivos.reduce((n, a) => n + a.emparejadas, 0), 'filas con escuela identificada'),
    cifra(pendientes, 'filas sin identificar', pendientes ? 'alerta' : ''));
  return h('div', {}, cifras, h('div', { class: 'archivos-grilla' }, archivos.slice().sort((a, b) => (b.esPadron - a.esPadron) || b.escuelas - a.escuelas).map((a) => {
    const pct = a.filas ? Math.round((a.emparejadas / a.filas) * 100) : 0;
    return h('section', { class: 'tarjeta archivo-datos' },
      h('header', {},
        h('h3', {}, enlace(a.url, a.nombre)),
        h('small', { text: [a.area, a.tema].filter(Boolean).join(' · ') }),
        a.esPadron ? h('span', { class: 'etiqueta etiqueta--admin', text: 'Padrón de escuelas' }) : null),
      a.pendiente && !a.filas
        ? h('p', { class: 'ayuda', text: 'Se lee en la próxima actualización.' })
        : h('div', { class: 'indicadores' },
          indicador(a.escuelas, 'escuelas'),
          indicador(a.filas, 'filas leídas'),
          indicador(pct + '%', 'filas con escuela identificada', pct < 80 ? 'alerta' : ''),
          indicador(a.sinEmparejar, 'para revisar', a.sinEmparejar ? 'alerta' : '')),
      h('div', { class: 'barra-progreso', role: 'img', 'aria-label': pct + '% de filas identificadas' }, h('span', { style: { width: pct + '%' } })),
      a.etiquetas.length ? h('p', { class: 'ayuda' }, 'Datos comunes: ', a.etiquetas.map((e, i) => [i ? ', ' : '', h('strong', { text: e })])) : h('p', { class: 'ayuda', text: a.columnas + ' columnas visibles · sin datos comunes marcados' }),
      h('small', { class: 'archivo-datos__pie', text: a.ultimaLectura ? 'Leído ' + momentoLegible(a.ultimaLectura) : 'Sin leer todavía' }));
  })));
}

function pestanaRevisar(r, repintar) {
  const opciones = h('datalist', { id: 'escuelas-cue' }, r.escuelas.map((e) => h('option', { value: e.cue, label: e.nombre + (e.localidad ? ' · ' + e.localidad : '') })));
  if (!r.sinEmparejar.length) return h('div', { class: 'vacio-grande' }, h('h3', { text: 'No hay filas sin identificar' }), h('p', { text: 'Todas las filas de los archivos se pudieron atar a una escuela.' }));
  const nombreArchivo = (id) => (r.archivos.find((a) => a.id === id) || {}).nombre || id;
  return h('div', {},
    h('section', { class: 'tarjeta explicacion' },
      h('h2', { text: '¿Qué es esto?' }),
      h('p', { text: 'Para juntar los datos de una escuela, el sistema busca en cada archivo su CUE o, si no lo tiene, su nombre y número (por ejemplo «EDT 901»). Acá aparecen las filas en las que no pudo saber de qué escuela se trata.' }),
      h('p', { text: 'Si conocés la escuela, escribí su CUE una sola vez: el sistema lo recuerda para todos los archivos. Si la fila no es de una escuela (un total, un título), dejala: no afecta los indicadores.' }),
      h('p', { class: 'ayuda', text: 'Sobre el CUE: tiene 9 dígitos. Los 7 primeros identifican a la escuela y los 2 últimos a la sede (00) o a cada anexo (01, 02…). Si escribís solo 7 dígitos, se toma la sede.' })),
    opciones,
    h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla' },
      h('thead', {}, h('tr', {}, ['Nombre en el archivo', 'Archivo', 'Fila', 'CUE de la escuela', ''].map((t) => h('th', { text: t })))),
      h('tbody', {}, r.sinEmparejar.map((s) => {
        const cue = h('input', { type: 'text', inputmode: 'numeric', list: 'escuelas-cue', placeholder: 'CUE de 9 dígitos', maxlength: 12, 'aria-label': 'CUE para ' + s.texto, style: { minWidth: '150px' } });
        const asignar = h('button', { class: 'boton boton--chico boton--verde', type: 'button' }, 'Asignar');
        asignar.addEventListener('click', () => conEspera(asignar, async () => {
          try {
            await llamar('datos.asignar', { texto: s.texto, cue: cue.value });
            avisar('Listo: «' + s.texto + '» queda asociado al CUE ' + cue.value + '. Se aplica al actualizar los datos.');
            r.sinEmparejar = r.sinEmparejar.filter((x) => x.texto !== s.texto);
            r.totalSinEmparejar = Math.max(0, r.totalSinEmparejar - 1);
            repintar();
          } catch (e) { avisarError(e); }
        }));
        return h('tr', {}, h('td', { class: 'nombre' }, h('strong', { text: s.texto || '(vacío)' })), h('td', { text: nombreArchivo(s.fuenteId) }), h('td', { text: s.hoja + ' · fila ' + s.fila }), h('td', {}, cue), h('td', {}, asignar));
      })))));
}

// ─────────────── Indicadores ───────────────
// Todos los informes tienen la misma forma: cifras, gráficos, cuadros, notas y un detalle
// fila por fila con su origen (archivo, hoja y fila), que se puede ver y exportar.
const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const num = (n) => (n == null || n === '' || isNaN(n) ? '—' : Number(n).toLocaleString('es-AR'));
const valorCifra = (n, formato) => (typeof n === 'number' ? (formato === 'pesos' ? pesos.format(n) : num(n)) : String(n));

async function pestanaIndicadores(zona) {
  if (!estado.datosIndicadores || !estado.datosIndicadores.informes) {
    zona.replaceChildren(h('p', { class: 'nota-lectura', text: 'Calculando los indicadores…' }));
    try { estado.datosIndicadores = await llamar('datos.indicadores'); } catch (e) {
      zona.replaceChildren(h('div', { class: 'banda-aviso banda-aviso--error' }, h('span', { text: e.message || 'No se pudieron calcular los indicadores.' })));
      return;
    }
  }
  const informes = estado.datosIndicadores.informes || [];
  const indice = h('nav', { class: 'indice-informes', 'aria-label': 'Informes' }, informes.map((inf) =>
    h('a', { href: '#datos', onclick: (ev) => { ev.preventDefault(); const d = document.getElementById('informe-' + inf.id); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, inf.titulo)));
  zona.replaceChildren(indice, h('div', { class: 'indicadores-dir' }, informes.map(bloqueInforme)));
}

function bloqueInforme(inf) {
  const partes = [h('h2', { text: inf.titulo })];
  if (!inf.fuente) partes.push(h('p', { class: 'ayuda', text: 'No encontré en Constelación el archivo de este informe. Cuando alguien lo cargue, aparece acá.' }));
  else if (inf.error) partes.push(h('div', { class: 'banda-aviso banda-aviso--error' }, h('span', { text: inf.error })));
  else if (inf.sinLeer) partes.push(h('p', { class: 'ayuda', text: 'Todavía no se leyó. Tocá «Actualizar datos».' }));
  if (inf.cifras && inf.cifras.length) {
    partes.push(h('div', { class: 'resumen-cifras' }, inf.cifras.map((c) => {
      const v = valorCifra(c.valor, c.formato);
      return h('div', { class: 'cifra' + (c.destacar ? ' cifra--nuevo' : '') + (v.length > 8 ? ' cifra--larga' : '') }, h('strong', { text: v }), h('span', { text: c.texto }), c.detalle ? h('small', { text: c.detalle }) : null);
    })));
  }
  if (inf.cuadros && inf.cuadros.length) inf.cuadros.forEach((q) => partes.push(h('div', { class: 'informe__cuadro' }, h('h3', { text: q.titulo }), tablaSimple(q.columnas, q.filas))));
  if (inf.graficos && inf.graficos.length) partes.push(h('div', { class: 'graficos' }, inf.graficos.map((g) => grafico(g, inf))));
  (inf.notas || []).forEach((n) => partes.push(h('p', { class: 'ayuda informe__nota', text: n })));
  const acciones = inf.detalle && inf.detalle.filas.length ? h('div', { class: 'informe__acciones' },
    h('button', { class: 'boton boton--chico', type: 'button', onclick: () => verDetalle(inf) }, 'Ver detalle (' + num(inf.detalle.filas.length) + ' filas)'),
    h('button', { class: 'boton boton--chico', type: 'button', onclick: () => exportarDetalle(inf) }, icono('externo'), 'Exportar')) : null;
  const pie = inf.fuente ? h('p', { class: 'indicador-dir__fuente' }, 'Fuente: ', inf.fuente.url ? enlace(inf.fuente.url, inf.fuente.nombre) : inf.fuente.nombre, inf.leido ? ' · leído ' + momentoLegible(inf.leido) : '') : null;
  return h('section', { class: 'tarjeta indicador-dir', id: 'informe-' + inf.id }, ...partes, acciones, pie);
}

/** Filas del detalle que corresponden a una barra («Región 3» → región 3, «AM 13 · Pueblo Norte» → AM 13). */
function filasDeEtiqueta(inf, etiqueta) {
  if (!inf.detalle || /^Otros \(\d+\)$/.test(etiqueta)) return [];
  const limpia = String(etiqueta).replace(/ \(parcial\)$/, '');
  const opciones = [limpia, limpia.replace(/^Región\s+/i, ''), limpia.split(' · ')[0]].map(normalizar);
  if (/^sin dato$/i.test(limpia)) opciones.push('');
  return inf.detalle.filas.map((f, i) => i).filter((i) => inf.detalle.filas[i].some((v) => opciones.includes(normalizar(String(v ?? '')).trim())));
}

function grafico(g, inf) {
  const max = Math.max(...g.barras.map((b) => Math.abs(b.v)), 1);
  const fmt = (v) => (g.formato === 'pesos' ? pesos.format(v) : num(v));
  // Cada barra se puede tocar: abre las filas del detalle que hay detrás de ese número
  const tocable = (b) => {
    const filas = inf ? filasDeEtiqueta(inf, b.e) : [];
    if (!filas.length) return {};
    const abrir = () => verDetalle(inf, { etiqueta: b.e, grafico: g.titulo, filas });
    return { class: 'tocable', role: 'button', tabindex: 0, title: 'Ver las ' + filas.length + ' filas de «' + b.e + '»', onclick: abrir, onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(); } } };
  };
  if (g.tipo === 'columnas') {
    return h('figure', { class: 'grafico grafico--columnas' }, h('figcaption', { text: g.titulo }),
      h('div', { class: 'columnas', role: 'img', 'aria-label': g.titulo + ': ' + g.barras.map((b) => b.e + ' ' + fmt(b.v)).join(', ') },
        g.barras.map((b) => h('div', Object.assign({}, tocable(b), { class: 'columna-g' + (tocable(b).class ? ' tocable' : '') }), h('span', { class: 'columna-g__valor', text: fmt(b.v) }),
          h('span', { class: 'columna-g__barra', style: { height: Math.max(4, Math.round((b.v / max) * 120)) + 'px' } }), h('span', { class: 'columna-g__etiqueta', text: b.e })))));
  }
  return h('figure', { class: 'grafico' }, h('figcaption', { text: g.titulo }),
    h('ul', { class: 'barras', 'aria-label': g.titulo }, g.barras.map((b) => h('li', tocable(b),
      h('span', { class: 'barras__etiqueta', text: b.e, title: b.e }),
      h('span', { class: 'barras__pista' }, h('span', { class: 'barras__barra', style: { width: Math.max(1, (Math.abs(b.v) / max) * 100) + '%' } })),
      h('span', { class: 'barras__valor', text: fmt(b.v) })))));
}

function tablaSimple(columnas, filas) {
  return h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla tabla--compacta' },
    h('thead', {}, h('tr', {}, columnas.map((c) => h('th', { text: c })))),
    h('tbody', {}, filas.map((f) => h('tr', {}, f.map((v) => h('td', { class: typeof v === 'number' ? 'numero' : '', text: typeof v === 'number' ? num(v) : String(v ?? '') })))))));
}

const textoOrigen = (inf, o) => [inf.fuente ? inf.fuente.nombre : '', o && o[0] ? 'hoja «' + String(o[0]).trim() + '»' : '', o && o[1] ? 'fila ' + o[1] : ''].filter(Boolean).join(' · ');

function verDetalle(inf, filtro) {
  const d = inf.detalle;
  let q = '';
  let soloFilas = filtro ? filtro.filas : null;
  const cuerpoTabla = h('tbody');
  const contador = h('p', { class: 'ayuda' });
  const pintar = () => {
    const n = normalizar(q);
    const idx = (soloFilas || d.filas.map((f, i) => i)).filter((i) => !n || normalizar(d.filas[i].join(' ')).includes(n));
    contador.textContent = num(idx.length) + ' de ' + num((soloFilas || d.filas).length) + ' filas' + (idx.length > 500 ? ' · se muestran las primeras 500 (Exportar baja todas)' : '');
    cuerpoTabla.replaceChildren(...idx.slice(0, 500).map((i) => h('tr', {},
      d.filas[i].map((v) => h('td', { class: typeof v === 'number' ? 'numero' : '', text: typeof v === 'number' ? num(v) : String(v ?? '') })),
      h('td', { class: 'origen' }, inf.fuente && inf.fuente.url ? enlace(inf.fuente.url, textoOrigen(inf, d.origen[i])) : textoOrigen(inf, d.origen[i])))));
  };
  const buscar = h('input', { type: 'search', placeholder: 'Buscar en el detalle', 'aria-label': 'Buscar en el detalle', oninput: (e) => { q = e.target.value; pintar(); } });
  const chip = filtro ? h('p', { class: 'filtro-activo' }, h('span', { text: filtro.grafico + ': ' + filtro.etiqueta }),
    h('button', { type: 'button', 'aria-label': 'Quitar el filtro', onclick: (e) => { soloFilas = null; e.currentTarget.parentElement.remove(); pintar(); } }, '× ver todo')) : null;
  pintar();
  abrirVentana({
    titulo: d.titulo || inf.titulo, ancha: true,
    cuerpo: h('div', {}, h('p', { class: 'ayuda', text: 'Cada fila dice de qué archivo, hoja y fila sale, para poder controlarla en el original.' }), chip, buscar, contador,
      h('div', { class: 'tabla-contenedor detalle-tabla' }, h('table', { class: 'tabla tabla--compacta' },
        h('thead', {}, h('tr', {}, d.columnas.map((c) => h('th', { text: c })), h('th', { text: 'Origen' }))), cuerpoTabla))),
    pie: [h('button', { class: 'boton boton--primario', type: 'button', onclick: () => exportarDetalle(inf, soloFilas, filtro && filtro.etiqueta) }, 'Exportar a planilla')]
  });
}

function exportarDetalle(inf, soloFilas, etiqueta) {
  const d = inf.detalle;
  const idx = soloFilas || d.filas.map((f, i) => i);
  descargarCsv(inf.titulo + ' - ' + (etiqueta || 'detalle'), d.columnas.concat(['Archivo', 'Hoja', 'Fila']),
    idx.map((i) => d.filas[i].concat([inf.fuente ? inf.fuente.nombre : '', d.origen[i] ? String(d.origen[i][0]).trim() : '', d.origen[i] ? d.origen[i][1] : ''])));
  avisar('Planilla descargada: «' + inf.titulo + '», con el archivo, la hoja y la fila de cada dato.');
}

// ─────────────── Armar cuadro ───────────────
const cuadro = { elegidos: ['nombre', 'cue', 'tipo', 'region', 'pas_2025', 'forte', 'forte_monto'], tipo: '', region: '', conDato: '', origen: false };

async function pestanaCuadro(zona) {
  if (!estado.datosCuadro) {
    zona.replaceChildren(h('p', { class: 'nota-lectura', text: 'Juntando los datos de cada escuela…' }));
    try { estado.datosCuadro = await llamar('datos.cuadro'); } catch (e) {
      zona.replaceChildren(h('div', { class: 'banda-aviso banda-aviso--error' }, h('span', { text: e.message || 'No se pudo armar el cuadro.' })));
      return;
    }
  }
  const dc = estado.datosCuadro;
  const campo = (id) => dc.campos.find((c) => c.id === id);
  cuadro.elegidos = cuadro.elegidos.filter(campo);
  const grupos = [...new Set(dc.campos.map((c) => c.grupo))];
  const vista = h('div');
  const pintar = () => {
    const cols = cuadro.elegidos.map(campo).filter(Boolean);
    const filas = dc.filas.filter((f) => (!cuadro.tipo || f.v.tipo === cuadro.tipo) && (!cuadro.region || f.v.region === cuadro.region) && (!cuadro.conDato || (f.v[cuadro.conDato] !== undefined && f.v[cuadro.conDato] !== '')));
    const origenDe = (f, c) => { const o = f.o[c.id]; if (!o) return c.grupo === 'Institución' ? 'Base del sistema' : ''; const fu = dc.fuentes[o[0]] || {}; return [fu.nombre, o[1] ? 'hoja «' + String(o[1]).trim() + '»' : '', o[2] ? 'fila ' + o[2] : ''].filter(Boolean).join(' · '); };
    const encabezado = cols.flatMap((c) => (cuadro.origen && c.grupo !== 'Institución' ? [c.titulo, 'Origen: ' + c.titulo] : [c.titulo]));
    const datos = filas.map((f) => cols.flatMap((c) => (cuadro.origen && c.grupo !== 'Institución' ? [f.v[c.id] ?? '', origenDe(f, c)] : [f.v[c.id] ?? ''])));
    const exportar = h('button', { class: 'boton boton--primario', type: 'button', disabled: !cols.length, onclick: () => { descargarCsv('Cuadro Equipo Demo', encabezado, datos); avisar('Planilla descargada con ' + filas.length + ' filas.'); } }, 'Exportar a planilla');
    vista.replaceChildren(
      h('div', { class: 'cuadro__barra' }, h('p', { class: 'ayuda', text: num(filas.length) + ' instituciones · ' + cols.length + ' columnas' + (filas.length > 200 ? ' · se ven las primeras 200, la planilla lleva todas' : '') }), exportar),
      cols.length ? h('div', { class: 'tabla-contenedor detalle-tabla' }, h('table', { class: 'tabla tabla--compacta' },
        h('thead', {}, h('tr', {}, encabezado.map((t) => h('th', { text: t })))),
        h('tbody', {}, filas.slice(0, 200).map((f) => h('tr', {}, cols.flatMap((c) => {
          const v = f.v[c.id];
          const td = h('td', { class: typeof v === 'number' ? 'numero' : '', title: origenDe(f, c), text: typeof v === 'number' ? (/monto/.test(c.id) ? pesos.format(v) : num(v)) : String(v ?? '') });
          return cuadro.origen && c.grupo !== 'Institución' ? [td, h('td', { class: 'origen', text: origenDe(f, c) })] : [td];
        })))))) : h('div', { class: 'vacio-grande' }, h('h3', { text: 'Elegí al menos una columna' })));
  };
  const selector = h('div', { class: 'cuadro__campos' }, grupos.map((g) => h('fieldset', {}, h('legend', { text: g }),
    dc.campos.filter((c) => c.grupo === g).map((c) => {
      const caja = h('input', { type: 'checkbox', checked: cuadro.elegidos.includes(c.id), onchange: (e) => { cuadro.elegidos = e.target.checked ? cuadro.elegidos.concat(c.id) : cuadro.elegidos.filter((x) => x !== c.id); pintar(); } });
      return h('label', { class: 'casilla' }, caja, ' ' + c.titulo);
    }))));
  const tipos = [...new Set(dc.filas.map((f) => f.v.tipo))].sort();
  const regiones = [...new Set(dc.filas.map((f) => f.v.region).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  const filtros = h('div', { class: 'filtros' },
    h('select', { 'aria-label': 'Tipo', onchange: (e) => { cuadro.tipo = e.target.value; pintar(); } }, opcionesSelect(tipos, cuadro.tipo, 'Todos los tipos')),
    h('select', { 'aria-label': 'Región', onchange: (e) => { cuadro.region = e.target.value; pintar(); } }, opcionesSelect(regiones, cuadro.region, 'Todas las regiones')),
    h('select', { 'aria-label': 'Solo con dato en', onchange: (e) => { cuadro.conDato = e.target.value; pintar(); } },
      h('option', { value: '', text: 'Todas las instituciones' }), dc.campos.filter((c) => c.grupo !== 'Institución').map((c) => h('option', { value: c.id, selected: cuadro.conDato === c.id, text: 'Solo con dato en: ' + c.titulo }))),
    h('label', { class: 'casilla' }, h('input', { type: 'checkbox', checked: cuadro.origen, onchange: (e) => { cuadro.origen = e.target.checked; pintar(); } }), ' Agregar columnas con el origen de cada dato'));
  zona.replaceChildren(
    h('section', { class: 'tarjeta explicacion' }, h('h2', { text: 'Armar un cuadro' }),
      h('p', { text: 'Elegí las columnas: una fila por institución, cruzada por CUE. Pasá el mouse por un dato para ver de qué archivo, hoja y fila sale, o tildá «Agregar columnas con el origen» para que quede en la planilla.' }),
      selector, filtros),
    vista);
  pintar();
}

// ─────────────── Ficha de una escuela ───────────────
async function mostrarFicha(contenedor, cue) {
  const volver = h('a', { class: 'boton boton--chico volver', href: '#datos' }, '← Volver a Datos');
  contenedor.replaceChildren(volver, h('p', { class: 'nota-lectura', text: 'Armando la ficha…' }));
  let f;
  try { f = await llamar('datos.ficha', { cue }); } catch (e) {
    contenedor.replaceChildren(volver, h('div', { class: 'banda-aviso banda-aviso--error' }, h('span', { text: e.message || 'No se pudo armar la ficha.' })));
    return;
  }
  const e = f.escuela;
  const diferencias = f.comparacion.filter((c) => c.difiere);
  const imprimir = h('button', { class: 'boton', type: 'button', onclick: () => window.print() }, 'Imprimir o guardar PDF');

  const comparacion = f.comparacion.length
    ? h('section', { class: 'tarjeta ficha__bloque' },
      h('h2', { text: 'Datos que aparecen en varios archivos' }),
      diferencias.length
        ? h('p', { class: 'ficha__alerta', text: diferencias.length === 1 ? '1 dato no coincide entre archivos: ' + diferencias[0].etiqueta + '.' : diferencias.length + ' datos no coinciden entre archivos: ' + diferencias.map((d) => d.etiqueta).join(', ') + '.' })
        : h('p', { class: 'ayuda', text: 'Todos los datos comunes coinciden entre archivos.' }),
      h('div', { class: 'tabla-contenedor' }, h('table', { class: 'tabla ficha__comparacion' },
        h('thead', {}, h('tr', {}, ['Dato', 'Valor', 'Según', ''].map((t) => h('th', { text: t })))),
        h('tbody', {}, f.comparacion.flatMap((c) => c.valores.map((v, i) => h('tr', { class: c.difiere ? 'difiere' : '' },
          i === 0 ? h('th', { rowspan: c.valores.length, scope: 'row', text: c.etiqueta }) : null,
          h('td', { class: 'valor', text: v.valor }),
          h('td', {}, v.fuente, h('small', { text: v.hoja + ' · fila ' + v.fila + (v.columna !== c.etiqueta ? ' · columna «' + v.columna + '»' : '') })),
          i === 0 ? h('td', { rowspan: c.valores.length }, c.difiere ? h('span', { class: 'etiqueta etiqueta--alerta', text: 'No coinciden' }) : c.valores.length > 1 ? h('span', { class: 'etiqueta etiqueta--excel', text: 'Coinciden' }) : h('span', { class: 'etiqueta', text: 'Un solo dato' })) : null)))))))
    : null;

  const fuentes = f.fuentes.map((s) => h('section', { class: 'tarjeta ficha__bloque ficha__fuente' },
    h('header', {}, h('h3', {}, enlace(s.url, s.nombre)), h('small', { text: [s.area, s.esPadron ? 'Padrón de escuelas' : '', s.modificado ? 'archivo editado ' + momentoLegible(s.modificado) : ''].filter(Boolean).join(' · ') })),
    s.filas.map((fl) => h('div', { class: 'ficha__fila' },
      h('p', { class: 'ficha__origen', text: 'Hoja «' + fl.hoja + '», fila ' + fl.fila }),
      h('dl', { class: 'datos-lista' }, fl.valores.flatMap((v) => [h('dt', { text: v[0] }), h('dd', { text: v[1] })])))) ));

  contenedor.replaceChildren(
    h('div', { class: 'ficha__barra no-imprimir' }, volver, imprimir),
    h('section', { class: 'ficha__cabecera' },
      h('p', { class: 'ficha__nivel', text: [e.nivel, e.region ? 'Región ' + e.region : ''].filter(Boolean).join(' · ') }),
      h('h1', { text: e.nombre || 'CUE ' + e.cue }),
      h('p', { text: ['CUE ' + e.cue, e.localidad, e.departamento].filter(Boolean).join(' · ') }),
      h('div', { class: 'resumen-cifras' },
        cifra(f.fuentes.length, f.fuentes.length === 1 ? 'archivo con datos' : 'archivos con datos'),
        cifra(f.comparacion.length, 'datos comunes'),
        cifra(diferencias.length, 'no coinciden', diferencias.length ? 'alerta' : ''))),
    comparacion,
    h('h2', { class: 'ficha__subtitulo', text: 'Todo lo que dicen los archivos' }),
    h('div', { class: 'ficha__fuentes' }, fuentes),
    h('p', { class: 'ficha__pie', text: 'Ficha generada el ' + new Date().toLocaleString('es-AR') + ' desde Gestión de equipo. Los datos son los que figuran en cada archivo de Constelación al momento de la última lectura.' }));
}

function cifra(n, texto, variante = '') {
  return h('div', { class: 'cifra' + (variante ? ' cifra--' + variante : '') }, h('strong', { text: String(n) }), h('span', { text: texto }));
}
function indicador(n, texto, variante = '') {
  return h('div', { class: 'indicador' + (variante && n && n !== '0%' ? ' indicador--' + variante : '') }, h('strong', { text: String(n) }), h('span', { text: texto }));
}

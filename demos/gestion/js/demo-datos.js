// Base consolidada en MODO DEMOSTRACIÓN: tres planillas de ejemplo que se cruzan por escuela
// con la misma lógica que el servidor (CUE, o nombre y número cuando falta el CUE).

const TABLAS = {
  V1015: { hoja: 'ESCUELAS GENERAL', enc: ['REGION', 'SUPERVISOR/A', 'CUE', 'DENOMINACIÓN Y NUMERO', 'NOMBRE DE LA ESCUELA', 'Localidad', 'Departamento', 'DNI/CUIL DIRECTOR', 'Email Director', 'Matrícula'], filas: [
    ['1A', 'Rossi Paula', '140900100', 'EDT N° 904', 'LOS ÁLAMOS', 'CORDOBA', 'CAPITAL', '20.000.001', 'director@ejemplo.com', '412'],
    ['3', 'Vega Ana', '1409002-00', 'EDT N° 901', 'RÍO CLARO', 'RIO TERCERO', 'TERCERO ARRIBA', '20.000.002', 'escuela901@ejemplo.com', '530'],
    ['5', 'Ruiz Raúl', '140900300', 'EDT 902', 'LAS ACACIAS', 'ALTA GRACIA', 'SANTA MARIA', '20.000.003', 'escuela902@ejemplo.com', '210'],
    ['4', 'Ortiz Enzo', '140900400', 'EDT N° 903', 'RIO CUARTO', 'RIO CUARTO', 'RIO CUARTO', '20.000.004', 'escuela903@ejemplo.com', '688'],
    ['8', 'Díaz Laura', '140900500', 'ESFP VALLE VERDE', 'SEDE VALLE VERDE', 'VALLE VERDE', 'RIO PRIMERO', '20.000.005', 'esfp@ejemplo.com', '95']
  ] },
  V1009: { hoja: 'Hoja1', enc: ['ESCUELA', 'UBICACIÓN TARJETA', 'Monto recibido', 'REGIÓN', 'CUE', 'INFORME UEJ', 'INFORME EQUIPO TÉCNICO'], filas: [
    ['EDT 904 LOS ALAMOS', 'ENTREGADA EN LA REGIÓN', '$4,000,000.00', '1A', '140900100', 'BIEN', 'BIEN'],
    ['EDT 901', 'ENTREGADO A LA ESCUELA', '$6,000,000.00', '3', '140900200', '', 'MAL'],
    ['E.D.T. N° 903 DE RÍO CUARTO', 'ENTREGADO A ENZO ORTIZ', '$5,000,000.00', '4', '140900400', 'BIEN', 'BIEN'],
    ['ESCUELA DE ENFERMERIA', 'ENTREGADO AL DIRECTOR', '$2,000,000.00', 'SUPERIOR', '140900600', 'MAL', ''],
    ['EDT 902', 'SE ENTREGA EN REGION 5', '$5,000,000.00', '5', '', 'BIEN', 'BIEN'],
    ['ESFP VALLE VERDE', 'SE ENTREGA EN REGION 8', '$1,500,000.00', '8', '140900500', 'BIEN', 'BIEN']
  ] },
  V1013: { hoja: 'Julio 2026', enc: ['Región', 'Escuela', 'Matrícula total', 'Promovidos', 'Con 3 o más materias previas'], filas: [
    ['3', 'E.D.T. N° 901', '498', '420', '31'],
    ['1A', 'EDT N° 904', '412', '380', '12'],
    ['4', 'EDT 903', '688', '590', '44'],
    ['8', 'ESFP Valle Verde', '91', '80', '3'],
    ['9', 'Escuela Agrotécnica La Pradera', '150', '130', '9']
  ] }
};

const MAPEOS = {
  V1015: { hoja: 'ESCUELAS GENERAL', filaEncabezado: 1, colCue: 2, colNombre: 3, esPadron: true, columnas: [{ c: 0, n: 'REGION', e: 'Región' }, { c: 1, n: 'SUPERVISOR/A', e: '' }, { c: 4, n: 'NOMBRE DE LA ESCUELA', e: '' }, { c: 5, n: 'Localidad', e: 'Localidad' }, { c: 9, n: 'Matrícula', e: 'Matrícula' }] },
  V1009: { hoja: 'Hoja1', filaEncabezado: 1, colCue: 4, colNombre: 0, esPadron: false, columnas: [{ c: 1, n: 'UBICACIÓN TARJETA', e: 'Estado de la tarjeta Fondo' }, { c: 2, n: 'Monto recibido', e: '' }, { c: 3, n: 'REGIÓN', e: 'Región' }, { c: 5, n: 'INFORME UEJ', e: '' }, { c: 6, n: 'INFORME EQUIPO TÉCNICO', e: '' }] },
  V1013: { hoja: 'Julio 2026', filaEncabezado: 1, colCue: -1, colNombre: 1, esPadron: false, columnas: [{ c: 0, n: 'Región', e: 'Región' }, { c: 2, n: 'Matrícula total', e: 'Matrícula' }, { c: 3, n: 'Promovidos', e: '' }, { c: 4, n: 'Con 3 o más materias previas', e: '' }] }
};

const SENSIBLE = /dni|cuil|cuit|tel[eé]f|celular|e-?mail|correo|mail|contrase|cbu|cuenta|sueldo|salario/i;
const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
export function normCue(v) {
  const d = String(v ?? '').replace(/\.0+$/, '').replace(/\D/g, '');
  if (/^14\d{5}$/.test(d)) return d + '00';
  if (/^14\d{7}$/.test(d)) return d;
  return '';
}
export function claveNombre(texto) {
  const t = sinTildes(texto).toUpperCase().replace(/[.,;:"'“”«»()[\]]/g, ' ').replace(/\bN\s*[°ºO]\s*/g, ' ').replace(/\bNRO\b|\bNUMERO\b/g, ' ').replace(/[°º]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const m = t.match(/^([A-Z][A-Z ]*?)\s*(\d+)/);
  if (m) {
    const sigla = m[1].split(' ').filter((w) => w && w !== 'N' && w !== 'DE' && w !== 'LA').join('');
    if (sigla && sigla.length <= 10) return sigla + '-' + Number(m[2]);
  }
  return 'TXT-' + t.replace(/[^A-Z0-9]/g, '');
}
const textoAlias = (t) => sinTildes(t).toUpperCase().replace(/[^A-Z0-9]/g, '');

let escuelas = {};
let registros = [];
let sinEmparejar = [];
const alias = {};
const lectura = {};
let ultimaLectura = '';
const ahora = () => new Date().toISOString().slice(0, 19);

function consolidar(fuentes) {
  escuelas = {}; registros = []; sinEmparejar = [];
  const ids = Object.keys(MAPEOS).sort((a, b) => (MAPEOS[b].esPadron ? 1 : 0) - (MAPEOS[a].esPadron ? 1 : 0));
  ids.forEach((id) => {
    const m = MAPEOS[id];
    const t = TABLAS[id];
    if (!t) return;
    const porClave = {};
    Object.values(escuelas).forEach((e) => e.claves.forEach((k) => { porClave[k] = porClave[k] && porClave[k] !== e.cue ? 'AMBIGUA' : e.cue; }));
    const encN = t.enc.map((h) => sinTildes(h).toLowerCase());
    const col = (re) => encN.findIndex((h) => re.test(h));
    const cReg = col(/^region|^zona/), cLoc = col(/localidad/), cDep = col(/departamento/);
    let emp = 0;
    t.filas.forEach((fila, i) => {
      const nro = m.filaEncabezado + 1 + i;
      const nombre = m.colNombre >= 0 ? fila[m.colNombre] : '';
      let cue = m.colCue >= 0 ? normCue(fila[m.colCue]) : '';
      if (!cue && nombre) { const k = claveNombre(nombre); cue = alias[textoAlias(nombre)] || (porClave[k] && porClave[k] !== 'AMBIGUA' ? porClave[k] : ''); }
      if (!cue) { sinEmparejar.push({ fuenteId: id, hoja: t.hoja, fila: String(nro), texto: nombre }); return; }
      emp++;
      if (!escuelas[cue] || m.esPadron) {
        const e = escuelas[cue] || { cue, claves: [] };
        if (m.esPadron || !e.nombre) e.nombre = [nombre, m.esPadron ? fila[4] : ''].filter(Boolean).join(' · ');
        if (cReg >= 0) e.region = fila[cReg];
        if (cLoc >= 0) e.localidad = fila[cLoc];
        if (cDep >= 0) e.departamento = fila[cDep];
        e.nivel = e.nivel || (/superior|enfermeria|instituto|normal/i.test(nombre) || e.region === 'SUPERIOR' ? 'Superior' : 'Secundaria');
        e.origen = m.esPadron ? 'Padrón' : (e.origen || (fuentes.find((f) => f.id === id) || {}).nombre);
        escuelas[cue] = e;
      }
      const k = claveNombre(nombre);
      if (k && !escuelas[cue].claves.includes(k)) escuelas[cue].claves.push(k);
      registros.push({ cue, fuenteId: id, hoja: t.hoja, fila: nro, valores: m.columnas.map((c) => [c.n, String(fila[c.c] ?? ''), c.e || '']).filter((v) => v[1] !== '') });
    });
    lectura[id] = { ultima: ahora(), filas: t.filas.length, emparejadas: emp };
  });
  ultimaLectura = ahora();
}

export function datosDemo(accion, d, fuentes) {
  const fuente = (id) => fuentes.find((f) => f.id === id) || {};
  const marcar = () => Object.keys(MAPEOS).forEach((id) => Object.assign(fuente(id), { mapeado: true, modo: 'indicadores', esPadron: !!MAPEOS[id].esPadron, filas: (lectura[id] || {}).filas || 0, emparejadas: (lectura[id] || {}).emparejadas || 0 }));
  switch (accion) {
    case 'fuente.vistaPrevia': {
      const t = TABLAS[d.id] || { hoja: 'Hoja 1', enc: ['Escuela', 'CUE', 'Dato'], filas: [['EDT 901', '140900200', 'Ejemplo']] };
      return {
        hojas: [t.hoja, 'Resumen'], hoja: t.hoja, filaEncabezado: 1, encabezados: t.enc, muestra: t.filas.slice(0, 6), totalFilas: t.filas.length,
        sugerencia: { colCue: t.enc.findIndex((h) => /^cue/i.test(h)), colNombre: t.enc.findIndex((h) => /escuela|denominaci|nombre/i.test(h)), sensibles: t.enc.map((h, i) => (SENSIBLE.test(h) ? i : -1)).filter((i) => i >= 0) },
        actual: MAPEOS[d.id] || { hoja: '', filaEncabezado: 1, colCue: -1, colNombre: -1, columnas: [], esPadron: false }
      };
    }
    case 'fuente.mapear': {
      MAPEOS[d.id] = { ...d.mapeo };
      if (!TABLAS[d.id]) TABLAS[d.id] = { hoja: 'Hoja 1', enc: ['Escuela', 'CUE', 'Dato'], filas: [['EDT 901', '140900200', 'Ejemplo']] };
      const f = fuente(d.id); Object.assign(f, { mapeado: true, modo: f.modo === 'link' ? 'indicadores' : f.modo, esPadron: !!d.mapeo.esPadron, estado: 'Configurado' });
      return JSON.parse(JSON.stringify(f));
    }
    case 'datos.actualizar': {
      consolidar(fuentes); marcar();
      return { leidos: Object.keys(MAPEOS).map((id) => ({ nombre: fuente(id).nombre, filas: lectura[id].filas, emparejadas: lectura[id].emparejadas, sinEmparejar: sinEmparejar.filter((s) => s.fuenteId === id).length })), faltan: 0, errores: [], escuelas: Object.keys(escuelas).length };
    }
    case 'datos.resumen': {
      if (!ultimaLectura) { consolidar(fuentes); marcar(); }
      return JSON.parse(JSON.stringify({
        ultimaLectura,
        escuelas: Object.values(escuelas).map((e) => ({ cue: e.cue, nombre: e.nombre, region: e.region, localidad: e.localidad, departamento: e.departamento, nivel: e.nivel, fuentes: new Set(registros.filter((r) => r.cue === e.cue).map((r) => r.fuenteId)).size })),
        archivos: Object.keys(MAPEOS).map((id) => ({
          id, nombre: fuente(id).nombre, area: fuente(id).area, tema: fuente(id).tema, url: fuente(id).url, esPadron: !!MAPEOS[id].esPadron,
          filas: (lectura[id] || {}).filas || 0, emparejadas: (lectura[id] || {}).emparejadas || 0, escuelas: new Set(registros.filter((r) => r.fuenteId === id).map((r) => r.cue)).size,
          sinEmparejar: sinEmparejar.filter((s) => s.fuenteId === id).length, ultimaLectura: (lectura[id] || {}).ultima || '', modificado: '', etiquetas: MAPEOS[id].columnas.filter((c) => c.e).map((c) => c.e), columnas: MAPEOS[id].columnas.length, pendiente: !lectura[id]
        })),
        sinEmparejar, totalSinEmparejar: sinEmparejar.length
      }));
    }
    case 'datos.ficha': {
      const e = escuelas[normCue(d.cue)];
      if (!e) { const err = new Error('No hay datos de esa escuela todavía.'); err.codigo = 'NO_ENCONTRADO'; throw err; }
      const propios = registros.filter((r) => r.cue === e.cue);
      const porFuente = {};
      propios.forEach((r) => { (porFuente[r.fuenteId] = porFuente[r.fuenteId] || []).push({ hoja: r.hoja, fila: r.fila, valores: r.valores, leido: ultimaLectura }); });
      const salida = Object.keys(porFuente).map((id) => ({ id, nombre: fuente(id).nombre, area: fuente(id).area, url: fuente(id).url, modificado: '', esPadron: !!MAPEOS[id].esPadron, filas: porFuente[id] }))
        .sort((a, b) => (b.esPadron - a.esPadron) || a.nombre.localeCompare(b.nombre));
      const comunes = {};
      salida.forEach((s) => s.filas.forEach((fl) => fl.valores.forEach((v) => { if (v[2]) (comunes[v[2]] = comunes[v[2]] || []).push({ fuente: s.nombre, fuenteId: s.id, columna: v[0], valor: v[1], hoja: fl.hoja, fila: fl.fila }); })));
      const normal = (x) => (/^[\s$\d.,-]+$/.test(x) && /\d/.test(x) ? 'N' + Number(String(x).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')) : 'T' + textoAlias(x));
      return JSON.parse(JSON.stringify({
        escuela: { cue: e.cue, nombre: e.nombre, region: e.region, localidad: e.localidad, departamento: e.departamento, nivel: e.nivel, origen: e.origen },
        fuentes: salida,
        comparacion: Object.keys(comunes).sort().map((et) => ({ etiqueta: et, valores: comunes[et], difiere: new Set(comunes[et].map((v) => normal(v.valor))).size > 1 }))
      }));
    }
    case 'datos.asignar': {
      const cue = normCue(d.cue);
      if (!cue) { const err = new Error('El CUE tiene que tener 9 dígitos y empezar con 14.'); err.codigo = 'DATOS'; throw err; }
      alias[textoAlias(d.texto)] = cue;
      if (!escuelas[cue]) escuelas[cue] = { cue, nombre: d.texto, claves: [], nivel: 'Secundaria', origen: 'Asignado a mano' };
      return { texto: d.texto, cue, archivos: 1 };
    }
    case 'datos.indicadores':
    case 'datos.indicadoresActualizar': {
      if (!ultimaLectura) { consolidar(fuentes); marcar(); }
      return JSON.parse(JSON.stringify(indicadoresDemo()));
    }
    case 'datos.cuadro': {
      if (!ultimaLectura) { consolidar(fuentes); marcar(); }
      return JSON.parse(JSON.stringify(cuadroDemo()));
    }
    default: return undefined;
  }
}

// Informes de ejemplo (cifras inventadas): mismo formato que devuelve el servidor.
function informeDemo(id, titulo, fuente, extra) {
  return Object.assign({ id, titulo, fuente: { nombre: fuente, url: '#', area: '' }, leido: ultimaLectura, cifras: [], graficos: [], cuadros: [], notas: [], campos: [], detalle: null }, extra);
}
function indicadoresDemo() {
  const lista = Object.values(escuelas);
  const tipo = (e) => (e.nivel === 'Superior' ? 'Superior' : /ESFP/i.test(e.nombre) ? 'ESFP' : 'Técnica');
  const porTipo = {}; lista.forEach((e) => { porTipo[tipo(e)] = (porTipo[tipo(e)] || 0) + 1; });
  const det = (columnas, filas, hoja) => ({ titulo: 'Detalle', columnas, filas, origen: filas.map((f, i) => [hoja, i + 2]) });
  return {
    ultimaLectura,
    informes: [
      informeDemo('instituciones', 'Instituciones', 'Base del sistema', {
        cifras: [{ valor: lista.length, texto: 'instituciones en total', destacar: true }].concat(Object.keys(porTipo).map((t) => ({ valor: porTipo[t], texto: t }))),
        graficos: [{ titulo: 'Instituciones por tipo', barras: Object.keys(porTipo).map((t) => ({ e: t, v: porTipo[t] })) }],
        detalle: det(['CUE', 'Institución', 'Tipo', 'Región'], lista.map((e) => [e.cue, e.nombre, tipo(e), e.region || '']), 'Padrón'),
        notas: ['Ejemplo de demostración.']
      }),
      informeDemo('pasantias', 'Pasantías y prácticas profesionalizantes', 'comparativa de pasantias (ejemplo)', {
        cifras: [{ valor: 120, texto: 'estudiantes en 2024', detalle: '4 de 6 escuelas con pasantes' }, { valor: 150, texto: 'estudiantes en 2025', detalle: '5 de 6 escuelas · +25 % que 2024' }, { valor: 98, texto: 'estudiantes en 2026', detalle: 'listado hasta el 7-10', destacar: true }],
        graficos: [{ titulo: 'Estudiantes por ciclo lectivo', tipo: 'columnas', barras: [{ e: '2024', v: 120 }, { e: '2025', v: 150 }, { e: '2026 (parcial)', v: 98 }] },
          { titulo: 'Estudiantes en 2025 por tipo de escuela', barras: [{ e: 'Técnica', v: 130 }, { e: 'ESFP', v: 20 }] },
          { titulo: '2026: estudiantes por especialidad', barras: [{ e: 'Electromecánica', v: 40 }, { e: 'Producción agropecuaria', v: 32 }, { e: 'Informática', v: 26 }] }],
        detalle: det(['Ciclo lectivo', 'CUE', 'Escuela', 'Estudiantes'], lista.slice(0, 4).map((e, i) => ['2025', e.cue, e.nombre, 20 + i * 7]), '2025'),
        campos: [{ id: 'pas_2025', titulo: 'Pasantías 2025 (estudiantes)' }]
      }),
      informeDemo('atm', 'Aulas móviles', 'AM 2026 (ejemplo)', {
        cifras: [{ valor: 2, texto: 'aulas taller móviles', detalle: '2 operativas', destacar: true }, { valor: 2, texto: 'cursos' }, { valor: 60, texto: 'inscriptos' }],
        cuadros: [{ titulo: 'Dónde estuvo, dónde está y a dónde va cada aula', columnas: ['AM', 'Especialidad', 'Dónde estuvo', 'Dónde está', 'A dónde va', 'Curso', 'Inscriptos'], filas: [['AM 13', 'Metalmecánica', 'Sin registro', 'Pueblo Norte', 'Pueblo Sur', 'Auxiliar de tornero', 30], ['AM 48', 'Instalaciones domiciliarias', 'Sin registro', 'Villa Este', 'Villa Oeste', 'Instalaciones eléctricas', 30]] }],
        graficos: [{ titulo: 'Inscriptos por aula', barras: [{ e: 'AM 13 · Pueblo Norte', v: 30 }, { e: 'AM 48 · Villa Este', v: 30 }] }],
        detalle: det(['AM', 'Dónde está', 'A dónde va'], [['AM 13', 'Pueblo Norte', 'Pueblo Sur'], ['AM 48', 'Villa Este', 'Villa Oeste']], 'Ubicaciones_AM'),
        notas: ['El archivo solo tiene la ubicación actual de cada aula.']
      }),
      informeDemo('forte', 'Fondo · Fondo de equipamiento', 'Seguimiento Fondo de equipamiento (ejemplo)', {
        cifras: [{ valor: 5, texto: 'escuelas con Fondo', destacar: true }, { valor: 30500000, texto: 'monto informado', formato: 'pesos' }],
        graficos: [{ titulo: 'Dónde está cada tarjeta', barras: [{ e: 'Entregada', v: 3 }, { e: 'En la región', v: 2 }] }],
        campos: [{ id: 'forte', titulo: 'Fondo: ¿está en el seguimiento?' }]
      })
    ]
  };
}
function cuadroDemo() {
  const campos = [{ id: 'cue', titulo: 'CUE', grupo: 'Institución' }, { id: 'nombre', titulo: 'Institución', grupo: 'Institución' }, { id: 'tipo', titulo: 'Tipo', grupo: 'Institución' }, { id: 'region', titulo: 'Región', grupo: 'Institución' },
    { id: 'pas_2025', titulo: 'Pasantías 2025 (estudiantes)', grupo: 'Pasantías', fuente: 'pasantias' }, { id: 'forte', titulo: 'Fondo: ¿está en el seguimiento?', grupo: 'Fondo', fuente: 'forte' }];
  const filas = Object.values(escuelas).map((e, i) => ({ v: { cue: e.cue, nombre: e.nombre, tipo: e.nivel === 'Superior' ? 'Superior' : 'Técnica', region: e.region || '', pas_2025: 20 + i * 3, forte: i % 2 ? 'Sí' : '' }, o: { pas_2025: ['pasantias', '2025', i + 2], forte: i % 2 ? ['forte', 'Hoja1', i + 2] : undefined } }));
  return { campos, fuentes: { pasantias: { nombre: 'comparativa de pasantias (ejemplo)' }, forte: { nombre: 'Seguimiento Fondo de equipamiento (ejemplo)' } }, filas };
}

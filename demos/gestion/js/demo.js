// MODO DEMOSTRACIÓN: imita al servidor con datos de ejemplo en memoria (nada se guarda).
// Todos los nombres, áreas, tareas y cifras de esta copia son inventados.

const AREAS = ['Dirección', 'Administración', 'Comercial', 'Operaciones', 'Legales', 'Personas', 'Comunicación', 'Capacitación', 'Proyectos', 'Calidad'];
const EJES = ['Repositorio', 'Seguimiento de trámites', 'Fondos y rendiciones', 'Clientes y alianzas', 'Plataformas', 'Comunicación', 'Capacitación', 'Agenda y eventos', 'Normativa'];

const P = (id, nombre, corto, areas, rol = 'Referente') => ({ id, nombre, nombreCorto: corto, areas, telefono: '', rol, avisos: true, activo: true, emails: [] });
const integrantes = [
  P('IN-demo', 'Usuario Demo', 'Demo', ['Proyectos'], 'Administrador'),
  P('IN-laura', 'Laura Benítez', 'Laura', ['Comunicación'], 'Administrador'),
  P('IN-martin', 'Martín Ferrer', 'Martín', ['Dirección']),
  P('IN-sofia', 'Sofía Acosta', 'Sofía', ['Operaciones']),
  P('IN-pablo', 'Pablo Ríos', 'Pablo', ['Comercial']),
  P('IN-carla', 'Carla Medina', 'Carla', ['Personas']),
  P('IN-lucia', 'Lucía Torres', 'Lucía', ['Administración']),
  P('IN-dpaz', 'Diego Paz', 'Diego', ['Legales']),
  P('IN-andrea', 'Andrea Sosa', 'Andrea', ['Capacitación']),
  P('IN-tomas', 'Tomás Herrera', 'Tomás', ['Calidad']),
  P('IN-valeria', 'Valeria Luna', 'Valeria', ['Comercial'])
];
integrantes[0].emails = ['invitado@demo.ejemplo'];

const ahora = () => new Date().toISOString().slice(0, 19);
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
let n = 100;
const id = (p) => p + '-' + (++n);

const actas = [
  { id: 'AC-1', numero: 1, fecha: dia(-14), titulo: 'Reunión semanal de equipo', modalidad: 'Presencial y virtual', resumen: 'Presentación del tablero de tareas y del repositorio común. Acuerdos: cada área carga sus pendientes y comparte sus planillas como lector.', linkDocumento: '', mensajeWhatsApp: '', creadoPor: 'IN-demo' },
  { id: 'AC-2', numero: 2, fecha: dia(-7), titulo: 'Reunión semanal de equipo', modalidad: 'Presencial', resumen: 'Avances de cada área y agenda del mes. Se acuerda un calendario unificado y un seguimiento de trámites con alertas.', linkDocumento: '', mensajeWhatsApp: '', creadoPor: 'IN-demo' }
];

const T = (titulo, areas, columna, eje, actaId, estadoOriginal, extra = {}) => ({
  id: id('TA'), titulo, descripcion: '', columna, estadoOriginal, areas, responsables: [], fechaLimite: '', eje, actaId,
  orden: n, creadoPor: 'IN-demo', creado: (actaId === 'AC-1' ? dia(-14) : dia(-7)) + 'T13:00:00', actualizado: ahora(), completada: columna === 'completado' ? dia(-3) + 'T10:00:00' : '', ...extra
});
const tareas = [
  T('Revisar permisos de acceso de los archivos compartidos', ['Operaciones', 'Legales', 'Personas'], 'enproceso', 'Repositorio', 'AC-1', 'Pendiente', { fechaLimite: dia(3) }),
  T('Seguimiento con alertas para trámites demorados', ['Administración', 'Legales'], 'porhacer', 'Seguimiento de trámites', 'AC-2', 'A diseñar'),
  T('Reunión sobre seguimiento de trámites con Personas', ['Dirección'], 'porhacer', 'Seguimiento de trámites', 'AC-2', 'A convocar'),
  T('Presentar la nueva plataforma de clientes', ['Comercial'], 'enproceso', 'Plataformas', 'AC-2', 'Esta semana', { responsables: ['IN-pablo'], fechaLimite: dia(2) }),
  T('Sumar asesoramiento legal al formulario de alianzas', ['Legales'], 'porhacer', 'Clientes y alianzas', 'AC-2', 'Pendiente'),
  T('Organizar la jornada de puertas abiertas', ['Operaciones'], 'enproceso', 'Agenda y eventos', 'AC-2', 'En organización', { responsables: ['IN-sofia'] }),
  T('Actualizar la página web institucional', ['Comunicación'], 'bloqueado', 'Comunicación', 'AC-2', 'En gestión'),
  T('Calendario unificado de eventos', ['Operaciones', 'Comercial'], 'enproceso', 'Agenda y eventos', 'AC-1', 'A definir', { responsables: ['IN-demo'] }),
  T('Gráficos automáticos de las planillas de fondos', ['Administración'], 'porhacer', 'Fondos y rendiciones', 'AC-2', 'Pendiente', { responsables: ['IN-lucia'] }),
  T('Cerrar las rendiciones del trimestre', ['Administración'], 'enproceso', 'Fondos y rendiciones', 'AC-2', 'En gestión', { fechaLimite: dia(10) }),
  T('Capacitación regional para coordinadores', ['Personas', 'Capacitación'], 'porhacer', 'Capacitación', 'AC-2', 'A organizar'),
  T('Crear registro de horas extra', ['Personas'], 'completado', 'Seguimiento de trámites', 'AC-1', 'Pendiente', { responsables: ['IN-carla'] }),
  T('Compartir manuales de calidad en el repositorio', ['Calidad'], 'completado', 'Repositorio', 'AC-1', 'Pendiente', { responsables: ['IN-tomas'] })
];

const agendas = [
  { id: 'AG-1', nombre: 'Eventos del mes', area: 'Comunicación', url: '#', hoja: 'Hoja 1', filaEncabezado: 1, colFecha: 'Fecha', colTitulo: 'Evento', colHoraInicio: 'Horario', colHoraFin: '', colLugar: 'Lugar', colDescripcion: '', color: '#54A450', activa: true },
  { id: 'AG-2', nombre: 'Calendario de operaciones', area: 'Operaciones', url: '#', hoja: 'Calendario', filaEncabezado: 1, colFecha: 'Fecha', colTitulo: 'Actividad', colHoraInicio: '', colHoraFin: '', colLugar: 'Lugar', colDescripcion: '', color: '#66AADE', activa: true }
];

const E = (titulo, fecha, extra = {}) => ({
  id: extra.id || id('EV'), externo: false, agendaId: 'sistema', agendaNombre: 'Agenda del sistema', color: '#00427F', titulo, fecha, fechaFin: '', horaInicio: '', horaFin: '',
  lugar: '', descripcion: '', area: 'Dirección', link: '', participantes: [], desayuno: [], otros: [], creadoPor: 'IN-demo', editable: true, ...extra
});
const EX = (ag, titulo, fecha, extra = {}) => E(titulo, fecha, { id: ag.id + '|' + (++n), externo: true, agendaId: ag.id, agendaNombre: ag.nombre, color: ag.color, area: ag.area, urlOrigen: ag.url, ...extra });
const eventos = [
  E('Reunión semanal de equipo', dia(-7), { horaInicio: '10:00', horaFin: '12:00', lugar: 'Sala de reuniones y Meet' }),
  E('Reunión semanal de equipo', dia(0), { horaInicio: '10:00', horaFin: '12:00', lugar: 'Sala de reuniones y Meet', desayuno: ['IN-lucia', 'IN-dpaz'] }),
  E('Reunión semanal de equipo', dia(7), { horaInicio: '10:00', horaFin: '12:00', lugar: 'Sala de reuniones y Meet', participantes: integrantes.map((i) => i.id).slice(0, 6) }),
  E('Reunión semanal de equipo', dia(14), { horaInicio: '10:00', horaFin: '12:00', lugar: 'Sala de reuniones y Meet' }),
  EX(agendas[0], 'Charla de seguridad e higiene', dia(1), { lugar: 'Auditorio' }),
  EX(agendas[0], 'Taller de comunicación digital', dia(2), { lugar: 'Sala 2' }),
  EX(agendas[1], 'Llegada de equipamiento', dia(3), { lugar: 'Depósito central' }),
  EX(agendas[1], 'Visitas a sucursales', dia(5), { fechaFin: dia(6), lugar: 'Zona norte' }),
  EX(agendas[1], 'Feria de la industria', dia(8), { horaInicio: '09:00', horaFin: '17:00', lugar: 'Predio ferial', participantes: ['IN-sofia', 'IN-valeria'] }),
  EX(agendas[0], 'Jornada de puertas abiertas', dia(9), { lugar: 'Sede central' }),
  E('Reunión con clientes', dia(4), { area: 'Comercial', horaInicio: '10:00' })
];

const nombresFuentes = [
  ['Convenios vigentes', 'Comercial', 'Planilla Google', 'Clientes y alianzas'],
  ['Legajos del personal 2026', 'Personas', 'Excel', 'Personas'],
  ['Horas y licencias 2026', 'Personas', 'Excel', 'Personas'],
  ['Catálogo de servicios', 'Comercial', 'Excel', 'Servicios'],
  ['Resoluciones internas', 'Legales', 'Carpeta', 'Normativa'],
  ['Calendario de operaciones', 'Operaciones', 'Excel', 'Agenda'],
  ['Solicitudes de clientes 2027', 'Comercial', 'Planilla Google', 'Clientes'],
  ['Proyectos en curso', 'Proyectos', 'Planilla Google', 'Proyectos'],
  ['Informes de visitas', 'Operaciones', 'Carpeta', 'Visitas'],
  ['Fondo de equipamiento', 'Administración', 'Excel', 'Fondos'],
  ['Rendiciones del trimestre', 'Administración', 'Excel', 'Fondos'],
  ['Seguimiento legal', 'Legales', 'Planilla Google', 'Legales'],
  ['Eventos del mes', 'Comunicación', 'Excel', 'Agenda'],
  ['Indicadores de sedes', 'Calidad', 'Planilla Google', 'Indicadores'],
  ['Padrón de sedes por zona', 'Operaciones', 'Planilla Google', 'Padrón de sedes'],
  ['Aulas móviles 2026', 'Capacitación', 'Excel', 'Capacitación'],
  ['Comparativa de prácticas 24-25-26', 'Capacitación', 'Excel', 'Capacitación']
];
const fuentes = nombresFuentes.map((f, i) => ({
  id: 'V' + (1000 + i), nombre: f[0], area: f[1], url: '#', tipo: f[2], categoria: f[2] === 'Carpeta' ? 'Carpeta' : 'Base de datos',
  programa: f[3], descripcion: '', cargadoPor: '', fechaAlta: dia(-30 + i), ultimaEdicion: '', estado: i > 14 ? 'Nuevo' : 'Configurado', modo: 'link', tema: f[3], salud: i === 11 ? 'sin_acceso' : 'ok'
}));

const comentarios = [{ id: 'CO-1', tipo: 'tarea', refId: tareas[0].id, autorId: 'IN-sofia', texto: 'Ya revisé los de Operaciones. @Demo faltan los de Personas.', fecha: dia(-1) + 'T11:20:00' }];
const notificaciones = [
  { id: 'NO-1', texto: 'Sofía te mencionó: «Ya revisé los de Operaciones…»', vista: 'tablero', refId: tareas[0].id, fecha: dia(-1) + 'T11:20:00', leida: false },
  { id: 'NO-2', texto: '2 archivo(s) nuevo(s) en Constelación para configurar', vista: 'constelacion', refId: '', fecha: dia(0) + 'T08:06:00', leida: false }
];
const solicitudes = [{ email: 'nuevo.integrante@ejemplo.com', primera: dia(-2) + 'T09:11:00', ultima: dia(-2) + 'T09:11:00' }];
const config = {
  constelacionUrl: '#', constelacionFormUrl: '#', gestorEncuentrosUrl: '#', urlSitio: '#',
  ultimaSincronizacion: new Date(Date.now() - 42 * 60000).toISOString().slice(0, 19),
  areas: AREAS, ejes: EJES, whatsappNumero: '', constelacionId: 'demo', constelacionHoja: 'Vinculos'
};
const papelera = [];
const sugerencias = [
  { id: 'SG-1', tipo: 'indicador', titulo: 'Sedes con prácticas por zona', detalle: 'Para saber en qué zonas faltan convenios y planificar las visitas.', para: 'Dirección', fuente: 'Comparativa de prácticas 24-25-26', area: 'Capacitación', autorId: 'IN-sofia', apoyos: ['IN-laura'], estado: 'En análisis', respuesta: '', respondidoPor: '', creado: dia(-12) + 'T10:12:00', actualizado: '' },
  { id: 'SG-2', tipo: 'indicador', titulo: 'Clientes nuevos 2025 vs 2026', detalle: 'Cuántos clientes ganamos o perdimos por servicio.', para: 'Todo el equipo', fuente: 'Solicitudes de clientes 2027', area: 'Comercial', autorId: 'IN-laura', apoyos: [], estado: 'Nueva', respuesta: '', respondidoPor: '', creado: dia(-5) + 'T15:40:00', actualizado: '' },
  { id: 'SG-3', tipo: 'mejora', titulo: 'Poder filtrar la agenda por zona', detalle: '', para: '', fuente: '', area: '', autorId: 'IN-sofia', apoyos: ['IN-demo', 'IN-laura'], estado: 'Hecha', respuesta: 'Ya está en la agenda, en el filtro de área.', respondidoPor: 'IN-demo', creado: dia(-20) + 'T09:00:00', actualizado: '' }
];
const auditoria = [{ fecha: ahora(), email: 'invitado@demo.ejemplo', accion: 'sincronizar', tabla: 'Fuentes', refId: '', detalle: '17 vínculos' }];

const yo = integrantes[0];
const copia = (x) => JSON.parse(JSON.stringify(x));
const esperar = () => new Promise((r) => setTimeout(r, 180));
function fallar(m) { const e = new Error(m); e.codigo = 'DEMO'; throw e; }

export async function llamar(accion, d = {}) {
  await esperar();
  switch (accion) {
    case 'inicio':
      return copia({ yo, config, integrantes, tareas, actas, fuentes, agendas, notificaciones, solicitudes });
    case 'agenda.eventos':
      return copia({ eventos: eventos.filter((e) => e.fecha <= d.hasta && (e.fechaFin || e.fecha) >= d.desde && (e.agendaId === 'sistema' || agendas.some((a) => a.id === e.agendaId && a.activa))).sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio)), avisos: [] });
    case 'evento.guardar': {
      const ev = d.evento;
      const previo = eventos.find((e) => e.id === ev.id);
      if (previo && previo.externo) { Object.assign(previo, { participantes: ev.participantes, desayuno: ev.desayuno, otros: ev.otros || [], link: ev.link }); return { id: previo.id }; }
      const nuevo = previo || E('', ev.fecha);
      Object.assign(nuevo, { titulo: ev.titulo, fecha: ev.fecha, fechaFin: ev.fechaFin, horaInicio: ev.horaInicio, horaFin: ev.horaFin, lugar: ev.lugar, descripcion: ev.descripcion, area: ev.area, link: ev.link, participantes: ev.participantes, desayuno: ev.desayuno, otros: ev.otros || [] });
      if (!previo) eventos.push(nuevo);
      return { id: nuevo.id };
    }
    case 'evento.subirAdjunto': return { url: 'https://drive.google.com/file/d/demo-invitacion-0000000000/view', id: 'demo' };
    case 'evento.participar': { const ev = eventos.find((e) => e.id === d.id); const l = ev ? ev.participantes.filter((x) => x !== 'IN-demo') : []; if (d.sumarme !== false) l.push('IN-demo'); if (ev) ev.participantes = l; return { id: d.id, participantes: l }; }
    case 'evento.eliminar': { const i = eventos.findIndex((e) => e.id === d.id); if (i >= 0) papelera.push({ tabla: 'Eventos', id: d.id, titulo: eventos[i].titulo, eliminado: ahora(), dato: eventos.splice(i, 1)[0] }); return { id: d.id }; }
    case 'agendas.vistaPrevia':
      return { fileId: 'demo', hojas: ['Hoja 1'], hoja: 'Hoja 1', encabezados: ['Fecha', 'Horario', 'Evento', 'Lugar', 'Observaciones'], muestra: [['16/10/2026', '9 a 17', 'Feria de la industria', 'Predio ferial', ''], ['22/10/2026', '', 'Proyectos', '', '']] };
    case 'agendas.guardar': {
      const a = d.agenda;
      const previa = agendas.find((x) => x.id === a.id);
      const r = previa || { id: id('AG'), color: '#66AADE' };
      Object.assign(r, a, { id: r.id });
      if (!previa) agendas.push(r);
      return copia(r);
    }
    case 'agendas.eliminar': { const i = agendas.findIndex((x) => x.id === d.id); if (i >= 0) agendas.splice(i, 1); return { id: d.id }; }
    case 'tarea.guardar': {
      const t = d.tarea;
      const previa = tareas.find((x) => x.id === t.id);
      const r = previa || { id: id('TA'), creadoPor: yo.id, creado: ahora(), orden: Date.now() };
      Object.assign(r, { titulo: t.titulo, descripcion: t.descripcion, fechaLimite: t.fechaLimite, eje: t.eje, estadoOriginal: t.estadoOriginal, actaId: t.actaId, columna: t.columna || 'porhacer', areas: t.areas, responsables: t.responsables, actualizado: ahora() });
      r.completada = r.columna === 'completado' ? (r.completada || ahora()) : '';
      if (!previa) tareas.push(r);
      return copia(r);
    }
    case 'tarea.mover': {
      const t = tareas.find((x) => x.id === d.id) || fallar('La tarea no existe.');
      t.columna = d.columna; t.orden = d.orden || Date.now(); t.completada = d.columna === 'completado' ? ahora() : '';
      return copia(t);
    }
    case 'tarea.eliminar': { const i = tareas.findIndex((x) => x.id === d.id); if (i >= 0) papelera.push({ tabla: 'Tareas', id: d.id, titulo: tareas[i].titulo, eliminado: ahora(), dato: tareas.splice(i, 1)[0] }); return { id: d.id }; }
    case 'comentarios.listar': return copia(comentarios.filter((c) => c.tipo === d.tipo && c.refId === d.refId));
    case 'comentario.agregar': { const c = { id: id('CO'), tipo: d.tipo, refId: d.refId, autorId: yo.id, texto: d.texto, fecha: ahora() }; comentarios.push(c); return copia(c); }
    case 'comentario.eliminar': { const i = comentarios.findIndex((x) => x.id === d.id); if (i >= 0) comentarios.splice(i, 1); return { id: d.id }; }
    case 'acta.guardar': {
      const a = d.acta;
      const previa = actas.find((x) => x.id === a.id);
      const r = previa || { id: id('AC'), numero: actas.reduce((m, x) => Math.max(m, x.numero), 0) + 1, creadoPor: yo.id };
      Object.assign(r, { numero: Number(a.numero) || r.numero, fecha: a.fecha, titulo: a.titulo, modalidad: a.modalidad, resumen: a.resumen, linkDocumento: /^https?:\/\//.test(a.linkDocumento || '') ? a.linkDocumento : '', mensajeWhatsApp: a.mensajeWhatsApp || '' });
      if (!previa) actas.push(r);
      return copia(r);
    }
    case 'acta.eliminar': { const i = actas.findIndex((x) => x.id === d.id); if (i >= 0) papelera.push({ tabla: 'Actas', id: d.id, titulo: 'Acta N° ' + actas[i].numero, eliminado: ahora(), dato: actas.splice(i, 1)[0] }); return { id: d.id }; }
    case 'acta.subirArchivo': return { url: 'https://drive.google.com/', id: 'demo' };
    case 'constelacion.sincronizar':
      config.ultimaSincronizacion = ahora();
      return copia({ ultimaSincronizacion: config.ultimaSincronizacion, fuentes, nuevas: 0, sinAcceso: 1,
        cambios: { nuevos: [], modificados: fuentes.slice(0, 2).map((f) => ({ id: f.id, nombre: f.nombre, area: f.area, motivo: 'se editó el archivo', cuando: ahora() })), quitados: [], sinAcceso: [] } });
    case 'fuente.configurar': { const f = fuentes.find((x) => x.id === d.id); Object.assign(f, { modo: d.modo, tema: d.tema, estado: 'Configurado' }); return copia(f); }
    case 'integrante.guardar': {
      const p = d.integrante;
      const previo = integrantes.find((x) => x.id === p.id);
      const r = previo || { id: id('IN') };
      Object.assign(r, { nombre: p.nombre, nombreCorto: p.nombreCorto || p.nombre.split(' ')[0], areas: p.areas || [], emails: p.emails || [], telefono: p.telefono || '', rol: p.rol || 'Referente', avisos: p.avisos !== false, activo: p.activo !== false });
      if (!previo) integrantes.push(r);
      return copia(r);
    }
    case 'integrante.baja': { const p = integrantes.find((x) => x.id === d.id); p.activo = false; return { id: d.id }; }
    case 'solicitud.resolver': { const i = solicitudes.findIndex((s) => s.email === d.email); if (i >= 0) solicitudes.splice(i, 1); return { email: d.email }; }
    case 'notificaciones.marcarLeidas': notificaciones.forEach((x) => { x.leida = true; }); return { ok: true };
    case 'config.guardar': {
      const c = d.config;
      Object.assign(config, {
        constelacionFormUrl: c.CONSTELACION_FORM_URL, constelacionUrl: c.CONSTELACION_ABRIR_URL, gestorEncuentrosUrl: c.GESTOR_ENCUENTROS_URL, urlSitio: c.URL_SITIO, whatsappNumero: c.WHATSAPP_NUMERO,
        constelacionId: c.CONSTELACION_ID, constelacionHoja: c.CONSTELACION_HOJA, areas: c.AREAS.split(',').map((x) => x.trim()).filter(Boolean), ejes: c.EJES.split(',').map((x) => x.trim()).filter(Boolean)
      });
      return { ok: true };
    }
    case 'papelera.listar': return copia(papelera.map(({ dato, ...resto }) => resto));
    case 'papelera.restaurar': {
      const i = papelera.findIndex((x) => x.id === d.id);
      if (i >= 0) { const x = papelera.splice(i, 1)[0]; ({ Tareas: tareas, Eventos: eventos, Actas: actas })[x.tabla].push(x.dato); }
      return { ok: true };
    }
    case 'auditoria.listar': return copia(auditoria);
    case 'sugerencias.listar': return copia(sugerencias);
    case 'sugerencia.guardar': {
      if (!String(d.titulo || '').trim()) fallar('Contanos qué te gustaría ver.');
      let s = sugerencias.find((x) => x.id === d.id);
      if (!s) { s = { id: id('SG'), autorId: yo.id, apoyos: [], estado: 'Nueva', respuesta: '', respondidoPor: '', creado: ahora() }; sugerencias.unshift(s); }
      Object.assign(s, { tipo: d.tipo, titulo: d.titulo.trim(), detalle: d.detalle || '', para: d.para || '', fuente: d.fuente || '', area: d.area || '', actualizado: ahora() });
      return copia(s);
    }
    case 'sugerencia.apoyar': { const s = sugerencias.find((x) => x.id === d.id); s.apoyos = s.apoyos.filter((x) => x !== yo.id); if (d.apoyar !== false && s.autorId !== yo.id) s.apoyos.push(yo.id); return copia(s); }
    case 'sugerencia.responder': { const s = sugerencias.find((x) => x.id === d.id); Object.assign(s, { estado: d.estado, respuesta: d.respuesta || '', respondidoPor: yo.id }); return copia(s); }
    case 'sugerencia.eliminar': { const i = sugerencias.findIndex((x) => x.id === d.id); if (i >= 0) papelera.push({ tabla: 'Sugerencias', id: d.id, titulo: sugerencias[i].titulo, eliminado: ahora(), dato: sugerencias.splice(i, 1)[0] }); return { id: d.id }; }
    default: {
      if (/^datos\.|^fuente\.(vistaPrevia|mapear)$/.test(accion)) { const { datosDemo } = await import('./demo-datos.js'); return datosDemo(accion, d, fuentes); }
      return fallar('Acción no disponible en la demostración: ' + accion);
    }
  }
}

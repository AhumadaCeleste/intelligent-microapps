/* Panel IM · servidor de demostración en memoria. Todos los aspirantes son inventados y nada sale del navegador. */
window.IM_CONFIG = {
  API: '',
  CIERRE: (function () { const d = new Date(); d.setDate(d.getDate() + 45); return d.toISOString().slice(0, 10); })(),
  ABIERTA_SIN_FECHA: true,
  ADMIN_EMAIL: 'demo@ejemplo.com',
  GOOGLE_CLIENT_ID: '',
  DIAS_NUEVO_SIN_CONTACTO: 2,
  DIAS_SIN_SEGUIMIENTO: 7
};
(function () {
  const dia = k => { const d = new Date(); d.setDate(d.getDate() + k); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const ahora = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const USER = { nombre: 'Usuario Demo', email: 'invitado@demo', rol: 'admin' };
  const nombres = [['Acosta', 'Valentina'], ['Benítez', 'Tomás'], ['Castro', 'Lucía'], ['Domínguez', 'Mateo'], ['Escobar', 'Sofía'], ['Funes', 'Joaquín'], ['Giménez', 'Camila'], ['Herrera', 'Bruno'],
    ['Ibarra', 'Martina'], ['Juárez', 'Facundo'], ['Ledesma', 'Agustina'], ['Molina', 'Nicolás'], ['Navarro', 'Julieta'], ['Ortiz', 'Franco'], ['Paz', 'Milagros'], ['Quiroga', 'Santiago'],
    ['Ríos', 'Abril'], ['Sosa', 'Ignacio'], ['Torres', 'Catalina'], ['Vega', 'Lautaro'], ['Zárate', 'Emilia'], ['Aguirre', 'Thiago']];
  const locs = ['Córdoba', 'Villa Allende', 'Río Segundo', 'Carlos Paz', 'Jesús María', 'Alta Gracia', 'Malagueño'];
  const cols = ['Escuela Técnica N° 1', 'Instituto Secundario Demo', 'Colegio del Sol', 'Escuela Técnica N° 4', 'Colegio Las Lomas'];
  const vias = ['Instagram', 'Trivia de la web', 'Feria educativa', 'Recomendación', 'Charla en escuelas', 'Google'];
  const OK = '✓';
  const perfil = [
    ['Consultante', 'Nuevo · sin contactar', 0, -1], ['Consultante', 'Nuevo · sin contactar', 0, -4], ['Consultante', 'Contactado', 1, -10], ['Consultante', 'No responde mensajes', 1, -16],
    ['Consultante', 'Contactado', 2, -8], ['Consultante', 'Haciendo el cursillo', 3, -20], ['Ingresante', 'Haciendo el cursillo', 4, -25], ['Ingresante', 'Haciendo el cursillo', 5, -30],
    ['Ingresante', 'Contactado', 5, -22], ['Ingresante', 'Responde pero no viene a clases', 4, -28], ['Ingresante', 'Haciendo el cursillo', 6, -33], ['Estudiante', 'Inscripto al cursado', 7, -40],
    ['Estudiante', 'Inscripto al cursado', 7, -45], ['Estudiante', 'Inscripto al cursado', 7, -38], ['Baja', 'Abandonó', 2, -35], ['Consultante', 'Contactado', 1, -3],
    ['Consultante', 'Nuevo · sin contactar', 0, 0], ['Ingresante', 'Haciendo el cursillo', 5, -18], ['Consultante', 'Sin comunicación', 1, -26], ['Estudiante', 'Inscripto al cursado', 7, -50],
    ['Ingresante', 'Contactado', 4, -15], ['Consultante', 'Contactado', 2, -6]
  ];
  const REQ = ['Req: Datos validados', 'Req: Agendado / WhatsApp', 'Req: Preinscripción SysAcad', 'Req: Matemática', 'Req: Física', 'Req: Intro Vida Univ.', 'Req: Documentación', 'Req: Requisitos académicos', 'Req: Inscripción Guaraní'];
  const DOCS = ['DNI (copia)', 'Título secundario o constancia', 'Foto carnet', 'Certificado de salud'];
  const FILAS = nombres.map(([ap, no], i) => {
    const [estado, sit, nivel, f] = perfil[i];
    const r = { ID: 'IM-' + String(1001 + i), Fecha: dia(f), Tipo: i % 4 === 3 ? 'Consulta' : 'Preinscripción', Estado: estado, 'Situación': sit, Apellidos: ap, Nombres: no,
      DNI: '4' + (5 + i % 4) + '.•••.' + String(100 + i * 7).slice(-3), Email: no.toLowerCase().slice(0, 2) + '•••@ejemplo.com', 'Teléfono': '351 •••• ' + String(1000 + i * 37).slice(-4),
      Localidad: locs[i % locs.length], Colegio: cols[i % cols.length], 'Cómo nos conoció': vias[i % vias.length], Legajo: nivel >= 1 ? String(50100 + i) : '', Observaciones: '',
      'Próximo contacto': i % 5 === 2 ? dia(i % 2 ? 0 : -2) : i % 5 === 4 ? dia(3) : '', 'Último contacto': sit.startsWith('Nuevo') ? '' : dia(f + 2 + (i % 3)) };
    REQ.forEach((k, j) => { r[k] = j < nivel + (nivel > 2 ? 2 : 0) ? OK : ''; });
    if (estado === 'Estudiante') REQ.forEach(k => { if (k !== 'Req: Agendado / WhatsApp') r[k] = OK; });
    if (nivel >= 3) { r['Nota Matemática'] = '7'; } if (nivel >= 4) { r['Nota Física'] = '8'; } if (nivel >= 5) { r['Nota Intro Vida Univ.'] = '9'; r['Req: Intro Vida Univ.'] = OK; r['Req: Física'] = OK; r['Req: Matemática'] = OK; }
    if (estado === 'Baja') Object.assign(r, { 'Motivo de baja': 'Eligió otra carrera', 'Detalle de baja': 'Se anotó en una carrera de su ciudad', 'Etapa de baja': 'Cursillo', 'Fecha de baja': dia(-12), 'Respuesta del aspirante (baja)': 'Gracias por el seguimiento, quizás el año que viene.' });
    const apr = estado === 'Estudiante' ? 3 : Math.min(3, Math.floor(nivel / 2));
    r._doc = { oblig: 3, apr, falta: DOCS.slice(apr, 3) };
    r._msg = [2, 7, 10].includes(i) ? 1 : 0;
    return r;
  });
  const HILOS = {};
  FILAS.forEach((r, i) => {
    HILOS[r.ID] = {
      docs: DOCS.map((d, j) => ({ doc: d, oblig: j < 3, estado: j < r._doc.apr ? 'Aprobado' : 'Pendiente', fecha: j < r._doc.apr ? dia(-5) : '' })),
      mensajes: r._msg ? [{ de: 'aspirante', texto: '¡Hola! ¿Hasta cuándo puedo presentar la documentación?', fecha: dia(-1) + 'T19:42' }]
        : i % 3 === 0 ? [{ de: 'oficina', autor: 'equipo@demo', canal: 'portal', texto: '¡Bienvenido/a! Acá vas a ver tus pasos y lo que te falta presentar.', fecha: dia(-6) + 'T10:15' }] : []
    };
  });
  let LOG = [];
  FILAS.forEach((r, i) => {
    if (r['Último contacto']) LOG.push({ ID: r.ID, Fecha: r['Último contacto'] + 'T1' + (i % 8) + ':30', 'Acción': ['WhatsApp', 'Llamada', 'Email', 'Reunión / visita'][i % 4], Usuario: 'equipo@demo', Detalle: ['Le pasamos la fecha del cursillo.', 'Confirmó que viene a la charla.', 'Le enviamos el instructivo de inscripción.', 'Vino con su familia a conocer los laboratorios.'][i % 4] });
    LOG.push({ ID: r.ID, Fecha: r.Fecha + 'T09:00', 'Acción': 'Formulario web', Usuario: 'sistema', Detalle: 'Se registró desde ' + r['Cómo nos conoció'].toLowerCase() + '.' });
  });
  const MOTIVOS = ['Eligió otra carrera', 'Motivos económicos', 'Horarios incompatibles', 'Se mudó', 'No respondió', 'Otro'];
  const REQUISITOS = [];
  let USUARIOS = [{ Nombre: 'Usuario Demo', Email: 'invitado@demo', Rol: 'admin', Activo: 'Sí', principal: true }, { Nombre: 'Ana Ruiz', Email: 'ana@demo', Rol: 'editor', Activo: 'Sí' }, { Nombre: 'Luis Peralta', Email: 'luis@demo', Rol: 'lector', Activo: 'Sí' }];
  const AUD = [];
  const audit = (accion, id, det) => AUD.unshift({ Fecha: ahora(), Usuario: USER.email, 'Acción': accion, ID: id || '', Detalle: det || '' });
  const copia = x => JSON.parse(JSON.stringify(x));
  const lista = () => copia({ ok: true, user: USER, filas: FILAS, log: LOG, motivos: MOTIVOS, cierre: window.IM_CONFIG.CIERRE, requisitos: REQUISITOS, cuota: 100 });
  const fila = id => FILAS.find(r => r.ID === id);
  const docsOk = id => { const h = HILOS[id], r = fila(id); const ob = h.docs.filter(d => d.oblig); r._doc = { oblig: ob.length, apr: ob.filter(d => d.estado === 'Aprobado').length, falta: ob.filter(d => d.estado !== 'Aprobado').map(d => d.doc) }; if (r._doc.apr === r._doc.oblig) r['Req: Documentación'] = '✓'; return r._doc.apr === r._doc.oblig; };

  window.imApi = async function (p) {
    await new Promise(r => setTimeout(r, 180));
    p = p || {};
    const r = p.id ? fila(p.id) : null;
    switch (p.action) {
      case 'login': return { ok: true, token: 'demo', minutos: 120 };
      case 'logout': return { ok: true };
      case 'count': return { ok: true, total: FILAS.length };
      case 'list': return lista();
      case 'get': audit('Ver datos personales', p.id); return { ok: true, ficha: copia(Object.assign({ 'Fecha de nacimiento': '2008-05-14', 'Estado civil': 'Soltero/a', Nacionalidad: 'Argentina', 'País': 'Argentina', 'Dirección': 'Calle de muestra 123', Barrio: 'Centro', Provincia: 'Córdoba', 'Código postal': '5000', CUIL: '2•-••••••••-•', 'Secundario técnico': 'Sí', Egreso: '2026', Consulta: 'Quiero saber cuándo empieza el cursillo.' }, r)) };
      case 'update': Object.assign(r, p.cambios); audit('Editar', p.id, Object.keys(p.cambios).join(', ')); return lista();
      case 'log': {
        LOG.push({ ID: p.id, Fecha: ahora(), 'Acción': p.accion, Usuario: USER.email, Detalle: p.detalle, 'Próximo contacto': p.proximo || '' });
        r['Último contacto'] = ahora().slice(0, 10); if (p.situacion) r['Situación'] = p.situacion; if (p.proximo) r['Próximo contacto'] = p.proximo; else if (p.limpiarProximo) r['Próximo contacto'] = '';
        return lista();
      }
      case 'baja': Object.assign(r, { Estado: 'Baja', 'Motivo de baja': p.motivo, 'Detalle de baja': p.detalle, 'Fecha de baja': ahora().slice(0, 10), 'Etapa de baja': r['Situación'] });
        LOG.push({ ID: p.id, Fecha: ahora(), 'Acción': 'Baja', Usuario: USER.email, Detalle: p.motivo }); return Object.assign(lista(), { emailEnviado: false });
      case 'delete': { const i = FILAS.indexOf(r); if (i >= 0) FILAS.splice(i, 1); audit('Eliminar', p.id); return lista(); }
      case 'hilo': return Object.assign({ ok: true }, copia(HILOS[p.id]));
      case 'msgSend': HILOS[p.id].mensajes.push({ de: 'oficina', autor: USER.email, canal: 'portal', texto: p.texto, fecha: ahora() }); return Object.assign({ ok: true, emailEnviado: false }, copia(HILOS[p.id]));
      case 'docReview': { const d = HILOS[p.id].docs.find(x => x.doc === p.doc); d.estado = p.estado; d.fecha = p.estado === 'Aprobado' ? ahora().slice(0, 10) : ''; const completo = docsOk(p.id); return Object.assign(lista(), { hilo: copia(HILOS[p.id]), completo }); }
      case 'export': audit('Exportar', '', 'Base completa'); return { ok: true, filas: copia(FILAS.map(x => { const o = {}; Object.keys(x).filter(k => !k.startsWith('_')).forEach(k => o[k] = x[k]); return o; })) };
      case 'difundir': {
        p.ids.forEach(id => { if (p.canales.portal) HILOS[id].mensajes.push({ de: 'oficina', autor: USER.email, canal: 'portal', texto: p.texto, fecha: ahora() }); });
        return { ok: true, portal: p.canales.portal ? p.ids.length : 0, email: 0, sinEmail: p.canales.email ? p.ids.length : 0, sinCuota: 0, wa: [], lista: lista() };
      }
      case 'users': return { ok: true, usuarios: copia(USUARIOS) };
      case 'saveUser': { const em = p.email || p.Email; const u = USUARIOS.find(x => x.Email === em); const act = p.activo === false ? 'No' : 'Sí'; if (u) Object.assign(u, { Rol: p.rol || u.Rol, Activo: act }); else USUARIOS.push({ Nombre: p.nombre || '', Email: em, Rol: p.rol || 'lector', Activo: act }); audit('Accesos', '', em); return { ok: true, usuarios: copia(USUARIOS) }; }
      case 'audit': return { ok: true, auditoria: copia(AUD) };
      case 'sugerencia': return { ok: true };
      default: return { ok: false, error: 'Esta acción no está disponible en la demo.' };
    }
  };
})();

/* Plan Dual · DEMO: reemplaza al servidor real. Responde en el navegador con datos inventados. */
window.PD_PLAN_PDF = function () { return ''; };
window.PDAcceso = (function () {
  var KEY = 'pdSesion', alEntrar = null;
  var SES = { ses: 'demo', email: 'invitado@demo', nombre: 'Usuario Demo', tablero: true, administra: true };
  function demoOk() { try { return sessionStorage.getItem('im_demo') === '1'; } catch (e) { return false; } }
  var CERTS = [
    { estudiante: 'GÓMEZ, MARTINA', dni: '30111222', especialidad: 'Equipos e Instalaciones Electromecánicas', resolucion: '565/11', institucion: 'Escuela Técnica N° 901 "Los Álamos"', cue: '149000100', localidad: 'CIUDAD NORTE', departamento: 'Capital', empresa: 'Metalúrgica Ejemplo S.A.', cuit: '30-00000001-0', horas: '240', codigo: 'PD26-DEMO-0001' },
    { estudiante: 'PÉREZ, BRUNO', dni: '40222333', especialidad: 'Industrias de los Alimentos', resolucion: '565/11', institucion: 'Escuela Técnica N° 902 "Río Claro"', cue: '149000200', localidad: 'VILLA SUR', departamento: 'Sur', empresa: 'Alimentos Demo S.R.L.', cuit: '30-00000002-0', horas: '200', codigo: 'PD26-DEMO-0002' },
    { estudiante: 'LÓPEZ, CAMILA', dni: '41333444', especialidad: 'Programación', resolucion: '565/11', institucion: 'Escuela Técnica N° 905 "Del Sol"', cue: '149000500', localidad: 'CIUDAD OESTE', departamento: 'Oeste', empresa: 'Software Muestra S.A.', cuit: '30-00000003-0', horas: '180', codigo: 'PD26-DEMO-0003' }
  ];
  function sinTilde(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim(); }
  /* Generador de respuestas del relevamiento */
  var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  var TEXTOS = {
    directivo: ['Coordinar los horarios con la empresa al principio fue lo más difícil; lo resolvimos con un calendario compartido.', 'Más horas de tutoría para los docentes.', 'El acompañamiento a los estudiantes funcionó muy bien.', 'Convenios más simples y un modelo único.'],
    tutor: ['Mejoraron mucho en responsabilidad y trabajo en equipo.', 'Una rúbrica común escuela–empresa ayudaría.', 'Más visitas a la empresa durante el primer mes.', 'Ganaron confianza para resolver problemas reales.'],
    empresa: ['Que los estudiantes lleguen con nociones de seguridad.', 'Volveríamos a participar, fue muy positivo.', 'Un único referente en la escuela facilita todo.', 'Más tiempo de práctica en planta.'],
    estudiante: ['Más días en la empresa.', 'Los traslados.', 'Nada, estuvo genial.', 'Tener la ropa de trabajo desde el primer día.'],
    familia: ['Mi hijo volvió muy motivado.', 'Nos gustaría tener más información al inicio.', 'Fue una gran experiencia.']
  };
  var DATA = null;
  function relevamiento() {
    if (DATA) return DATA;
    var R = window.RELEV, resp = [], datos = [], n = 0;
    var cuota = { directivo: 6, tutor: 9, empresa: 8, estudiante: 22, familia: 10 };
    Object.keys(cuota).forEach(function (rol) {
      for (var i = 0; i < cuota[rol]; i++) {
        var id = 'R' + (++n), esc = pick(R.ESCUELAS_BASE), d = new Date(); d.setDate(d.getDate() - Math.floor(rnd() * 30));
        resp.push({ id: id, rol: rol, escuela: esc.replace(/\s*\(.*\)$/, ''), localidad: (esc.match(/\(([^)]+)\)/) || [])[1] || '', fecha: d.toISOString().slice(0, 16).replace('T', ' ') });
        (R.P[rol] || []).forEach(function (q) {
          var v = null;
          if (q.tipo === 'escala') v = String(Math.min(5, Math.max(1, Math.round(2.6 + rnd() * 2.6))));
          else if (q.tipo === 'opcion') v = pick(q.ops);
          else if (q.tipo === 'multi') { var a = pick(q.ops), b = pick(q.ops); v = a === b ? a : a + ' | ' + b; }
          else if (q.tipo === 'numero') v = String(/SEM/.test(q.id) ? 10 + Math.floor(rnd() * 20) : 4 + Math.floor(rnd() * 20));
          else if (q.tipo === 'texto') v = rnd() < 0.55 ? pick(TEXTOS[rol]) : null;
          else if (q.tipo === 'norma') R.TEMAS_NORMA.forEach(function (t) { datos.push([id, t.id, pick(R.OPC_NORMA)]); });
          if (v != null) datos.push([id, q.id, v]);
        });
      }
    });
    DATA = { ok: true, respuestas: resp, datos: datos, escuelas: R.ESCUELAS_BASE.map(function (e) { return e.replace(/\s*\(.*\)$/, ''); }) };
    return DATA;
  }
  function responder(d) {
    switch (d.accion) {
      case 'login': return { ok: true, ses: 'demo', email: SES.email, nombre: SES.nombre, tablero: true, administra: true };
      case 'tablero': return relevamiento();
      case 'alcances': return { ok: true, alcances: [] };
      case 'certDescargar': {
        var c = CERTS.filter(function (x) { return x.dni === String(d.dni || '') && sinTilde(x.estudiante).indexOf(sinTilde(d.apellido)) === 0 && sinTilde(d.apellido); })[0];
        return c ? { ok: true, cert: c } : { ok: false, error: 'No encontramos un certificado con ese DNI y apellido. En la demo probá con DNI 30111222 y apellido Gómez.' };
      }
      case 'certValidar': {
        var v = CERTS.filter(function (x) { return x.codigo === String(d.codigo || '').toUpperCase(); })[0];
        return v ? { ok: true, valido: true, cert: v } : { ok: true, valido: false };
      }
      default: return { ok: false, error: 'Esta acción no está disponible en la demo.' };
    }
  }
  function post(d) { return new Promise(function (res) { setTimeout(function () { res(responder(d || {})); }, 250); }); }
  return {
    post: post, llamar: post,
    sesion: function () { return SES; },
    boton: function (el, entrar) { alEntrar = entrar; el.innerHTML = '<p style="color:#5A6685;font-size:14px;text-align:center">Entrás directo, sin usuario ni clave.</p>'; },
    entrarDemo: function () { if (alEntrar) alEntrar(SES); },
    salir: function () { try { sessionStorage.removeItem('im_demo'); } catch (e) {} }
  };
})();

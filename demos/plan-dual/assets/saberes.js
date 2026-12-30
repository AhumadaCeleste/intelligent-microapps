/* Demo · saberes complementarios de proyectos inventados. */
window.PD_SABERES = [
  {
    escuela: ['901'], titulo: 'Formación Dual en mantenimiento industrial',
    fuente: 'Proyecto de muestra · Escuela Técnica N.° 901 «Los Álamos»',
    comunes: [
      'Normas de higiene y seguridad en planta: uso de elementos de protección personal y análisis de tarea segura.',
      'Registro diario de tareas en bitácora y elaboración de informes técnicos.'
    ],
    empresas: [
      { claves: ['METALURGICA'], nombre: 'Metalúrgica Ejemplo S.A.', items: [
        'Mantenimiento preventivo de máquinas herramienta según plan de mantenimiento.',
        'Lectura e interpretación de planos mecánicos y eléctricos.',
        'Control dimensional de piezas con calibre y micrómetro.'
      ] }
    ]
  },
  {
    escuela: ['902'], titulo: 'Formación Dual en la industria alimentaria',
    fuente: 'Proyecto de muestra · Escuela Técnica N.° 902 «Río Claro»',
    comunes: ['Buenas prácticas de manufactura e inocuidad alimentaria.'],
    empresas: [
      { claves: ['ALIMENTOS'], nombre: 'Alimentos Demo S.R.L.', items: [
        'Control de calidad de materias primas y producto terminado.',
        'Trazabilidad de lotes desde el ingreso hasta el despacho.'
      ] }
    ]
  }
];
window.PD_SABER = function (cert) {
  function n(s) { return ' ' + String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ') + ' '; }
  var inst = n(cert.institucion), emp = n(cert.empresa);
  var p = PD_SABERES.filter(function (x) { return x.escuela.some(function (k) { return inst.indexOf(' ' + k + ' ') > -1; }); })[0];
  if (!p) return null;
  var emps = p.empresas.filter(function (e) { return e.claves.some(function (k) { return emp.indexOf(' ' + k) > -1; }); });
  return { proyecto: p, comunes: p.comunes, empresas: emps };
};

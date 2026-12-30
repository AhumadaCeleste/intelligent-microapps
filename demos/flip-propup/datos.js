/* Flip PropUp · copia de demostración. Todos los avisos, precios y zonas son inventados. */
(function () {
  var BARRIOS = {
    'Nueva Córdoba': 1650, 'General Paz': 1480, 'Alberdi': 1180, 'Cerro de las Rosas': 1720,
    'Alta Córdoba': 1250, 'Güemes': 1420, 'Observatorio': 1150, 'Jardín': 1350
  };
  var TIPOS = ['Departamento', 'Casa', 'PH'];
  var COLORES = [['#1E3A5F', '#0E4A43'], ['#3B2F5C', '#1E293B'], ['#164E63', '#1E293B'], ['#334155', '#0E4A43'], ['#4C3D2A', '#1E293B'], ['#1F3B4D', '#2A2F4A']];
  // semilla fija para que la demo sea siempre igual
  var s = 7;
  function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
  var nombres = Object.keys(BARRIOS);
  var lista = [];
  for (var i = 0; i < 24; i++) {
    var barrio = nombres[i % nombres.length];
    var tipo = TIPOS[Math.floor(r() * 3)];
    var amb = tipo === 'Casa' ? 3 + Math.floor(r() * 3) : 1 + Math.floor(r() * 3);
    var m2 = tipo === 'Casa' ? 90 + Math.round(r() * 110) : 35 + Math.round(r() * 55);
    var ref = BARRIOS[barrio];
    var factor = 0.62 + r() * 0.62; // algunos muy por debajo, otros por encima
    var precioActual = Math.round(m2 * ref * factor / 500) * 500;
    var hist = [], p = precioActual * (1 + (r() < 0.55 ? 0.04 + r() * 0.14 : 0));
    var dias = 12 + Math.floor(r() * 150);
    var pasos = 2 + Math.floor(r() * 3);
    for (var k = 0; k < pasos; k++) {
      hist.push({ d: dias - Math.round(k * dias / pasos), p: Math.round((k === pasos - 1 ? precioActual : p - (p - precioActual) * k / (pasos - 1)) / 500) * 500 });
    }
    lista.push({
      id: 'FP-' + (1201 + i), tipo: tipo, barrio: barrio, ambientes: amb, m2: m2,
      precio: precioActual, publicado: dias, historial: hist,
      titulo: tipo + ' de ' + amb + (amb === 1 ? ' ambiente' : ' ambientes') + ' en ' + barrio + (r() < 0.4 ? ', a refaccionar' : r() < 0.5 ? ', con patio' : ', luminoso'),
      cochera: r() < 0.35, nuevo: i < 3, color: COLORES[i % COLORES.length],
      portal: r() < 0.5 ? 'Portal A' : 'Portal B'
    });
  }
  window.FP_DATOS = { barrios: BARRIOS, avisos: lista };
})();
